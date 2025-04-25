import logging
from langdetect import detect as langdetect_detect

logger = logging.getLogger(__name__)

# Define supported languages
SUPPORTED_LANGUAGES = {
    'en': {'name': 'English', 'flag': '🇬🇧'},
    'es': {'name': 'Spanish', 'flag': '🇪🇸'},
    'fr': {'name': 'French', 'flag': '🇫🇷'},
    'de': {'name': 'German', 'flag': '🇩🇪'},
    'it': {'name': 'Italian', 'flag': '🇮🇹'},
    'pt': {'name': 'Portuguese', 'flag': '🇵🇹'},
    'ru': {'name': 'Russian', 'flag': '🇷🇺'},
    'ja': {'name': 'Japanese', 'flag': '🇯🇵'},
    'zh': {'name': 'Chinese', 'flag': '🇨🇳'},
    'ar': {'name': 'Arabic', 'flag': '🇸🇦'},
    'hi': {'name': 'Hindi', 'flag': '🇮🇳'},
    'ko': {'name': 'Korean', 'flag': '🇰🇷'},
    'tr': {'name': 'Turkish', 'flag': '🇹🇷'},
    'nl': {'name': 'Dutch', 'flag': '🇳🇱'},
    'sv': {'name': 'Swedish', 'flag': '🇸🇪'},
    'fi': {'name': 'Finnish', 'flag': '🇫🇮'},
    'da': {'name': 'Danish', 'flag': '🇩🇰'},
    'pl': {'name': 'Polish', 'flag': '🇵🇱'},
}

try:
    from deep_translator import GoogleTranslator
    TRANSLATION_AVAILABLE = True
except ImportError:
    TRANSLATION_AVAILABLE = False
    logger.warning("Translation libraries not available. Using mock implementation.")
    
    # Mock implementation for development
    class MockGoogleTranslator:
        def __init__(self, source, target):
            self.source = source
            self.target = target

        def translate(self, text):
            return f"[Translated from {self.source} to {self.target}] {text[:100]}..."

    GoogleTranslator = MockGoogleTranslator

def detect_language(text):
    """
    Detect the language of a text
    
    Args:
        text: Text to detect language from
        
    Returns:
        str: Two-letter language code (ISO 639-1)
    """
    try:
        if not text or len(text.strip()) < 10:
            return 'en'  # Default to English for very short texts
            
        detected = langdetect_detect(text)
        
        # Map language codes to our supported list
        if detected not in SUPPORTED_LANGUAGES:
            logger.warning(f"Detected unsupported language '{detected}', defaulting to English")
            return 'en'
            
        return detected
    except Exception as e:
        logger.error(f"Error detecting language: {str(e)}")
        return 'en'  # Default to English on error

def translate_text(text, source_lang, target_lang):
    """
    Translate text from source language to target language
    
    Args:
        text: Text to translate
        source_lang: Source language code (ISO 639-1)
        target_lang: Target language code (ISO 639-1)
        
    Returns:
        str: Translated text
    """
    # If languages are the same, no translation needed
    if source_lang == target_lang:
        return text
    
    try:
        # Handle 'auto' detection
        if source_lang == 'auto':
            source_lang = detect_language(text)
        
        # Make sure source and target are supported
        if source_lang not in SUPPORTED_LANGUAGES:
            source_lang = 'en'
        if target_lang not in SUPPORTED_LANGUAGES:
            target_lang = 'en'
        
        # Split long text into manageable chunks (Google Translate has a limit)
        max_chunk_size = 4500  # Slightly below the 5000 character limit
        if len(text) <= max_chunk_size:
            translator = GoogleTranslator(source=source_lang, target=target_lang)
            return translator.translate(text)
        else:
            # Split by sentences and translate in chunks
            chunks = []
            current_chunk = ""
            
            # Simple sentence splitting (not perfect but good enough)
            sentences = text.replace('!', '.').replace('?', '.').split('.')
            
            for sentence in sentences:
                if not sentence.strip():
                    continue
                    
                # Add period back
                sentence = sentence.strip() + '.'
                
                if len(current_chunk) + len(sentence) + 1 <= max_chunk_size:
                    current_chunk += sentence + ' '
                else:
                    if current_chunk:
                        chunks.append(current_chunk.strip())
                    current_chunk = sentence + ' '
            
            if current_chunk:
                chunks.append(current_chunk.strip())
            
            # Translate each chunk
            translator = GoogleTranslator(source=source_lang, target=target_lang)
            translated_chunks = [translator.translate(chunk) for chunk in chunks]
            
            return ' '.join(translated_chunks)
    
    except Exception as e:
        logger.error(f"Error translating text: {str(e)}")
        return f"[Translation Error: {str(e)}] {text[:100]}..."
