/**
 * Speech recognition functionality for voice commands
 */

// Store recognition instance
let recognition;
let isListening = false;
let commandFeedback;
let commandIndicator;
let wakeMode = false;
let greeted = false;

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
    commandIndicator.style.animation = 'pulse 1.5s infinite';
    commandIndicator.style.display = 'block';
  };
  
  recognition.onend = function() {
    isListening = false;
    commandIndicator.classList.remove('listening');
    commandIndicator.style.animation = '';
    setTimeout(() => {
      hideCommandFeedback();
      commandIndicator.style.display = 'none';
    }, 2000);
    // Auto-restart if in wakeMode
    if (wakeMode) {
      setTimeout(() => startListening(), 300);
    }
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
  
  // Remove all previous click listeners by replacing the node
  document.querySelectorAll('.mic-button').forEach(btn => {
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
  });

  // Attach a single click handler to each mic button
  document.querySelectorAll('.mic-button').forEach(function(btn) {
    btn.addEventListener('click', function() {
      if (isListening) {
        stopListening();
        wakeMode = false;
      } else {
        wakeMode = true;
        showCommandFeedback('Listening for your command...');
        // Set recognition language to match the active tab's language select
        const activeTab = document.querySelector('.tab-pane.active');
        if (activeTab) {
          const langSelect = activeTab.querySelector('select[name="target_lang"]');
          if (langSelect) {
            recognition.lang = langSelect.value || 'en-US';
          }
        }
        setTimeout(() => startListening(), 300);
      }
    });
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
  if (isListening) return; // Prevent double start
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
  const summaryElement = document.querySelector('.summary-content');
  const summaryText = summaryElement ? summaryElement.textContent.trim() : '';
  const languageSelect = document.querySelector('select[name="target_lang"]');
  const languageCode = languageSelect ? languageSelect.value : 'en';

  if (!summaryText) {
    showCommandFeedback('No summary to play', 'error');
    return;
  }

  const listenBtn = document.getElementById('listen-summary-btn');
  if (listenBtn) {
    // Show loading animation
    const originalHtml = listenBtn.innerHTML;
    listenBtn.disabled = true;
    listenBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Listening...';
  }

  const formData = new FormData();
  formData.append('text', summaryText);
  formData.append('language', languageCode);

  // Get CSRF token
  const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');
  const csrfToken = csrfTokenMeta ? csrfTokenMeta.getAttribute('content') : '';

  fetch('/text-to-speech', {
    method: 'POST',
    headers: {
      'X-CSRFToken': csrfToken
    },
    body: formData
  })
    .then(response => {
      if (!response.ok) throw new Error('Failed to get audio');
      return response.blob();
    })
    .then(blob => {
      const audioUrl = URL.createObjectURL(blob);
      const audio = document.getElementById('summary-audio');
      if (audio) {
        audio.src = audioUrl;
        audio.style.display = 'block';
        audio.play();
        showCommandFeedback('Playing audio summary...');
        audio.onended = audio.onerror = () => {
          if (listenBtn) {
            listenBtn.innerHTML = originalHtml;
            listenBtn.disabled = false;
          }
        };
      } else {
        showCommandFeedback('Audio element not found', 'error');
        if (listenBtn) {
          listenBtn.innerHTML = originalHtml;
          listenBtn.disabled = false;
        }
      }
    })
    .catch(err => {
      showCommandFeedback('Could not play summary audio: ' + err.message, 'error');
      if (listenBtn) {
        listenBtn.innerHTML = originalHtml;
        listenBtn.disabled = false;
      }
    });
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

// Helper: robust wake word check
function isWakeWord(transcript) {
  const wakeWords = [
    'hey ai', 'hi ai', 'okay ai', 'listen ai', 'listen summariser',
    'hey summarizer', 'hi summarizer', 'hey summariser', 'hi summariser',
    'okay summarizer', 'okay summariser', 'listen summarizer'
  ];
  return wakeWords.some(word => transcript.includes(word));
}

// Helper: speak text using browser TTS
function speakText(text, callback) {
  if ('speechSynthesis' in window) {
    const utter = new SpeechSynthesisUtterance(text);
    utter.onend = function() {
      if (typeof callback === 'function') callback();
    };
    window.speechSynthesis.speak(utter);
  } else {
    if (typeof callback === 'function') callback();
  }
}

// Helper: try to select language by voice
function trySelectLanguage(transcript) {
  const languageSelect = document.querySelector('select[name="target_lang"]');
  if (!languageSelect) return false;
  const options = Array.from(languageSelect.options);
  const found = options.find(opt => transcript.includes(opt.text.toLowerCase()) || transcript.includes(opt.value.toLowerCase()));
  if (found) {
    languageSelect.value = found.value;
    languageSelect.dispatchEvent(new Event('change'));
    showCommandFeedback(`Language set to ${found.text}`);
    return true;
  }
  return false;
}

// Patch recognition.onresult for wake word, greeting, and advanced commands
function patchRecognitionForWakeWord() {
  if (!recognition) return;
  const origOnResult = recognition.onresult;
  recognition.onresult = function(event) {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    // Personalized greeting (once)
    if (!greeted && USERNAME) {
      greeted = true;
      speakText(`Welcome ${USERNAME} to the world of summariser.`, () => startListening());
      return;
    }
    // Wake word logic (robust)
    if (isWakeWord(transcript)) {
      wakeMode = true;
      showCommandFeedback('Listening for your command...');
      // Start listening again for the command
      setTimeout(() => startListening(), 500);
      return;
    }
    if (wakeMode) {
      wakeMode = false;
      // Try language selection
      if (trySelectLanguage(transcript)) {
        return;
      }
      // Try normal commands (exact match)
      if (COMMANDS[transcript]) {
        COMMANDS[transcript]();
        return;
      }
      // Try partial match
      let commandExecuted = false;
      for (const command in COMMANDS) {
        if (transcript.includes(command)) {
          COMMANDS[command]();
          commandExecuted = true;
          break;
        }
      }
      if (!commandExecuted) {
        showCommandFeedback(`Command not recognized: "${transcript}"`, 'error');
      }
      return;
    }
    // If not in wake mode, process as normal (for operator button direct use)
    let commandExecuted = false;
    if (COMMANDS[transcript]) {
      COMMANDS[transcript]();
      commandExecuted = true;
    } else {
      for (const command in COMMANDS) {
        if (transcript.includes(command)) {
          COMMANDS[command]();
          commandExecuted = true;
          break;
        }
      }
    }
    if (!commandExecuted) {
      showCommandFeedback(`Command not recognized: "${transcript}"`, 'error');
    }
  };
}

// Patch recognition after initialization
const origInitSpeechRecognition = initSpeechRecognition;
initSpeechRecognition = function() {
  origInitSpeechRecognition();
  patchRecognitionForWakeWord();
  // Also patch operator button to always trigger wakeMode
  document.querySelectorAll('.mic-button').forEach(function(btn) {
    btn.addEventListener('click', function() {
      if (isListening) {
        stopListening();
      }
      wakeMode = true;
      showCommandFeedback('Listening for your command...');
      // Set recognition language to match the active tab's language select
      const activeTab = document.querySelector('.tab-pane.active');
      if (activeTab) {
        const langSelect = activeTab.querySelector('select[name="target_lang"]');
        if (langSelect) {
          recognition.lang = langSelect.value || 'en-US';
        }
      }
      setTimeout(() => startListening(), 300);
    });
  });
};

// Initialize when document is loaded
document.addEventListener('DOMContentLoaded', () => {
  initSpeechRecognition();
});
