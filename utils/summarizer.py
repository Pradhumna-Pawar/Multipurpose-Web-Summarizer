import re
import logging
from app import ML_AVAILABLE
from utils.language_utils import translate_text

logger = logging.getLogger(__name__)

# Import the summarization model if available
if ML_AVAILABLE:
    from transformers import PegasusTokenizer, PegasusForConditionalGeneration
    
    # Initialize the model
    MODEL_NAME = "google/pegasus-xsum"
    try:
        tokenizer = PegasusTokenizer.from_pretrained(MODEL_NAME)
        model = PegasusForConditionalGeneration.from_pretrained(MODEL_NAME)
        logger.info(f"Successfully loaded {MODEL_NAME} model")
    except Exception as e:
        logger.error(f"Error loading the model: {str(e)}")
        ML_AVAILABLE = False
else:
    # Advanced mock implementation for summarization
    class MockPegasusTokenizer:
        @staticmethod
        def from_pretrained(model_name):
            return MockPegasusTokenizer()

        def __call__(self, text_list, **kwargs):
            self._current_text = text_list[0] if isinstance(text_list, list) else text_list

            class MockInputs:
                def __init__(self):
                    self.input_ids = [list(range(10))]

            return MockInputs()

        def decode(self, token_ids, skip_special_tokens=True, **kwargs):
            """
            Intelligent mock summarization that extracts key sentences based on
            importance scores calculated from sentence position, length, and keyword presence.
            """
            from collections import Counter
            import string
            
            text = getattr(self, '_current_text', '')
            if not text or len(text) < 50:
                return "Not enough text available for summarization."
                
            # Clean text and split into sentences
            text = text.replace('\n', ' ').strip()
            sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if s.strip()]
            
            if not sentences:
                return "No sentences found for summarization."
                
            # If we only have a few sentences, use them all
            if len(sentences) <= 3:
                return ' '.join(sentences)
                
            # Extract keywords by finding most common words (excluding stopwords)
            # Simple stopwords list - in real application, use a proper library
            stopwords = set(['the', 'and', 'a', 'in', 'to', 'is', 'that', 'it', 'of', 'for', 
                           'with', 'as', 'was', 'be', 'on', 'at', 'this', 'by', 'are', 'or',
                           'an', 'but', 'not', 'from', 'have', 'has', 'had', 'will', 'would',
                           'could', 'should', 'can', 'may', 'might', 'must', 'i', 'you', 'he',
                           'she', 'they', 'we', 'their', 'our', 'your', 'my', 'his', 'her'])
            
            # Clean and tokenize the text for keyword extraction
            word_tokens = []
            for sentence in sentences:
                # Remove punctuation and convert to lowercase
                cleaned = sentence.lower().translate(str.maketrans('', '', string.punctuation))
                for word in cleaned.split():
                    if word not in stopwords and len(word) > 2:
                        word_tokens.append(word)
            
            # Find most common words as keywords
            keyword_counts = Counter(word_tokens)
            keywords = set([word for word, count in keyword_counts.most_common(10)])
            
            # Score each sentence
            sentence_scores = []
            for i, sentence in enumerate(sentences):
                score = 0
                
                # Position score - first and last sentences often contain key information
                if i == 0 or i == len(sentences) - 1:
                    score += 3
                elif i <= 2 or i >= len(sentences) - 3:
                    score += 2
                
                # Length score - avoid very short sentences
                word_count = len(sentence.split())
                if 5 <= word_count <= 25:
                    score += 2
                elif word_count > 25:
                    score += 1
                
                # Keyword score - sentences with keywords are more important
                sentence_lower = sentence.lower()
                for keyword in keywords:
                    if keyword in sentence_lower:
                        score += 1
                
                sentence_scores.append((score, i, sentence))
            
            # Select top scoring sentences (up to 5) and sort by original position
            top_sentences = sorted(sorted(sentence_scores, reverse=True)[:5], key=lambda x: x[1])
            summary = ' '.join([s[2] for s in top_sentences])
            
            return summary

    class MockPegasusModel:
        @staticmethod
        def from_pretrained(model_name):
            return MockPegasusModel()

        def generate(self, input_ids, **kwargs):
            return [[1, 2, 3, 4, 5]]

        def __call__(self, text_list, **kwargs):
            return self.generate(None)

    tokenizer = MockPegasusTokenizer()
    model = MockPegasusModel()

def chunk_text(text, max_length=1024):
    """Split text into chunks that can be processed by the model."""
    words = text.split()
    chunks = []
    current_chunk = []
    current_length = 0
    
    for word in words:
        if current_length + len(word) + 1 <= max_length:
            current_chunk.append(word)
            current_length += len(word) + 1  # +1 for the space
        else:
            if current_chunk:
                chunks.append(' '.join(current_chunk))
            current_chunk = [word]
            current_length = len(word)
    
    if current_chunk:
        chunks.append(' '.join(current_chunk))
    
    return chunks

def summarize_text(text, source_lang='en', target_lang='en'):
    """
    Summarize the given text using the Pegasus model.
    If the text is not in English, translate it first, then translate the summary back.
    """
    if not text:
        return "No text provided for summarization."
    
    try:
        # Check if translation is needed before summarization
        needs_translation = source_lang != 'en'
        if needs_translation:
            text_to_summarize = translate_text(text, source_lang, 'en')
        else:
            text_to_summarize = text
        
        # Chunk the text if needed
        chunks = chunk_text(text_to_summarize)
        summaries = []
        
        for chunk in chunks:
            inputs = tokenizer([chunk], max_length=1024, return_tensors="pt", truncation=True)
            summary_ids = model.generate(
                inputs.input_ids,
                max_length=150,
                min_length=30,
                length_penalty=2.0,
                num_beams=4,
                early_stopping=True
            )
            summary = tokenizer.decode(summary_ids[0], skip_special_tokens=True)
            summaries.append(summary)
        
        final_summary = " ".join(summaries)
        
        # Translate the summary to the target language if needed
        if target_lang != 'en':
            final_summary = translate_text(final_summary, 'en', target_lang)
        
        return final_summary
    
    except Exception as e:
        logger.error(f"Error in summarization: {str(e)}")
        return f"Error generating summary: {str(e)}"

def get_pointwise_summary(text, source_lang='en', target_lang='en'):
    """
    Generate a bullet-point summary of the text.
    """
    try:
        # First get a regular summary
        regular_summary = summarize_text(text, source_lang, 'en')  # Always summarize to English first
        
        # Split into sentences
        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', regular_summary) if s.strip()]
        
        # Create bullet points
        bullet_points = []
        for sentence in sentences:
            if sentence:
                bullet_points.append(f"• {sentence}")
        
        pointwise_summary = "\n".join(bullet_points)
        
        # Translate if needed
        if target_lang != 'en':
            pointwise_summary = translate_text(pointwise_summary, 'en', target_lang)
        
        return pointwise_summary
    
    except Exception as e:
        logger.error(f"Error in pointwise summarization: {str(e)}")
        return f"Error generating pointwise summary: {str(e)}"
