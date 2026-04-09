import re
import logging
import requests
from langdetect import detect as langdetect_detect
from langdetect.lang_detect_exception import LangDetectException
from utils.mindmap_utils import generate_mindmap_data

logger = logging.getLogger(__name__)

# Define supported languages
SUPPORTED_LANGUAGES = {
    'af': {'name': 'Afrikaans', 'flag': '🇿🇦'},
    'sq': {'name': 'Albanian', 'flag': '🇦🇱'},
    'am': {'name': 'Amharic', 'flag': '🇪🇹'},
    'ar': {'name': 'Arabic', 'flag': '🇸🇦'},
    'hy': {'name': 'Armenian', 'flag': '🇦🇲'},
    'az': {'name': 'Azerbaijani', 'flag': '🇦🇿'},
    'eu': {'name': 'Basque', 'flag': '🇪🇸'},
    'be': {'name': 'Belarusian', 'flag': '🇧🇾'},
    'bn': {'name': 'Bengali', 'flag': '🇧🇩'},
    'bs': {'name': 'Bosnian', 'flag': '🇧🇦'},
    'bg': {'name': 'Bulgarian', 'flag': '🇧🇬'},
    'ca': {'name': 'Catalan', 'flag': '🇪🇸'},
    'ceb': {'name': 'Cebuano', 'flag': '🇵🇭'},
    'ny': {'name': 'Chichewa', 'flag': '🇲🇼'},
    'zh': {'name': 'Chinese', 'flag': '🇨🇳'},
    'co': {'name': 'Corsican', 'flag': '🇫🇷'},
    'hr': {'name': 'Croatian', 'flag': '🇭🇷'},
    'cs': {'name': 'Czech', 'flag': '🇨🇿'},
    'da': {'name': 'Danish', 'flag': '🇩🇰'},
    'nl': {'name': 'Dutch', 'flag': '🇳🇱'},
    'en': {'name': 'English', 'flag': '🇬🇧'},
    'eo': {'name': 'Esperanto', 'flag': '🌐'},
    'et': {'name': 'Estonian', 'flag': '🇪🇪'},
    'tl': {'name': 'Filipino', 'flag': '🇵🇭'},
    'fi': {'name': 'Finnish', 'flag': '🇫🇮'},
    'fr': {'name': 'French', 'flag': '🇫🇷'},
    'fy': {'name': 'Frisian', 'flag': '🇳🇱'},
    'gl': {'name': 'Galician', 'flag': '🇪🇸'},
    'ka': {'name': 'Georgian', 'flag': '🇬🇪'},
    'de': {'name': 'German', 'flag': '🇩🇪'},
    'el': {'name': 'Greek', 'flag': '🇬🇷'},
    'gu': {'name': 'Gujarati', 'flag': '🇮🇳'},
    'ht': {'name': 'Haitian Creole', 'flag': '🇭🇹'},
    'ha': {'name': 'Hausa', 'flag': '🇳🇬'},
    'haw': {'name': 'Hawaiian', 'flag': '🇺🇸'},
    'iw': {'name': 'Hebrew', 'flag': '🇮🇱'},
    'hi': {'name': 'Hindi', 'flag': '🇮🇳'},
    'hmn': {'name': 'Hmong', 'flag': '🌐'},
    'hu': {'name': 'Hungarian', 'flag': '🇭🇺'},
    'is': {'name': 'Icelandic', 'flag': '🇮🇸'},
    'ig': {'name': 'Igbo', 'flag': '🇳🇬'},
    'id': {'name': 'Indonesian', 'flag': '🇮🇩'},
    'ga': {'name': 'Irish', 'flag': '🇮🇪'},
    'it': {'name': 'Italian', 'flag': '🇮🇹'},
    'ja': {'name': 'Japanese', 'flag': '🇯🇵'},
    'jw': {'name': 'Javanese', 'flag': '🇮🇩'},
    'kn': {'name': 'Kannada', 'flag': '🇮🇳'},
    'kk': {'name': 'Kazakh', 'flag': '🇰🇿'},
    'km': {'name': 'Khmer', 'flag': '🇰🇭'},
    'ko': {'name': 'Korean', 'flag': '🇰🇷'},
    'ku': {'name': 'Kurdish (Kurmanji)', 'flag': '🇮🇶'},
    'ky': {'name': 'Kyrgyz', 'flag': '🇰🇬'},
    'lo': {'name': 'Lao', 'flag': '🇱🇦'},
    'la': {'name': 'Latin', 'flag': '🌐'},
    'lv': {'name': 'Latvian', 'flag': '🇱🇻'},
    'lt': {'name': 'Lithuanian', 'flag': '🇱🇹'},
    'lb': {'name': 'Luxembourgish', 'flag': '🇱🇺'},
    'mk': {'name': 'Macedonian', 'flag': '🇲🇰'},
    'mg': {'name': 'Malagasy', 'flag': '🇲🇬'},
    'ms': {'name': 'Malay', 'flag': '🇲🇾'},
    'ml': {'name': 'Malayalam', 'flag': '🇮🇳'},
    'mt': {'name': 'Maltese', 'flag': '🇲🇹'},
    'mi': {'name': 'Maori', 'flag': '🇳🇿'},
    'mr': {'name': 'Marathi', 'flag': '🇮🇳'},
    'mn': {'name': 'Mongolian', 'flag': '🇲🇳'},
    'my': {'name': 'Myanmar (Burmese)', 'flag': '🇲🇲'},
    'ne': {'name': 'Nepali', 'flag': '🇳🇵'},
    'no': {'name': 'Norwegian', 'flag': '🇳🇴'},
    'ps': {'name': 'Pashto', 'flag': '🇦🇫'},
    'fa': {'name': 'Persian', 'flag': '🇮🇷'},
    'pl': {'name': 'Polish', 'flag': '🇵🇱'},
    'pt': {'name': 'Portuguese', 'flag': '🇵🇹'},
    'pa': {'name': 'Punjabi', 'flag': '🇮🇳'},
    'ro': {'name': 'Romanian', 'flag': '🇷🇴'},
    'ru': {'name': 'Russian', 'flag': '🇷🇺'},
    'sm': {'name': 'Samoan', 'flag': '🇼🇸'},
    'gd': {'name': 'Scots Gaelic', 'flag': '🏴'},
    'sr': {'name': 'Serbian', 'flag': '🇷🇸'},
    'st': {'name': 'Sesotho', 'flag': '🇱🇸'},
    'sn': {'name': 'Shona', 'flag': '🇿🇼'},
    'sd': {'name': 'Sindhi', 'flag': '🇵🇰'},
    'si': {'name': 'Sinhala', 'flag': '🇱🇰'},
    'sk': {'name': 'Slovak', 'flag': '🇸🇰'},
    'sl': {'name': 'Slovenian', 'flag': '🇸🇮'},
    'so': {'name': 'Somali', 'flag': '🇸🇴'},
    'es': {'name': 'Spanish', 'flag': '🇪🇸'},
    'su': {'name': 'Sundanese', 'flag': '🇮🇩'},
    'sw': {'name': 'Swahili', 'flag': '🇰🇪'},
    'sv': {'name': 'Swedish', 'flag': '🇸🇪'},
    'tg': {'name': 'Tajik', 'flag': '🇹🇯'},
    'ta': {'name': 'Tamil', 'flag': '🇮🇳'},
    'te': {'name': 'Telugu', 'flag': '🇮🇳'},
    'th': {'name': 'Thai', 'flag': '🇹🇭'},
    'tr': {'name': 'Turkish', 'flag': '🇹🇷'},
    'uk': {'name': 'Ukrainian', 'flag': '🇺🇦'},
    'ur': {'name': 'Urdu', 'flag': '🇵🇰'},
    'uz': {'name': 'Uzbek', 'flag': '🇺🇿'},
    'vi': {'name': 'Vietnamese', 'flag': '🇻🇳'},
    'cy': {'name': 'Welsh', 'flag': '🏴'},
    'xh': {'name': 'Xhosa', 'flag': '🇿🇦'},
    'yi': {'name': 'Yiddish', 'flag': '🇮🇱'},
    'yo': {'name': 'Yoruba', 'flag': '🇳🇬'},
    'zu': {'name': 'Zulu', 'flag': '🇿🇦'},
}

try:
    from deep_translator import GoogleTranslator

    TRANSLATION_AVAILABLE = True
except ImportError:
    TRANSLATION_AVAILABLE = False
    logger.warning("Translation libraries not available. Using improved mock implementation.")


    # Improved mock implementation that won't generate garbage numbers
    class MockGoogleTranslator:
        def __init__(self, source, target):
            self.source = source
            self.target = target
            self.counter = 0

        def translate(self, text):
            if not text or not isinstance(text, str):
                return text

            self.counter += 1
            # Return a meaningful mock translation without garbage numbers
            return f"[Mock Translation {self.counter}] {text[:500]}"  # Limit to 500 chars to prevent long outputs


    GoogleTranslator = MockGoogleTranslator


def detect_language(text):
    """Detect the language of a text"""
    try:
        if not text or len(text.strip()) < 10:
            return 'en'  # Default to English for very short texts

        detected = langdetect_detect(text)

        # Map language codes to our supported list
        if detected not in SUPPORTED_LANGUAGES:
            logger.warning(f"Detected unsupported language '{detected}', defaulting to English")
            return 'en'

        return detected
    except LangDetectException:
        return 'en'
    except Exception as e:
        logger.error(f"Error detecting language: {str(e)}")
        return 'en'


def translate_text(text, source_lang, target_lang, max_retries=2):
    """
    Translate text from source language to target language using Google Translate public API
    """
    # Validate input text
    if not text or not isinstance(text, str):
        return text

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

    def google_translate_api(text, source, target):
        url = 'https://translate.googleapis.com/translate_a/single'
        params = {
            'client': 'gtx',
            'sl': source,
            'tl': target,
            'dt': 't',
            'q': text
        }
        try:
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            result = response.json()
            # Extract translated text
            return ''.join([item[0] for item in result[0] if item[0]])
        except Exception as e:
            logger.error(f"Google Translate API error: {str(e)}")
            return text

    def attempt_translation(retry_count=0):
        try:
            # Split long text into chunks (Google Translate has a limit)
            max_chunk_size = 5000  # Google Translate limit is 5000 characters

            if len(text) <= max_chunk_size:
                return google_translate_api(text, source_lang, target_lang)
            else:
                # Split into sentences first for better quality
                sentences = re.split(r'(?<=[.!?])\s+', text)

                # Group sentences into chunks
                chunks = []
                current_chunk = ""

                for sentence in sentences:
                    if len(current_chunk) + len(sentence) + 1 <= max_chunk_size:
                        current_chunk += sentence + " "
                    else:
                        if current_chunk:
                            chunks.append(current_chunk.strip())
                        current_chunk = sentence + " "

                if current_chunk:
                    chunks.append(current_chunk.strip())

                # Translate each chunk
                translated_chunks = []

                for chunk in chunks:
                    translated = google_translate_api(chunk, source_lang, target_lang)
                    translated_chunks.append(translated)

                return " ".join(translated_chunks)

        except Exception as e:
            if retry_count < max_retries:
                import time
                time.sleep(1)
                logger.warning(f"Translation failed, retrying ({retry_count + 1}/{max_retries}): {str(e)}")
                return attempt_translation(retry_count + 1)
            raise

    try:
        return attempt_translation()
    except Exception as e:
        logger.error(f"Translation failed after {max_retries} retries: {str(e)}")
        return text  # Return original text if translation fails completely