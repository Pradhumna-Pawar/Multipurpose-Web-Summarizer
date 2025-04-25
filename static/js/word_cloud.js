/**
 * Word Cloud Visualization for Summarizer
 * Uses D3.js and d3-cloud to create an interactive word cloud from summary text
 */

// Global variables for word cloud
let wordCloudInstance = null;
let wordCloudData = [];
let wordCloudColors = d3.scaleOrdinal(d3.schemeCategory10);

// Initialize word cloud
function initWordCloud() {
    // Create container if it doesn't exist
    if (!document.getElementById('word-cloud-container')) {
        const container = document.createElement('div');
        container.id = 'word-cloud-container';
        container.className = 'word-cloud-container';
        container.style.width = '100%';
        container.style.height = '250px';
        container.style.marginTop = '20px';
        container.style.display = 'none';
        container.style.position = 'relative';
        
        // Add title
        const title = document.createElement('h5');
        title.className = 'text-center mb-3';
        title.innerHTML = '<i class="fas fa-cloud me-2"></i>Key Topics Word Cloud';
        
        // Add the elements to the page
        const summaryCard = document.querySelector('.summary-card');
        if (summaryCard) {
            summaryCard.appendChild(title);
            summaryCard.appendChild(container);
        }
    }
}

// Generate word cloud from summary text
function generateWordCloud(text) {
    if (!text) return;
    
    const container = document.getElementById('word-cloud-container');
    if (!container) return;
    
    // Clear previous word cloud
    container.innerHTML = '';
    container.style.display = 'block';
    
    // Process text to extract words
    const words = processText(text);
    if (words.length === 0) return;
    
    // Set up layout
    const width = container.offsetWidth;
    const height = container.offsetHeight;
    
    // Create layout
    const layout = d3.layout.cloud()
        .size([width, height])
        .words(words.map(d => ({ text: d.text, size: 10 + d.size * 15 })))
        .padding(3)
        .rotate(() => ~~(Math.random() * 2) * 90)
        .font('Arial')
        .fontSize(d => d.size)
        .on('end', drawWordCloud);
    
    // Generate the word cloud
    layout.start();
    
    // Function to draw the word cloud
    function drawWordCloud(words) {
        // Create SVG
        const svg = d3.select('#word-cloud-container').append('svg')
            .attr('width', width)
            .attr('height', height)
            .append('g')
            .attr('transform', `translate(${width/2},${height/2})`);
        
        // Add words
        svg.selectAll('text')
            .data(words)
            .enter().append('text')
            .style('font-size', d => `${d.size}px`)
            .style('font-family', 'Arial')
            .style('fill', (d, i) => wordCloudColors(i))
            .attr('text-anchor', 'middle')
            .attr('transform', d => `translate(${d.x},${d.y})rotate(${d.rotate})`)
            .text(d => d.text)
            .on('mouseover', function() {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .style('font-size', d => `${d.size * 1.2}px`)
                    .style('cursor', 'pointer');
            })
            .on('mouseout', function() {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .style('font-size', d => `${d.size}px`);
            });
        
        // Store instance for later reference
        wordCloudInstance = { svg, words };
        
        // Add animation with Anime.js if available
        if (window.anime) {
            window.anime({
                targets: '#word-cloud-container svg text',
                opacity: [0, 1],
                translateY: [10, 0],
                delay: anime.stagger(20),
                easing: 'easeOutQuad'
            });
        }
    }
}

// Process text to get word frequency
function processText(text) {
    // List of common stop words to exclude
    const stopWords = new Set([
        'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 
        'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 
        'between', 'both', 'but', 'by', 'could', 'did', 'do', 'does', 'doing', 'down', 
        'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having', 
        'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 
        'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'me', 'more', 'most', 'my', 
        'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 
        'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she', 'should', 
        'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 
        'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 
        'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 
        'who', 'whom', 'why', 'with', 'would', 'you', 'your', 'yours', 'yourself', 'yourselves'
    ]);
    
    // Remove punctuation and split into words
    const words = text.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .replace(/\d+/g, '')
        .split(/\s+/)
        .filter(word => word.length > 2 && !stopWords.has(word));
    
    // Count word frequency
    const wordCount = {};
    words.forEach(word => {
        wordCount[word] = (wordCount[word] || 0) + 1;
    });
    
    // Convert to array and sort by frequency
    let wordArray = Object.keys(wordCount).map(text => ({
        text,
        size: wordCount[text]
    }));
    
    // Sort by frequency and limit to top 50 words
    wordArray.sort((a, b) => b.size - a.size);
    return wordArray.slice(0, 50);
}

// Export functions
window.wordCloud = {
    init: initWordCloud,
    generate: generateWordCloud
};

// Initialize when document is ready
document.addEventListener('DOMContentLoaded', () => {
    initWordCloud();
});