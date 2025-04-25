/**
 * Animations for the summarization platform
 * Uses anime.js for smooth, beautiful animations
 */

// Store animation timelines
let pageLoadTimeline;
let summaryTimeline;

// Initialize animations
function initAnimations() {
  // Check if anime.js is loaded
  if (typeof anime === 'undefined') {
    console.error('anime.js not loaded');
    return;
  }
  
  // Create page load animation timeline
  createPageLoadAnimation();
  
  // Set up summary reveal animation (will be triggered when summary is loaded)
  setupSummaryAnimation();
  
  // Set up form animations
  setupFormAnimations();
  
  // Set up navigation animations
  setupNavAnimations();
  
  // Observe DOM for dynamically added elements
  observeDynamicElements();
}

// Create page load animation
function createPageLoadAnimation() {
  // Elements to animate on page load
  const logo = document.querySelector('.logo');
  const heading = document.querySelector('h1');
  const cards = document.querySelectorAll('.card');
  const formElements = document.querySelectorAll('form .form-group, form .form-control, form button');
  const navItems = document.querySelectorAll('.nav-item');
  
  // Create a timeline for sequential animation
  pageLoadTimeline = anime.timeline({
    easing: 'easeOutExpo',
    duration: 800
  });
  
  // Animate logo
  if (logo) {
    pageLoadTimeline.add({
      targets: logo,
      opacity: [0, 1],
      translateY: [20, 0],
      scale: [0.9, 1],
      duration: 1000
    });
  }
  
  // Animate heading
  if (heading) {
    pageLoadTimeline.add({
      targets: heading,
      opacity: [0, 1],
      translateY: [20, 0],
      duration: 800
    }, '-=600');
  }
  
  // Animate cards with staggered delay
  if (cards.length > 0) {
    pageLoadTimeline.add({
      targets: cards,
      opacity: [0, 1],
      translateY: [30, 0],
      delay: anime.stagger(100)
    }, '-=600');
  }
  
  // Animate form elements
  if (formElements.length > 0) {
    pageLoadTimeline.add({
      targets: formElements,
      opacity: [0, 1],
      translateY: [20, 0],
      delay: anime.stagger(50)
    }, '-=800');
  }
  
  // Animate nav items
  if (navItems.length > 0) {
    pageLoadTimeline.add({
      targets: navItems,
      opacity: [0, 1],
      translateX: [20, 0],
      delay: anime.stagger(100)
    }, '-=800');
  }
}

// Set up summary reveal animation
function setupSummaryAnimation() {
  // Create a timeline for summary animation (but don't play it yet)
  summaryTimeline = anime.timeline({
    easing: 'easeOutExpo',
    autoplay: false
  });
  
  summaryTimeline.add({
    targets: '.summary-card',
    opacity: [0, 1],
    translateY: [30, 0],
    duration: 1000
  }).add({
    targets: '.summary-title',
    opacity: [0, 1],
    translateY: [20, 0],
    duration: 800
  }, '-=800').add({
    targets: '.summary-content',
    opacity: [0, 1],
    translateY: [20, 0],
    duration: 800
  }, '-=600').add({
    targets: '.summary-actions button',
    opacity: [0, 1],
    translateY: [15, 0],
    delay: anime.stagger(100),
    duration: 600
  }, '-=600');
}

// Play summary animation when summary is loaded
function playSummaryAnimation() {
  if (summaryTimeline) {
    // Reset and play
    summaryTimeline.restart();
  }
}

// Setup form animations
function setupFormAnimations() {
  // Add animation to form labels for floating effect
  const formControls = document.querySelectorAll('.form-control');
  
  formControls.forEach(control => {
    // Add focus animation
    control.addEventListener('focus', () => {
      anime({
        targets: control,
        boxShadow: ['0 0 0 rgba(0,123,255,0)', '0 0 10px rgba(0,123,255,0.3)'],
        duration: 300,
        easing: 'easeOutQuad'
      });
    });
    
    // Add blur animation
    control.addEventListener('blur', () => {
      anime({
        targets: control,
        boxShadow: ['0 0 10px rgba(0,123,255,0.3)', '0 0 0 rgba(0,123,255,0)'],
        duration: 500,
        easing: 'easeOutQuad'
      });
    });
  });
  
  // Add animation to submit buttons
  const submitButtons = document.querySelectorAll('button[type="submit"]');
  
  submitButtons.forEach(button => {
    button.addEventListener('click', () => {
      if (!button.classList.contains('loading')) {
        // Add loading animation
        anime({
          targets: button,
          scale: [1, 0.95, 1],
          duration: 300,
          easing: 'easeInOutQuad'
        });
      }
    });
  });
}

// Set up navigation animations
function setupNavAnimations() {
  // Add animation to navigation links
  const navLinks = document.querySelectorAll('.nav-link');
  
  navLinks.forEach(link => {
    link.addEventListener('click', e => {
      if (!link.classList.contains('active')) {
        // Only animate if it's not already active
        anime({
          targets: link,
          scale: [1, 1.1, 1],
          duration: 300,
          easing: 'easeInOutQuad'
        });
      }
    });
    
    // Add hover animation
    link.addEventListener('mouseenter', () => {
      anime({
        targets: link,
        translateY: [0, -2],
        duration: 200,
        easing: 'easeOutQuad'
      });
    });
    
    link.addEventListener('mouseleave', () => {
      anime({
        targets: link,
        translateY: [-2, 0],
        duration: 200,
        easing: 'easeOutQuad'
      });
    });
  });
}

// Show loading animation
function showLoadingAnimation(button, isLoading = true) {
  if (!button) return;
  
  if (isLoading) {
    // Store original text
    button.dataset.originalText = button.textContent;
    
    // Add spinner and change text
    button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Processing...';
    button.classList.add('loading');
    button.disabled = true;
    
    // Add pulsing animation
    anime({
      targets: button,
      opacity: [1, 0.7, 1],
      duration: 1500,
      easing: 'easeInOutQuad',
      loop: true
    });
  } else {
    // Restore original text
    if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
    }
    
    // Remove loading state
    button.classList.remove('loading');
    button.disabled = false;
    
    // Stop any animations
    anime.remove(button);
    
    // Add success animation
    anime({
      targets: button,
      backgroundColor: ['#28a745', button.style.backgroundColor || '#007bff'],
      duration: 1000,
      easing: 'easeOutExpo'
    });
  }
}

// Add tab transition animation
function animateTabTransition(contentElement) {
  if (!contentElement) return;
  
  anime({
    targets: contentElement,
    opacity: [0, 1],
    translateY: [10, 0],
    duration: 400,
    easing: 'easeOutQuad'
  });
}

// Add shake animation for error
function shakeElement(element) {
  if (!element) return;
  
  anime({
    targets: element,
    translateX: [0, -10, 10, -10, 10, -5, 5, -2, 2, 0],
    duration: 600,
    easing: 'easeInOutQuad'
  });
}

// Add highlight animation
function highlightElement(element, color = '#fff9c4') {
  if (!element) return;
  
  // Store original background color
  const originalBg = window.getComputedStyle(element).backgroundColor;
  
  anime({
    targets: element,
    backgroundColor: [color, originalBg],
    duration: 1500,
    easing: 'easeOutExpo'
  });
}

// Add floating animation to elements
function addFloatingAnimation(element, intensity = 'medium') {
  if (!element) return;
  
  // Define animation parameters based on intensity
  let params = {};
  
  switch (intensity) {
    case 'low':
      params = {
        translateY: [0, -5],
        duration: 3000,
        delay: Math.random() * 1000
      };
      break;
    case 'medium':
      params = {
        translateY: [0, -8],
        duration: 2500,
        delay: Math.random() * 1000
      };
      break;
    case 'high':
      params = {
        translateY: [0, -12],
        rotation: [0, 3],
        duration: 2000,
        delay: Math.random() * 1000
      };
      break;
    default:
      params = {
        translateY: [0, -8],
        duration: 2500,
        delay: Math.random() * 1000
      };
  }
  
  // Add floating animation
  anime({
    targets: element,
    ...params,
    direction: 'alternate',
    loop: true,
    easing: 'easeInOutQuad'
  });
}

// Observe DOM for dynamically added elements
function observeDynamicElements() {
  // Create observer
  const observer = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      if (mutation.addedNodes && mutation.addedNodes.length > 0) {
        // Check for summary card
        if (document.querySelector('.summary-card') && 
            !document.querySelector('.summary-card.animated')) {
          const summaryCard = document.querySelector('.summary-card');
          summaryCard.classList.add('animated');
          playSummaryAnimation();
        }
        
        // Add floating animation to newly added cards
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) { // Element node
            // Add animations to cards
            const cards = node.querySelectorAll ? node.querySelectorAll('.card') : [];
            cards.forEach(card => {
              if (!card.classList.contains('floating-animated')) {
                card.classList.add('floating-animated');
                addFloatingAnimation(card, 'low');
              }
            });
          }
        });
      }
    });
  });
  
  // Observe the entire document
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  // Also add floating animations to existing cards
  const existingCards = document.querySelectorAll('.card:not(.summary-card):not(.floating-animated)');
  existingCards.forEach(card => {
    card.classList.add('floating-animated');
    addFloatingAnimation(card, 'low');
  });
}

// Initialize when document is loaded
document.addEventListener('DOMContentLoaded', () => {
  initAnimations();
});

// Export functions
window.appAnimations = {
  playSummaryAnimation,
  showLoadingAnimation,
  animateTabTransition,
  shakeElement,
  highlightElement,
  addFloatingAnimation
};
