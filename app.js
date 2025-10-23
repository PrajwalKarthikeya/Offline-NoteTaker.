// app.js
import * as db from './db.js';
import * as crypto from './crypto.js';
import * as speech from './speech.js';
import * as recorder from './recorder.js';
import * as aiClient from './aiClient.js';

// --- DOM Elements ---
const settingsBtn = document.getElementById('settingsBtn');
const passphraseModal = document.getElementById('passphraseModal');
const passphraseForm = document.getElementById('passphraseForm');
const passphraseInput = document.getElementById('passphraseInput');
const newEntryBtn = document.getElementById('newEntryBtn');
const timeline = document.getElementById('timeline');
const transcriptTextarea = document.getElementById('transcript');
const processBtn = document.getElementById('processBtn');
const recordBtn = document.getElementById('recordBtn');
const recordingIndicator = document.getElementById('recordingIndicator');
const recordingTimer = document.getElementById('recordingTimer');
const resultsContainer = document.getElementById('results');
const resultsContent = document.getElementById('resultsContent');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const exportPdfBtn = document.getElementById('exportPdfBtn');

// --- State Management ---
let currentPassphrase = null;
let activeNoteId = null;
let isRecording = false;
let recognitionInstance = null;
let timerInterval = null;
let latestFlashcards = [];

// --- UI Rendering ---

async function renderTimeline() {
  timeline.innerHTML = '';
  try {
    const entries = await db.getAllEntries();
    entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (entries.length === 0) {
      timeline.innerHTML = '<p class="timeline-empty">No entries yet. Create one!</p>';
      return;
    }
    entries.forEach(entry => {
      const entryDiv = document.createElement('div');
      entryDiv.className = 'timeline-entry';
      entryDiv.dataset.id = entry.id;
      if (entry.id === activeNoteId) {
        entryDiv.classList.add('active');
      }
      entryDiv.innerHTML = `<h3>${entry.title}</h3><p>${new Date(entry.createdAt).toLocaleString()}</p>`;
      timeline.appendChild(entryDiv);
    });
  } catch (error) {
    console.error('Failed to render timeline:', error);
    timeline.innerHTML = '<p class="timeline-empty">Error loading entries.</p>';
  }
}

function displayAiResults(summary, flashcards) {
    resultsContent.innerHTML = '';
    resultsContainer.style.display = 'block';

    latestFlashcards = flashcards || [];
    if (latestFlashcards.length > 0) {
        exportCsvBtn.classList.remove('hidden');
        exportPdfBtn.classList.remove('hidden');
    } else {
        exportCsvBtn.classList.add('hidden');
        exportPdfBtn.classList.add('hidden');
    }

    if (summary && (summary.bullets.length > 0 || summary.tldr)) {
        const summarySection = document.createElement('div');
        summarySection.className = 'results-section';
        let summaryHtml = '<h4>Summary</h4>';
        if (summary.tldr) {
            summaryHtml += `<div class="tldr-section"><strong>TL;DR:</strong> ${summary.tldr}</div>`;
        }
        if (summary.bullets.length > 0) {
            summaryHtml += `<ul class="summary-list">${summary.bullets.map(item => `<li>${item}</li>`).join('')}</ul>`;
        }
        summarySection.innerHTML = summaryHtml;
        resultsContent.appendChild(summarySection);
    }

    if (flashcards && flashcards.length > 0) {
        const flashcardsSection = document.createElement('div');
        flashcardsSection.className = 'results-section';
        flashcardsSection.innerHTML = `<h4>Flashcards</h4><div class="flashcards-grid">${flashcards.map(card => `<div class="flashcard"><p class="question">${card.question}</p><p class="answer">${card.answer}</p></div>`).join('')}</div>`;
        resultsContent.appendChild(flashcardsSection);
    }
}

function updateRecordingUI() {
    if (isRecording) {
        recordBtn.textContent = 'Stop Recording';
        recordBtn.classList.add('is-recording');
        recordingIndicator.classList.remove('hidden');
    } else {
        recordBtn.textContent = 'Start Recording';
        recordBtn.classList.remove('is-recording');
        recordingIndicator.classList.add('hidden');
        recordingTimer.textContent = '00:00';
    }
}

function startTimer() {
    let seconds = 0;
    recordingTimer.textContent = '00:00';
    timerInterval = setInterval(() => {
        seconds++;
        const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
        const secs = (seconds % 60).toString().padStart(2, '0');
        recordingTimer.textContent = `${minutes}:${secs}`;
    }, 1000);
}

// --- Core Workflows ---

function handleSetPassphrase(event) {
  event.preventDefault();
  const newPassphrase = passphraseInput.value;
  if (newPassphrase) {
    currentPassphrase = newPassphrase;
    console.log('✅ Passphrase has been set for this session.');
    passphraseInput.value = '';
    passphraseModal.classList.add('hidden');
    if (activeNoteId) {
      handleLoadNote(activeNoteId);
    }
  }
}

async function handleProcessNote() {
  const content = transcriptTextarea.value;
  if (!content.trim()) {
    alert('Cannot process an empty note.');
    return;
  }
  try {
    console.log('Generating AI insights...');
    resultsContent.innerHTML = '<p>Generating insights...</p>';
    resultsContainer.style.display = 'block';
    const [summary, flashcards] = await Promise.all([
        aiClient.summarize(content),
        aiClient.generateFlashcards(content)
    ]);
    displayAiResults(summary, flashcards);
    console.log('✅ AI insights generated and displayed.');
  } catch (error) {
    console.error('🔥 AI processing failed:', error);
    alert('Could not generate AI insights. See console for details.');
    resultsContainer.style.display = 'none';
  }
}

async function handleSaveAndNewNote() {
    if (activeNoteId && transcriptTextarea.value.trim()) {
        if (!currentPassphrase) {
            alert('Please set a passphrase to save your changes.');
            passphraseModal.classList.remove('hidden');
            passphraseInput.focus();
            return;
        }
        try {
            const encryptedPayload = await crypto.encrypt(transcriptTextarea.value, currentPassphrase);
            const entry = {
                id: activeNoteId,
                title: transcriptTextarea.value.substring(0, 40).split('\n')[0] + '...',
                createdAt: new Date().toISOString(),
                payload: encryptedPayload,
            };
            await db.saveEntry(entry);
            console.log('✅ Note changes saved.');
        } catch (error) {
            console.error('🔥 Failed to save note:', error);
            alert('Error saving note.');
        }
    }
    activeNoteId = null;
    transcriptTextarea.value = '';
    transcriptTextarea.placeholder = 'Your new transcript or pasted notes will appear here...';
    resultsContainer.style.display = 'none';
    resultsContent.innerHTML = '';
    exportCsvBtn.classList.add('hidden');
    exportPdfBtn.classList.add('hidden');
    await renderTimeline();
}

async function handleLoadNote(noteId) {
  if (!currentPassphrase) {
    activeNoteId = noteId;
    alert('Passphrase required to decrypt this note.');
    passphraseModal.classList.remove('hidden');
    passphraseInput.focus();
    return;
  }
  try {
    const entry = await db.getEntryById(noteId);
    if (!entry) return;
    const decryptedContent = await crypto.decrypt(entry.payload, currentPassphrase);
    transcriptTextarea.value = decryptedContent;
    activeNoteId = noteId;
    resultsContainer.style.display = 'none';
    resultsContent.innerHTML = '';
    console.log('✅ Note decrypted and loaded.');
    await renderTimeline();
  } catch (error) {
    console.error('🔥 Decryption failed:', error);
    currentPassphrase = null;
    activeNoteId = null;
    alert('Decryption failed! The passphrase may be incorrect.');
  }
}

async function handleRecordButtonClick() {
  if (isRecording) {
    recorder.stopRecording();
    if (recognitionInstance) speech.stopSpeechRecognition();
    clearInterval(timerInterval);
    isRecording = false;
    updateRecordingUI();
  } else {
    const onAudioStop = (audioBlob) => console.log('Audio Blob received:', audioBlob);
    const onSpeechResult = (text) => { transcriptTextarea.value = text; };
    const onSpeechError = (error) => console.error('Speech recognition error:', error);
    recorder.startRecording(onAudioStop);
    recognitionInstance = speech.startSpeechRecognition(onSpeechResult, onSpeechError);
    isRecording = true;
    startTimer();
    updateRecordingUI();
  }
}

function exportFlashcardsToCsv(flashcards, filename = 'synapse-flashcards.csv') {
  if (!flashcards || flashcards.length === 0) return;
  const headers = ['"Question"', '"Answer"'];
  const rows = flashcards.map(card => [`"${card.question.replace(/"/g, '""')}"`, `"${card.answer.replace(/"/g, '""')}"`]);
  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function exportInsightsToPdf() {
  console.log('📄 Generating PDF...');
  const element = document.getElementById('resultsContent');
  const noteTitle = transcriptTextarea.value.substring(0, 30).split('\n')[0];
  const filename = `Synapse-Insights-${noteTitle.replace(/[^a-z0-9]/gi, '_')}.pdf`;
  const opt = {
    margin: 0.5,
    filename: filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
  };
  html2pdf().from(element).set(opt).save();
}

// --- Event Listeners ---
window.addEventListener('DOMContentLoaded', () => {
  settingsBtn.addEventListener('click', () => {
    passphraseModal.classList.remove('hidden');
    passphraseInput.focus();
  });
  passphraseForm.addEventListener('submit', handleSetPassphrase);
  processBtn.addEventListener('click', handleProcessNote);
  recordBtn.addEventListener('click', handleRecordButtonClick);
  newEntryBtn.addEventListener('click', handleSaveAndNewNote);
  exportCsvBtn.addEventListener('click', () => exportFlashcardsToCsv(latestFlashcards));
  exportPdfBtn.addEventListener('click', exportInsightsToPdf);
  timeline.addEventListener('click', (event) => {
    const entryElement = event.target.closest('.timeline-entry');
    if (entryElement && entryElement.dataset.id) {
      handleLoadNote(entryElement.dataset.id);
    }
  });
  handleSaveAndNewNote(); // Initial render
});