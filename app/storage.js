/* Local project persistence: localStorage metadata + IndexedDB media store. */

const STORAGE_DB = 'studio-executif-media';
const STORAGE_STORE = 'images';
const STORAGE_STATE_KEY = 'studio.pwa.v5.state';
const STORAGE_IDB_PREFIX = '__idb__:';

function STORAGE_openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(STORAGE_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORAGE_STORE)) db.createObjectStore(STORAGE_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

let STORAGE_writeQueue = Promise.resolve();

function STORAGE_enqueueWrite(task) {
  const next = STORAGE_writeQueue.then(task, task);
  STORAGE_writeQueue = next.catch(() => {});
  return next;
}

function STORAGE_tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORAGE_STORE, mode);
      const store = tx.objectStore(STORAGE_STORE);
      const res = fn(store);
      tx.oncomplete = () => resolve(res && 'result' in res ? res.result : true);
      tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    } catch (e) {
      reject(e);
    }
  });
}

export async function compressImageDataUrl(dataUrl, maxDim = 1400, quality = 0.85) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return dataUrl;
  if (typeof document === 'undefined' || typeof Image === 'undefined') return dataUrl;
  return new Promise(resolve => {
    const im = new Image();
    im.onload = () => {
      try {
        const nw = im.naturalWidth || im.width;
        const nh = im.naturalHeight || im.height;
        if (!nw || !nh) { resolve(dataUrl); return; }
        const scale = Math.min(1, maxDim / Math.max(nw, nh));
        const w = Math.max(1, Math.round(nw * scale));
        const h = Math.max(1, Math.round(nh * scale));
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(im, 0, 0, w, h);
        const out = cv.toDataURL('image/jpeg', quality);
        cv.width = 0; cv.height = 0;
        resolve(out && out.length < dataUrl.length ? out : (scale < 1 ? out : dataUrl));
      } catch {
        resolve(dataUrl);
      }
    };
    im.onerror = () => resolve(dataUrl);
    im.src = dataUrl;
  });
}

export function clearStoredImages() {
  return STORAGE_enqueueWrite(async () => {
    const db = await STORAGE_openDb();
    if (!db) return;
    try {
      await STORAGE_tx(db, 'readwrite', store => store.clear());
    } catch {} finally {
      try { db.close(); } catch {}
    }
  });
}

export function saveProjectState(stateSnap) {
  return STORAGE_enqueueWrite(async () => {
    const clone = { ...stateSnap, slides: Array.isArray(stateSnap?.slides) ? stateSnap.slides.map(s => ({ ...s })) : [] };
    const db = await STORAGE_openDb();
    let idbOk = !!db;
    let stripped = false;

    if (db) {
      try {
        await STORAGE_tx(db, 'readwrite', store => {
          store.clear();
          clone.slides.forEach((s, idx) => {
            if (typeof s.image === 'string' && s.image.startsWith('data:image/')) {
              const key = `slide_${idx}`;
              store.put(s.image, key);
              s.image = STORAGE_IDB_PREFIX + key;
            }
          });
        });
      } catch {
        idbOk = false;
      } finally {
        try { db.close(); } catch {}
      }
    }

    if (!idbOk) {
      clone.slides.forEach(s => {
        if (typeof s.image === 'string' && s.image.startsWith('data:image/')) {
          s.image = '';
          stripped = true;
        }
      });
    }

    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(clone));
      return { ok: true, idb: idbOk, stripped };
    } catch {
      try {
        clone.slides.forEach(s => { if (s.image) { s.image = ''; stripped = true; } });
        localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(clone));
        return { ok: true, idb: false, stripped: true };
      } catch {
        return { ok: false, idb: false, stripped: true };
      }
    }
  });
}

export async function loadProjectState() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_STATE_KEY) || 'null');
  } catch {
    return null;
  }
  if (!saved || !Array.isArray(saved.slides)) return saved;

  const needsIdb = saved.slides.some(s => typeof s?.image === 'string' && s.image.startsWith(STORAGE_IDB_PREFIX));
  const hasInline = saved.slides.some(s => typeof s?.image === 'string' && s.image.startsWith('data:image/'));

  if (needsIdb) {
    const db = await STORAGE_openDb();
    if (db) {
      try {
        for (const s of saved.slides) {
          if (typeof s?.image === 'string' && s.image.startsWith(STORAGE_IDB_PREFIX)) {
            const key = s.image.slice(STORAGE_IDB_PREFIX.length);
            const val = await STORAGE_tx(db, 'readonly', store => store.get(key));
            s.image = typeof val === 'string' ? val : '';
          }
        }
      } catch {
        saved.slides.forEach(s => {
          if (typeof s?.image === 'string' && s.image.startsWith(STORAGE_IDB_PREFIX)) s.image = '';
        });
      } finally {
        try { db.close(); } catch {}
      }
    } else {
      saved.slides.forEach(s => {
        if (typeof s?.image === 'string' && s.image.startsWith(STORAGE_IDB_PREFIX)) s.image = '';
      });
    }
  }

  if (hasInline) {
    saveProjectState(saved).catch(() => {});
  }
  return saved;
}
