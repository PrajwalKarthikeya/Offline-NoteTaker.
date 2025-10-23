// db.js

const DB_NAME = 'synapse-notes-db';
const STORE_NAME = 'notes';

/**
 * Opens and initializes the IndexedDB database.
 * This is the core connection function.
 * @returns {Promise<IDBDatabase>} A promise that resolves with the database object.
 */
function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = (event) => {
      // This event fires if the database version changes or is created for the first time.
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = (event) => {
      reject('Error opening database: ' + event.target.errorCode);
    };
  });
}

/**
 * Saves or updates a note in the database.
 * @param {object} entry - The note object to save. Must have an 'id' property.
 * @returns {Promise<void>}
 */
export async function saveEntry(entry) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(entry);

    transaction.oncomplete = () => resolve();
    transaction.onerror = (event) => reject('Transaction error: ' + event.target.error);
  });
}

/**
 * Retrieves all notes from the database.
 * @returns {Promise<Array<object>>} A promise that resolves with an array of all notes.
 */
export async function getAllEntries() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = (event) => reject('Request error: ' + event.target.error);
  });
}

/**
 * Retrieves a single note by its ID.
 * @param {string} id - The ID of the note to retrieve.
 * @returns {Promise<object>}
 */
export async function getEntryById(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result);
    request.onerror = (event) => reject('Request error: ' + event.target.error);
  });
}

/**
 * Deletes a note by its ID.
 * @param {string} id - The ID of the note to delete.
 * @returns {Promise<void>}
 */
export async function deleteEntryById(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    transaction.oncomplete = () => resolve();
    transaction.onerror = (event) => reject('Transaction error: ' + event.target.error);
  });
}