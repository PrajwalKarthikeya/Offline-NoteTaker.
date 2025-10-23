// recorder.js

/**
 * The main MediaRecorder instance.
 * @type {MediaRecorder | null}
 */
let mediaRecorder = null;

/**
 * An array to hold the recorded audio chunks.
 * @type {Blob[]}
 */
let recordedChunks = [];

/**
 * Starts the audio recording process.
 * Asks for microphone permission.
 * @param {function(Blob): void} onStop - Callback function that receives the final audio Blob when recording stops.
 * @returns {Promise<void>}
 */
export async function startRecording(onStop) {
  // Check if a recording is already in progress.
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    console.warn('Recording is already in progress.');
    return;
  }
  
  try {
    // Request access to the user's microphone.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    // Reset chunks array for a new recording.
    recordedChunks = [];
    
    // Create a new MediaRecorder instance with the stream.
    mediaRecorder = new MediaRecorder(stream);
    
    // Event listener for when data is available (i.e., a chunk of audio is recorded).
    mediaRecorder.addEventListener('dataavailable', (event) => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    });
    
    // Event listener for when the recording is stopped.
    mediaRecorder.addEventListener('stop', () => {
      // Combine all chunks into a single Blob with the correct MIME type.
      const audioBlob = new Blob(recordedChunks, { type: 'audio/webm;codecs=opus' });
      onStop(audioBlob);

      // Stop all tracks on the stream to turn off the microphone light/indicator.
      stream.getTracks().forEach(track => track.stop());
    });
    
    // Start recording.
    mediaRecorder.start();
    console.log('🎤 Recording started...');
    
  } catch (error) {
    console.error('🔥 Error starting recording:', error);
    alert('Could not start recording. Please ensure you have given microphone permissions.');
  }
}

/**
 * Stops the current audio recording.
 */
export function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    console.log('🛑 Recording stopped.');
  } else {
    console.warn('No active recording to stop.');
  }
}