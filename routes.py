import os
import re
import json
import logging
from io import BytesIO
from datetime import datetime
from flask import render_template, request, redirect, url_for, flash, jsonify, send_file
from flask_login import login_user, login_required, logout_user, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from flask_dance.contrib.github import github

from app import app, db
from models import User, SummaryHistory
from utils.summarizer import summarize_text, get_pointwise_summary
from utils.youtube_utils import fetch_transcript_yt_dlp, extract_video_id, vtt_to_text
from utils.pdf_utils import extract_text_from_pdf
from utils.web_utils import extract_article_content
from utils.speech_utils import text_to_speech
from utils.language_utils import detect_language, translate_text, SUPPORTED_LANGUAGES
from utils.mindmap_utils import generate_mindmap_data

logger = logging.getLogger(__name__)

@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        remember = 'remember' in request.form
        
        user = User.query.filter_by(username=username).first()
        
        if user and user.check_password(password):
            login_user(user, remember=remember)
            flash('Login successful!', 'success')
            next_page = request.args.get('next')
            return redirect(next_page or url_for('dashboard'))
        
        flash('Invalid username or password', 'danger')
    
    return render_template('login.html')

@app.route('/login/github')
def github_login():
    if not github.authorized:
        return redirect(url_for('github.login'))
    resp = github.get('/user')
    if not resp.ok:
        flash('Failed to fetch user info from GitHub.', 'danger')
        return redirect(url_for('login'))
    github_info = resp.json()
    # Try to get email (may require extra API call if not public)
    email = github_info.get('email')
    if not email:
        # Try to fetch emails endpoint if email is not public
        emails_resp = github.get('/user/emails')
        if emails_resp.ok:
            emails = emails_resp.json()
            primary_emails = [e['email'] for e in emails if e.get('primary') and e.get('verified')]
            if primary_emails:
                email = primary_emails[0]
    if not email:
        flash('GitHub account does not have a verified email address.', 'danger')
        return redirect(url_for('login'))
    user = User.query.filter_by(email=email).first()
    if not user:
        import secrets
        random_password = secrets.token_urlsafe(16)
        username = github_info.get('login') or email.split('@')[0]
        user = User(username=username, email=email)
        user.set_password(random_password)
        db.session.add(user)
        db.session.commit()
    login_user(user)
    flash('Logged in with GitHub!', 'success')
    next_url = request.args.get('next')
    if next_url:
        return redirect(next_url)
    return redirect(url_for('dashboard'))

@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    # Create a form object for CSRF protection
    from flask_wtf import FlaskForm
    form = FlaskForm()
    
    if request.method == 'POST':  # Remove form.validate_on_submit() since no fields are defined
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')
        confirm_password = request.form.get('confirm_password')
        preferred_lang = request.form.get('preferred_lang', 'en')
        avatar_color = request.form.get('avatar_color', '#007bff')
        
        if password != confirm_password:
            flash('Passwords do not match', 'danger')
            return render_template('register.html', languages=SUPPORTED_LANGUAGES, form=form)
        
        existing_user = User.query.filter_by(username=username).first()
        if existing_user:
            flash('Username already exists', 'danger')
            return render_template('register.html', languages=SUPPORTED_LANGUAGES, form=form)
        
        existing_email = User.query.filter_by(email=email).first()
        if existing_email:
            flash('Email already registered', 'danger')
            return render_template('register.html', languages=SUPPORTED_LANGUAGES, form=form)
        
        new_user = User(username=username, email=email, preferred_lang=preferred_lang, avatar_color=avatar_color)
        new_user.set_password(password)
        
        db.session.add(new_user)
        db.session.commit()
        
        flash('Registration successful! Please login.', 'success')
        return redirect(url_for('login'))
    
    return render_template('register.html', languages=SUPPORTED_LANGUAGES, form=form)

@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('index'))

@app.route('/dashboard')
@login_required
def dashboard():
    return render_template('dashboard.html', languages=SUPPORTED_LANGUAGES)

@app.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    if request.method == 'POST':
        preferred_lang = request.form.get('preferred_lang')
        avatar_color = request.form.get('avatar_color')
        current_password = request.form.get('current_password')
        new_password = request.form.get('new_password')
        
        if preferred_lang in SUPPORTED_LANGUAGES:
            current_user.preferred_lang = preferred_lang
        
        if avatar_color:
            current_user.avatar_color = avatar_color
        
        if current_password and new_password:
            if current_user.check_password(current_password):
                current_user.set_password(new_password)
                flash('Password updated successfully', 'success')
            else:
                flash('Current password is incorrect', 'danger')
        
        db.session.commit()
        flash('Profile updated successfully', 'success')
        
    return render_template('profile.html', languages=SUPPORTED_LANGUAGES)

@app.route('/history')
@login_required
def history():
    page = request.args.get('page', 1, type=int)
    per_page = 10
    
    summaries = SummaryHistory.query.filter_by(user_id=current_user.id)\
                                  .order_by(SummaryHistory.created_at.desc())\
                                  .paginate(page=page, per_page=per_page)
    
    return render_template('history.html', summaries=summaries, languages=SUPPORTED_LANGUAGES)

@app.route('/summarize/youtube', methods=['POST'])
@login_required
def summarize_youtube():
    youtube_url = request.form.get('youtube_url')
    target_lang = request.form.get('target_lang', current_user.preferred_lang)
    pointwise = 'pointwise' in request.form

    if not youtube_url:
        return jsonify({'error': 'No YouTube URL provided'}), 400

    try:
        video_id = extract_video_id(youtube_url)
        if not video_id:
            return jsonify({'error': 'Invalid YouTube URL'}), 400

        vtt_content, lang = fetch_transcript_yt_dlp(youtube_url)
        if vtt_content is None:
            return jsonify({'error': 'Could not extract transcript from the video using yt-dlp'}), 400

        transcript_text = vtt_to_text(vtt_content)
        if pointwise:
            summary, status = get_pointwise_summary(transcript_text, lang, target_lang)
        else:
            summary, status = summarize_text(transcript_text, lang, target_lang)

        # Save summary to history
        new_summary = SummaryHistory(
            user_id=current_user.id,
            source_type='youtube',
            source_url=youtube_url,
            title=video_id,
            summary=summary,
            language=target_lang,
            pointwise=pointwise
        )
        db.session.add(new_summary)
        db.session.commit()

        return jsonify({'summary': summary, 'title': video_id}), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/summarize/article', methods=['POST'])
@login_required
def summarize_article():
    article_url = request.form.get('article_url')
    target_lang = request.form.get('target_lang', current_user.preferred_lang)
    pointwise = 'pointwise' in request.form
    
    if not article_url:
        return jsonify({'error': 'No URL provided'}), 400
    
    try:
        article_content, article_title = extract_article_content(article_url)
        if not article_content:
            return jsonify({'error': 'Could not extract content from the URL'}), 400
        
        source_lang = detect_language(article_content)
        
        if pointwise:
            summary, status = get_pointwise_summary(article_content, source_lang, target_lang)
        else:
            summary, status = summarize_text(article_content, source_lang, target_lang)
        
        # Save summary to history
        new_summary = SummaryHistory(
            user_id=current_user.id,
            source_type='article',
            source_url=article_url,
            title=article_title,
            summary=summary,
            language=target_lang,
            pointwise=pointwise
        )
        db.session.add(new_summary)
        db.session.commit()
        
        return jsonify({
            'summary': summary,
            'title': article_title,
            'source_language': source_lang,
            'target_language': target_lang,
            'source_type': 'article'
        })
    
    except Exception as e:
        logger.error(f"Error summarizing article: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/summarize/pdf', methods=['POST'])
@login_required
def summarize_pdf():
    target_lang = request.form.get('target_lang', current_user.preferred_lang)
    pointwise = 'pointwise' in request.form
    
    if 'pdf_file' not in request.files:
        return jsonify({'error': 'No PDF file uploaded'}), 400
    
    pdf_file = request.files['pdf_file']
    if pdf_file.filename == '':
        return jsonify({'error': 'No PDF file selected'}), 400
    
    try:
        pdf_content = extract_text_from_pdf(pdf_file)
        if not pdf_content:
            return jsonify({'error': 'Could not extract text from the PDF'}), 400
        
        source_lang = detect_language(pdf_content)
        title = pdf_file.filename
        
        if pointwise:
            summary, status = get_pointwise_summary(pdf_content, source_lang, target_lang)
        else:
            summary, status = summarize_text(pdf_content, source_lang, target_lang)
        
        # Save summary to history
        new_summary = SummaryHistory(
            user_id=current_user.id,
            source_type='pdf',
            source_url=None,
            title=title,
            summary=summary,
            language=target_lang,
            pointwise=pointwise
        )
        db.session.add(new_summary)
        db.session.commit()
        
        return jsonify({
            'summary': summary,
            'title': title,
            'source_language': source_lang,
            'target_language': target_lang,
            'source_type': 'pdf'
        })
    
    except Exception as e:
        logger.error(f"Error summarizing PDF: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/text-to-speech', methods=['POST'])
@login_required
def get_speech():
    print(f"[Flask] Request headers: {dict(request.headers)}")
    print(f"[Flask] Request form: {request.form}")
    text = request.form.get('text')
    language = request.form.get('language', current_user.preferred_lang)
    print(f"[Flask] Received text: {repr(text)[:100]}..., language: {language}")

    if not text:
        print("[Flask] No text provided in request.")
        return jsonify({'error': 'No text provided'}), 400

    try:
        audio_data = text_to_speech(text, language)
        print(f"[Flask] audio_data length: {len(audio_data) if audio_data else 'None'}")
        if not audio_data:
            print("[Flask] TTS failed: No audio data returned")
            return jsonify({'error': 'TTS failed: No audio data returned'}), 500
        return send_file(
            BytesIO(audio_data),
            mimetype='audio/mp3',
            as_attachment=True,
            download_name=f'summary_{datetime.now().strftime("%Y%m%d%H%M%S")}.mp3'
        )
    except Exception as e:
        print(f"[Flask] Error converting text to speech: {str(e)}")
        logger.error(f"Error converting text to speech: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/get-summary/<int:summary_id>')
@login_required
def get_summary(summary_id):
    summary = SummaryHistory.query.filter_by(id=summary_id, user_id=current_user.id).first()
    
    if not summary:
        return jsonify({'error': 'Summary not found'}), 404
    
    return jsonify(summary.to_dict())

@app.route('/delete-summary/<int:summary_id>', methods=['POST'])
@login_required
def delete_summary(summary_id):
    summary = SummaryHistory.query.filter_by(id=summary_id, user_id=current_user.id).first()
    
    if not summary:
        return jsonify({'error': 'Summary not found'}), 404
    
    db.session.delete(summary)
    db.session.commit()
    
    return jsonify({'success': True})

@app.route('/languages')
def get_languages():
    return jsonify(SUPPORTED_LANGUAGES)

@app.route('/generate-mindmap', methods=['POST'])
@login_required
def generate_mindmap():
    summary_text = request.form.get('summary')
    if not summary_text:
        json_data = request.get_json(silent=True)
        summary_text = json_data.get('summary') if json_data else None
    print(f"[DEBUG] /generate-mindmap received summary_text: {repr(summary_text)}")
    if not summary_text:
        return jsonify({'error': 'No summary text provided'}), 400
    mindmap = generate_mindmap_data(summary_text)
    print(f"[DEBUG] /generate-mindmap mindmap: {mindmap}")
    return jsonify(mindmap)

@app.errorhandler(404)
def page_not_found(e):
    return render_template('404.html', languages=SUPPORTED_LANGUAGES), 404

@app.errorhandler(500)
def server_error(e):
    return render_template('500.html', languages=SUPPORTED_LANGUAGES), 500
