import logging
import tempfile
import os
from io import BytesIO

logger = logging.getLogger(__name__)

try:
    from gtts import gTTS
    TTS_AVAILABLE = True
except ImportError:
    TTS_AVAILABLE = False
    logger.warning("Text-to-speech libraries not available. Using mock implementation.")
    
    # Mock implementation for development
    class MockGTTS:
        def __init__(self, text, lang):
            self.text = text
            self.lang = lang

        def save(self, filename):
            with open(filename, 'wb') as f:
                f.write(b"Mock audio file")

        def write_to_fp(self, fp):
            fp.write(b"Mock audio data")

    gTTS = MockGTTS

def text_to_speech(text, language='en'):
    """
    Convert text to speech using gTTS, with improved multi-language support and error handling.
    
    Args:
        text: The text to convert to speech
        language: The language code (e.g., 'en', 'es', 'fr')
        
    Returns:
        bytes: Audio data as bytes
    """
    import re
    if not text or not text.strip():
        logger.error("No text provided for TTS.")
        return None

    if not TTS_AVAILABLE:
        logger.error("gTTS is not available. Cannot perform TTS.")
        return None

    # Clean up text for gTTS (remove unsupported characters)
    safe_text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]', '', text)

    # Map language code to gTTS supported code
    tts_lang = map_to_tts_language(language)

    try:
        # Handle empty text
        if not text:
            logger.warning("Empty text provided for text-to-speech conversion")
            text = "No text provided for conversion to speech."
        
        # Create a temporary file to save the audio
        with tempfile.NamedTemporaryFile(delete=False, suffix='.mp3') as temp_file:
            temp_filename = temp_file.name
        
        # Generate the audio file
        tts = gTTS(text=safe_text, lang=tts_lang, slow=False)
        tts.save(temp_filename)
        
        # Read the file data
        with open(temp_filename, 'rb') as f:
            audio_data = f.read()
        
        # Clean up the temporary file
        try:
            os.unlink(temp_filename)
        except Exception as e:
            logger.warning(f"Failed to delete temporary file {temp_filename}: {str(e)}")
        
        print(f"[TTS] Returning audio data of length: {len(audio_data) if audio_data else 'None'}")
        return audio_data
    
    except ValueError as ve:
        logger.error(f"gTTS ValueError: {str(ve)}")
        return None
    except Exception as e:
        logger.error(f"Error converting text to speech: {str(e)}")
        return None

def map_to_tts_language(language_code):
    """
    Map language codes to those supported by gTTS
    """
    # gTTS supports these languages
    tts_supported = {
        'af', 'ar', 'bn', 'bs', 'ca', 'cs', 'cy', 'da', 'de', 'el', 'en', 'eo', 
        'es', 'et', 'fi', 'fr', 'gu', 'hi', 'hr', 'hu', 'hy', 'id', 'is', 'it', 
        'ja', 'jw', 'km', 'kn', 'ko', 'la', 'lv', 'mk', 'ml', 'mr', 'my', 'ne', 
        'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'si', 'sk', 'sq', 'sr', 'su', 'sv', 
        'sw', 'ta', 'te', 'th', 'tl', 'tr', 'uk', 'ur', 'vi', 'zh-CN', 'zh-TW'
    }
    
    # Direct mapping
    if language_code in tts_supported:
        return language_code
    
    # Handle specific mappings
    if language_code == 'zh':
        return 'zh-CN'  # Map generic Chinese to Simplified Chinese
    

    language_mapping = {
        'pt-BR': 'pt',
        'pt-PT': 'pt',
        'zh-HK': 'zh-TW',  # Map Hong Kong to Traditional Chinese
        'zh-SG': 'zh-CN',  # Map Singapore to Simplified Chinese
    }
    
    return language_mapping.get(language_code, 'en')  # Default to English if not found

if __name__ == "__main__":
    test_text = "This is a test for text-to-speech functionality."
    try:
        audio_data = text_to_speech(test_text, language='en')
        print("Text-to-speech conversion successful. Audio data length:", len(audio_data) if audio_data else "None")
    except Exception as e:
        print("Text-to-speech conversion failed:", str(e))