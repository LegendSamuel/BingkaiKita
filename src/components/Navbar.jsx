import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Frame, Menu, X, ShieldCheck } from 'lucide-react';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleHashLink = (hash) => {
    setMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-sky-50 text-sky-700'
        : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 group"
          onClick={() => setMenuOpen(false)}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-navy-900 to-sky-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Frame className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-navy-900">
              BingkaiKita
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Navigasi utama">
          <NavLink to="/" end className={navLinkClass}>
            Beranda
          </NavLink>
          <NavLink to="/semua-twibbon" className={navLinkClass}>
            Semua Twibbon
          </NavLink>
          <button
            type="button"
            onClick={() => handleHashLink('cara-menggunakan')}
            className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-navy-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cara Menggunakan
          </button>
          <button
            type="button"
            onClick={() => handleHashLink('tentang-kami')}
            className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-navy-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Tentang Kami
          </button>
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-navy-900 hover:bg-slate-100 transition-colors"
            title="Panel Admin"
          >
            <ShieldCheck className="w-4 h-4 text-sky-600" />
            Admin
          </Link>
          <Link
            to="/setup"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold shadow-sm transition-colors"
          >
            Buat Twibbon
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="md:hidden p-2.5 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <NavLink
            to="/"
            end
            onClick={() => setMenuOpen(false)}
            className="block px-4 py-3 rounded-xl text-base font-semibold text-slate-800 hover:bg-sky-50"
          >
            Beranda
          </NavLink>
          <NavLink
            to="/semua-twibbon"
            onClick={() => setMenuOpen(false)}
            className="block px-4 py-3 rounded-xl text-base font-semibold text-slate-800 hover:bg-sky-50"
          >
            Semua Twibbon
          </NavLink>
          <button
            type="button"
            onClick={() => handleHashLink('cara-menggunakan')}
            className="w-full text-left block px-4 py-3 rounded-xl text-base font-semibold text-slate-800 hover:bg-sky-50"
          >
            Cara Menggunakan
          </button>
          <button
            type="button"
            onClick={() => handleHashLink('tentang-kami')}
            className="w-full text-left block px-4 py-3 rounded-xl text-base font-semibold text-slate-800 hover:bg-sky-50"
          >
            Tentang Kami
          </button>
          <NavLink
            to="/admin"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 px-4 py-3 rounded-xl text-base font-semibold text-slate-700 hover:bg-sky-50"
          >
            <ShieldCheck className="w-5 h-5 text-sky-600" />
            Panel Admin
          </NavLink>
          <div className="pt-2">
            <Link
              to="/setup"
              onClick={() => setMenuOpen(false)}
              className="block w-full text-center px-5 py-3.5 rounded-xl bg-navy-900 text-white font-bold text-base shadow-sm"
            >
              Mulai Buat Twibbon
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
