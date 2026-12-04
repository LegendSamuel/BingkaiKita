import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { fetchTwibbons } from '../lib/api';
import TwibbonCard from '../components/TwibbonCard';

export default function AllTwibbonsPage() {
  const [twibbons, setTwibbons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('terbaru');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchTwibbons({ active: true });
        if (!cancelled) {
          setTwibbons(data.twibbons || []);
          setCategories(['Semua', ...(data.categories || [])]);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Gagal memuat galeri Twibbon.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = twibbons.filter((item) => {
      const matchCat =
        selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (sortBy === 'populer') {
      return [...list].sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
    }
    return list;
  }, [twibbons, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
          Galeri Semua Twibbon
        </h1>
        <p className="mt-1.5 text-slate-600 text-sm sm:text-base">
          Jelajahi seluruh desain Twibbon berdasarkan kategori acara atau cari nama kegiatan.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari desain Twibbon..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Urutkan Twibbon"
            className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="terbaru">Urutkan: Terbaru</option>
            <option value="populer">Urutkan: Paling Banyak Digunakan</option>
          </select>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse space-y-4"
            >
              <div className="aspect-square rounded-xl bg-slate-200" />
              <div className="h-5 w-2/3 bg-slate-200 rounded" />
              <div className="h-11 w-full bg-slate-200 rounded-xl" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-6 text-center">
          <p className="font-bold">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-lg font-bold text-navy-900">Belum ada Twibbon yang cocok</p>
          <p className="text-sm text-slate-600 mt-1">
            Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <TwibbonCard key={item.id} twibbon={item} />
          ))}
        </div>
      )}
    </div>
  );
}
