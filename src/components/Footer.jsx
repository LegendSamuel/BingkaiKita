import { Link } from 'react-router-dom';
import { Frame, Lock, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-slate-300 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid gap-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5 text-white mb-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center">
              <Frame className="w-5 h-5 text-sky-300" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">BingkaiKita</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Platform pembuat foto Twibbon sederhana, gratis, cepat, dan bebas iklan.
            Dirancang agar nyaman digunakan siapa saja lewat HP maupun komputer.
          </p>
        </div>

        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
            Menu Cepat
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
            </li>
            <li>
              <Link to="/semua-twibbon" className="hover:text-white transition-colors">
                Semua Twibbon
              </Link>
            </li>
            <li>
              <Link to="/setup" className="hover:text-white transition-colors">
                Mulai Buat Twibbon
              </Link>
            </li>
            <li>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                Panel Admin
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
            Jaminan Privasi
          </h3>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 text-sm space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Foto Diproses di Browser Kamu</span>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              Kami tidak mewajibkan login dan tidak mengunggah atau menyimpan foto pribadimu
              ke server. Semua penggabungan foto terjadi langsung di perangkatmu.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} BingkaiKita — Platform Twibbon Sederhana Tanpa Iklan.
      </div>
    </footer>
  );
}
