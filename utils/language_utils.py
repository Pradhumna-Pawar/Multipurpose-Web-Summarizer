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

def translate_text(text, source_lang, target_lang, max_retries=2):
    """
    Translate text from source language to target language with retry logic
    
    Args:
        text: Text to translate
        source_lang: Source language code (ISO 639-1)
        target_lang: Target language code (ISO 639-1)
        max_retries: Maximum number of retries on failure
        
    Returns:
        str: Translated text
    """
    # If languages are the same, no translation needed
    if source_lang == target_lang:
        return text
    
    # If text is too long, shorten it to ensure translation works
    if len(text) > 10000:
        logger.warning("Text too long for reliable translation, truncating to 10000 characters")
        text = text[:10000] + "..."
    
    # Handle 'auto' detection
    if source_lang == 'auto':
        source_lang = detect_language(text)
    
    # Make sure source and target are supported
    if source_lang not in SUPPORTED_LANGUAGES:
        source_lang = 'en'
    if target_lang not in SUPPORTED_LANGUAGES:
        target_lang = 'en'
    
    # Define translation function for retry logic
    def attempt_translation(retry_count=0):
        try:
            # Split long text into manageable chunks (Google Translate has a limit)
            max_chunk_size = 1000  # Reduced chunk size for better reliability
            
            if len(text) <= max_chunk_size:
                # For shorter texts, direct translation
                translator = GoogleTranslator(source=source_lang, target=target_lang)
                result = translator.translate(text)
                # Verification - if result is empty or None, raise exception
                if not result:
                    raise ValueError("Received empty translation result")
                return result
            else:
                # For longer texts, chunk the text
                chunks = []
                current_chunk = ""
                
                # Better sentence splitting using regex
                import re
                sentences = re.split(r'(?<=[.!?])\s+', text)
                
                for sentence in sentences:
                    if not sentence.strip():
                        continue
                    
                    if len(current_chunk) + len(sentence) + 1 <= max_chunk_size:
                        current_chunk += sentence + ' '
                    else:
                        if current_chunk:
                            chunks.append(current_chunk.strip())
                        current_chunk = sentence + ' '
                
                if current_chunk:
                    chunks.append(current_chunk.strip())
                
                # Translate each chunk with individual error handling
                translated_chunks = []
                translator = GoogleTranslator(source=source_lang, target=target_lang)
                
                for chunk in chunks:
                    try:
                        translated = translator.translate(chunk)
                        if translated:
                            translated_chunks.append(translated)
                        else:
                            # If translation fails, add original chunk
                            translated_chunks.append(chunk)
                            logger.warning(f"Chunk translation failed, keeping original")
                    except Exception as chunk_err:
                        # If chunk translation fails, keep original
                        translated_chunks.append(chunk)
                        logger.warning(f"Chunk translation error: {str(chunk_err)}")
                
                return ' '.join(translated_chunks)
        
        except Exception as e:
            # If we have retries left, wait briefly and try again
            if retry_count < max_retries:
                import time
                time.sleep(1)  # Wait 1 second before retrying
                logger.warning(f"Translation failed, retrying ({retry_count+1}/{max_retries}): {str(e)}")
                return attempt_translation(retry_count + 1)
            else:
                # If all retries fail, raise the exception
                raise e
    
    try:
        return attempt_translation()
    except Exception as e:
        logger.error(f"Error translating text after {max_retries} retries: {str(e)}")
        # Return original text with error notice at the beginning
        return text
