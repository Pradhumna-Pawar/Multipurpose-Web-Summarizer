/**
 * Main JavaScript functionality for the Summarizer application
 * Handles UI interactions, AJAX requests, and application logic
 */

// Global variables
let currentSummary = null;
let isProcessing = false;

// DOM Elements to interact with
let youtubeForm;
let articleForm;
let pdfForm;
let summaryCard;
let summaryTitle;
let summaryContent;
let summaryActions;
let loadingSpinner;
let errorAlert;
let activeSummarizeBtn;

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    // Initialize UI components and add event listeners
    initializeForms();
    initializeTabSwitching();
    initializeSummaryActions();
    
    // Check if we need to show the welcome animation
    if (document.body.classList.contains('dashboard-page') || 
        document.body.classList.contains('index-page')) {
        setTimeout(() => {
            document.body.classList.add('loaded');
        }, 300);
    } else {
        document.body.classList.add('loaded');
    }
});

// Initialize form elements and add event listeners
function initializeForms() {
    // YouTube form
    youtubeForm = document.getElementById('youtube-form');
    if (youtubeForm) {
        youtubeForm.addEventListener('submit', handleYoutubeSubmit);
    }
    
    // Article form
    articleForm = document.getElementById('article-form');
    if (articleForm) {
        articleForm.addEventListener('submit', handleArticleSubmit);
    }
    
    // PDF form
    pdfForm = document.getElementById('pdf-form');
    if (pdfForm) {
        pdfForm.addEventListener('submit', handlePdfSubmit);
    }
    
    // Get summary elements
    summaryCard = document.getElementById('summary-card');
    summaryTitle = document.getElementById('summary-title');
    summaryContent = document.getElementById('summary-content');
    summaryActions = document.getElementById('summary-actions');
    loadingSpinner = document.getElementById('loading-spinner');
    errorAlert = document.getElementById('error-alert');
    
    // Initialize custom file input for PDF
    const pdfFileInput = document.getElementById('pdf_file');
    if (pdfFileInput) {
        pdfFileInput.addEventListener('change', updateFileLabel);
    }
}

// Initialize tab switching behavior
function initializeTabSwitching() {
    const tabLinks = document.querySelectorAll('.nav-link[data-bs-toggle="tab"]');
    tabLinks.forEach(tab => {
        tab.addEventListener('shown.bs.tab', (e) => {
            // Get the target tab pane
            const targetId = e.target.getAttribute('href');
            const targetPane = document.querySelector(targetId);
            
            // Animate tab transition
            if (window.appAnimations) {
                window.appAnimations.animateTabTransition(targetPane);
            }
            
            // Clear any previous error messages
            if (errorAlert) {
                errorAlert.style.display = 'none';
            }
        });
    });
}

// Initialize summary action buttons
function initializeSummaryActions() {
    // Copy summary button
    const copyBtn = document.getElementById('copy-summary-btn');
    if (copyBtn) {
        copyBtn.addEventListener('click', copySummaryToClipboard);
    }
    
    // Play audio button
    const playBtn = document.getElementById('play-audio-btn');
    if (playBtn) {
        playBtn.addEventListener('click', playAudioSummary);
    }
    
    // Share buttons
    setupShareButtons();
}

// Handle YouTube form submission
function handleYoutubeSubmit(e) {
    e.preventDefault();
    
    if (isProcessing) return;
    
    const youtubeUrl = document.getElementById('youtube_url').value.trim();
    if (!youtubeUrl) {
        showError('Please enter a YouTube URL');
        return;
    }
    
    // Get form data
    const formData = new FormData(youtubeForm);
    activeSummarizeBtn = document.getElementById('youtube-summarize-btn');
    
    // Process the YouTube video
    processSummarization('/summarize/youtube', formData);
}

// Handle Article form submission
function handleArticleSubmit(e) {
    e.preventDefault();
    
    if (isProcessing) return;
    
    const articleUrl = document.getElementById('article_url').value.trim();
    if (!articleUrl) {
        showError('Please enter a valid article URL');
        return;
    }
    
    // Get form data
    const formData = new FormData(articleForm);
    activeSummarizeBtn = document.getElementById('article-summarize-btn');
    
    // Process the article
    processSummarization('/summarize/article', formData);
}

// Handle PDF form submission
function handlePdfSubmit(e) {
    e.preventDefault();
    
    if (isProcessing) return;
    
    const pdfFile = document.getElementById('pdf_file').files[0];
    if (!pdfFile) {
        showError('Please select a PDF file');
        return;
    }
    
    // Get form data
    const formData = new FormData(pdfForm);
    activeSummarizeBtn = document.getElementById('pdf-summarize-btn');
    
    // Process the PDF
    processSummarization('/summarize/pdf', formData);
}

// Process summarization request
function processSummarization(endpoint, formData) {
    // Set loading state
    isProcessing = true;
    showLoading(true);
    
    // Hide previous summary and errors
    if (summaryCard) {
        summaryCard.style.display = 'none';
    }
    if (errorAlert) {
        errorAlert.style.display = 'none';
    }
    
    // Add loading animation to button
    if (window.appAnimations && activeSummarizeBtn) {
        window.appAnimations.showLoadingAnimation(activeSummarizeBtn, true);
    }
    
    // Create star burst effect at button position for visual feedback
    if (window.threeEffects && activeSummarizeBtn) {
        const rect = activeSummarizeBtn.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        window.threeEffects.createStarBurst(x, y);
    }
    
    // Make AJAX request
    fetch(endpoint, {
        method: 'POST',
        body: formData,
        credentials: 'same-origin'
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => {
                throw new Error(err.error || 'An error occurred during summarization');
            });
        }
        return response.json();
    })
    .then(data => {
        // Store the current summary
        currentSummary = data;
        
        // Update and show the summary
        updateSummaryCard(data);
        
        // Finalize UI
        showLoading(false);
        isProcessing = false;
        
        // Reset button state
        if (window.appAnimations && activeSummarizeBtn) {
            window.appAnimations.showLoadingAnimation(activeSummarizeBtn, false);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message || 'Failed to generate summary');
        showLoading(false);
        isProcessing = false;
        
        // Reset button state
        if (window.appAnimations && activeSummarizeBtn) {
            window.appAnimations.showLoadingAnimation(activeSummarizeBtn, false);
        }
        
        // Shake the error message for attention
        if (window.appAnimations && errorAlert) {
            window.appAnimations.shakeElement(errorAlert);
        }
    });
}

// Update the summary card with data
function updateSummaryCard(data) {
    if (!summaryCard || !summaryTitle || !summaryContent) return;
    
    // Update title and content
    summaryTitle.textContent = data.title || 'Summary';
    
    // Handle pointwise summary (bullet points)
    if (data.summary.includes('• ')) {
        // It's a bullet point summary, preserve formatting
        summaryContent.innerHTML = data.summary.replace(/\n/g, '<br>');
    } else {
        // Regular paragraph summary
        summaryContent.textContent = data.summary;
    }
    
    // Show language information
    const languageInfo = document.getElementById('summary-language-info');
    if (languageInfo) {
        const sourceLang = SUPPORTED_LANGUAGES[data.source_language] || { name: data.source_language, flag: '🌐' };
        const targetLang = SUPPORTED_LANGUAGES[data.target_language] || { name: data.target_language, flag: '🌐' };
        
        languageInfo.innerHTML = `
            <span class="language-label">Source:</span> 
            <span class="language-flag">${sourceLang.flag}</span> ${sourceLang.name}
            <span class="mx-2">→</span>
            <span class="language-label">Target:</span> 
            <span class="language-flag">${targetLang.flag}</span> ${targetLang.name}
        `;
    }
    
    // Update source link if available
    const sourceLink = document.getElementById('summary-source-link');
    if (sourceLink && data.source_url) {
        sourceLink.href = data.source_url;
        sourceLink.style.display = 'inline-block';
    } else if (sourceLink) {
        sourceLink.style.display = 'none';
    }
    
    // Show the card
    summaryCard.style.display = 'block';
    
    // Animate the summary card
    if (window.appAnimations) {
        window.appAnimations.playSummaryAnimation();
    }
    
    // Generate word cloud from summary
    if (window.wordCloud) {
        window.wordCloud.generate(data.summary);
    }
    
    // Scroll to the summary card
    setTimeout(() => {
        summaryCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 300);
}

// Copy summary to clipboard
function copySummaryToClipboard() {
    if (!summaryContent || !summaryContent.textContent.trim()) {
        showError('No summary to copy');
        return;
    }
    
    try {
        navigator.clipboard.writeText(summaryContent.textContent).then(() => {
            // Show success feedback
            const copyBtn = document.getElementById('copy-summary-btn');
            if (copyBtn) {
                const originalText = copyBtn.textContent;
                copyBtn.textContent = 'Copied!';
                
                // Highlight the button for visual feedback
                if (window.appAnimations) {
                    window.appAnimations.highlightElement(copyBtn, '#28a745');
                }
                
                // Reset after 2 seconds
                setTimeout(() => {
                    copyBtn.textContent = originalText;
                }, 2000);
            }
        }).catch(err => {
            console.error('Copy failed:', err);
            showError('Failed to copy summary');
        });
    } catch (error) {
        // Fallback method for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = summaryContent.textContent;
        textarea.style.position = 'fixed';
        document.body.appendChild(textarea);
        textarea.select();
        
        try {
            document.execCommand('copy');
            
            // Show success feedback
            const copyBtn = document.getElementById('copy-summary-btn');
            if (copyBtn) {
                const originalText = copyBtn.textContent;
                copyBtn.textContent = 'Copied!';
                
                // Highlight the button for visual feedback
                if (window.appAnimations) {
                    window.appAnimations.highlightElement(copyBtn, '#28a745');
                }
                
                // Reset after 2 seconds
                setTimeout(() => {
                    copyBtn.textContent = originalText;
                }, 2000);
            }
        } catch (err) {
            console.error('Copy failed:', err);
            showError('Failed to copy summary');
        }
        
        document.body.removeChild(textarea);
    }
}

// Play audio summary
function playAudioSummary() {
    if (!currentSummary || !currentSummary.summary) {
        showError('No summary to play');
        return;
    }
    
    // Get the target language
    const targetLang = currentSummary.target_language || 'en';
    
    // Create form data
    const formData = new FormData();
    formData.append('text', currentSummary.summary);
    formData.append('language', targetLang);
    
    // Show loading state
    const playBtn = document.getElementById('play-audio-btn');
    if (playBtn) {
        playBtn.disabled = true;
        playBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Loading...';
    }
    
    // Make request to text-to-speech endpoint
    fetch('/text-to-speech', {
        method: 'POST',
        body: formData,
        credentials: 'same-origin'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to generate audio');
        }
        return response.blob();
    })
    .then(blob => {
        // Create audio element and play
        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        
        // Handle audio events
        audio.onplay = () => {
            if (playBtn) {
                playBtn.innerHTML = '<i class="fas fa-volume-up"></i> Playing...';
            }
        };
        
        audio.onended = () => {
            if (playBtn) {
                playBtn.innerHTML = '<i class="fas fa-play"></i> Play Audio';
                playBtn.disabled = false;
            }
            URL.revokeObjectURL(audioUrl);
        };
        
        audio.onerror = () => {
            showError('Error playing audio');
            if (playBtn) {
                playBtn.innerHTML = '<i class="fas fa-play"></i> Play Audio';
                playBtn.disabled = false;
            }
            URL.revokeObjectURL(audioUrl);
        };
        
        // Play the audio
        audio.play().catch(err => {
            console.error('Play failed:', err);
            showError('Failed to play audio');
            if (playBtn) {
                playBtn.innerHTML = '<i class="fas fa-play"></i> Play Audio';
                playBtn.disabled = false;
            }
        });
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message || 'Failed to generate audio');
        if (playBtn) {
            playBtn.innerHTML = '<i class="fas fa-play"></i> Play Audio';
            playBtn.disabled = false;
        }
    });
}

// Set up social media sharing buttons
function setupShareButtons() {
    const twitterBtn = document.getElementById('twitter-share-btn');
    const facebookBtn = document.getElementById('facebook-share-btn');
    const linkedinBtn = document.getElementById('linkedin-share-btn');
    
    if (twitterBtn) {
        twitterBtn.addEventListener('click', () => {
            if (!currentSummary) {
                showError('No summary to share');
                return;
            }
            
            const text = encodeURIComponent(`Check out this summary: "${currentSummary.title}"`);
            const url = encodeURIComponent(window.location.href);
            window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
        });
    }
    
    if (facebookBtn) {
        facebookBtn.addEventListener('click', () => {
            if (!currentSummary) {
                showError('No summary to share');
                return;
            }
            
            const url = encodeURIComponent(window.location.href);
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
        });
    }
    
    if (linkedinBtn) {
        linkedinBtn.addEventListener('click', () => {
            if (!currentSummary) {
                showError('No summary to share');
                return;
            }
            
            const url = encodeURIComponent(window.location.href);
            const title = encodeURIComponent(currentSummary.title || 'Text Summary');
            const summary = encodeURIComponent(currentSummary.summary.substring(0, 100) + '...');
            window.open(`https://www.linkedin.com/shareArticle?mini=true&url=${url}&title=${title}&summary=${summary}`, '_blank');
        });
    }
}

// Show error message
function showError(message) {
    if (!errorAlert) return;
    
    errorAlert.textContent = message;
    errorAlert.style.display = 'block';
    
    // Scroll to error
    errorAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Toggle loading spinner
function showLoading(isLoading) {
    if (!loadingSpinner) return;
    
    loadingSpinner.style.display = isLoading ? 'flex' : 'none';
}

// Update file input label with selected filename
function updateFileLabel() {
    const fileInput = document.getElementById('pdf_file');
    const fileLabel = document.querySelector('label[for="pdf_file"] .file-label');
    
    if (fileInput && fileLabel && fileInput.files.length > 0) {
        fileLabel.textContent = fileInput.files[0].name;
    } else if (fileLabel) {
        fileLabel.textContent = 'Choose PDF file';
    }
}

// Get summary from history
function getSummaryFromHistory(summaryId) {
    // Make AJAX request to get summary details
    fetch(`/get-summary/${summaryId}`)
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to load summary');
        }
        return response.json();
    })
    .then(data => {
        // Store the current summary
        currentSummary = data;
        
        // Update summary display
        if (summaryTitle) summaryTitle.textContent = data.title || 'Summary';
        
        if (summaryContent) {
            // Handle pointwise summary
            if (data.summary.includes('• ')) {
                summaryContent.innerHTML = data.summary.replace(/\n/g, '<br>');
            } else {
                summaryContent.textContent = data.summary;
            }
        }
        
        // Show the card
        if (summaryCard) {
            summaryCard.style.display = 'block';
            
            // Animate the summary card
            if (window.appAnimations) {
                window.appAnimations.playSummaryAnimation();
            }
            
            // Generate word cloud from summary
            if (window.wordCloud && data.summary) {
                window.wordCloud.generate(data.summary);
            }
            
            // Scroll to the summary card
            setTimeout(() => {
                summaryCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 300);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message || 'Failed to load summary');
    });
}

// Delete summary from history
function deleteSummary(summaryId, element) {
    if (!confirm('Are you sure you want to delete this summary?')) {
        return;
    }
    
    // Get CSRF token
    const csrfToken = document.querySelector('meta[name="csrf-token"]').getAttribute('content');
    
    // Make AJAX request to delete
    fetch(`/delete-summary/${summaryId}`, {
        method: 'POST',
        headers: {
            'X-CSRFToken': csrfToken
        },
        credentials: 'same-origin'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to delete summary');
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            // Find and remove the summary element from the DOM
            const summaryElement = element.closest('.summary-item');
            if (summaryElement) {
                // Animate removal
                if (window.anime) {
                    anime({
                        targets: summaryElement,
                        opacity: 0,
                        height: 0,
                        marginTop: 0,
                        marginBottom: 0,
                        paddingTop: 0,
                        paddingBottom: 0,
                        easing: 'easeOutExpo',
                        duration: 500,
                        complete: () => {
                            summaryElement.remove();
                            
                            // If no summaries left, show empty state
                            const summaryContainer = document.querySelector('.summary-list');
                            if (summaryContainer && !summaryContainer.children.length) {
                                summaryContainer.innerHTML = '<div class="empty-state"><p>No summaries in your history yet</p></div>';
                            }
                        }
                    });
                } else {
                    summaryElement.remove();
                }
            }
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message || 'Failed to delete summary');
    });
}

// Function to update cursor color based on selected language
function updateCursorForLanguage(lang) {
    // Get the main cursor element
    const mainCursor = document.querySelector('.custom-cursor');
    if (!mainCursor) return;
    
    // Remove any existing language classes
    mainCursor.classList.remove('en', 'es', 'fr', 'de', 'ja', 'zh', 'ru');
    
    // Add class based on language code (use two-letter code only)
    const langCode = lang.substring(0, 2);
    
    // Only add class for supported language colors
    const supportedLangs = ['en', 'es', 'fr', 'de', 'ja', 'zh', 'ru'];
    if (supportedLangs.includes(langCode)) {
        mainCursor.classList.add(langCode);
    } else {
        // Default to English if not supported
        mainCursor.classList.add('en');
    }
    
    // Update cursor trails colors too
    updateCursorTrailColors(langCode);
}

// Update cursor trail elements with color matching the language
function updateCursorTrailColors(langCode) {
    const trailElements = document.querySelectorAll('.cursor-trail');
    if (!trailElements.length) return;
    
    // Define colors for different languages
    const colors = {
        'en': 'rgba(255, 118, 117, 0.4)', // Red (English)
        'es': 'rgba(116, 185, 255, 0.4)', // Blue (Spanish)
        'fr': 'rgba(85, 239, 196, 0.4)',  // Green (French)
        'de': 'rgba(255, 234, 167, 0.4)', // Yellow (German)
        'ja': 'rgba(162, 155, 254, 0.4)', // Purple (Japanese)
        'zh': 'rgba(253, 121, 168, 0.4)', // Pink (Chinese)
        'ru': 'rgba(0, 206, 201, 0.4)'    // Teal (Russian)
    };
    
    // Get color based on language code or default to English
    const color = colors[langCode] || colors['en'];
    
    // Apply color to all trail elements
    trailElements.forEach(trail => {
        trail.style.backgroundColor = color;
    });
}

// Define supported languages (same as in the backend)
const SUPPORTED_LANGUAGES = {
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
};

// Initialize language select dropdowns with cursor color effects
function initializeLanguageSelects() {
    // Find all language select dropdowns
    const languageSelects = document.querySelectorAll('select[name="target_lang"], select[name="preferred_lang"]');
    
    languageSelects.forEach(select => {
        // Set initial cursor color based on current value
        if (select.value) {
            updateCursorForLanguage(select.value);
        }
        
        // Add change event listener
        select.addEventListener('change', function() {
            const selectedLang = this.value;
            
            // Sync other language selects to the same value for consistent UX
            languageSelects.forEach(otherSelect => {
                if (otherSelect !== this && otherSelect.value !== selectedLang) {
                    otherSelect.value = selectedLang;
                }
            });
            
            // Update cursor color based on the selected language
            updateCursorForLanguage(selectedLang);
        });
    });
}

// Export functions for external use
window.appFunctions = {
    getSummaryFromHistory,
    deleteSummary,
    copySummaryToClipboard,
    playAudioSummary,
    updateCursorForLanguage
};
