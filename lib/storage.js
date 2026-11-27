/**
 * Penyimpanan data & file.
 * - Di laptop       : data/db.json + public/uploads (seperti biasa)
 * - Di Vercel       : Vercel Blob (store PRIVATE) — karena disk Vercel tidak bisa ditulis
 * Mode Blob aktif otomatis kalau BLOB_STORE_ID atau BLOB_READ_WRITE_TOKEN tersedia.
 */
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = path.join(ROOT, 'public', 'uploads');
const SEED = require('../data/seed.json');
const DB_PATH = 'data/db.json';

/* Vercel memberi BLOB_STORE_ID (login otomatis/OIDC) atau BLOB_READ_WRITE_TOKEN saat Blob dihubungkan */
const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const onVercel = Boolean(process.env.VERCEL);
const seed = () => JSON.parse(JSON.stringify(SEED));

let blob = null;
const sdk = () => (blob ||= require('@vercel/blob'));

/* ---------- Mode file (laptop) ---------- */
const fileStore = {
  kind: 'file',
  async load() {
    if (!fs.existsSync(DB_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DB_FILE, JSON.stringify(seed(), null, 2));
    }
    try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
    catch {
      const bad = path.join(DATA_DIR, `db.rusak-${Date.now()}.json`);
      fs.renameSync(DB_FILE, bad);
      console.warn(`⚠️  db.json rusak, dipindah ke ${path.basename(bad)} dan dibuat ulang dari seed.`);
      return seed();
    }
  },
  async save(db) {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
  },
  async backup(db, label) {
    const file = path.join(DATA_DIR, `db.backup-${label}-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(db, null, 2));
    return path.basename(file);
  },
  async uploadFile(name, buffer) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buffer);
    return `/uploads/${name}`;
  },
  async serveMedia() { return false; }
};

/* ---------- Mode Vercel Blob ---------- */
const blobStore = {
  kind: 'blob',
  async load(fresh = true) {
    const res = await sdk().get(DB_PATH, { access: 'private', useCache: !fresh });
    if (!res || !res.stream) return null;            // belum ada → pakai seed
    return JSON.parse(await new Response(res.stream).text());
  },
  async save(db) {
    await sdk().put(DB_PATH, JSON.stringify(db), {
      access: 'private', allowOverwrite: true, addRandomSuffix: false,
      contentType: 'application/json', cacheControlMaxAge: 60
    });
  },
  async backup(db, label) {
    const name = `backups/db-${label}-${Date.now()}.json`;
    await sdk().put(name, JSON.stringify(db), { access: 'private', addRandomSuffix: false, contentType: 'application/json' });
    return name;
  },
  async uploadFile(name, buffer, contentType) {
    await sdk().put(`uploads/${name}`, buffer, { access: 'private', addRandomSuffix: false, contentType });
    return `/media/uploads/${name}`;
  },
  /* File private disajikan lewat server, di-cache CDN 1 tahun (nama file unik) */
  async serveMedia(pathname, res) {
    const r = await sdk().get(pathname, { access: 'private' });
    if (!r || !r.stream) return false;
    res.setHeader('Content-Type', r.blob.contentType || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (r.blob.size) res.setHeader('Content-Length', r.blob.size);
    Readable.fromWeb(r.stream).pipe(res);
    return true;
  }
};

/* Di Vercel tanpa Blob: situs tetap tampil (pakai data awal), admin tidak bisa menyimpan */
const readOnlyStore = {
  kind: 'readonly',
  async load() { return null; },
  async save() { throw Object.assign(new Error('NO_STORAGE'), { code: 'NO_STORAGE' }); },
  async backup() { return ''; },
  async uploadFile() { throw Object.assign(new Error('NO_STORAGE'), { code: 'NO_STORAGE' }); },
  async serveMedia() { return false; }
};

const store = useBlob ? blobStore : onVercel ? readOnlyStore : fileStore;
store.seed = seed;
store.onVercel = onVercel;
module.exports = store;
