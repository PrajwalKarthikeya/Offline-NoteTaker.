// speech.js

/**
 * The SpeechRecognition instance.
 * @type {SpeechRecognition | null}
 */
let recognition = null;

/**
 * Starts the speech recognition process.
 * @param {function(string): void} onResult - Callback for final and interim results.
 * @param {function(string): void} onError - Callback for errors.
 * @returns {SpeechRecognition | null} The recognition instance to allow for manual stopping.
 */
export function startSpeechRecognition(onResult, onError) {
  // Check for browser support. Prefixed for cross-browser compatibility.
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    onError('Speech Recognition API is not supported in this browser.');
    return null;
  }
  
  // If already running, don't start a new one.
  if (recognition && recognition.isListening) {
      console.warn('Speech recognition is already active.');
      return recognition;
  }

  recognition = new SpeechRecognition();
  
  // Configure the recognition instance.
  recognition.continuous = true; // Keep listening even after a pause.
  recognition.interimResults = true; // Get results as they are being spoken.
  recognition.lang = 'en-US'; // Set language.
  
  // Event handler for when speech is recognized.
  recognition.onresult = (event) => {
    let interim_transcript = '';
    let final_transcript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        final_transcript += event.results[i][0].transcript;
      } else {
        interim_transcript += event.results[i][0].transcript;
      }
    }
    // We send back the combination of final and interim to give a smooth "live" feel.
    onResult(final_transcript + interim_transcript);
  };

  // Event handler for errors.
  recognition.onerror = (event) => {
    onError(event.error);
  };
  
  // A property to easily check status.
  recognition.isListening = true;
  recognition.start();
  console.log('🗣️ Speech recognition started...');
  
  return recognition;
}

/**
 * Stops the speech recognition process.
 */
export function stopSpeechRecognition() {
    if (recognition && recognition.isListening) {
        recognition.stop();
        recognition.isListening = false;
        console.log('🛑 Speech recognition stopped.');
    }
}