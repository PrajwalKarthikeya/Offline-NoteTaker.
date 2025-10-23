// aiClient.js

// --- Summarizer Section (from Part 1) ---

// In aiClient.js

// --- Summarizer Section ---

function fallbackSummarize(text, numSentences = 3) {
  if (!text) return [];
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
  const wordFrequencies = {};
  const words = text.replace(/[^\w\s]/g, '').toLowerCase().split(/\s+/);
  words.forEach(word => {
    if (word.length > 3) {
      wordFrequencies[word] = (wordFrequencies[word] || 0) + 1;
    }
  });
  const sentenceScores = sentences.map(sentence => {
    const sentenceWords = sentence.replace(/[^\w\s]/g, '').toLowerCase().split(/\s+/);
    const score = sentenceWords.reduce((acc, word) => acc + (wordFrequencies[word] || 0), 0);
    return { sentence, score };
  });
  return sentenceScores
    .sort((a, b) => b.score - a.score)
    .slice(0, numSentences)
    .map(item => item.sentence.trim());
}

/**
 * NEW: A fallback TL;DR generator.
 * It simply returns the single most important sentence.
 * @param {string} text - The full text.
 * @returns {string} The single most important sentence.
 */
function fallbackTldr(text) {
  const topSentence = fallbackSummarize(text, 1);
  return topSentence.length > 0 ? topSentence[0] : "";
}

/**
 * UPDATED: Main summarizer function (Adapter Pattern).
 * @param {string} text - The text to summarize.
 * @returns {Promise<{bullets: string[], tldr: string}>} A promise resolving to an object with summary bullets and a TL;DR.
 */
export async function summarize(text) {
  if (window.ai && window.ai.summarize) {
    console.log('🤖 Using built-in Chrome AI for summarization...');
    // TODO: Replace with the actual Chrome Built-in AI call.
    return {
      bullets: ["This is a mock summary from the built-in AI.", "It would be much higher quality."],
      tldr: "This is the single most important sentence from the mock AI."
    };
  } else {
    console.log('🧠 Using fallback local summarizer...');
    const summary = {
        bullets: fallbackSummarize(text, 3),
        tldr: fallbackTldr(text)
    };
    return Promise.resolve(summary);
  }
}
// --- NEW: Flashcard Section ---

/**
 * A fallback flashcard generator.
 * Takes the most important sentences and creates "fill-in-the-blank" questions.
 * @param {string} text - The full text to generate flashcards from.
 * @returns {{question: string, answer: string}[]} An array of flashcard objects.
 */
function fallbackGenerateFlashcards(text) {
  const topSentences = fallbackSummarize(text, 5); // Get 5 best sentences for flashcards
  const flashcards = [];
  const commonWords = new Set(['the', 'and', 'but', 'for', 'from', 'with', 'this', 'that']);

  topSentences.forEach(sentence => {
    const words = sentence.split(' ');
    // Find the first long, non-common word to use as the answer.
    const answerIndex = words.findIndex(word => word.length > 5 && !commonWords.has(word.toLowerCase()));

    if (answerIndex !== -1) {
      const answer = words[answerIndex].replace(/[.,!?]/g, '');
      const question = words.map((word, i) => i === answerIndex ? '_____' : word).join(' ');
      flashcards.push({ question, answer });
    }
  });
  return flashcards;
}

export async function generateFlashcards(text) {
  if (window.ai && window.ai.generateFlashcards) {
    console.log('🤖 Using built-in Chrome AI for flashcards...');
    // TODO: Replace with the actual Chrome Built-in AI call.
    return [
      { question: "What is the primary benefit of on-device AI?", answer: "Enhanced privacy and reduced latency." },
      { question: "Which model enables client-side AI?", answer: "Gemini Nano." }
    ];
  } else {
    console.log('🧠 Using fallback local flashcard generator...');
    return Promise.resolve(fallbackGenerateFlashcards(text));
  }
}

// --- NEW: Placeholder Functions ---

/**
 * Placeholder for audio transcription.
 * @param {Blob} audioBlob - The audio file to transcribe.
 * @returns {Promise<string|null>}
 */
export async function transcribeAudio(audioBlob) {
  if (window.ai && window.ai.transcribe) {
    console.log('🤖 Using built-in Chrome AI for transcription...');
    // TODO: Replace with the actual Chrome Built-in AI call.
    return "This is a mock transcription from the built-in AI.";
  } else {
    console.warn('Transcription fallback not implemented; requires manual input or Web Speech API result.');
    return null;
  }
}

/**
 * Placeholder for translation.
 * @param {string} text - The text to translate.
 * @param {string} targetLang - The language to translate to (e.g., 'es').
 * @returns {Promise<string|null>}
 */
export async function translate(text, targetLang) {
    if (window.ai && window.ai.translate) {
        console.log('🤖 Using built-in Chrome AI for translation...');
        // TODO: Replace with the actual Chrome Built-in AI call.
        return `This is a mock translation to ${targetLang}.`;
    } else {
        console.warn('Translation fallback not available.');
        return text; // Return original text as fallback
    }
}