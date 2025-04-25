import logging
from PyPDF2 import PdfReader
from werkzeug.datastructures import FileStorage

logger = logging.getLogger(__name__)

def extract_text_from_pdf(pdf_file):
    """
    Extract text from a PDF file
    
    Args:
        pdf_file: A FileStorage object containing a PDF file
        
    Returns:
        str: Extracted text content
    """
    try:
        if isinstance(pdf_file, FileStorage):
            # Create PdfReader object from the uploaded file
            pdf_reader = PdfReader(pdf_file)
        else:
            # If it's already a file-like object, use directly
            pdf_reader = PdfReader(pdf_file)
        
        # Extract text from all pages
        text_content = ""
        for page_num in range(len(pdf_reader.pages)):
            page = pdf_reader.pages[page_num]
            text_content += page.extract_text() + "\n"
        
        # Clean up text
        text_content = text_content.strip()
        
        if not text_content:
            logger.warning("PDF appears to be empty or contains only images")
            return "The PDF appears to be empty or contains only images/scanned content that cannot be extracted as text."
        
        return text_content
    
    except Exception as e:
        logger.error(f"Error extracting text from PDF: {str(e)}")
        raise Exception(f"Failed to extract text from PDF: {str(e)}")
