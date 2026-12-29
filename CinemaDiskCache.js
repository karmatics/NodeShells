/**
 * CinemaDiskCache — Saves & loads rendered Cinema chapter frames as real .webp files
 * in a user-chosen disk directory (File System Access API) + IndexedDB fallback cache.
 * Allows resuming, reloading, and looping any subset of chapters without re-rendering.
 */
class CinemaDiskCache {
  static DB_NAME = 'NodeShellsCinemaDB';
  static STORE_NAME = 'chapters';

  constructor() {
    this.dirHandle = null;
    this.dirName = null;
    this._dbPromise = null;
  }

  hasFolderAccess() {
    return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
  }

  async pickDirectory() {
    if (!this.hasFolderAccess()) return null;
    try {
      const handle = await window.showDirectoryPicker({ mode: 'readwrite', id: 'nodeshells-cinema-frames' });
      this.dirHandle = handle;
      this.dirName = handle.name || 'Selected Folder';
      return this.dirHandle;
    } catch (e) {
      if (e && e.name === 'AbortError') return null;
      throw e;
    }
  }

  _openDB() {
    if (this._dbPromise) return this._dbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    this._dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(CinemaDiskCache.DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(CinemaDiskCache.STORE_NAME)) {
            db.createObjectStore(CinemaDiskCache.STORE_NAME, { keyPath: 'shotId' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return this._dbPromise;
  }

  async _dataUrlToBlob(dataUrl) {
    const res = await fetch(dataUrl);
    return await res.blob();
  }

  async _blobToImg(blob) {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    await new Promise((res) => { img.onload = res; img.onerror = res; });
    return { url, img };
  }

  /**
   * Persists a rendered chapter (`shotId`, metadata, and WebP frames) to the chosen
   * disk folder (if connected) AND IndexedDB for fast session persistence.
   */
  async saveChapter(shotId, clipData, onProgress = null) {
    const blobs = [];
    const labels = [];
    const frames = clipData.frames || [];

    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const blob = f.blob || await this._dataUrlToBlob(f.src);
      blobs.push(blob);
      labels.push(f.label || '');
    }

    // 1. Write real .webp files + chapter.json to disk folder if chosen
    if (this.dirHandle) {
      try {
        const subDir = await this.dirHandle.getDirectoryHandle(shotId, { create: true });
        for (let i = 0; i < blobs.length; i++) {
          const fname = `frame_${String(i).padStart(4, '0')}.webp`;
          const fh = await subDir.getFileHandle(fname, { create: true });
          const writable = await fh.createWritable();
          await writable.write(blobs[i]);
          await writable.close();
          if (onProgress && (i % 8 === 0 || i === blobs.length - 1)) {
            onProgress(i + 1, blobs.length);
          }
        }
        const metaFh = await subDir.getFileHandle('chapter.json', { create: true });
        const mw = await metaFh.createWritable();
        await mw.write(JSON.stringify({
          shotId,
          label: clipData.label,
          width: clipData.width,
          height: clipData.height,
          fps: clipData.fps,
          frameCount: blobs.length,
          labels,
          savedAt: new Date().toISOString()
        }, null, 2));
        await mw.close();
      } catch (err) {
        console.warn('CinemaDiskCache folder write failed:', err);
      }
    }

    // 2. Also store in IndexedDB so clips survive page refresh automatically
    try {
      const db = await this._openDB();
      if (db) {
        const tx = db.transaction(CinemaDiskCache.STORE_NAME, 'readwrite');
        tx.objectStore(CinemaDiskCache.STORE_NAME).put({
          shotId,
          label: clipData.label,
          width: clipData.width,
          height: clipData.height,
          fps: clipData.fps,
          labels,
          blobs,
          savedAt: Date.now()
        });
      }
    } catch (err) {
      console.warn('CinemaDiskCache IDB write failed:', err);
    }
  }

  /**
   * Loads all chapter folders from the currently picked disk directory.
   */
  async loadAllFromFolder(knownShotIds = []) {
    if (!this.dirHandle) return [];
    const loaded = [];
    for await (const [name, handle] of this.dirHandle.entries()) {
      if (handle.kind !== 'directory') continue;
      if (knownShotIds.length && !knownShotIds.includes(name)) continue;
      try {
        const metaFh = await handle.getFileHandle('chapter.json');
        const metaFile = await metaFh.getFile();
        const meta = JSON.parse(await metaFile.text());
        const frames = [];
        for (let i = 0; i < (meta.frameCount || 0); i++) {
          const fh = await handle.getFileHandle(`frame_${String(i).padStart(4, '0')}.webp`);
          const file = await fh.getFile();
          const { url, img } = await this._blobToImg(file);
          frames.push({ src: url, blob: file, img, label: (meta.labels && meta.labels[i]) || meta.label || name });
        }
        if (frames.length) {
          loaded.push({
            shotId: meta.shotId || name,
            label: meta.label || name,
            width: meta.width || frames[0].img.naturalWidth || 1280,
            height: meta.height || frames[0].img.naturalHeight || 720,
            fps: meta.fps || 24,
            frames
          });
        }
      } catch (e) {
        // Ignore non-chapter subdirectories
      }
    }
    return loaded;
  }

  /**
   * Loads any cached chapters from IndexedDB (fast zero-dialog restore).
   */
  async loadAllFromDB() {
    const db = await this._openDB();
    if (!db) return [];
    const records = await new Promise((resolve) => {
      try {
        const tx = db.transaction(CinemaDiskCache.STORE_NAME, 'readonly');
        const req = tx.objectStore(CinemaDiskCache.STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (e) {
        resolve([]);
      }
    });

    const loaded = [];
    for (const rec of records) {
      if (!rec || !rec.blobs || !rec.blobs.length) continue;
      const frames = [];
      for (let i = 0; i < rec.blobs.length; i++) {
        const blob = rec.blobs[i];
        const { url, img } = await this._blobToImg(blob);
        frames.push({ src: url, blob, img, label: (rec.labels && rec.labels[i]) || rec.label || rec.shotId });
      }
      loaded.push({
        shotId: rec.shotId,
        label: rec.label || rec.shotId,
        width: rec.width || 1280,
        height: rec.height || 720,
        fps: rec.fps || 24,
        frames
      });
    }
    return loaded;
  }

  async clearDB() {
    const db = await this._openDB();
    if (!db) return;
    try {
      const tx = db.transaction(CinemaDiskCache.STORE_NAME, 'readwrite');
      tx.objectStore(CinemaDiskCache.STORE_NAME).clear();
    } catch (e) {}
  }
}

globalThis.CinemaDiskCache = CinemaDiskCache;
if (typeof module !== 'undefined' && module.exports) module.exports = CinemaDiskCache;