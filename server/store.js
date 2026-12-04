import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IS_VERCEL = Boolean(process.env.VERCEL);
const BUNDLED_DB_PATH = path.join(__dirname, 'data', 'twibbons.json');

export const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'bingkaikita-data')
  : path.join(__dirname, 'data');
export const UPLOADS_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'bingkaikita-uploads')
  : path.join(__dirname, 'uploads');
export const FRAMES_DIR = path.join(UPLOADS_DIR, 'frames');
export const THUMBNAILS_DIR = path.join(UPLOADS_DIR, 'thumbnails');
export const DB_PATH = path.join(DATA_DIR, 'twibbons.json');

export const CATEGORIES = [
  'Hari Besar Nasional',
  'Pendidikan',
  'Komunitas',
  'Keagamaan',
  'Acara & Event',
  'Sosial & Lingkungan',
];

export function ensureDirectories() {
  for (const dir of [DATA_DIR, UPLOADS_DIR, FRAMES_DIR, THUMBNAILS_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
  if (IS_VERCEL && !fs.existsSync(DB_PATH) && fs.existsSync(BUNDLED_DB_PATH)) {
    fs.copyFileSync(BUNDLED_DB_PATH, DB_PATH);
  }
}

export function readTwibbons() {
  ensureDirectories();
  const targetPath = fs.existsSync(DB_PATH) ? DB_PATH : BUNDLED_DB_PATH;
  if (!fs.existsSync(targetPath)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(targetPath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeTwibbons(items) {
  ensureDirectories();
  fs.writeFileSync(DB_PATH, JSON.stringify(items, null, 2), 'utf-8');
}

export function slugify(text) {
  return String(text || 'twibbon')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'twibbon';
}
