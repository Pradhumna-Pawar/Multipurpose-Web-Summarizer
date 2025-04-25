import re
import logging
from urllib.parse import urlparse, parse_qs

logger = logging.getLogger(__name__)

try:
    from youtube_transcript_api import YouTubeTranscriptApi
    YOUTUBE_API_AVAILABLE = True
except ImportError:
    YOUTUBE_API_AVAILABLE = False
    logger.warning("YouTube Transcript API not available, using mock implementation.")
    
    # Mock implementation for development
    class MockTranscriptAPI:
        @staticmethod
        def list_transcripts(video_id):
            # Simulate some videos not having transcripts
            if video_id and video_id.endswith('0'):
                raise Exception("No transcripts found for this video")
            return MockTranscriptList()

        @staticmethod
        def get_transcript(video_id, languages=None):
            # Simulate some videos not having transcripts
            if video_id and video_id.endswith('0'):
                raise Exception("No transcripts found for this video")
                
            if not languages:
                return [{'text': 'Mock transcript text for testing purposes.', 'start': 0, 'duration': 10}]
            
            # Try to match requested languages
            if 'en' in languages:
                return [{'text': 'Mock English transcript text for testing purposes. This is a longer transcript with multiple sentences to better simulate real content. The mock transcript contains enough text to generate a meaningful summary.', 'start': 0, 'duration': 10}]
            elif 'es' in languages:
                return [{'text': 'Texto de transcripción simulado en español para pruebas. Este es un texto más largo con varias frases para simular mejor el contenido real. La transcripción simulada contiene suficiente texto para generar un resumen significativo.', 'start': 0, 'duration': 10}]
            elif 'fr' in languages:
                return [{'text': 'Texte de transcription simulé en français à des fins de test. Ceci est un texte plus long avec plusieurs phrases pour mieux simuler le contenu réel. La transcription simulée contient suffisamment de texte pour générer un résumé significatif.', 'start': 0, 'duration': 10}]
            else:
                # For any other language, return a mock transcript
                return [{'text': f'Mock transcript text in {languages[0]} for testing purposes. This is a longer transcript with multiple sentences to better simulate real content. The mock transcript contains enough text to generate a meaningful summary.', 'start': 0, 'duration': 10}]

    class MockTranscriptList:
        def __init__(self):
            self.transcripts = [
                MockTranscript('en', 'English', False),
                MockTranscript('es', 'Spanish', True),
                MockTranscript('fr', 'French', True)
            ]
        
        def __iter__(self):
            return iter(self.transcripts)
            
        def find_transcript(self, language_codes):
            for transcript in self.transcripts:
                if transcript.language_code in language_codes:
                    return transcript
            return self.transcripts[0]  # Default to English

        def find_generated_transcript(self, language_codes):
            for transcript in self.transcripts:
                if transcript.language_code in language_codes and transcript.is_generated:
                    return transcript
            return self.transcripts[0]  # Default to English

    class MockTranscript:
        def __init__(self, language_code='en', language='English', is_generated=False):
            self.language_code = language_code
            self.language = language
            self.is_generated = is_generated
            self.is_translatable = True
            
        def fetch(self):
            # Simulate longer, more realistic transcripts
            if self.language_code == 'en':
                text = f'Mock transcript text in {self.language}. This is a longer transcript with multiple sentences to better simulate real content. The mock transcript contains enough text to generate a meaningful summary.'
            elif self.language_code == 'es':
                text = f'Texto de transcripción simulado en {self.language}. Este es un texto más largo con varias frases para simular mejor el contenido real. La transcripción simulada contiene suficiente texto para generar un resumen significativo.'
            elif self.language_code == 'fr':
                text = f'Texte de transcription simulé en {self.language}. Ceci est un texte plus long avec plusieurs phrases pour mieux simuler le contenu réel. La transcription simulée contient suffisamment de texte pour générer un résumé significatif.'
            else:
                text = f'Mock transcript text in {self.language}. This is a longer transcript with multiple sentences to better simulate real content. The mock transcript contains enough text to generate a meaningful summary.'
                
            return [{'text': text, 'start': 0, 'duration': 10}]

        def translate(self, language):
            from utils.language_utils import SUPPORTED_LANGUAGES
            # Simulate translation failures for some languages
            if language not in SUPPORTED_LANGUAGES:
                raise Exception(f"Translation to {language} is not supported")
                
            return MockTranscript(language, SUPPORTED_LANGUAGES.get(language, {}).get('name', 'Unknown'), True)

    YouTubeTranscriptApi = MockTranscriptAPI

import requests

def extract_video_id(url):
    """
    Extract YouTube video ID from a URL
    """
    if not url:
        return None
    
    # Handle youtu.be format
    if 'youtu.be' in url:
        parsed_url = urlparse(url)
        return parsed_url.path.lstrip('/')
    
    # Handle youtube.com format
    parsed_url = urlparse(url)
    if 'youtube.com' in parsed_url.netloc:
        if 'watch' in parsed_url.path:
            query = parse_qs(parsed_url.query)
            return query.get('v', [None])[0]
        elif 'embed' in parsed_url.path:
            return parsed_url.path.split('/')[-1]
    
    # Try to extract directly if it's just the ID
    if re.match(r'^[a-zA-Z0-9_-]{11}$', url):
        return url
    
    return None

def get_video_title(video_id):
    """
    Get the title of a YouTube video by ID
    """
    try:
        # Make a request to get the video title (oEmbed API)
        url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
        response = requests.get(url)
        if response.status_code == 200:
            return response.json().get('title', f'YouTube Video {video_id}')
        else:
            return f'YouTube Video {video_id}'
    except Exception as e:
        logger.error(f"Error getting video title: {str(e)}")
        return f'YouTube Video {video_id}'

def get_youtube_transcript(video_id, target_language='en'):
    """
    Get the transcript of a YouTube video with translation if needed
    """
    try:
        # Get list of available transcripts
        transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
        
        # Try to find a transcript in the target language
        try:
            transcript = transcript_list.find_transcript([target_language])
            transcript_data = transcript.fetch()
        except Exception as e:
            logger.warning(f"Couldn't find transcript in {target_language}: {str(e)}")
            # If not available, get any transcript and translate it
            try:
                # Try English first (most common)
                transcript = transcript_list.find_transcript(['en'])
                if target_language != 'en':
                    transcript = transcript.translate(target_language)
                transcript_data = transcript.fetch()
            except Exception as e:
                logger.warning(f"Couldn't find English transcript: {str(e)}")
                # Get any available transcript and translate it
                transcript = next(iter(transcript_list))
                if target_language != transcript.language_code:
                    transcript = transcript.translate(target_language)
                transcript_data = transcript.fetch()
        
        # Extract text from transcript data
        # Handle different formats of transcript data (list of dicts or FetchedTranscriptSnippet objects)
        if isinstance(transcript_data, list) and isinstance(transcript_data[0], dict):
            # Standard format: list of dictionaries with 'text' field
            transcript_text = ' '.join(item['text'] for item in transcript_data)
        else:
            # For FetchedTranscriptSnippet objects or other formats
            try:
                # Try to access text attribute directly
                texts = []
                for item in transcript_data:
                    if hasattr(item, 'text'):
                        texts.append(item.text)
                    elif isinstance(item, dict) and 'text' in item:
                        texts.append(item['text'])
                transcript_text = ' '.join(texts)
            except Exception as e:
                logger.error(f"Error processing transcript data: {str(e)}")
                # As a last resort, convert the whole transcript to string
                transcript_text = str(transcript_data)
        
        # Get video title
        video_title = get_video_title(video_id)
        
        return transcript_text, video_title
    
    except Exception as e:
        logger.error(f"Error getting YouTube transcript: {str(e)}")
        raise
