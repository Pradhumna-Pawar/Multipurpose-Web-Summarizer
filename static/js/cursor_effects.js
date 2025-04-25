/**
 * Custom cursor effects for the summarization platform
 */

// Cursor state
let cursorVisible = true;
let cursorEnlarged = false;

// Cursor elements
let mainCursor;
let cursorTrail = [];
const cursorSize = 30;
const trailSize = 15;
const numTrails = 8;

// Initialize the custom cursor
function initCursor() {
  // Create main cursor element
  mainCursor = document.createElement('div');
  mainCursor.classList.add('custom-cursor');
  document.body.appendChild(mainCursor);
  
  // Create cursor trail elements
  for (let i = 0; i < numTrails; i++) {
    const trail = document.createElement('div');
    trail.classList.add('cursor-trail');
    trail.style.width = `${trailSize}px`;
    trail.style.height = `${trailSize}px`;
    trail.style.opacity = 1 - (i / numTrails);
    document.body.appendChild(trail);
    cursorTrail.push({
      element: trail,
      x: 0,
      y: 0
    });
  }
  
  // Initialize cursor position
  document.addEventListener('mousemove', e => {
    moveCursor(e.clientX, e.clientY);
  });
  
  // Handle cursor visibility when mouse leaves/enters the window
  document.addEventListener('mouseenter', () => {
    cursorVisible = true;
    toggleCursorVisibility();
  });
  
  document.addEventListener('mouseleave', () => {
    cursorVisible = false;
    toggleCursorVisibility();
  });
  
  // Handle cursor enlargement for clickable elements
  document.addEventListener('mousedown', () => {
    cursorEnlarged = true;
    toggleCursorSize();
  });
  
  document.addEventListener('mouseup', () => {
    cursorEnlarged = false;
    toggleCursorSize();
  });
  
  // Add hover effect for interactive elements
  const interactiveElements = document.querySelectorAll('a, button, input, textarea, select, [role="button"]');
  interactiveElements.forEach(el => {
    el.addEventListener('mouseover', () => {
      cursorEnlarged = true;
      toggleCursorSize();
    });
    
    el.addEventListener('mouseout', () => {
      cursorEnlarged = false;
      toggleCursorSize();
    });
  });
  
  // Start animation loop
  requestAnimationFrame(animateTrail);
}

// Toggle cursor visibility
function toggleCursorVisibility() {
  if (cursorVisible) {
    mainCursor.style.opacity = 1;
    cursorTrail.forEach(trail => {
      trail.element.style.opacity = parseFloat(trail.element.style.opacity) || 0.8;
    });
  } else {
    mainCursor.style.opacity = 0;
    cursorTrail.forEach(trail => {
      trail.element.style.opacity = 0;
    });
  }
}

// Toggle cursor size
function toggleCursorSize() {
  if (cursorEnlarged) {
    mainCursor.classList.add('enlarged');
  } else {
    mainCursor.classList.remove('enlarged');
  }
}

// Move cursor position
function moveCursor(x, y) {
  mainCursor.style.left = `${x}px`;
  mainCursor.style.top = `${y}px`;
  
  // Create a star burst effect at the cursor position when clicking
  if (cursorEnlarged && window.threeEffects) {
    window.threeEffects.createStarBurst(x, y);
  }
  
  // Only update trail positions on animation frame to improve performance
}

// Animate the cursor trail
function animateTrail() {
  // Get main cursor position from its style
  const mainX = parseInt(mainCursor.style.left || 0);
  const mainY = parseInt(mainCursor.style.top || 0);
  
  // Update trail positions with delay (trailing effect)
  for (let i = 0; i < cursorTrail.length; i++) {
    const trail = cursorTrail[i];
    
    // Calculate target position (previous element's position or main cursor for first trail)
    const targetX = i === 0 ? mainX : cursorTrail[i - 1].x;
    const targetY = i === 0 ? mainY : cursorTrail[i - 1].y;
    
    // Smooth movement with easing
    trail.x += (targetX - trail.x) * (0.3 - i * 0.02);
    trail.y += (targetY - trail.y) * (0.3 - i * 0.02);
    
    // Apply position
    trail.element.style.left = `${trail.x - (trailSize / 2)}px`;
    trail.element.style.top = `${trail.y - (trailSize / 2)}px`;
  }
  
  requestAnimationFrame(animateTrail);
}

// Add click burst animation
function addClickBurst(x, y) {
  // Create burst element
  const burst = document.createElement('div');
  burst.classList.add('click-burst');
  
  // Position at click coordinates
  burst.style.left = `${x}px`;
  burst.style.top = `${y}px`;
  
  // Add to DOM
  document.body.appendChild(burst);
  
  // Remove after animation completes
  setTimeout(() => {
    burst.remove();
  }, 1000);
}

// Initialize when document is loaded
document.addEventListener('DOMContentLoaded', () => {
  initCursor();
  
  // Add click burst on mouse down
  document.addEventListener('mousedown', e => {
    addClickBurst(e.clientX, e.clientY);
  });
  
  // Add observer to handle dynamically added interactive elements
  const observer = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      if (mutation.addedNodes) {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) { // Element node
            const interactiveElements = node.querySelectorAll('a, button, input, textarea, select, [role="button"]');
            interactiveElements.forEach(el => {
              el.addEventListener('mouseover', () => {
                cursorEnlarged = true;
                toggleCursorSize();
              });
              
              el.addEventListener('mouseout', () => {
                cursorEnlarged = false;
                toggleCursorSize();
              });
            });
          }
        });
      }
    });
  });
  
  observer.observe(document.body, { childList: true, subtree: true });
});

// Export functions
window.cursorEffects = {
  addClickBurst
};
