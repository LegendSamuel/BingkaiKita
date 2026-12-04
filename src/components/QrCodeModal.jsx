'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, X } from 'lucide-react';

export default function QrCodeModal({ twibbon, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const setupUrl = twibbon
    ? `${window.location.origin}/setup/${twibbon.id}`
    : `${window.location.origin}/setup`;

  useEffect(() => {
    if (!twibbon) return;
    let cancelled = false;
    QRCode.toDataURL(setupUrl, {
      width: 600,
      margin: 2,
      color: {
        dark: '#0f1f3d',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [twibbon, setupUrl]);

  if (!twibbon) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(setupUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qr-twibbon-${twibbon.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-sky-600" />
            <h3 className="text-base font-extrabold text-navy-900">
              QR Code Langsung ke Setup Foto
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
            aria-label="Tutup QR Code"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 text-center space-y-4">
          <p className="text-sm font-bold text-navy-900">{twibbon.name}</p>
          <p className="text-xs text-slate-600">
            Scan QR ini untuk langsung menuju halaman pengaturan foto di dalam bingkai.
          </p>

          <div className="mx-auto w-56 h-56 rounded-2xl border border-slate-200 bg-white p-3 flex items-center justify-center shadow-inner">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code ${twibbon.name}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">Membuat QR Code...</span>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-left">
            <span className="text-xs text-slate-600 truncate font-mono">
              {setupUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-navy-900 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Disalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-sky-600" />
                  Salin
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            disabled={!qrDataUrl}
            onClick={handleDownloadQr}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Unduh Gambar QR Code (PNG)
          </button>
        </div>
      </div>
    </div>
  );
}
