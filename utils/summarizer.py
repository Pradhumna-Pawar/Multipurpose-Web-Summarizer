import sys
import os
if __name__ == "__main__":
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from transformers import pipeline, BartTokenizer
import torch
import logging
import re
import requests
from collections import OrderedDict
from typing import Tuple, Optional
from utils.language_utils import translate_text

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize NLTK resources
import nltk
from nltk.tokenize import sent_tokenize
nltk.download('punkt', quiet=True)

# Define chunk_text function
def chunk_text(text, max_words=900):
    """Split text into chunks of up to max_words words, preserving sentence boundaries when possible."""
    sentences = sent_tokenize(text)
    chunks = []
    current_chunk = []
    current_len = 0
    for sentence in sentences:
        words = sentence.split()
        if current_len + len(words) > max_words and current_chunk:
            chunks.append(' '.join(current_chunk))
            current_chunk = []
            current_len = 0
        current_chunk.append(sentence)
        current_len += len(words)
    if current_chunk:
        chunks.append(' '.join(current_chunk))
    return chunks

# Initialize summarization model
try:
    tokenizer = BartTokenizer.from_pretrained("sshleifer/distilbart-cnn-12-6")
    summarizer = pipeline(
        "summarization",
        model="sshleifer/distilbart-cnn-12-6",
        tokenizer=tokenizer,
        device=0 if torch.cuda.is_available() else -1,
        framework="pt",
        truncation=True
    )
    logger.info("Successfully loaded DistilBART CNN model")
    ML_AVAILABLE = True
except Exception as e:
    logger.error(f"Error loading model: {str(e)}")
    ML_AVAILABLE = False

# Language support
SUPPORTED_LANGUAGES = {
    'en': {'name': 'English', 'google_code': 'en'},
    # ... (keep your existing language entries)
}

def clean_text(text: str) -> str:
    """Enhanced cleaning with better repetition handling"""
    if not text:
        return ""
    
    # Remove various artifacts
    text = re.sub(r'\d{1,2}:\d{2}(?::\d{2})?\s*', '', text)  # timestamps
    text = re.sub(r'^\s*[A-Z][A-Z\s]+\s*:\s*', '', text, flags=re.MULTILINE)  # speaker labels
    text = re.sub(r'<[^>]+>', '', text)  # HTML tags
    text = re.sub(r'\[[0-9]+\]|\([0-9]+\)', '', text)  # citations
    
    # Advanced repetition removal
    text = re.sub(r'\b(\w+)(?:\s+\1\b)+', r'\1', text, flags=re.IGNORECASE)
    
    # Clean special chars and whitespace
    text = re.sub(r'[^\w\s.,!?\'"\-—–]', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def remove_repetitions(text: str) -> str:
    """More sophisticated repetition removal that preserves meaning"""
    sentences = sent_tokenize(text)
    unique_sentences = OrderedDict()
    
    for sentence in sentences:
        # Normalize while preserving key information
        normalized = re.sub(r'[^\w\s]', '', sentence.lower()).strip()
        words = normalized.split()
        if len(words) < 5:  # Skip very short sentences
            continue
            
        # Create a fingerprint that ignores minor variations
        fingerprint = ' '.join(sorted(set(words)))
        if fingerprint not in unique_sentences:
            unique_sentences[fingerprint] = sentence
    
    return ' '.join(unique_sentences.values())

def postprocess_summary(summary: str) -> str:
    """Enhanced postprocessing with better sentence handling"""
    if not summary:
        return ""
    
    summary = clean_text(summary)
    summary = remove_repetitions(summary)
    
    # Split sentences while preserving context
    sentences = re.split(r'(?<!\w\.\w.)(?<![A-Z][a-z]\.)(?<!\d\.)(?<=\.|\?|\!)\s', summary)
    
    processed = []
    for s in sentences:
        s = s.strip()
        if not s:
            continue
            
        # Ensure proper formatting
        if s[0].islower():
            s = s[0].upper() + s[1:]
        if not s[-1] in {'.', '!', '?'}:
            s += '.'
            
        processed.append(s)
    
    return ' '.join(processed)

def summarize_text(text: str, source_lang: str = 'en', target_lang: str = 'en') -> Tuple[str, str]:
    """
    Improved summarization with better repetition control
    Returns: (summary, status)
    """
    if not text or not isinstance(text, str):
        return "", "Invalid input text"
    
    if not ML_AVAILABLE:
        return "", "Model not available"

    try:
        # Preprocessing
        text = clean_text(text)
        if not text:
            return "", "Empty text after cleaning"
        
        # Translation if needed
        if source_lang != 'en':
            translated = translate_text(text, source_lang, 'en')
            text = translated if translated else text

        # Dynamic length calculation
        word_count = len(text.split())
        if word_count >= 1500:
            min_len, max_len = 350, 400
        elif word_count >= 900:
            min_len, max_len = 250, 300
        elif word_count >= 500:
            min_len, max_len = 200, 250
        elif word_count >= 200:
            min_len, max_len = 60, 120
        else:
            min_len, max_len = 30, 60

        # Chunking and summarization
        chunks = chunk_text(text)
        summaries = []
        
        for chunk in chunks:
            try:
                # First pass with strict repetition controls
                summary = summarizer(
                    chunk,
                    max_length=max_len,
                    min_length=min_len,
                    do_sample=False,
                    truncation=True,
                    no_repeat_ngram_size=4,  # Increased from 3
                    encoder_no_repeat_ngram_size=3  # Increased from 2
                )[0]['summary_text']
                
                # Second pass refinement
                refined = summarizer(
                    summary,
                    max_length=max_len,
                    min_length=max(min_len, len(summary.split())//2),
                    do_sample=True,
                    temperature=0.7,
                    top_p=0.9,
                    truncation=True
                )[0]['summary_text']
                
                summaries.append(postprocess_summary(refined))
            except Exception as e:
                logger.warning(f"Chunk error: {str(e)}")
                continue

        # Combine results
        if len(summaries) > 1:
            combined = ' '.join(summaries)
            final = summarizer(
                combined,
                max_length=max_len,
                min_length=min_len,
                do_sample=True,
                temperature=0.7,
                top_p=0.9,
                truncation=True
            )[0]['summary_text']
            summary = postprocess_summary(final)
        elif summaries:
            summary = summaries[0]
        else:
            return "", "No summary generated"

        # Final quality check
        if len(summary.split()) < min_len * 0.7:
            final = summarizer(
                text if len(chunks) == 1 else combined,
                max_length=max_len,
                min_length=int(min_len * 0.8),
                do_sample=True,
                temperature=0.8,
                top_p=0.95,
                truncation=True
            )[0]['summary_text']
            summary = postprocess_summary(final)

        # Translation back if needed
        if target_lang != 'en':
            translated = translate_text(summary, 'en', target_lang)
            summary = translated if translated else summary

        return summary, "Success"

    except Exception as e:
        logger.error(f"Summarization failed: {str(e)}")
        return "", f"Error: {str(e)}"

def get_pointwise_summary(text: str, source_lang: str = 'en', target_lang: str = 'en') -> Tuple[str, str]:
    """Generate an attractive, non-repetitive bullet-point summary with proper formatting."""
    try:
        # First get a high-quality regular summary
        regular_summary, status = summarize_text(text, source_lang, 'en')
        if not regular_summary or not status.startswith("Success"):
            return regular_summary if regular_summary else status, status

        # Enhanced sentence processing
        regular_summary = clean_text(regular_summary)
        sentences = [s.strip() for s in re.split(r'(?<!\w\.\w.)(?<![A-Z][a-z]\.)(?<=\.|\?|\!)\s', regular_summary) if s.strip()]

        # Create high-quality bullet points with no repetition
        bullet_points = OrderedDict()
        for i, sentence in enumerate(sentences[:12]):  # Limit to 12 key points max
            if not sentence:
                continue
                
            # More sophisticated duplicate detection
            normalized = re.sub(r'\b(\w+)(?:\s+\1\b)+', r'\1', sentence.lower())
            normalized = re.sub(r'[^\w\s]', '', normalized).strip()
            if len(normalized.split()) < 4 or normalized in bullet_points:
                continue
                
            # Ensure proper formatting
            sentence = sentence[0].upper() + sentence[1:]
            if not sentence.endswith(('.', '!', '?')):
                sentence += '.'
                
            bullet_points[normalized] = sentence

        # Format with appropriate bullet symbols and spacing
        bullet_symbols = ['•', '★', '✓', '→', '●', '■', '◆', '▼', '▶', '⦿', '○', '◇']
        formatted_points = []
        for i, (norm, sentence) in enumerate(bullet_points.items()):
            symbol = bullet_symbols[i % len(bullet_symbols)]
            formatted_points.append(f"{symbol} {sentence}\n")

        pointwise_summary = "\n".join(formatted_points).strip()

        # Translate if needed
        if target_lang != 'en':
            translated_summary = translate_text(pointwise_summary, 'en', target_lang)
            pointwise_summary = translated_summary if translated_summary else pointwise_summary

        return pointwise_summary, "Successfully generated pointwise summary"

    except Exception as e:
        logger.error(f"Error in pointwise summarization: {str(e)}")
        return "", f"Error generating pointwise summary: {str(e)}"