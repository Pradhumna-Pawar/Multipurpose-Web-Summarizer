/**
 * Three.js 3D background and effects for the summarization platform
 * Enhanced with Earth, Moon, and futuristic space effects
 */

// Store references to scene objects
let scene, camera, renderer, starField, clock;
let earth, moon, earthGroup;
const stars = [];
const numStars = 3000; // Increased star count for more dramatic effect
const mousePosition = { x: 0, y: 0 };
let isInitialized = false;
let initialLoadAnimation = true;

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
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
  directionalLight.position.set(1, 1, 1);
  scene.add(directionalLight);

  // Create Earth and Moon
  createEarthAndMoon();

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
    new THREE.MeshBasicMaterial({ color: 0xffffff }), // White
    new THREE.MeshBasicMaterial({ color: 0x00ff88 }), // Neon green
    new THREE.MeshBasicMaterial({ color: 0xff1493 }), // Deep pink
    new THREE.MeshBasicMaterial({ color: 0x4169e1 }), // Royal blue
    new THREE.MeshBasicMaterial({ color: 0xffd700 }), // Gold
    new THREE.MeshBasicMaterial({ color: 0xff4500 })  // Orange red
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

// Create Earth and Moon objects
function createEarthAndMoon() {
  // Create earth group to hold both objects
  earthGroup = new THREE.Group();
  scene.add(earthGroup);

  // Load Earth texture
  const textureLoader = new THREE.TextureLoader();
  const earthTexture = textureLoader.load('/static/images/textures/earth_map.png');
  const moonTexture = textureLoader.load('/static/images/textures/moon_map.png');

  // Earth geometry
  const earthGeometry = new THREE.SphereGeometry(8, 64, 64);

  // Create Earth material with texture
  const earthMaterial = new THREE.MeshPhongMaterial({
    map: earthTexture,
    shininess: 25,
    specular: 0x333333,
    bumpScale: 0.5
  });

  // Create Earth mesh
  earth = new THREE.Mesh(earthGeometry, earthMaterial);
  earth.position.set(-80, 10, -100); // Initially off-screen
  earthGroup.add(earth);

  // Create atmosphere glow
  const atmosphereGeometry = new THREE.SphereGeometry(8.2, 64, 64);
  const atmosphereMaterial = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(0x00b3ff) },
      viewVector: { value: camera.position }
    },
    vertexShader: `
      uniform vec3 viewVector;
      varying float intensity;
      void main() {
        vec3 vNormal = normalize(normalMatrix * normal);
        vec3 vNormel = normalize(normalMatrix * viewVector);
        intensity = pow(0.6 - dot(vNormal, vNormel), 2.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying float intensity;
      void main() {
        vec3 glow = glowColor * intensity;
        gl_FragColor = vec4(glow, intensity * 0.7);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true
  });

  const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
  earth.add(atmosphere);

  // Moon geometry
  const moonGeometry = new THREE.SphereGeometry(2, 32, 32);
  const moonMaterial = new THREE.MeshPhongMaterial({
    map: moonTexture,
    shininess: 5,
    bumpScale: 0.2
  });

  // Create Moon mesh
  moon = new THREE.Mesh(moonGeometry, moonMaterial);
  moon.position.set(20, 0, 0); // Position relative to Earth
  earthGroup.add(moon);

  // Apply a small random rotation to make it more natural
  earth.rotation.y = Math.random() * Math.PI;
  moon.rotation.y = Math.random() * Math.PI;

  // Create cloud layer for Earth
  const cloudGeometry = new THREE.SphereGeometry(8.1, 64, 64);
  const cloudMaterial = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending
  });

  const clouds = new THREE.Mesh(cloudGeometry, cloudMaterial);
  earth.add(clouds);

  // Create lighting for Earth - directional light to simulate sun
  const sunLight = new THREE.DirectionalLight(0xffffff, 2);
  sunLight.position.set(30, 10, 30);
  earthGroup.add(sunLight);

  // Add shimmer to the atmosphere
  const shimmerGeometry = new THREE.SphereGeometry(9, 16, 16);
  const shimmerMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }
    },
    vertexShader: `
      uniform float time;
      varying vec2 vUv;
      varying vec3 vPosition;
      void main() {
        vUv = uv;
        vPosition = position;
        vec3 pos = position;
        // Add subtle wave effect
        pos.x += sin(pos.y * 4.0 + time) * 0.1;
        pos.y += cos(pos.x * 4.0 + time) * 0.1;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      varying vec2 vUv;
      varying vec3 vPosition;
      void main() {
        // Create shimmer effect
        float noise = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453123);
        float shimmer = noise * 0.1 + 0.15 * sin(time + length(vPosition) * 10.0);
        gl_FragColor = vec4(0.3, 0.6, 1.0, shimmer);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide
  });

  const shimmer = new THREE.Mesh(shimmerGeometry, shimmerMaterial);
  earth.add(shimmer);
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

  // Animate Earth and Moon if they exist
  if (earth && earthGroup) {
    // Only animate Earth once it's visible
    if (initialLoadAnimation) {
      // Animate Earth coming into view
      earth.position.x += ((-30) - earth.position.x) * 0.01;
      earth.position.y += ((0) - earth.position.y) * 0.01;
      earth.position.z += ((-80) - earth.position.z) * 0.01;

      // When Earth is close to target position, end initial animation
      if (Math.abs(earth.position.x - (-30)) < 1) {
        initialLoadAnimation = false;
      }
    } else {
      // Earth rotation
      earth.rotation.y += 0.001;

      // Rotate Earth based on mouse position (slightly)
      earth.rotation.x = mousePosition.y * 0.05;

      // Moon orbit
      const moonSpeed = 0.2;
      moon.position.x = Math.cos(elapsedTime * moonSpeed) * 20;
      moon.position.z = Math.sin(elapsedTime * moonSpeed) * 20;

      // Moon rotation
      moon.rotation.y += 0.003;
    }

    // Update atmosphere shader uniforms if they exist
    earth.children.forEach(child => {
      if (child.material && child.material.uniforms && child.material.uniforms.time) {
        child.material.uniforms.time.value = elapsedTime;
      }
      if (child.material && child.material.uniforms && child.material.uniforms.viewVector) {
        child.material.uniforms.viewVector.value = camera.position;
      }
    });

    // Hover earth group with mouse
    earthGroup.rotation.x = mousePosition.y * 0.2;
    earthGroup.rotation.y = mousePosition.x * 0.2;
  }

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

// Call this function to add a futuristic burst of particles
function createStarBurst(x, y) {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const scene = canvas.scene; // Assuming 'scene' is attached to the canvas
  if (!scene) return;

  const geometry = new THREE.BufferGeometry();
  const material = new THREE.PointsMaterial({
    size: 0.1,
    transparent: true,
    opacity: 1,
    vertexColors: true
  });

  const positions = [];
  const colors = [];
  const numParticles = 50;

  for (let i = 0; i < numParticles; i++) {
    positions.push(x, y, 0);
    colors.push(1, 1, 1);
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const particles = new THREE.Points(geometry, material);
  scene.add(particles);
}

// Add glowing orb around summarize button
function addGlowingOrb(elementId) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const scene = canvas.scene; // Assuming 'scene' is attached to the canvas.
  if (!scene) return;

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