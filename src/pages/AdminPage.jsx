import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  adminLogin,
  adminLogout,
  checkAdminSession,
  createTwibbon,
  deleteTwibbon,
  fetchTwibbons,
  toggleTwibbonStatus,
  updateTwibbon,
} from '../lib/api';
import QrCodeModal from '../components/QrCodeModal';

const EMPTY_FORM = {
  name: '',
  description: '',
  category: 'Keagamaan',
  active: true,
};

export default function AdminPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [twibbons, setTwibbons] = useState([]);
  const [categories, setCategories] = useState([
    'Hari Besar Nasional',
    'Pendidikan',
    'Komunitas',
    'Keagamaan',
    'Acara & Event',
    'Sosial & Lingkungan',
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [qrTarget, setQrTarget] = useState(null);

  // Form state (create or edit)
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [frameFile, setFrameFile] = useState(null);
  const [framePreview, setFramePreview] = useState('');
  const [thumbFile, setThumbFile] = useState(null);
  const [thumbPreview, setThumbPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTwibbons();
      setTwibbons(data.twibbons || []);
      if (data.categories?.length) {
        setCategories(data.categories);
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat data Twibbon.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    checkAdminSession()
      .then((res) => {
        if (cancelled) return;
        const ok = Boolean(res?.authenticated && res?.role === 'admin');
        setIsAdmin(ok);
        if (ok) loadData();
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await adminLogin(loginUser.trim(), loginPass);
      setIsAdmin(true);
      setLoginPass('');
      await loadData();
    } catch (err) {
      setLoginError(err.message || 'Gagal masuk sebagai Admin.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    setIsAdmin(false);
    setTwibbons([]);
  };

  const stats = useMemo(() => {
    const total = twibbons.length;
    const active = twibbons.filter((t) => t.active !== false).length;
    const totalUsage = twibbons.reduce((sum, t) => sum + (t.usageCount || 0), 0);
    return { total, active, totalUsage };
  }, [twibbons]);

  const resetForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: categories[0] || 'Keagamaan' });
    setFrameFile(null);
    setFramePreview('');
    setThumbFile(null);
    setThumbPreview('');
  };

  const handleEditClick = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      category: item.category,
      active: item.active !== false,
    });
    setFrameFile(null);
    setFramePreview(item.frameUrl);
    setThumbFile(null);
    setThumbPreview(item.thumbnailUrl !== item.frameUrl ? item.thumbnailUrl : '');
    setError('');
    setSuccessMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFrameChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'image/png' && !file.name.toLowerCase().endsWith('.png')) {
      setError('File frame harus berformat PNG transparan (.png).');
      return;
    }
    setError('');
    setFrameFile(file);
    setFramePreview(URL.createObjectURL(file));
  };

  const handleThumbChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Thumbnail harus berupa file gambar (PNG, JPG, atau WebP).');
      return;
    }
    setError('');
    setThumbFile(file);
    setThumbPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!form.name.trim()) {
      setError('Nama kegiatan atau Twibbon wajib diisi.');
      return;
    }
    if (!editingId && !frameFile) {
      setError('Silakan unggah file frame PNG transparan terlebih dahulu.');
      return;
    }

    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('description', form.description.trim());
    fd.append('category', form.category);
    fd.append('active', String(form.active));
    if (frameFile) fd.append('frame', frameFile);
    if (thumbFile) fd.append('thumbnail', thumbFile);

    setSubmitting(true);
    try {
      if (editingId) {
        await updateTwibbon(editingId, fd);
        setSuccessMsg('Desain Twibbon berhasil diperbarui.');
      } else {
        await createTwibbon(fd);
        setSuccessMsg('Desain Twibbon baru berhasil ditambahkan!');
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan desain Twibbon.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (item) => {
    setError('');
    try {
      const res = await toggleTwibbonStatus(item.id);
      setTwibbons((prev) =>
        prev.map((t) => (t.id === item.id ? res.twibbon : t))
      );
    } catch (err) {
      setError(err.message || 'Gagal mengubah status.');
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus desain "${item.name}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    setError('');
    setSuccessMsg('');
    try {
      await deleteTwibbon(item.id);
      setTwibbons((prev) => prev.filter((t) => t.id !== item.id));
      if (editingId === item.id) resetForm();
      setSuccessMsg(`Desain "${item.name}" telah dihapus.`);
    } catch (err) {
      setError(err.message || 'Gagal menghapus desain.');
    }
  };

  if (authChecking) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-600">
        Memeriksa sesi Admin...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-navy-900 text-white flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 text-center">
            Masuk Panel Admin
          </h1>
          <p className="text-sm text-slate-600 text-center mt-1">
            Halaman ini khusus untuk pemilik website mengelola desain Twibbon dan QR Code.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs sm:text-sm font-semibold text-rose-800 text-center">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-bold text-navy-900 mb-1.5">
                Nama Pengguna
              </label>
              <input
                type="text"
                required
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="admin"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-navy-900 mb-1.5">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-2xl bg-navy-900 hover:bg-navy-800 disabled:bg-slate-300 text-white font-bold text-sm sm:text-base shadow-sm cursor-pointer"
            >
              {loggingIn ? 'Memeriksa...' : 'Masuk sebagai Admin'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500">
            Pengguna biasa tidak perlu login — langsung menuju{' '}
            <Link to="/setup" className="text-sky-700 font-bold hover:underline">
              halaman pasang Twibbon
            </Link>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold mb-2">
            <ShieldCheck className="w-4 h-4 text-sky-600" />
            Dashboard Pemilik Website
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
            Panel Admin Twibbon
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Kelola desain Twibbon, unggah frame PNG transparan, buat QR Code, dan pantau penggunaan.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy-900 font-bold text-sm shadow-sm"
          >
            Lihat Halaman Utama →
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold text-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Desain
          </p>
          <p className="mt-1 text-3xl font-extrabold text-navy-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Twibbon Aktif
          </p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-600">{stats.active}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Penggunaan
          </p>
          <p className="mt-1 text-3xl font-extrabold text-sky-600">
            {stats.totalUsage.toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm font-semibold text-rose-800">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-2.5 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Simple Add / Edit Form */}
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg sm:text-xl font-extrabold text-navy-900 flex items-center gap-2">
            {editingId ? (
              <>
                <Pencil className="w-5 h-5 text-sky-600" />
                Ubah Desain Twibbon
              </>
            ) : (
              <>
                <Plus className="w-5 h-5 text-sky-600" />
                Tambah Desain Twibbon Baru
              </>
            )}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-navy-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
              Batal Ubah
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-7 space-y-4">
            <div>
              <label className="block text-sm font-bold text-navy-900 mb-1.5">
                Nama Kegiatan / Twibbon <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Contoh: Light Kids — GBI Betlehem Tanah Lengkang"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-navy-900 mb-1.5">
                  Kategori Acara
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value }))
                  }
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-navy-900 mb-1.5">
                  Status Tampil
                </label>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, active: !f.active }))}
                  className={`w-full px-4 py-3 rounded-xl border text-sm font-bold flex items-center justify-between cursor-pointer transition-colors ${
                    form.active
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  <span>{form.active ? 'Aktif (Tampil di Beranda)' : 'Nonaktif (Disembunyikan)'}</span>
                  {form.active ? (
                    <Eye className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-slate-500" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-navy-900 mb-1.5">
                Deskripsi Singkat
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Jelaskan secara singkat tujuan atau acara Twibbon ini..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-navy-900 mb-1.5">
                Thumbnail Kustom (Opsional)
              </label>
              <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-sm text-slate-700">
                <ImagePlus className="w-5 h-5 text-sky-600 shrink-0" />
                <span className="truncate">
                  {thumbFile
                    ? thumbFile.name
                    : 'Pilih gambar thumbnail (jika kosong, otomatis pakai frame)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbChange}
                  className="hidden"
                />
              </label>
              {thumbPreview && (
                <p className="text-xs text-emerald-700 font-semibold mt-1">
                  Thumbnail siap digunakan.
                </p>
              )}
            </div>
          </div>

          {/* Upload Frame PNG Transparan */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-4">
            <div>
              <label className="block text-sm font-bold text-navy-900 mb-1.5">
                Frame PNG Transparan {!editingId && <span className="text-rose-500">*</span>}
              </label>

              <label className="block rounded-2xl border-2 border-dashed border-sky-300 bg-checkerboard p-4 text-center cursor-pointer hover:border-sky-500 transition-colors">
                {framePreview ? (
                  <img
                    src={framePreview}
                    alt="Preview Frame PNG"
                    className="w-44 h-44 mx-auto object-contain"
                  />
                ) : (
                  <div className="py-10 space-y-2">
                    <Upload className="w-9 h-9 text-sky-600 mx-auto" />
                    <p className="text-sm font-bold text-navy-900">
                      Klik untuk Unggah Frame PNG
                    </p>
                    <p className="text-xs text-slate-600">
                      Pastikan bagian tengah foto sudah berlubang/transparan (.png)
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/png"
                  onChange={handleFrameChange}
                  className="hidden"
                />
              </label>
              {frameFile && (
                <p className="text-xs text-sky-700 font-semibold mt-1.5 truncate">
                  File terpilih: {frameFile.name}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-6 rounded-2xl bg-navy-900 hover:bg-navy-800 disabled:bg-slate-300 text-white font-bold text-base shadow-md transition-colors cursor-pointer"
            >
              {submitting
                ? 'Menyimpan...'
                : editingId
                ? 'Simpan Perubahan'
                : 'Tambahkan Twibbon'}
            </button>
          </div>
        </form>
      </section>

      {/* List of All Twibbons */}
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm">
        <h2 className="text-lg sm:text-xl font-extrabold text-navy-900 mb-5">
          Daftar Semua Desain ({twibbons.length})
        </h2>

        {loading ? (
          <p className="text-sm text-slate-500">Memuat daftar Twibbon...</p>
        ) : twibbons.length === 0 ? (
          <p className="text-sm text-slate-600">
            Belum ada desain Twibbon. Tambahkan desain pertamamu melalui formulir di atas.
          </p>
        ) : (
          <div className="space-y-3">
            {twibbons.map((item) => {
              const isActive = item.active !== false;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    isActive
                      ? 'border-slate-200 bg-white'
                      : 'border-slate-200 bg-slate-50 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={item.thumbnailUrl || item.frameUrl}
                      alt={item.name}
                      className="w-16 h-16 rounded-xl object-contain bg-checkerboard border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800">
                          {item.category}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                          <Users className="w-3.5 h-3.5 text-sky-600" />
                          {(item.usageCount || 0).toLocaleString('id-ID')} pengguna
                        </span>
                      </div>
                      <h3 className="font-bold text-navy-900 truncate">{item.name}</h3>
                      <p className="text-xs text-slate-600 line-clamp-1">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrTarget(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-navy-900/15 bg-navy-900 hover:bg-navy-800 text-white cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      QR Code
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                        isActive
                          ? 'border-slate-200 hover:bg-slate-100 text-slate-700'
                          : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          Aktifkan
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEditClick(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Ubah
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {qrTarget && (
        <QrCodeModal twibbon={qrTarget} onClose={() => setQrTarget(null)} />
      )}
    </div>
  );
}
