import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Search,
  Shield,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { fetchTwibbons } from '../lib/api';
import TwibbonCard from '../components/TwibbonCard';

const STEPS_GUIDE = [
  {
    number: '1',
    title: 'Pilih Twibbon yang kamu suka',
    desc: 'Cari dan pilih desain bingkai yang sesuai dengan acara atau kegiatanmu.',
  },
  {
    number: '2',
    title: 'Masukkan foto dari galeri',
    desc: 'Pilih foto dari HP atau ambil foto langsung pakai kamera tanpa perlu login.',
  },
  {
    number: '3',
    title: 'Geser dan atur foto sampai pas',
    desc: 'Perbesar, perkecil, geser, atau putar fotomu di belakang bingkai dengan mudah.',
  },
  {
    number: '4',
    title: 'Tekan tombol Unduh',
    desc: 'Simpan hasil foto Twibbon berkualitas tinggi dalam format PNG ke perangkatmu.',
  },
  {
    number: '5',
    title: 'Selesai!',
    desc: 'Foto siap dibagikan ke WhatsApp, Instagram, atau media sosial favoritmu.',
  },
];

export default function HomePage() {
  const [twibbons, setTwibbons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchTwibbons({ active: true });
        if (!cancelled) {
          setTwibbons(data.twibbons || []);
          setCategories(['Semua', ...(data.categories || [])]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Gagal memuat daftar Twibbon.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredTwibbons = useMemo(() => {
    return twibbons.filter((item) => {
      const matchCategory =
        selectedCategory === 'Semua' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [twibbons, selectedCategory, searchQuery]);

  const firstTwibbonId = twibbons[0]?.id;

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-slate-50 border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-navy-900 tracking-tight leading-tight">
              Buat Foto Twibbon Kamu dengan Mudah!
            </h1>

            <p className="mt-4 sm:mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Pilih desain Twibbon, masukkan foto, atur posisinya, dan unduh hasilnya.
              Gratis, praktis, tanpa iklan yang mengganggu.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                to={firstTwibbonId ? `/setup/${firstTwibbonId}` : '/setup'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-navy-900 hover:bg-navy-800 active:scale-[0.99] text-white font-bold text-base sm:text-lg shadow-lg shadow-navy-900/15 transition-all"
              >
                Mulai Buat Twibbon
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#daftar-twibbon"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white hover:bg-slate-100 text-navy-900 font-bold text-base border border-slate-200 shadow-sm transition-colors"
              >
                Lihat Daftar Twibbon
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* DAFTAR TWIBBON */}
      <section id="daftar-twibbon" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Pilih Desain Twibbon
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-600">
              Temukan bingkai kegiatan favoritmu lalu klik tombol Gunakan Twibbon.
            </p>
          </div>
          <Link
            to="/semua-twibbon"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:text-sky-800"
          >
            Lihat Semua Twibbon
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Search + Categories */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm mb-8 space-y-4">
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama acara, kegiatan, atau tema Twibbon..."
              className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse space-y-4"
              >
                <div className="aspect-square rounded-xl bg-slate-200" />
                <div className="h-5 w-2/3 bg-slate-200 rounded" />
                <div className="h-4 w-full bg-slate-100 rounded" />
                <div className="h-11 w-full bg-slate-200 rounded-xl" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-6 text-center">
            <p className="font-bold">{error}</p>
            <p className="text-sm mt-1">Silakan muat ulang halaman beberapa saat lagi.</p>
          </div>
        ) : filteredTwibbons.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="text-lg font-bold text-navy-900">
              Twibbon yang kamu cari belum ditemukan
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Coba ubah kata kunci pencarian atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
              }}
              className="mt-4 px-5 py-2.5 rounded-xl bg-sky-600 text-white font-bold text-sm hover:bg-sky-700"
            >
              Tampilkan Semua Twibbon
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTwibbons.slice(0, 6).map((item) => (
              <TwibbonCard key={item.id} twibbon={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
