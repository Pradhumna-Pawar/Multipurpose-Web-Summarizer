from app import db
from flask_login import UserMixin
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    preferred_lang = db.Column(db.String(2), default='en')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    avatar_color = db.Column(db.String(20), default='#007bff')
    summaries = db.relationship('SummaryHistory', backref='user', lazy='dynamic', cascade='all, delete-orphan')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'preferred_lang': self.preferred_lang,
            'avatar_color': self.avatar_color,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S')
        }

class SummaryHistory(db.Model):
    __tablename__ = 'summary_history'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    source_type = db.Column(db.String(20), nullable=False)  # youtube, article, pdf
    source_url = db.Column(db.Text)
    title = db.Column(db.String(255))
    summary = db.Column(db.Text, nullable=False)
    language = db.Column(db.String(2), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    pointwise = db.Column(db.Boolean, default=False)
    
    def to_dict(self):
        return {
            'id': self.id,
            'source_type': self.source_type,
            'source_url': self.source_url,
            'title': self.title,
            'summary': self.summary,
            'language': self.language,
            'pointwise': self.pointwise,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S')
        }
