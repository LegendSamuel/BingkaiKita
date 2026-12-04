import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Download,
  ImagePlus,
  Lock,
  Move,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Share2,
  Sparkles,
  SwitchCamera,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  fetchTwibbon,
  fetchTwibbons,
  recordTwibbonUsage,
} from '../lib/api';

const INITIAL_TRANSFORM = {
  offsetX: 0,
  offsetY: 0,
  zoom: 1,
  rotation: 0,
};

function renderComposite(ctx, width, height, photoImg, frameImg, transform) {
  ctx.clearRect(0, 0, width, height);

  if (photoImg) {
    const baseScale = Math.max(
      width / photoImg.naturalWidth,
      height / photoImg.naturalHeight
    );
    const finalScale = baseScale * transform.zoom;

    ctx.save();
    ctx.translate(
      width / 2 + transform.offsetX * width,
      height / 2 + transform.offsetY * height
    );
    ctx.rotate((transform.rotation * Math.PI) / 180);
    ctx.scale(finalScale, finalScale);
    ctx.drawImage(
      photoImg,
      -photoImg.naturalWidth / 2,
      -photoImg.naturalHeight / 2
    );
    ctx.restore();
  }

  if (frameImg) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(frameImg, 0, 0, width, height);
  }
}

function loadImage(src, { crossOrigin } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar.'));
    img.src = src;
  });
}

export default function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [twibbons, setTwibbons] = useState([]);
  const [selectedTwibbon, setSelectedTwibbon] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [frameImg, setFrameImg] = useState(null);
  const [frameError, setFrameError] = useState('');

  const [photoImg, setPhotoImg] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [transform, setTransform] = useState(INITIAL_TRANSFORM);

  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState('');
  const [shareMessage, setShareMessage] = useState('');

  const [showFramePicker, setShowFramePicker] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState('user');
  const [cameraError, setCameraError] = useState('');

  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const photoObjectUrlRef = useRef(null);

  // Pointer tracking for drag & pinch-to-zoom
  const pointersRef = useRef(new Map());
  const pinchStartRef = useRef(null);

  // Load active twibbons list and selected twibbon
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingList(true);
      try {
        const listRes = await fetchTwibbons({ active: true });
        if (cancelled) return;
        const activeList = listRes.twibbons || [];
        setTwibbons(activeList);

        if (id) {
          const found = activeList.find((t) => t.id === id);
          if (found) {
            setSelectedTwibbon(found);
          } else {
            const single = await fetchTwibbon(id);
            if (!cancelled && single?.twibbon) {
              setSelectedTwibbon(single.twibbon);
            }
          }
        } else if (activeList.length > 0) {
          setSelectedTwibbon(activeList[0]);
        }
      } catch (err) {
        if (!cancelled) {
          setFrameError(err.message || 'Gagal memuat daftar desain Twibbon.');
        }
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Load frame PNG image whenever selectedTwibbon changes
  useEffect(() => {
    if (!selectedTwibbon?.frameUrl) return;
    let cancelled = false;
    setFrameError('');
    setFrameImg(null);

    loadImage(selectedTwibbon.frameUrl, { crossOrigin: 'anonymous' })
      .then((img) => {
        if (!cancelled) setFrameImg(img);
      })
      .catch(() => {
        if (!cancelled) {
          setFrameError(
            'Frame Twibbon gagal dimuat. Periksa koneksi internetmu lalu coba lagi.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTwibbon?.frameUrl]);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (photoObjectUrlRef.current) {
        URL.revokeObjectURL(photoObjectUrlRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const frameWidth = frameImg?.naturalWidth || 1080;
  const frameHeight = frameImg?.naturalHeight || 1080;

  // Preview resolution capped at 1080px for smooth performance on standard phones
  const previewSize = useMemo(() => {
    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(frameWidth, frameHeight));
    return {
      width: Math.round(frameWidth * scale),
      height: Math.round(frameHeight * scale),
    };
  }, [frameWidth, frameHeight]);

  // Draw live preview whenever photo, frame, or transform changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderComposite(
      ctx,
      previewSize.width,
      previewSize.height,
      photoImg,
      frameImg,
      transform
    );
  }, [previewSize, photoImg, frameImg, transform]);

  const handlePhotoFile = useCallback((file) => {
    if (!file) return;
    setPhotoError('');
    setExportError('');
    setExportSuccess(false);

    if (!file.type.startsWith('image/')) {
      setPhotoError(
        'Format file tidak didukung. Silakan pilih foto berformat JPG, PNG, atau WebP.'
      );
      return;
    }

    if (photoObjectUrlRef.current) {
      URL.revokeObjectURL(photoObjectUrlRef.current);
    }

    const objectUrl = URL.createObjectURL(file);
    photoObjectUrlRef.current = objectUrl;

    loadImage(objectUrl)
      .then((img) => {
        setPhotoImg(img);
        setTransform(INITIAL_TRANSFORM);
      })
      .catch(() => {
        setPhotoError(
          'Maaf, foto gagal dimuat atau file rusak. Silakan coba pilih foto lain.'
        );
      });
  }, []);

  const startCameraStream = async (mode) => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraInputRef.current?.click();
      return false;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraFacingMode(mode);
      setShowCameraModal(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
      return true;
    } catch {
      return false;
    }
  };

  const openCamera = async () => {
    const started = await startCameraStream(cameraFacingMode);
    if (!started) {
      // Fallback to native mobile camera input
      cameraInputRef.current?.click();
    }
  };

  const switchCamera = async () => {
    const nextMode = cameraFacingMode === 'user' ? 'environment' : 'user';
    const started = await startCameraStream(nextMode);
    if (!started) {
      setCameraError(
        'Kamera belakang/depan tidak tersedia atau izin kamera ditolak di perangkat ini.'
      );
    }
  };

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setShowCameraModal(false);
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setCameraError('Kamera belum siap. Tunggu sebentar lalu coba lagi.');
      return;
    }
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    const ctx = tempCanvas.getContext('2d');
    if (cameraFacingMode === 'user') {
      ctx.translate(tempCanvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    tempCanvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Gagal mengambil gambar dari kamera.');
          return;
        }
        const file = new File([blob], `kamera-${Date.now()}.png`, {
          type: 'image/png',
        });
        handlePhotoFile(file);
        closeCamera();
      },
      'image/png',
      1
    );
  };

  // Canvas pointer events (drag & pinch zoom)
  const onPointerDown = (e) => {
    if (!photoImg) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist, zoom: transform.zoom };
    }
  };

  const onPointerMove = (e) => {
    if (!photoImg || !pointersRef.current.has(e.pointerId)) return;
    const prev = pointersRef.current.get(e.pointerId);
    const next = { x: e.clientX, y: e.clientY };
    pointersRef.current.set(e.pointerId, next);

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartRef.current.dist > 0) {
        const ratio = dist / pinchStartRef.current.dist;
        const nextZoom = Math.min(4, Math.max(0.3, pinchStartRef.current.zoom * ratio));
        setTransform((t) => ({ ...t, zoom: Number(nextZoom.toFixed(3)) }));
      }
      return;
    }

    if (pointersRef.current.size === 1) {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = (next.x - prev.x) / rect.width;
      const dy = (next.y - prev.y) / rect.height;
      setTransform((t) => ({
        ...t,
        offsetX: t.offsetX + dx,
        offsetY: t.offsetY + dy,
      }));
      setExportSuccess(false);
    }
  };

  const onPointerUpOrCancel = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
  };

  const onWheel = (e) => {
    if (!photoImg) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setTransform((t) => ({
      ...t,
      zoom: Number(Math.min(4, Math.max(0.3, t.zoom + delta)).toFixed(3)),
    }));
  };

  const createExportBlob = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!frameImg) {
        reject(new Error('Frame Twibbon belum siap.'));
        return;
      }
      if (!photoImg) {
        reject(new Error('Silakan masukkan foto terlebih dahulu.'));
        return;
      }

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = frameImg.naturalWidth || 1080;
      exportCanvas.height = frameImg.naturalHeight || 1080;
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Browser tidak mendukung pemrosesan gambar Canvas.'));
        return;
      }

      renderComposite(
        ctx,
        exportCanvas.width,
        exportCanvas.height,
        photoImg,
        frameImg,
        transform
      );

      exportCanvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(
              new Error(
                'Gagal membuat file PNG. Coba gunakan foto lain atau muat ulang halaman.'
              )
            );
            return;
          }
          resolve(blob);
        },
        'image/png',
        1
      );
    });
  }, [frameImg, photoImg, transform]);

  const handleDownload = async () => {
    setExportError('');
    setIsExporting(true);
    try {
      const blob = await createExportBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = selectedTwibbon?.id || 'twibbon';
      a.href = url;
      a.download = `twibbon-${slug}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setExportSuccess(true);
      if (selectedTwibbon) {
        recordTwibbonUsage(selectedTwibbon.id);
      }
    } catch (err) {
      setExportError(
        err.message || 'Unduhan tidak berhasil. Silakan coba beberapa saat lagi.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareResult = async () => {
    setShareMessage('');
    setExportError('');
    try {
      if (photoImg && frameImg && navigator.share) {
        const blob = await createExportBlob();
        const file = new File([blob], `twibbon-${selectedTwibbon?.id || 'hasil'}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: selectedTwibbon?.name || 'Hasil Twibbon Saya',
            text: `Lihat foto Twibbon "${selectedTwibbon?.name}" buatan saya di BingkaiKita!`,
          });
          setShareMessage('Berhasil dibagikan!');
          return;
        }
      }

      const shareUrl = selectedTwibbon
        ? `${window.location.origin}/twibbon/${selectedTwibbon.id}`
        : window.location.href;
      if (navigator.share) {
        await navigator.share({
          title: selectedTwibbon?.name || 'BingkaiKita Twibbon',
          text: `Yuk buat Twibbon "${selectedTwibbon?.name}" gratis tanpa iklan!`,
          url: shareUrl,
        });
        return;
      }

      await navigator.clipboard.writeText(shareUrl);
      setShareMessage('Link Twibbon disalin! Kamu bisa menempelkannya di WhatsApp.');
      setTimeout(() => setShareMessage(''), 3500);
    } catch {
      // User cancelled share or clipboard blocked
    }
  };

  const resetTransform = () => {
    setTransform(INITIAL_TRANSFORM);
    setExportSuccess(false);
  };

  // Current active step (1..5)
  const currentStep = useMemo(() => {
    if (!selectedTwibbon) return 1;
    if (!photoImg) return 2;
    if (exportSuccess) return 5;
    return 3;
  }, [selectedTwibbon, photoImg, exportSuccess]);

  const stepItems = [
    { num: 1, label: 'Pilih Twibbon' },
    { num: 2, label: 'Masukkan Foto' },
    { num: 3, label: 'Atur Foto' },
    { num: 4, label: 'Preview' },
    { num: 5, label: 'Selesai' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Header & Step Indicator */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Pembuat Twibbon
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {selectedTwibbon
                ? `Desain aktif: ${selectedTwibbon.name}`
                : 'Pilih desain Twibbon untuk memulai'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFramePicker(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy-900 font-bold text-sm shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-sky-600" />
            Ganti Desain Twibbon
          </button>
        </div>

        {/* Step Indicator */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-sm">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
            {stepItems.map((s) => {
              const isDone =
                currentStep > s.num || (s.num === 4 && Boolean(photoImg)) || (s.num === 5 && exportSuccess);
              const isActive = currentStep === s.num;
              return (
                <div
                  key={s.num}
                  className={`flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 py-2 rounded-xl text-center sm:text-left transition-colors ${isActive
                      ? 'bg-sky-50 border border-sky-200 text-sky-900'
                      : isDone
                        ? 'bg-emerald-50/70 text-emerald-800'
                        : 'text-slate-400'
                    }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${isDone
                        ? 'bg-emerald-600 text-white'
                        : isActive
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold leading-tight">
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Editor Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT: Canvas Preview */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs sm:text-sm font-bold text-navy-900 flex items-center gap-1.5">
              <Move className="w-4 h-4 text-sky-600" />
              {photoImg
                ? 'Geser foto langsung di area gambar'
                : 'Area Preview Twibbon'}
            </span>
            <span className="text-xs text-slate-500">
              {frameWidth} × {frameHeight} px
            </span>
          </div>

          {frameError ? (
            <div className="aspect-square rounded-2xl bg-rose-50 border border-rose-200 flex flex-col items-center justify-center p-6 text-center">
              <AlertCircle className="w-10 h-10 text-rose-600 mb-3" />
              <p className="font-bold text-rose-900">{frameError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-sm"
              >
                Muat Ulang
              </button>
            </div>
          ) : (
            <div
              className="relative mx-auto w-full max-w-[560px] rounded-2xl overflow-hidden bg-checkerboard border border-slate-200 shadow-inner select-none"
              style={{ aspectRatio: `${frameWidth} / ${frameHeight}` }}
            >
              <canvas
                ref={canvasRef}
                width={previewSize.width}
                height={previewSize.height}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUpOrCancel}
                onPointerCancel={onPointerUpOrCancel}
                onWheel={onWheel}
                className={`w-full h-full block touch-none ${photoImg ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                  }`}
              />

              {!photoImg && !loadingList && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                  <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-2xl px-4 py-3 text-center shadow-md max-w-xs">
                    <p className="text-sm font-bold text-navy-900">
                      Foto kamu akan muncul di belakang bingkai ini
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Tekan tombol &ldquo;Pilih Foto dari HP&rdquo; untuk memulai.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500 text-center">
            <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Privasi aman: foto diproses 100% di browser dan tidak diunggah ke server.
          </p>
        </div>

        {/* RIGHT: Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Hidden File Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePhotoFile(file);
              e.target.value = '';
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePhotoFile(file);
              e.target.value = '';
            }}
          />

          {/* Error Alerts */}
          {photoError && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-rose-900">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Foto Gagal Dimuat</p>
                <p className="mt-0.5">{photoError}</p>
              </div>
            </div>
          )}

          {exportError && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-rose-900">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Gagal Mengunduh</p>
                <p className="mt-0.5">{exportError}</p>
              </div>
            </div>
          )}

          {exportSuccess && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Selesai! Twibbon Berhasil Diunduh</p>
                <p className="mt-0.5">
                  Foto PNG berkualitas tinggi sudah tersimpan di perangkatmu.
                </p>
              </div>
            </div>
          )}

          {/* LANGKAH 2: MASUKKAN FOTO */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-navy-900">
                {photoImg ? 'Ganti atau Ambil Foto Baru' : 'Langkah 2: Masukkan Foto'}
              </h2>
              {photoImg && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  Foto siap
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-4 rounded-2xl bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-bold text-base shadow-sm transition-all cursor-pointer"
            >
              <ImagePlus className="w-5 h-5" />
              {photoImg ? 'Ganti Foto dari HP / Galeri' : 'Pilih Foto dari HP'}
            </button>

            <button
              type="button"
              onClick={openCamera}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-sky-50 hover:bg-sky-100 text-navy-900 font-bold text-sm sm:text-base border border-sky-200 transition-colors cursor-pointer"
            >
              <Camera className="w-5 h-5 text-sky-700" />
              Ambil Langsung Pakai Kamera HP
            </button>
          </div>

          {/* LANGKAH 3: ATUR FOTO */}
          <div
            className={`bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-5 transition-opacity ${photoImg ? 'opacity-100' : 'opacity-60 pointer-events-none'
              }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-navy-900">
                Langkah 3: Atur Posisi Foto
              </h2>
              <button
                type="button"
                onClick={resetTransform}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-800 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Posisi
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-700">
                <span>Ukuran Foto (Perbesar / Perkecil)</span>
                <span className="text-navy-900 font-bold">
                  {Math.round(transform.zoom * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setTransform((t) => ({
                      ...t,
                      zoom: Number(Math.max(0.3, t.zoom - 0.1).toFixed(2)),
                    }))
                  }
                  aria-label="Perkecil foto"
                  className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold cursor-pointer"
                >
                  <ZoomOut className="w-5 h-5" />
                </button>
                <input
                  type="range"
                  min="0.3"
                  max="4"
                  step="0.02"
                  value={transform.zoom}
                  onChange={(e) =>
                    setTransform((t) => ({ ...t, zoom: Number(e.target.value) }))
                  }
                  aria-label="Atur ukuran foto"
                  className="flex-1 accent-sky-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    setTransform((t) => ({
                      ...t,
                      zoom: Number(Math.min(4, t.zoom + 0.1).toFixed(2)),
                    }))
                  }
                  aria-label="Perbesar foto"
                  className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold cursor-pointer"
                >
                  <ZoomIn className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Rotation Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-700">
                <span>Putar Foto</span>
                <span className="text-navy-900 font-bold">{transform.rotation}°</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setTransform((t) => ({
                      ...t,
                      rotation: ((t.rotation - 90 + 180) % 360) - 180,
                    }))
                  }
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold text-xs sm:text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Putar Kiri 90°
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTransform((t) => ({
                      ...t,
                      rotation: ((t.rotation + 90 + 180) % 360) - 180,
                    }))
                  }
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold text-xs sm:text-sm cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  Putar Kanan 90°
                </button>
              </div>
              <input
                type="range"
                min="-180"
                max="180"
                step="1"
                value={transform.rotation}
                onChange={(e) =>
                  setTransform((t) => ({ ...t, rotation: Number(e.target.value) }))
                }
                aria-label="Atur sudut putar foto"
                className="w-full accent-sky-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            <div className="pt-1 flex gap-2">
              <button
                type="button"
                onClick={resetTransform}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Atur Ulang
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                Ganti Foto
              </button>
            </div>
          </div>

          {/* LANGKAH 4 & 5: UNDUH & BAGIKAN */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-extrabold text-navy-900">
              Langkah 4: Unduh Hasil
            </h2>

            <button
              type="button"
              disabled={!photoImg || !frameImg || isExporting}
              onClick={handleDownload}
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-base sm:text-lg shadow-md transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-5 h-5" />
              {isExporting ? 'Sedang Memproses...' : 'Unduh Hasil (PNG)'}
            </button>


            {shareMessage && (
              <p className="text-xs font-semibold text-emerald-700 text-center">
                {shareMessage}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Modal Pilih Desain Twibbon */}
      {showFramePicker && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-navy-900">
                Pilih Desain Twibbon
              </h3>
              <button
                type="button"
                onClick={() => setShowFramePicker(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {twibbons.map((item) => {
                const isSelected = selectedTwibbon?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedTwibbon(item);
                      setExportSuccess(false);
                      setShowFramePicker(false);
                      navigate(`/setup/${item.id}`, { replace: true });
                    }}
                    className={`text-left rounded-2xl border p-3 transition-all cursor-pointer ${isSelected
                        ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-200'
                        : 'border-slate-200 hover:border-sky-300'
                      }`}
                  >
                    <img
                      src={item.thumbnailUrl || item.frameUrl}
                      alt={item.name}
                      className="w-full aspect-square object-contain rounded-xl bg-checkerboard mb-2"
                    />
                    <p className="text-xs font-bold text-sky-700">{item.category}</p>
                    <p className="text-sm font-bold text-navy-900 line-clamp-1">
                      {item.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal Kamera Langsung */}
      {showCameraModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-navy-900">
                Ambil Foto dari Kamera
              </h3>
              <button
                type="button"
                onClick={closeCamera}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Tutup kamera"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {cameraError && (
                <p className="text-sm text-rose-600 font-semibold">{cameraError}</p>
              )}
              <div className="rounded-2xl overflow-hidden bg-slate-900 aspect-square flex items-center justify-center relative">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    cameraFacingMode === 'user' ? 'scale-x-[-1]' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={switchCamera}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/75 hover:bg-slate-900 text-white text-xs font-bold backdrop-blur-xs border border-white/20 cursor-pointer"
                >
                  <SwitchCamera className="w-4 h-4" />
                  {cameraFacingMode === 'user' ? 'Kamera Belakang' : 'Kamera Depan'}
                </button>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={closeCamera}
                  className="px-4 py-3.5 rounded-2xl border border-slate-200 font-bold text-slate-700 text-sm cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={switchCamera}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-navy-900 font-bold text-sm cursor-pointer"
                >
                  <SwitchCamera className="w-4 h-4" />
                  Ganti Kamera
                </button>
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                  Ambil Foto
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
