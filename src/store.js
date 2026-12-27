// Autosave. The project goes in localStorage, uploaded files in IndexedDB.
// Both can be missing (private windows, embeds): the editor then runs in memory.
// The keys keep the project's first name, so work saved before the rename still opens.
const KEY = 'launchreel:project', DB = 'launchreel', memory = new Map();

let opening;
const open = () => (opening ||= new Promise(done => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => done(r.result);
    r.onerror = r.onblocked = () => done(null);
  } catch { done(null); }
}));

export async function putFile(id, blob) {
  memory.set(id, blob);
  const db = await open();
  if (!db) return false;
  return new Promise(done => {
    try {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').put(blob, id);
      tx.oncomplete = () => done(true);
      tx.onerror = tx.onabort = () => done(false);
    } catch { done(false); }
  });
}

export async function getFile(id) {
  if (memory.has(id)) return memory.get(id);
  const db = await open();
  if (!db) return null;
  return new Promise(done => {
    try {
      const r = db.transaction('files').objectStore('files').get(id);
      r.onsuccess = () => { if (r.result) memory.set(id, r.result); done(r.result || null); };
      r.onerror = () => done(null);
    } catch { done(null); }
  });
}

export function saveProject(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch { return false; } }
export function loadProject() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
