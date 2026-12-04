import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  FRAMES_DIR,
  THUMBNAILS_DIR,
  UPLOADS_DIR,
  ensureDirectories,
  readTwibbons,
  slugify,
  writeTwibbons,
} from './store.js';
import { seedIfEmpty } from './seed.js';
import {
  attachUserRole,
  createAdminSession,
  requireAdmin,
  requireUser,
  revokeAdminSession,
  verifyAdminCredentials,
} from './middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

ensureDirectories();
if (!process.env.VERCEL) {
  seedIfEmpty();
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());
app.use('/api', attachUserRole);

// Allow cross-origin canvas access for uploaded frame/thumbnail assets
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'thumbnail') {
      cb(null, THUMBNAILS_DIR);
    } else {
      cb(null, FRAMES_DIR);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const base = slugify(path.basename(file.originalname || 'twibbon', ext));
    cb(null, `${base}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'frame') {
      const isPng =
        file.mimetype === 'image/png' ||
        path.extname(file.originalname || '').toLowerCase() === '.png';
      if (!isPng) {
        return cb(new Error('Frame Twibbon harus berformat PNG transparan (.png).'));
      }
      return cb(null, true);
    }
    if (file.fieldname === 'thumbnail') {
      const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
      if (!allowed.includes(file.mimetype)) {
        return cb(new Error('Thumbnail harus berupa gambar PNG, JPG, atau WebP.'));
      }
      return cb(null, true);
    }
    return cb(null, false);
  },
});

function removeUploadIfLocal(urlPath) {
  if (!urlPath || typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/')) {
    return;
  }
  const rel = urlPath.replace(/^\/uploads\//, '');
  const fullPath = path.join(UPLOADS_DIR, rel);
  if (fullPath.startsWith(UPLOADS_DIR) && fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // Ignore cleanup errors
    }
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, categories: CATEGORIES });
});

app.post('/api/admin/login', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');

  if (!verifyAdminCredentials(username, password)) {
    return res.status(401).json({
      error: 'Nama pengguna atau kata sandi Admin salah.',
    });
  }

  const token = createAdminSession(username);
  return res.json({ token, role: 'admin', username });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  revokeAdminSession(req.auth?.token);
  return res.json({ ok: true });
});

app.get('/api/admin/session', (req, res) => {
  if (req.auth?.role === 'admin') {
    return res.json({ authenticated: true, role: 'admin', username: req.auth.username });
  }
  return res.json({ authenticated: false, role: 'user' });
});

app.get('/api/categories', requireUser, (_req, res) => {
  res.json({ categories: CATEGORIES });
});

app.get('/api/twibbons', requireUser, (req, res) => {
  const { active, category, q } = req.query;
  let items = readTwibbons();

  // Public users only see active twibbons; admins can view all
  if (req.auth?.role !== 'admin') {
    items = items.filter((item) => item.active !== false);
  } else if (active === 'true') {
    items = items.filter((item) => item.active !== false);
  } else if (active === 'false') {
    items = items.filter((item) => item.active === false);
  }

  if (category && category !== 'Semua') {
    items = items.filter((item) => item.category === category);
  }

  if (q && String(q).trim() !== '') {
    const keyword = String(q).trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(keyword) ||
        item.description.toLowerCase().includes(keyword) ||
        item.category.toLowerCase().includes(keyword)
    );
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ twibbons: items, categories: CATEGORIES });
});

app.get('/api/twibbons/:id', requireUser, (req, res) => {
  const items = readTwibbons();
  const item = items.find((t) => t.id === req.params.id);
  if (!item || (req.auth?.role !== 'admin' && item.active === false)) {
    return res.status(404).json({ error: 'Desain Twibbon tidak ditemukan.' });
  }
  return res.json({ twibbon: item });
});

app.post('/api/twibbons/:id/use', requireUser, (req, res) => {
  const items = readTwibbons();
  const index = items.findIndex((t) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Desain Twibbon tidak ditemukan.' });
  }
  items[index].usageCount = (items[index].usageCount || 0) + 1;
  items[index].updatedAt = new Date().toISOString();
  writeTwibbons(items);
  return res.json({ twibbon: items[index] });
});

const uploadFields = upload.fields([
  { name: 'frame', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
]);

app.post('/api/twibbons', requireAdmin, (req, res) => {
  uploadFields(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Gagal mengunggah berkas.' });
    }

    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const category = String(req.body.category || CATEGORIES[0]).trim();
    const active = req.body.active === 'false' ? false : true;

    const frameFile = req.files?.frame?.[0];
    const thumbFile = req.files?.thumbnail?.[0];

    if (!name) {
      return res.status(400).json({ error: 'Nama kegiatan atau Twibbon wajib diisi.' });
    }
    if (!frameFile) {
      return res.status(400).json({ error: 'File frame PNG transparan wajib diunggah.' });
    }

    const items = readTwibbons();
    let id = slugify(name);
    if (items.some((t) => t.id === id)) {
      id = `${id}-${Date.now().toString().slice(-4)}`;
    }

    const frameUrl = `/uploads/frames/${frameFile.filename}`;
    const thumbnailUrl = thumbFile
      ? `/uploads/thumbnails/${thumbFile.filename}`
      : frameUrl;

    const now = new Date().toISOString();
    const newItem = {
      id,
      name,
      description:
        description || `Bingkai Twibbon resmi untuk kegiatan ${name}.`,
      category: CATEGORIES.includes(category) ? category : CATEGORIES[0],
      frameUrl,
      thumbnailUrl,
      active,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    items.unshift(newItem);
    writeTwibbons(items);
    return res.status(201).json({ twibbon: newItem });
  });
});

app.put('/api/twibbons/:id', requireAdmin, (req, res) => {
  uploadFields(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Gagal mengunggah berkas.' });
    }

    const items = readTwibbons();
    const index = items.findIndex((t) => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Desain Twibbon tidak ditemukan.' });
    }

    const existing = items[index];
    const name = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
    const description =
      req.body.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;
    const category =
      req.body.category !== undefined ? String(req.body.category).trim() : existing.category;
    const active =
      req.body.active !== undefined
        ? req.body.active === true || req.body.active === 'true'
        : existing.active;

    if (!name) {
      return res.status(400).json({ error: 'Nama kegiatan atau Twibbon tidak boleh kosong.' });
    }

    const frameFile = req.files?.frame?.[0];
    const thumbFile = req.files?.thumbnail?.[0];

    let frameUrl = existing.frameUrl;
    let thumbnailUrl = existing.thumbnailUrl;

    if (frameFile) {
      const oldFrame = existing.frameUrl;
      frameUrl = `/uploads/frames/${frameFile.filename}`;
      if (existing.thumbnailUrl === oldFrame && !thumbFile) {
        thumbnailUrl = frameUrl;
      }
      removeUploadIfLocal(oldFrame);
    }

    if (thumbFile) {
      if (existing.thumbnailUrl !== existing.frameUrl) {
        removeUploadIfLocal(existing.thumbnailUrl);
      }
      thumbnailUrl = `/uploads/thumbnails/${thumbFile.filename}`;
    }

    items[index] = {
      ...existing,
      name,
      description,
      category: CATEGORIES.includes(category) ? category : existing.category,
      active,
      frameUrl,
      thumbnailUrl,
      updatedAt: new Date().toISOString(),
    };

    writeTwibbons(items);
    return res.json({ twibbon: items[index] });
  });
});

app.patch('/api/twibbons/:id/toggle', requireAdmin, (req, res) => {
  const items = readTwibbons();
  const index = items.findIndex((t) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Desain Twibbon tidak ditemukan.' });
  }
  items[index].active = !items[index].active;
  items[index].updatedAt = new Date().toISOString();
  writeTwibbons(items);
  return res.json({ twibbon: items[index] });
});

app.delete('/api/twibbons/:id', requireAdmin, (req, res) => {
  const items = readTwibbons();
  const index = items.findIndex((t) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Desain Twibbon tidak ditemukan.' });
  }
  const [removed] = items.splice(index, 1);
  removeUploadIfLocal(removed.frameUrl);
  if (removed.thumbnailUrl !== removed.frameUrl) {
    removeUploadIfLocal(removed.thumbnailUrl);
  }
  writeTwibbons(items);
  return res.json({ deleted: removed.id });
});

// Serve built frontend in production (local non-Vercel)
if (!process.env.VERCEL && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    return res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`BingkaiKita server running at http://localhost:${PORT}`);
  });
}

export default app;
