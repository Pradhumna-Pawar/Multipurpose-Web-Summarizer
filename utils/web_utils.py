import logging
import requests
from urllib.parse import urlparse
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

def is_valid_url(url):
    """Check if a URL is valid"""
    try:
        result = urlparse(url)
        return all([result.scheme, result.netloc])
    except:
        return False

def extract_article_content(url):
    """
    Extract the main content and title from a web article URL
    
    Args:
        url: The URL of the article to extract
        
    Returns:
        tuple: (article_content, article_title)
    """
    if not is_valid_url(url):
        raise ValueError("Invalid URL provided")
    
    try:
        # Set a user agent to avoid being blocked
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        
        # Make a request to get the web page
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()  # Raise an exception for 4XX/5XX responses
        
        # Parse the HTML content
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Extract the title
        title = soup.title.string if soup.title else 'Web Article'
        
        # Try to extract the main content
        # First, look for article tags
        article_tags = soup.find_all('article')
        if article_tags:
            article_content = " ".join([tag.get_text(separator=' ', strip=True) for tag in article_tags])
        else:
            # Look for main tag
            main_tag = soup.find('main')
            if main_tag:
                article_content = main_tag.get_text(separator=' ', strip=True)
            else:
                # Look for div with common article content classes
                content_divs = soup.find_all('div', class_=lambda c: c and any(x in c.lower() for x in ['content', 'article', 'entry', 'post', 'text', 'body']))
                if content_divs:
                    article_content = " ".join([div.get_text(separator=' ', strip=True) for div in content_divs])
                else:
                    # Fallback to extracting p tags
                    p_tags = soup.find_all('p')
                    article_content = " ".join([p.get_text(strip=True) for p in p_tags])
        
        # Clean up the content
        article_content = article_content.strip()
        
        if not article_content:
            logger.warning(f"Could not extract meaningful content from {url}")
            article_content = "No meaningful content could be extracted from this URL."
        
        return article_content, title
        
    except Exception as e:
        logger.error(f"Error extracting content from {url}: {str(e)}")
        raise Exception(f"Failed to extract content from URL: {str(e)}")

def get_website_text_content(url):
    """
    Use trafilatura library if available for better content extraction
    """
    try:
        import trafilatura
        downloaded = trafilatura.fetch_url(url)
        text = trafilatura.extract(downloaded)
        if text:
            return text
        # Fall back to regular extraction if trafilatura fails
        content, _ = extract_article_content(url)
        return content
    except ImportError:
        # If trafilatura is not available, use regular extraction
        content, _ = extract_article_content(url)
        return content
