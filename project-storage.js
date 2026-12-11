/* Verified project persistence. Legacy localStorage is retained as a recovery copy. */
function createPoligonProjectStore(options = {}) {
  const key = options.key || 'poligon-v1';
  const dbName = options.dbName || 'poligon-projects-v2';
  let idb, basic;
  try { idb = options.indexedDB || globalThis.indexedDB; } catch {}
  try { basic = options.localStorage || globalThis.localStorage; } catch {}
  let opening = null, queue = Promise.resolve(), revision = 0;

  function database() {
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      if (!idb) { reject(new Error('Extended browser storage is unavailable.')); return; }
      let settled = false;
      const request = idb.open(dbName, 1);
      const timer = setTimeout(() => fail(new Error('Browser storage did not respond. Close other Poligon tabs and retry.')), 5000);
      function fail(error) {
        if (settled) return;
        settled = true; clearTimeout(timer); reject(error);
      }
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('projects')) request.result.createObjectStore('projects');
      };
      request.onblocked = () => fail(new Error('Close other Poligon tabs and retry saving.'));
      request.onerror = () => fail(request.error || new Error('Could not open browser storage.'));
      request.onsuccess = () => {
        if (settled) { request.result.close(); return; }
        settled = true; clearTimeout(timer);
        const db = request.result;
        db.onversionchange = () => { db.close(); opening = null; };
        resolve(db);
      };
    }).catch(error => { opening = null; throw error; });
    return opening;
  }

  async function readExtended() {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readonly');
      const request = tx.objectStore('projects').get('current');
      let record;
      request.onsuccess = () => { record = request.result; };
      tx.oncomplete = () => resolve(record);
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('Could not read saved project.'));
    });
  }

  async function writeExtended(raw) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readwrite');
      const store = tx.objectStore('projects');
      let verified = false;
      store.put(raw, 'current');
      const check = store.get('current');
      check.onsuccess = () => {
        verified = check.result === raw;
        if (!verified) tx.abort();
      };
      tx.oncomplete = () => verified ? resolve() : reject(new Error('Project verification failed.'));
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('Project was not saved.'));
    });
  }

  function savedAt(raw) {
    try {
      const value = JSON.parse(raw).__poligonSavedAt;
      return Number.isSafeInteger(value) && value > 0 ? value : 0;
    } catch { return 0; }
  }

  async function load() {
    const errors = [];
    let legacy = null, extended = null, legacyRead = false, extendedRead = false;
    try { legacy = basic.getItem(key); legacyRead = true; } catch (error) { errors.push(error); }
    try { extended = await readExtended(); extendedRead = true; } catch (error) { errors.push(error); }
    if (!legacyRead && !extendedRead) throw new Error('Neither browser storage location could be read. Existing data has not been changed.');
    if (extended != null && typeof extended !== 'string') throw new Error('The extended project record is invalid. Existing data has not been changed.');
    const useExtended = extended != null && (legacy == null || savedAt(extended) > savedAt(legacy));
    const raw = useExtended ? extended : legacy;
    revision = raw == null ? 0 : savedAt(raw);
    return {raw, backend: useExtended ? 'IndexedDB' : 'localStorage', errors, unverifiedExtended: !extendedRead};
  }

  function save(project) {
    // Capture immediately, then serialize writes so rapid edits cannot finish out of order.
    revision = Math.max(Date.now(), revision + 1);
    const raw = JSON.stringify({...project, __poligonSavedAt: revision});
    const job = queue.then(async () => {
      try {
        await writeExtended(raw);
        return {raw, backend: 'IndexedDB'};
      } catch (extendedError) {
        try {
          basic.setItem(key, raw);
          if (basic.getItem(key) !== raw) throw new Error('Basic storage verification failed.');
          return {raw, backend: 'localStorage'};
        } catch (basicError) {
          const error = new Error('Both browser storage methods failed.');
          error.details = 'Extended storage: ' + String(extendedError.message || extendedError) +
            '\nBasic storage: ' + String(basicError.message || basicError);
          throw error;
        }
      }
    });
    queue = job.catch(() => {});
    return job;
  }
  return {load, save};
}
