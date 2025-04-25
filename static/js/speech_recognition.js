/**
 * Speech recognition functionality for voice commands
 */

// Store recognition instance
let recognition;
let isListening = false;
let commandFeedback;
let commandIndicator;

// Command keywords and their actions
const COMMANDS = {
  // Navigation commands
  'go to dashboard': () => navigateTo('dashboard'),
  'go to home': () => navigateTo('dashboard'),
  'go to login': () => navigateTo('login'),
  'go to profile': () => navigateTo('profile'),
  'go to history': () => navigateTo('history'),
  'logout': () => navigateTo('logout'),
  
  // Summarization commands
  'summarize youtube': () => activateTab('youtube-tab'),
  'summarize article': () => activateTab('article-tab'),
  'summarize pdf': () => activateTab('pdf-tab'),
  'summarize video': () => activateTab('youtube-tab'),
  'summarize web': () => activateTab('article-tab'),
  'summarize website': () => activateTab('article-tab'),
  'summarize document': () => activateTab('pdf-tab'),
  
  // Action commands
  'start summarizing': () => triggerActiveTabSummarize(),
  'summarize now': () => triggerActiveTabSummarize(),
  'start summarization': () => triggerActiveTabSummarize(),
  'copy summary': () => copySummary(),
  'copy results': () => copySummary(),
  'copy text': () => copySummary(),
  'play audio': () => playAudio(),
  'read summary': () => playAudio(),
  'speak summary': () => playAudio(),
  
  // Options commands
  'toggle pointwise': () => togglePointwise(),
  'use bullet points': () => enablePointwise(),
  'use paragraphs': () => disablePointwise(),
  'switch language': () => focusLanguageSelect(),
  'change language': () => focusLanguageSelect(),
};

// Initialize speech recognition
function initSpeechRecognition() {
  // Check if speech recognition is supported
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    console.log('Speech recognition not supported');
    
    // Hide microphone button if not supported
    const micButtons = document.querySelectorAll('.mic-button');
    micButtons.forEach(btn => {
      btn.style.display = 'none';
    });
    
    return;
  }
  
  // Create speech recognition instance
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  
  // Configure recognition
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US'; // Default to English
  
  // Create feedback element if it doesn't exist
  if (!commandFeedback) {
    commandFeedback = document.createElement('div');
    commandFeedback.classList.add('voice-command-feedback');
    commandFeedback.innerHTML = `
      <div class="feedback-content">
        <div class="command-text">Say a command...</div>
      </div>
    `;
    document.body.appendChild(commandFeedback);
  }
  
  // Create indicator element
  if (!commandIndicator) {
    commandIndicator = document.createElement('div');
    commandIndicator.classList.add('voice-indicator');
    document.body.appendChild(commandIndicator);
  }
  
  // Set up event handlers
  recognition.onstart = function() {
    isListening = true;
    commandIndicator.classList.add('listening');
    showCommandFeedback('Listening...');
    
    // Pulse animation for command indicator
    commandIndicator.style.animation = 'pulse 1.5s infinite';
    
    // Show indicator
    commandIndicator.style.display = 'block';
  };
  
  recognition.onend = function() {
    isListening = false;
    commandIndicator.classList.remove('listening');
    commandIndicator.style.animation = '';
    
    // Hide feedback after a delay
    setTimeout(() => {
      hideCommandFeedback();
      commandIndicator.style.display = 'none';
    }, 2000);
  };
  
  recognition.onresult = function(event) {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    const confidence = event.results[0][0].confidence;
    
    // Show recognized text
    showCommandFeedback(`"${transcript}"`);
    
    // Process command
    let commandExecuted = false;
    
    // Check exact matches first
    if (COMMANDS[transcript]) {
      COMMANDS[transcript]();
      commandExecuted = true;
    } else {
      // Check for partial matches if no exact match
      for (const command in COMMANDS) {
        if (transcript.includes(command)) {
          COMMANDS[command]();
          commandExecuted = true;
          break;
        }
      }
    }
    
    // If no command was executed, show feedback
    if (!commandExecuted) {
      showCommandFeedback(`Command not recognized: "${transcript}"`, 'error');
    }
  };
  
  recognition.onerror = function(event) {
    console.error('Speech recognition error', event.error);
    commandIndicator.classList.remove('listening');
    
    // Show error message
    if (event.error === 'no-speech') {
      showCommandFeedback('No speech detected', 'error');
    } else {
      showCommandFeedback(`Error: ${event.error}`, 'error');
    }
    
    // Auto restart for some errors
    if (event.error === 'network') {
      setTimeout(() => {
        startListening();
      }, 1000);
    }
  };
  
  // Set up microphone buttons
  const micButtons = document.querySelectorAll('.mic-button');
  micButtons.forEach(btn => {
    btn.addEventListener('click', toggleListening);
  });
}

// Show command feedback
function showCommandFeedback(text, type = 'info') {
  if (!commandFeedback) return;
  
  // Update feedback text
  const commandText = commandFeedback.querySelector('.command-text');
  if (commandText) {
    commandText.textContent = text;
    
    // Remove all type classes and add the current one
    commandText.className = 'command-text';
    commandText.classList.add(`command-${type}`);
  }
  
  // Show the feedback
  commandFeedback.classList.add('visible');
}

// Hide command feedback
function hideCommandFeedback() {
  if (!commandFeedback) return;
  commandFeedback.classList.remove('visible');
}

// Toggle listening state
function toggleListening() {
  if (isListening) {
    stopListening();
  } else {
    startListening();
  }
}

// Start listening for commands
function startListening() {
  if (!recognition) return;
  
  try {
    recognition.start();
  } catch (error) {
    console.error('Error starting recognition', error);
  }
}

// Stop listening for commands
function stopListening() {
  if (!recognition) return;
  
  try {
    recognition.stop();
  } catch (error) {
    console.error('Error stopping recognition', error);
  }
}

// Navigate to a page
function navigateTo(page) {
  const routes = {
    'dashboard': '/dashboard',
    'login': '/login',
    'profile': '/profile',
    'history': '/history',
    'logout': '/logout'
  };
  
  if (routes[page]) {
    showCommandFeedback(`Navigating to ${page}...`);
    window.location.href = routes[page];
  }
}

// Activate a tab
function activateTab(tabId) {
  const tab = document.getElementById(tabId);
  if (tab) {
    tab.click();
    showCommandFeedback(`Switched to ${tabId.replace('-tab', '')} tab`);
  } else {
    showCommandFeedback(`Tab "${tabId}" not found`, 'error');
  }
}

// Trigger summarize button in active tab
function triggerActiveTabSummarize() {
  // Find active tab
  const activeTab = document.querySelector('.tab-pane.active');
  if (!activeTab) {
    showCommandFeedback('No active tab found', 'error');
    return;
  }
  
  // Find summarize button in active tab
  const summarizeBtn = activeTab.querySelector('button[type="submit"]');
  if (summarizeBtn) {
    summarizeBtn.click();
    showCommandFeedback('Starting summarization...');
  } else {
    showCommandFeedback('Summarize button not found', 'error');
  }
}

// Copy the summary to clipboard
function copySummary() {
  const summaryElement = document.querySelector('.summary-content');
  if (!summaryElement || !summaryElement.textContent.trim()) {
    showCommandFeedback('No summary to copy', 'error');
    return;
  }
  
  try {
    navigator.clipboard.writeText(summaryElement.textContent).then(() => {
      showCommandFeedback('Summary copied to clipboard');
    }).catch(err => {
      showCommandFeedback('Failed to copy summary', 'error');
      console.error('Copy failed:', err);
    });
  } catch (error) {
    // Fallback method
    const textarea = document.createElement('textarea');
    textarea.value = summaryElement.textContent;
    textarea.style.position = 'fixed';
    document.body.appendChild(textarea);
    textarea.select();
    
    try {
      document.execCommand('copy');
      showCommandFeedback('Summary copied to clipboard');
    } catch (err) {
      showCommandFeedback('Failed to copy summary', 'error');
      console.error('Copy failed:', err);
    }
    
    document.body.removeChild(textarea);
  }
}

// Play audio of the summary
function playAudio() {
  const playButton = document.querySelector('.play-audio-btn');
  if (playButton) {
    playButton.click();
    showCommandFeedback('Playing audio summary...');
  } else {
    showCommandFeedback('Audio play button not found', 'error');
  }
}

// Toggle pointwise summary option
function togglePointwise() {
  const pointwiseCheckbox = document.querySelector('input[name="pointwise"]');
  if (pointwiseCheckbox) {
    pointwiseCheckbox.checked = !pointwiseCheckbox.checked;
    showCommandFeedback(`Pointwise summary ${pointwiseCheckbox.checked ? 'enabled' : 'disabled'}`);
  } else {
    showCommandFeedback('Pointwise option not found', 'error');
  }
}

// Enable pointwise summary
function enablePointwise() {
  const pointwiseCheckbox = document.querySelector('input[name="pointwise"]');
  if (pointwiseCheckbox) {
    pointwiseCheckbox.checked = true;
    showCommandFeedback('Pointwise summary enabled');
  } else {
    showCommandFeedback('Pointwise option not found', 'error');
  }
}

// Disable pointwise summary
function disablePointwise() {
  const pointwiseCheckbox = document.querySelector('input[name="pointwise"]');
  if (pointwiseCheckbox) {
    pointwiseCheckbox.checked = false;
    showCommandFeedback('Pointwise summary disabled');
  } else {
    showCommandFeedback('Pointwise option not found', 'error');
  }
}

// Focus the language select dropdown
function focusLanguageSelect() {
  const languageSelect = document.querySelector('select[name="target_lang"]');
  if (languageSelect) {
    languageSelect.focus();
    showCommandFeedback('Select a language...');
  } else {
    showCommandFeedback('Language selector not found', 'error');
  }
}

// Initialize when document is loaded
document.addEventListener('DOMContentLoaded', () => {
  initSpeechRecognition();
});
