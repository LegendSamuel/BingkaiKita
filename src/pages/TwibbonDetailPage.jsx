import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Lock,
  QrCode,
  Share2,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { fetchTwibbon } from '../lib/api';
import QrCodeModal from '../components/QrCodeModal';

export default function TwibbonDetailPage() {
  const { id } = useParams();
  const [twibbon, setTwibbon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchTwibbon(id);
        if (!cancelled) setTwibbon(data.twibbon);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Desain Twibbon tidak ditemukan.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleShareLink = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: twibbon?.name || 'Twibbon BingkaiKita',
          text: `Yuk pakai Twibbon "${twibbon?.name}" gratis tanpa iklan di BingkaiKita!`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 animate-pulse grid gap-8 md:grid-cols-2">
          <div className="aspect-square rounded-2xl bg-slate-200" />
          <div className="space-y-4">
            <div className="h-6 w-32 bg-slate-200 rounded-full" />
            <div className="h-9 w-3/4 bg-slate-200 rounded" />
            <div className="h-20 w-full bg-slate-100 rounded" />
            <div className="h-14 w-full bg-slate-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !twibbon) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
          <h1 className="text-2xl font-extrabold text-navy-900">
            Twibbon Tidak Ditemukan
          </h1>
          <p className="mt-2 text-slate-600">{error}</p>
          <Link
            to="/semua-twibbon"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-white font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Twibbon
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <Link
        to="/semua-twibbon"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-navy-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Semua Twibbon
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid md:grid-cols-2">
        <div className="bg-checkerboard p-6 sm:p-8 flex items-center justify-center border-b md:border-b-0 md:border-r border-slate-200">
          <img
            src={twibbon.frameUrl}
            alt={`Frame Twibbon ${twibbon.name}`}
            className="w-full max-w-sm aspect-square object-contain drop-shadow-md"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-800 text-xs font-bold">
                <Tag className="w-3.5 h-3.5" />
                {twibbon.category}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                <Users className="w-3.5 h-3.5 text-sky-600" />
                {(twibbon.usageCount || 0).toLocaleString('id-ID')} kali digunakan
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 leading-tight">
              {twibbon.name}
            </h1>

            <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
              {twibbon.description}
            </p>

            <div className="mt-6 rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2 text-sm text-slate-700">
              <p className="font-bold text-navy-900">Cara pakai:</p>
              <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
                <li>Tekan tombol &ldquo;Gunakan Twibbon Ini&rdquo; di bawah.</li>
                <li>Pilih foto dari galeri HP atau kamera.</li>
                <li>Geser, perbesar, atau putar foto sampai pas.</li>
                <li>Unduh hasil PNG berkualitas tinggi!</li>
              </ol>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <Link
              to={`/setup/${twibbon.id}`}
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base sm:text-lg shadow-md transition-all"
            >
              <Sparkles className="w-5 h-5" />
              Gunakan Twibbon Ini
            </Link>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowQr(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-navy-900 font-bold text-sm transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-sky-600" />
                QR Code
              </button>

              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-navy-900 font-bold text-sm transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    Disalin!
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 text-sky-600" />
                    Bagikan Link
                  </>
                )}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500 pt-1">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              Foto kamu diproses langsung di browser &amp; tidak disimpan di server.
            </p>
          </div>
        </div>
      </div>

      {showQr && (
        <QrCodeModal twibbon={twibbon} onClose={() => setShowQr(false)} />
      )}
    </div>
  );
}
