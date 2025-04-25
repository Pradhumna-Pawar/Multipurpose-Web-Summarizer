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
  
  // Initialize cursor position and track coordinates globally
  document.addEventListener('mousemove', e => {
    window.mouseX = e.clientX;
    window.mouseY = e.clientY;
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
  // Use transform instead of left/top for smoother performance
  mainCursor.style.transform = `translate(${x}px, ${y}px)`;
  
  // Create a star burst effect at cursor position only when specifically clicking
  // This avoids continuous bursting when hovering over interactive elements
  
  // Only update trail positions on animation frame to improve performance
}

// Animate the cursor trail
function animateTrail() {
  // Get main cursor position by tracking mouse coordinates globally
  const mainX = window.mouseX || 0;
  const mainY = window.mouseY || 0;
  
  // Track the mouse position in global variables for smoother animation
  if (!window.lastX) window.lastX = mainX;
  if (!window.lastY) window.lastY = mainY;
  
  // Calculate velocity for more natural movement
  const velocityX = mainX - window.lastX;
  const velocityY = mainY - window.lastY;
  
  window.lastX = mainX;
  window.lastY = mainY;
  
  // Update trail positions with delay (trailing effect)
  for (let i = 0; i < cursorTrail.length; i++) {
    const trail = cursorTrail[i];
    
    // Calculate target position with slight offset based on index
    // This creates a more floating, natural trail
    const targetX = i === 0 ? mainX : cursorTrail[i - 1].x;
    const targetY = i === 0 ? mainY : cursorTrail[i - 1].y;
    
    // Smooth movement with easing and slight delay based on trail position
    const easing = 0.2 - i * 0.015; // Gentler easing for smoother trail
    trail.x += (targetX - trail.x) * easing;
    trail.y += (targetY - trail.y) * easing;
    
    // Apply position using transforms for better performance
    trail.element.style.transform = `translate(${trail.x - (trailSize / 2)}px, ${trail.y - (trailSize / 2)}px)`;
    
    // Scale based on velocity for a more dynamic effect
    const speed = Math.min(Math.sqrt(velocityX*velocityX + velocityY*velocityY) * 0.05, 1);
    const scale = 1 - (i * 0.05) - (speed * 0.2);
    trail.element.style.transform += ` scale(${scale})`;
    
    // Adjust opacity based on index
    trail.element.style.opacity = 0.8 - (i / numTrails) * 0.7;
  }
  
  requestAnimationFrame(animateTrail);
}

// Add click burst animation (gentle floating effect)
function addClickBurst(x, y) {
  // Create floating particles instead of a burst
  const numParticles = 6; // Fewer particles for a gentler effect
  
  for (let i = 0; i < numParticles; i++) {
    // Create particle element
    const particle = document.createElement('div');
    particle.classList.add('cursor-particle');
    
    // Random size for each particle
    const size = 5 + Math.random() * 10;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    
    // Language-based colors (using a different color for each particle)
    const colors = [
      '#ff7675', // Red (English)
      '#74b9ff', // Blue (Spanish) 
      '#55efc4', // Green (French)
      '#ffeaa7', // Yellow (German)
      '#a29bfe', // Purple (Japanese)
      '#fd79a8', // Pink (Chinese)
      '#00cec9'  // Teal (Russian)
    ];
    
    particle.style.backgroundColor = colors[i % colors.length];
    
    // Position at click coordinates
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    
    // Set random floating animation
    const angle = Math.random() * Math.PI * 2; // Random direction
    const distance = 20 + Math.random() * 40; // Random distance
    const duration = 0.8 + Math.random() * 0.8; // Random duration
    
    particle.style.transition = `
      transform ${duration}s ease-out,
      opacity ${duration}s ease-out
    `;
    
    // Add to DOM
    document.body.appendChild(particle);
    
    // Start animation after a tiny delay (for browser to process)
    setTimeout(() => {
      particle.style.transform = `
        translate(
          ${Math.cos(angle) * distance}px,
          ${Math.sin(angle) * distance - 30}px
        )
        scale(0.5)
      `;
      particle.style.opacity = 0;
    }, 5);
    
    // Remove after animation completes
    setTimeout(() => {
      particle.remove();
    }, duration * 1000);
  }
  
  // Only create 3D burst effect when clicking on interactive elements
  if (cursorEnlarged && window.threeEffects) {
    window.threeEffects.createStarBurst(x, y);
  }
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
