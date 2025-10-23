// crypto.js

// --- Configuration ---
// These are standard parameters for the PBKDF2 key derivation function.
const PBKDF2_ITERATIONS = 250000;
const SALT_LENGTH_BYTES = 16;
const IV_LENGTH_BYTES = 12;

// --- Core Crypto Functions ---

/**
 * Derives a strong cryptographic key from a user's passphrase.
 * @param {string} passphrase - The user's secret password.
 * @param {Uint8Array} salt - A random salt.
 * @returns {Promise<CryptoKey>} A promise that resolves with an AES-GCM key.
 */
async function deriveKey(passphrase, salt) {
  const encoder = new TextEncoder();
  // Import the passphrase as a raw key material.
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  // Derive a 256-bit AES-GCM key using PBKDF2.
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true, // The key is extractable, though we won't be doing that.
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a plaintext string using AES-GCM.
 * @param {string} plaintext - The text to encrypt.
 * @param {CryptoKey} key - The encryption key from deriveKey.
 * @returns {Promise<{salt: string, iv: string, ciphertext: string}>} An object with base64 encoded salt, iv, and ciphertext.
 */
export async function encrypt(plaintext, passphrase) {
  const encoder = new TextEncoder();
  // Generate a random salt for the key derivation.
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH_BYTES));
  // Generate the encryption key.
  const key = await deriveKey(passphrase, salt);
  // Generate a random Initialization Vector (IV).
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH_BYTES));
  
  // Encrypt the data.
  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    encoder.encode(plaintext)
  );

  // Return all parts as base64 strings so they can be stored in IndexedDB.
  return {
    salt: arrayBufferToBase64(salt.buffer),
    iv: arrayBufferToBase64(iv.buffer),
    ciphertext: arrayBufferToBase64(ciphertextBuffer),
  };
}

/**
 * Decrypts a base64 encoded ciphertext string using AES-GCM.
 * @param {{salt: string, iv: string, ciphertext: string}} encryptedData - The object from the encrypt function.
 * @param {string} passphrase - The user's secret password.
 * @returns {Promise<string>} The original plaintext.
 */
export async function decrypt(encryptedData, passphrase) {
  const decoder = new TextDecoder();
  // Convert the base64 strings back to their binary representations (ArrayBuffers).
  const salt = base64ToArrayBuffer(encryptedData.salt);
  const iv = base64ToArrayBuffer(encryptedData.iv);
  const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
  
  // Derive the same key used for encryption using the stored salt.
  const key = await deriveKey(passphrase, salt);
  
  // Decrypt the data.
  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    ciphertext
  );

  return decoder.decode(decryptedBuffer);
}


// --- Helper Functions ---
// These are standard functions to convert between ArrayBuffer (binary data) and Base64 (text).

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary_string = window.atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
}