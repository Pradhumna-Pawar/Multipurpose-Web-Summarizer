/**
 * Three.js 3D background and effects for the summarization platform
 */

// Store references to scene objects
let scene, camera, renderer, starField, clock;
const stars = [];
const numStars = 1500;
const mousePosition = { x: 0, y: 0 };
let isInitialized = false;

// Initialize the 3D scene
function initThreeScene() {
  if (isInitialized) return;
  
  // Create clock for animations
  clock = new THREE.Clock();
  
  // Create scene
  scene = new THREE.Scene();
  
  // Set up camera
  const aspectRatio = window.innerWidth / window.innerHeight;
  camera = new THREE.PerspectiveCamera(75, aspectRatio, 0.1, 1000);
  camera.position.z = 50;
  
  // Set up renderer
  renderer = new THREE.WebGLRenderer({ 
    canvas: document.getElementById('bg-canvas'),
    alpha: true,
    antialias: true 
  });
  
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  
  // Create stars
  createStars();
  
  // Add ambient light
  const ambientLight = new THREE.AmbientLight(0x404040, 2);
  scene.add(ambientLight);
  
  // Add directional light
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(1, 1, 1);
  scene.add(directionalLight);
  
  // Start animation loop
  animate();
  
  // Handle window resize
  window.addEventListener('resize', onWindowResize);
  
  // Track mouse movement for interactive effects
  document.addEventListener('mousemove', onMouseMove);
  
  isInitialized = true;
  console.log("Three.js scene initialized");
}

// Create star field
function createStars() {
  starField = new THREE.Object3D();
  
  // Create a geometry for all stars
  const starGeometry = new THREE.SphereGeometry(0.15, 8, 8);
  
  // Create materials with different colors for variation
  const starMaterials = [
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    new THREE.MeshBasicMaterial({ color: 0xadd8e6 }), // Light blue
    new THREE.MeshBasicMaterial({ color: 0xffe4e1 }), // Misty rose
    new THREE.MeshBasicMaterial({ color: 0xe6e6fa })  // Lavender
  ];
  
  for (let i = 0; i < numStars; i++) {
    // Create star mesh with random material
    const materialIndex = Math.floor(Math.random() * starMaterials.length);
    const star = new THREE.Mesh(starGeometry, starMaterials[materialIndex]);
    
    // Random position in a sphere around the camera
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);
    const radius = 50 + Math.random() * 80;
    
    star.position.x = radius * Math.sin(phi) * Math.cos(theta);
    star.position.y = radius * Math.sin(phi) * Math.sin(theta);
    star.position.z = radius * Math.cos(phi);
    
    // Store reference and properties for animation
    star.userData = {
      rotationSpeed: Math.random() * 0.01,
      pulseSpeed: 0.005 + Math.random() * 0.01,
      pulseOffset: Math.random() * Math.PI * 2,
      originalScale: 0.5 + Math.random() * 1.0
    };
    
    // Set initial scale
    star.scale.setScalar(star.userData.originalScale);
    
    // Add to the star field and our reference array
    starField.add(star);
    stars.push(star);
  }
  
  scene.add(starField);
}

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  
  const elapsedTime = clock.getElapsedTime();
  
  // Rotate star field gently
  starField.rotation.y = elapsedTime * 0.05;
  
  // Animate individual stars
  stars.forEach(star => {
    // Pulsing effect
    const pulse = Math.sin(elapsedTime * star.userData.pulseSpeed + star.userData.pulseOffset) * 0.2 + 1;
    star.scale.setScalar(star.userData.originalScale * pulse);
    
    // Rotate around its axis
    star.rotation.y += star.userData.rotationSpeed;
    star.rotation.z += star.userData.rotationSpeed * 0.5;
  });
  
  // Move camera slightly based on mouse position
  camera.position.x += (mousePosition.x * 0.01 - camera.position.x) * 0.01;
  camera.position.y += (-mousePosition.y * 0.01 - camera.position.y) * 0.01;
  camera.lookAt(scene.position);
  
  renderer.render(scene, camera);
}

// Handle window resize
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// Track mouse movement
function onMouseMove(event) {
  // Normalize mouse coordinates (-1 to 1)
  mousePosition.x = (event.clientX / window.innerWidth) * 2 - 1;
  mousePosition.y = (event.clientY / window.innerHeight) * 2 - 1;
}

// Call this function to add a temporarily brighter burst of stars
function createStarBurst(x, y) {
  // Convert screen coordinates to 3D space
  const vector = new THREE.Vector3(
    (x / window.innerWidth) * 2 - 1,
    -(y / window.innerHeight) * 2 + 1,
    0.5
  );
  
  vector.unproject(camera);
  const dir = vector.sub(camera.position).normalize();
  const distance = 30; // Distance from camera
  const pos = camera.position.clone().add(dir.multiplyScalar(distance));
  
  // Create burst of small stars
  const burstGeometry = new THREE.SphereGeometry(0.05, 4, 4);
  const burstMaterial = new THREE.MeshBasicMaterial({ 
    color: 0xffffff,
    transparent: true,
    opacity: 1
  });
  
  const numBurstStars = 20;
  const burstStars = [];
  
  for (let i = 0; i < numBurstStars; i++) {
    const burstStar = new THREE.Mesh(burstGeometry, burstMaterial.clone());
    burstStar.position.copy(pos);
    
    // Random direction
    const speed = 0.2 + Math.random() * 0.3;
    const direction = new THREE.Vector3(
      Math.random() * 2 - 1,
      Math.random() * 2 - 1,
      Math.random() * 2 - 1
    ).normalize();
    
    burstStar.userData = {
      velocity: direction.multiplyScalar(speed),
      life: 1.0
    };
    
    scene.add(burstStar);
    burstStars.push(burstStar);
  }
  
  // Animate the burst
  function animateBurst() {
    let hasActiveStars = false;
    
    burstStars.forEach(star => {
      if (star.userData.life > 0) {
        // Move star
        star.position.add(star.userData.velocity);
        
        // Reduce life
        star.userData.life -= 0.02;
        
        // Update opacity
        star.material.opacity = star.userData.life;
        
        hasActiveStars = true;
      } else if (star.parent) {
        // Remove star when life is over
        scene.remove(star);
      }
    });
    
    if (hasActiveStars) {
      requestAnimationFrame(animateBurst);
    } else {
      // Clean up when all stars are gone
      burstStars.forEach(star => {
        if (star.parent) scene.remove(star);
      });
    }
  }
  
  animateBurst();
}

// Add glowing orb around summarize button
function addGlowingOrb(elementId) {
  const element = document.getElementById(elementId);
  if (!element) return;
  
  const rect = element.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  
  // Convert screen coordinates to 3D space
  const vector = new THREE.Vector3(
    (centerX / window.innerWidth) * 2 - 1,
    -(centerY / window.innerHeight) * 2 + 1,
    0.5
  );
  
  vector.unproject(camera);
  const dir = vector.sub(camera.position).normalize();
  const distance = 20; // Distance from camera
  const pos = camera.position.clone().add(dir.multiplyScalar(distance));
  
  // Create glowing orb
  const glowGeometry = new THREE.SphereGeometry(rect.width / 100 * 2, 32, 32);
  
  // Create glow material
  const glowMaterial = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(0x00ffff) },
      innerRadius: { value: 0.6 },
      outerRadius: { value: 1.4 }
    },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float innerRadius;
      uniform float outerRadius;
      varying vec3 vNormal;
      
      void main() {
        float intensity = pow(innerRadius - dot(vNormal, vec3(0.0, 0.0, 1.0)), outerRadius);
        gl_FragColor = vec4(glowColor, 0.6) * intensity;
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending
  });
  
  const glowingOrb = new THREE.Mesh(glowGeometry, glowMaterial);
  glowingOrb.position.copy(pos);
  glowingOrb.scale.setScalar(0.5);
  scene.add(glowingOrb);
  
  // Update orb position when window is resized
  function updateOrbPosition() {
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const vector = new THREE.Vector3(
      (centerX / window.innerWidth) * 2 - 1,
      -(centerY / window.innerHeight) * 2 + 1,
      0.5
    );
    
    vector.unproject(camera);
    const dir = vector.sub(camera.position).normalize();
    const distance = 20;
    const pos = camera.position.clone().add(dir.multiplyScalar(distance));
    
    glowingOrb.position.copy(pos);
  }
  
  // Add resize listener for this specific orb
  window.addEventListener('resize', updateOrbPosition);
  
  // Animate the orb
  function animateOrb() {
    const time = clock.getElapsedTime();
    
    // Pulsing effect
    const scale = 0.5 + Math.sin(time * 2) * 0.1;
    glowingOrb.scale.setScalar(scale);
    
    // Subtle rotation
    glowingOrb.rotation.y = time * 0.5;
    glowingOrb.rotation.z = time * 0.2;
    
    // Update position in case the element moved
    if (time % 1 < 0.1) { // Update position every ~1 second to save performance
      updateOrbPosition();
    }
    
    requestAnimationFrame(animateOrb);
  }
  
  animateOrb();
  
  return glowingOrb;
}

// Initialize when document is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Make sure Three.js is loaded
  if (typeof THREE === 'undefined') {
    console.error('Three.js not loaded');
    return;
  }
  
  // Initialize scene when canvas element is available
  const canvas = document.getElementById('bg-canvas');
  if (canvas) {
    initThreeScene();
    
    // Add glowing orbs to main action buttons (with a delay to ensure they're rendered)
    setTimeout(() => {
      const actionButtons = [
        'youtube-summarize-btn', 
        'article-summarize-btn',
        'pdf-summarize-btn'
      ];
      
      actionButtons.forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) addGlowingOrb(btnId);
      });
    }, 1000);
  }
});

// Export functions for other scripts to use
window.threeEffects = {
  createStarBurst,
  addGlowingOrb
};
