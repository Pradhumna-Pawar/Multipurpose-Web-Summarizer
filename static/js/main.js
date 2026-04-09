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
    
    // Play audio button (support both old and new button IDs)
    const playBtn = document.getElementById('play-audio-btn');
    if (playBtn) {
        playBtn.addEventListener('click', playAudioSummary);
    }
    const listenBtn = document.getElementById('listen-summary-btn');
    if (listenBtn) {
        listenBtn.addEventListener('click', playAudioSummary);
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
        if (!data.summary) {
            throw new Error('No summary returned from server');
        }
        // Process and display summary
        currentSummary = data;
        updateSummaryCard(data);
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message || 'Failed to generate summary');
    })
    .finally(() => {
        isProcessing = false;
        showLoading(false);
        if (window.appAnimations && activeSummarizeBtn) {
            window.appAnimations.showLoadingAnimation(activeSummarizeBtn, false);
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
    
    // Remove duplicate listen button if present
    const listenBtns = summaryActions.querySelectorAll('.play-audio-btn');
    if (listenBtns.length > 1) {
        for (let i = 1; i < listenBtns.length; i++) {
            listenBtns[i].remove();
        }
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
    
    // Get CSRF token
    const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');
    const csrfToken = csrfTokenMeta ? csrfTokenMeta.getAttribute('content') : '';
    
    // Show loading state
    const playBtn = document.getElementById('play-audio-btn');
    if (playBtn) {
        playBtn.disabled = true;
        playBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Loading...';
    }
    
    // Make request to text-to-speech endpoint
    fetch('/text-to-speech', {
        method: 'POST',
        headers: {
            'X-CSRFToken': csrfToken
        },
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

// Ensure appFunctions is available globally for history actions
window.appFunctions = window.appFunctions || {};
window.appFunctions.getSummaryFromHistory = getSummaryFromHistory;
window.appFunctions.deleteSummary = deleteSummary;

// DOM element references for summary card
// (Removed duplicate const declarations to avoid redeclaration errors)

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
    const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');
    const csrfToken = csrfTokenMeta ? csrfTokenMeta.getAttribute('content') : '';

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
                summaryElement.remove();
            }
            // Optionally hide the summary card if it was showing this summary
            if (summaryCard) {
                summaryCard.style.display = 'none';
            }
        } else {
            showError('Failed to delete summary');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message || 'Failed to delete summary');
    });
}

// Mindmap generation and rendering
function generateMindmap(summaryText) {
    // Get CSRF token
    const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');
    const csrfToken = csrfTokenMeta ? csrfTokenMeta.getAttribute('content') : '';
    fetch('/generate-mindmap', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfToken
        },
        body: JSON.stringify({ summary: summaryText }),
        credentials: 'same-origin'
    })
    .then(async response => {
        let data;
        try {
            data = await response.json();
        } catch (jsonErr) {
            const text = await response.text();
            throw new Error('Invalid JSON from server: ' + text);
        }
        if (!response.ok) {
            // If backend provides error message, show it
            const errorMsg = data && data.error ? data.error : `HTTP ${response.status}: ${response.statusText}`;
            throw new Error(errorMsg);
        }
        return data;
    })
    .then(mindmapData => {
        renderMindmap(mindmapData);
    })
    .catch(error => {
        console.error('Mindmap generation error:', error);
        showError(error.message || 'Failed to generate mindmap');
    });
}

function renderMindmap(mindmapData) {
    let mindmapContainer = document.getElementById('mindmap-container');
    if (!mindmapContainer) {
        mindmapContainer = document.createElement('div');
        mindmapContainer.id = 'mindmap-container';
        mindmapContainer.className = 'card mt-4';
        summaryCard.parentNode.insertBefore(mindmapContainer, summaryCard.nextSibling);
    }
    // Error handling for backend errors
    if (mindmapData && mindmapData.error) {
        mindmapContainer.innerHTML = `<div class="card-header"><h4 class="mb-0">Mindmap</h4></div><div class="card-body"><div class='text-danger'>${mindmapData.error}</div></div>`;
        return;
    }
    if (!mindmapData || !mindmapData.name || !Array.isArray(mindmapData.children) || mindmapData.children.length === 0) {
        mindmapContainer.innerHTML = `<div class="card-header"><h4 class="mb-0">Mindmap</h4></div><div class="card-body"><div class='text-warning'>No mindmap data available for this summary.</div></div>`;
        return;
    }
    mindmapContainer.innerHTML = `<div class="card-header"><h4 class="mb-0">Mindmap</h4></div><div class="card-body"><div id='mindmap-viz'></div></div>`;
    drawMindmapD3(mindmapData, '#mindmap-viz');
}

// D3.js mindmap visualization
function drawMindmapD3(treeData, selector) {
    // Clear previous SVG
    const container = document.querySelector(selector);
    container.innerHTML = '';
    // Get container size for responsive SVG
    const parent = container.closest('#mindmap-container');
    const width = parent ? parent.offsetWidth - 40 : 900;
    const height = parent ? parent.offsetHeight - 40 : 420;
    const dx = 48; // vertical node spacing
    const dy = 260; // horizontal node spacing
    const margin = {top: 10, right: 10, bottom: 10, left: 10};
    let root = d3.hierarchy(treeData);
    root.x0 = 0;
    root.y0 = 0;
    if (root.children) root.children.forEach(collapse);

    const svg = d3.select(selector).append('svg')
        .attr('width', width)
        .attr('height', height)
        .style('background', '#18192a')
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

    let i = 0;
    const duration = 400;

    // --- Mindmap Node Sizing: Dynamic Width & Height Based on Text (Box fits text) ---
    // Calculate node width and height based on wrapped text lines and max line length
    const MINDMAP_NODE_MIN_WIDTH = 120;
    const MINDMAP_NODE_MAX_WIDTH = 420;
    const MINDMAP_NODE_SIDE_PADDING = 32; // px (left+right)
    const MINDMAP_NODE_TOPBOTTOM_PADDING = 22; // px (top+bottom)
    const MINDMAP_LINE_HEIGHT = 26; // px
    const MINDMAP_FONT_SIZE = 18; // px
    const MINDMAP_NODE_VERTICAL_GAP = 18; // px, extra vertical gap between nodes

    // Helper: measure text width in px (using canvas)
    function measureTextWidth(text, font = `bold ${MINDMAP_FONT_SIZE}px Poppins, Roboto, Arial, sans-serif`) {
        const canvas = measureTextWidth.canvas || (measureTextWidth.canvas = document.createElement('canvas'));
        const context = canvas.getContext('2d');
        context.font = font;
        return context.measureText(text).width;
    }

    // Word-wrap a string for a given max width (returns array of lines)
    function wrapLabelText(label, maxWidthPx) {
        if (!label) return [''];
        const words = label.split(/\s+/);
        let lines = [], line = '';
        for (let w of words) {
            const testLine = line ? line + ' ' + w : w;
            if (measureTextWidth(testLine) > maxWidthPx && line) {
                lines.push(line);
                line = w;
            } else {
                line = testLine;
            }
        }
        if (line) lines.push(line);
        return lines.length ? lines : [''];
    }

    // Node width: based on longest wrapped line, clamped to min/max
    function getNodeWidth(d) {
        const label = d.data && d.data.name ? d.data.name : (d.name || '');
        // Try with a large max width, then clamp
        let maxWidth = MINDMAP_NODE_MAX_WIDTH;
        let lines = wrapLabelText(label, maxWidth - MINDMAP_NODE_SIDE_PADDING);
        let longest = lines.reduce((max, l) => Math.max(max, measureTextWidth(l)), 0);
        let width = Math.max(MINDMAP_NODE_MIN_WIDTH, Math.min(MINDMAP_NODE_MAX_WIDTH, longest + MINDMAP_NODE_SIDE_PADDING));
        return width;
    }

    // Node height: based on number of wrapped lines
    function getNodeHeight(d) {
        const label = d.data && d.data.name ? d.data.name : (d.name || '');
        const width = getNodeWidth(d);
        const lines = wrapLabelText(label, width - MINDMAP_NODE_SIDE_PADDING);
        return lines.length * MINDMAP_LINE_HEIGHT + MINDMAP_NODE_TOPBOTTOM_PADDING;
    }

    // D3 text wrapping: replaces text with tspans, centers vertically and horizontally
    function wrapText(text, width) {
        text.each(function(d) {
            const label = d.data && d.data.name ? d.data.name : (d.name || '');
            const lines = wrapLabelText(label, width);
            const fontSize = parseFloat(d3.select(this).style('font-size')) || MINDMAP_FONT_SIZE;
            const lineHeight = MINDMAP_LINE_HEIGHT / fontSize; // ems
            d3.select(this).text(null);
            lines.forEach((line, i) => {
                d3.select(this).append('tspan')
                    .attr('x', 0)
                    .attr('y', 0)
                    .attr('dy', `${i === 0 ? 0 : lineHeight}em`)
                    .attr('text-anchor', 'middle')
                    .text(line);
            });
            // Vertically center the text block
            const totalHeight = lines.length * MINDMAP_LINE_HEIGHT;
            const offset = -totalHeight / 2 + MINDMAP_LINE_HEIGHT / 2;
            d3.select(this).selectAll('tspan').attr('y', offset);
        });
    }

    // --- Custom vertical layout to prevent node overlap and center boxes ---
    // Precompute node sizes and set y positions to avoid overlap
    function computeVerticalLayout(root) {
        // Traverse tree and assign width/height to each node
        root.each(d => {
            d.nodeWidth = getNodeWidth(d);
            d.nodeHeight = getNodeHeight(d);
        });
        // For each depth level, collect nodes and stack them with enough vertical space
        const levels = {};
        root.each(d => {
            if (!levels[d.depth]) levels[d.depth] = [];
            levels[d.depth].push(d);
        });
        // For each level, sort nodes by x (D3 default), then stack with gap
        Object.values(levels).forEach(nodes => {
            // Sort by y to keep order consistent
            nodes.sort((a, b) => (a.y || 0) - (b.y || 0));
            let y = 0;
            nodes.forEach((d, i) => {
                d.x = y + d.nodeHeight / 2;
                y += d.nodeHeight + MINDMAP_NODE_VERTICAL_GAP;
            });
        });
        // Center the tree vertically as a whole
        const allNodes = root.descendants();
        let minX = d3.min(allNodes, d => d.x);
        let maxX = d3.max(allNodes, d => d.x);
        let centerOffset = ((maxX + minX) / 2);
        root.each(d => {
            d.x = d.x - centerOffset + (height / 2);
        });
    }

    // --- Patch update() to use custom vertical layout ---
    function update(source) {
        // Compute tree layout (horizontal only)
        const tree = d3.tree().nodeSize([1, dy]); // vertical spacing will be custom
        tree(root);
        computeVerticalLayout(root);
        const nodes = root.descendants();
        const links = root.links();

        // Dynamically set SVG height to fit all nodes
        let minX = d3.min(nodes, d => d.x);
        let maxX = d3.max(nodes, d => d.x);
        let svgHeight = Math.max(height, (maxX - minX) + 120);
        d3.select(selector + ' svg').attr('height', svgHeight);
        let yOffset = (svgHeight - (maxX - minX)) / 2 - minX;

        // Nodes
        const node = svg.selectAll('g.node')
            .data(nodes, d => d.id || (d.id = ++i));

        const nodeEnter = node.enter().append('g')
            .attr('class', 'node')
            .attr('transform', d => `translate(${source.y0},${source.x0 + yOffset})`)
            .on('click', (event, d) => {
                if (d.children) {
                    d._children = d.children;
                    d.children = null;
                } else {
                    d.children = d._children;
                    d._children = null;
                }
                update(d);
            });

        // Node rectangles
        nodeEnter.append('rect')
            .attr('rx', 12)
            .attr('ry', 12)
            .attr('x', d => -getNodeWidth(d) / 2)
            .attr('y', d => -getNodeHeight(d) / 2)
            .attr('width', d => getNodeWidth(d))
            .attr('height', d => getNodeHeight(d))
            .attr('class', d => d.depth === 0 ? 'mindmap-root' : d.depth === 1 ? 'mindmap-main' : 'mindmap-node')
            .style('fill', d => d.depth === 0 ? '#23245a' : d.depth === 1 ? '#3b3f7f' : '#23243a')
            .style('stroke', d => d.depth === 0 ? '#23245a' : d.depth === 1 ? '#5a5edc' : '#44476a')
            .style('stroke-width', d => d.depth === 0 ? 0 : 2)
            .style('filter', d => d.depth === 0 ? 'drop-shadow(0 2px 8px #23245a88)' : '');

        // Node text
        nodeEnter.append('text')
            .attr('dy', '0.35em')
            .attr('text-anchor', 'middle')
            .attr('class', d => d.depth === 0 ? 'mindmap-root-text' : d.depth === 1 ? 'mindmap-main-text' : 'mindmap-node-text')
            .text(d => d.data.name || d.data.text || d.data.title || '')
            .style('font-size', d => d.depth === 0 ? '1.15rem' : d.depth === 1 ? '1.05rem' : '1rem')
            .style('font-weight', d => d.depth === 0 ? 700 : 500)
            .style('fill', d => d.depth === 0 ? '#fff' : d.depth === 1 ? '#fff' : '#fff')
            .style('pointer-events', 'none')
            .call(function(sel) {
                sel.each(function(d) {
                    wrapText(d3.select(this), getNodeWidth(d) - MINDMAP_NODE_SIDE_PADDING);
                });
            });

        // Transition nodes to their new position
        const nodeUpdate = nodeEnter.merge(node);
        nodeUpdate.transition()
            .duration(duration)
            .attr('transform', d => `translate(${d.y},${d.x + yOffset})`);

        nodeUpdate.select('rect')
            .attr('fill-opacity', 1);
        nodeUpdate.select('text')
            .style('fill-opacity', 1);

        // Transition exiting nodes
        const nodeExit = node.exit().transition()
            .duration(duration)
            .attr('transform', d => `translate(${source.y},${source.x + yOffset})`)
            .remove();
        nodeExit.select('rect').attr('fill-opacity', 0);
        nodeExit.select('text').style('fill-opacity', 0);

        // Links
        const link = svg.selectAll('path.link')
            .data(links, d => d.target.id);
        const linkEnter = link.enter().insert('path', 'g')
            .attr('class', 'link')
            .attr('d', d => {
                const o = {x: source.x0 + yOffset, y: source.y0};
                return diagonal(o, o);
            })
            .style('stroke', '#5a5edc')
            .style('stroke-width', 2.5)
            .style('fill', 'none')
            .style('opacity', 0.7);
        link.merge(linkEnter).transition()
            .duration(duration)
            .attr('d', d => diagonal({x: d.source.x + yOffset, y: d.source.y}, {x: d.target.x + yOffset, y: d.target.y}));
        link.exit().transition()
            .duration(duration)
            .attr('d', d => {
                const o = {x: source.x + yOffset, y: source.y};
                return diagonal(o, o);
            })
            .remove();

        // Store old positions for transition
        nodes.forEach(d => {
            d.x0 = d.x;
            d.y0 = d.y;
        });
    }

    function diagonal(s, d) {
        return `M${s.y},${s.x}C${(s.y + d.y) / 2},${s.x} ${(s.y + d.y) / 2},${d.x} ${d.y},${d.x}`;
    }

    function collapse(d) {
        if (d.children) {
            d._children = d.children;
            d.children = null;
            d._children.forEach(collapse);
        }
    }

    update(root);
}

// Add mindmap button to summary actions
function addMindmapButton() {
    const actions = document.getElementById('summary-actions');
    if (!actions || document.getElementById('generate-mindmap-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'generate-mindmap-btn';
    btn.className = 'btn btn-secondary btn-icon';
    btn.innerHTML = '<i class="fas fa-project-diagram"></i> Mindmap';
    btn.onclick = function() {
        let summaryText = '';
        // Try to get the actual visible summary text (handles both HTML and textContent)
        if (summaryContent) {
            summaryText = summaryContent.innerText || summaryContent.textContent || '';
        }
        // Fallback to currentSummary.summary if summaryContent is empty
        if (!summaryText && currentSummary && currentSummary.summary) {
            summaryText = currentSummary.summary;
        }
        if (summaryText && summaryText.trim().length > 0) {
            console.log('Sending summary to mindmap:', summaryText);
            generateMindmap(summaryText);
        } else {
            showError('No summary available for mindmap');
        }
    };
    actions.appendChild(btn);
}

// Call addMindmapButton after summary is shown
const origUpdateSummaryCard = updateSummaryCard;
updateSummaryCard = function(data) {
    origUpdateSummaryCard(data);
    addMindmapButton();
};

// Fallback for SUPPORTED_LANGUAGES if not defined
if (typeof SUPPORTED_LANGUAGES === 'undefined') {
    var SUPPORTED_LANGUAGES = {};
}
