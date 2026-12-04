import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import {
  DB_PATH,
  FRAMES_DIR,
  ensureDirectories,
  readTwibbons,
  writeTwibbons,
} from './store.js';

function renderSvgToPng(svgString, outputPath) {
  const resvg = new Resvg(svgString, {
    fitTo: {
      mode: 'width',
      value: 1080,
    },
    background: 'rgba(0, 0, 0, 0)',
  });
  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();
  fs.writeFileSync(outputPath, pngBuffer);
}

const SEED_DESIGNS = [
  {
    id: 'semangat-kemerdekaan-ri',
    name: 'Semangat Kemerdekaan RI',
    description:
      'Bingkai merah putih modern untuk memeriahkan Hari Ulang Tahun Kemerdekaan Republik Indonesia.',
    category: 'Hari Besar Nasional',
    usageCount: 248,
    svg: `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <linearGradient id="merah" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#dc2626"/>
            <stop offset="100%" stop-color="#991b1b"/>
          </linearGradient>
          <mask id="cutout">
            <rect width="1080" height="1080" fill="white"/>
            <circle cx="540" cy="510" r="375" fill="black"/>
          </mask>
        </defs>
        <g mask="url(#cutout)">
          <rect width="1080" height="540" fill="url(#merah)"/>
          <rect y="540" width="1080" height="540" fill="#ffffff"/>
          <circle cx="140" cy="140" r="180" fill="#ef4444" opacity="0.25"/>
          <circle cx="960" cy="150" r="140" fill="#fca5a5" opacity="0.2"/>
          <path d="M0 840 Q270 770 540 830 T1080 800 L1080 1080 L0 1080 Z" fill="#dc2626"/>
          <path d="M0 910 Q320 860 640 915 T1080 890 L1080 1080 L0 1080 Z" fill="#0f1f3d"/>
        </g>
        <circle cx="540" cy="510" r="382" fill="none" stroke="#ffffff" stroke-width="14"/>
        <circle cx="540" cy="510" r="395" fill="none" stroke="#f59e0b" stroke-width="6" stroke-dasharray="16 10"/>
        <rect x="240" y="42" width="600" height="66" rx="33" fill="#0f1f3d"/>
        <text x="540" y="86" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="#fbbf24" letter-spacing="3">DIRGAHAYU INDONESIA</text>
        <text x="540" y="982" text-anchor="middle" font-family="Arial, sans-serif" font-size="42" font-weight="bold" fill="#ffffff">BERSATU UNTUK MAJU</text>
        <text x="540" y="1030" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#fde68a" letter-spacing="2">MERDEKA! • INDONESIA TANGGUH</text>
      </svg>
    `,
  },
  {
    id: 'wisuda-kelulusan-2026',
    name: 'Selamat Wisuda & Kelulusan',
    description:
      'Rayakan momen kelulusan sekolah atau kuliah dengan bingkai navy dan emas yang elegan.',
    category: 'Pendidikan',
    usageCount: 185,
    svg: `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <linearGradient id="navyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0f1f3d"/>
            <stop offset="100%" stop-color="#1e3a8a"/>
          </linearGradient>
          <mask id="cutout2">
            <rect width="1080" height="1080" fill="white"/>
            <rect x="145" y="155" width="790" height="710" rx="56" fill="black"/>
          </mask>
        </defs>
        <g mask="url(#cutout2)">
          <rect width="1080" height="1080" fill="url(#navyGrad)"/>
          <circle cx="960" cy="120" r="210" fill="#38bdf8" opacity="0.16"/>
          <circle cx="110" cy="960" r="240" fill="#fbbf24" opacity="0.14"/>
          <rect x="0" y="905" width="1080" height="175" fill="#0b162c"/>
        </g>
        <rect x="145" y="155" width="790" height="710" rx="56" fill="none" stroke="#fbbf24" stroke-width="10"/>
        <rect x="128" y="138" width="824" height="744" rx="68" fill="none" stroke="#38bdf8" stroke-width="4" opacity="0.7"/>
        <rect x="270" y="52" width="540" height="62" rx="31" fill="#fbbf24"/>
        <text x="540" y="93" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="#0f1f3d" letter-spacing="2">HAPPY GRADUATION</text>
        <text x="540" y="968" text-anchor="middle" font-family="Arial, sans-serif" font-size="40" font-weight="bold" fill="#ffffff">SELAMAT &amp; SUKSES WISUDA</text>
        <text x="540" y="1020" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" fill="#bae6fd">Langkah Awal Menuju Masa Depan Gemilang</text>
      </svg>
    `,
  },
  {
    id: 'seminar-workshop-nasional',
    name: 'Peserta Seminar & Workshop',
    description:
      'Bingkai biru profesional untuk peserta seminar, webinar, pelatihan, atau konferensi.',
    category: 'Acara & Event',
    usageCount: 312,
    svg: `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <linearGradient id="skyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#1e3a8a"/>
          </linearGradient>
          <mask id="cutout3">
            <rect width="1080" height="1080" fill="white"/>
            <circle cx="540" cy="500" r="365" fill="black"/>
          </mask>
        </defs>
        <g mask="url(#cutout3)">
          <rect width="1080" height="1080" fill="url(#skyGrad)"/>
          <circle cx="150" cy="180" r="190" fill="#38bdf8" opacity="0.25"/>
          <circle cx="940" cy="860" r="220" fill="#0ea5e9" opacity="0.3"/>
          <rect x="0" y="885" width="1080" height="195" fill="#ffffff"/>
        </g>
        <circle cx="540" cy="500" r="372" fill="none" stroke="#ffffff" stroke-width="14"/>
        <circle cx="540" cy="500" r="392" fill="none" stroke="#7dd3fc" stroke-width="4"/>
        <rect x="285" y="42" width="510" height="58" rx="29" fill="#ffffff"/>
        <text x="540" y="81" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" font-weight="bold" fill="#0f1f3d" letter-spacing="2">SAYA SIAP BERPARTISIPASI</text>
        <text x="540" y="960" text-anchor="middle" font-family="Arial, sans-serif" font-size="40" font-weight="bold" fill="#0f1f3d">SEMINAR &amp; WORKSHOP</text>
        <text x="540" y="1015" text-anchor="middle" font-family="Arial, sans-serif" font-size="25" font-weight="bold" fill="#0284c7">Berbagi Ilmu • Bertumbuh Bersama</text>
      </svg>
    `,
  },
  {
    id: 'hari-raya-berbagi-berkah',
    name: 'Silaturahmi & Hari Raya',
    description:
      'Nuansa hijau zamrud dan emas yang hangat untuk ucapan selamat hari raya dan silaturahmi.',
    category: 'Keagamaan',
    usageCount: 164,
    svg: `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#065f46"/>
            <stop offset="100%" stop-color="#047857"/>
          </linearGradient>
          <mask id="cutout4">
            <rect width="1080" height="1080" fill="white"/>
            <circle cx="540" cy="505" r="365" fill="black"/>
          </mask>
        </defs>
        <g mask="url(#cutout4)">
          <rect width="1080" height="1080" fill="url(#emeraldGrad)"/>
          <circle cx="130" cy="140" r="180" fill="#10b981" opacity="0.22"/>
          <circle cx="960" cy="140" r="160" fill="#fbbf24" opacity="0.16"/>
          <path d="M0 870 Q540 810 1080 870 L1080 1080 L0 1080 Z" fill="#064e3b"/>
        </g>
        <circle cx="540" cy="505" r="374" fill="none" stroke="#fde68a" stroke-width="12"/>
        <circle cx="540" cy="505" r="392" fill="none" stroke="#fbbf24" stroke-width="4" stroke-dasharray="12 10"/>
        <text x="540" y="92" text-anchor="middle" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="#fde68a" letter-spacing="3">MOHON MAAF LAHIR &amp; BATIN</text>
        <text x="540" y="965" text-anchor="middle" font-family="Arial, sans-serif" font-size="40" font-weight="bold" fill="#ffffff">SELAMAT HARI RAYA</text>
        <text x="540" y="1018" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" fill="#a7f3d0">Semoga Kedamaian &amp; Keberkahan Menyertai Kita</text>
      </svg>
    `,
  },
  {
    id: 'komunitas-peduli-lingkungan',
    name: 'Aksi Peduli Lingkungan',
    description:
      'Tunjukkan dukunganmu untuk gerakan penghijauan, bersih pantai, dan bumi yang lebih sehat.',
    category: 'Sosial & Lingkungan',
    usageCount: 97,
    svg: `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <linearGradient id="ecoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0d9488"/>
            <stop offset="100%" stop-color="#15803d"/>
          </linearGradient>
          <mask id="cutout5">
            <rect width="1080" height="1080" fill="white"/>
            <circle cx="540" cy="500" r="368" fill="black"/>
          </mask>
        </defs>
        <g mask="url(#cutout5)">
          <rect width="1080" height="1080" fill="url(#ecoGrad)"/>
          <circle cx="950" cy="180" r="190" fill="#a3e635" opacity="0.22"/>
          <circle cx="110" cy="890" r="220" fill="#2dd4bf" opacity="0.2"/>
          <rect x="0" y="885" width="1080" height="195" fill="#ecfdf5"/>
        </g>
        <circle cx="540" cy="500" r="376" fill="none" stroke="#ffffff" stroke-width="14"/>
        <rect x="275" y="42" width="530" height="58" rx="29" fill="#ecfdf5"/>
        <text x="540" y="81" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" font-weight="bold" fill="#065f46" letter-spacing="2">GERAKAN BUMI HIJAU</text>
        <text x="540" y="960" text-anchor="middle" font-family="Arial, sans-serif" font-size="38" font-weight="bold" fill="#065f46">JAGA BUMI, JAGA MASA DEPAN</text>
        <text x="540" y="1014" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#0d9488">Kurangi Plastik • Tanam Pohon Hari Ini</text>
      </svg>
    `,
  },
  {
    id: 'gabung-komunitas-kreatif',
    name: 'Anggota Komunitas Kreatif',
    description:
      'Bingkai ceria untuk memperkenalkan diri sebagai anggota baru komunitas atau organisasi.',
    category: 'Komunitas',
    usageCount: 129,
    svg: `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <linearGradient id="komGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1d4ed8"/>
            <stop offset="100%" stop-color="#0ea5e9"/>
          </linearGradient>
          <mask id="cutout6">
            <rect width="1080" height="1080" fill="white"/>
            <rect x="145" y="150" width="790" height="715" rx="48" fill="black"/>
          </mask>
        </defs>
        <g mask="url(#cutout6)">
          <rect width="1080" height="1080" fill="url(#komGrad)"/>
          <circle cx="960" cy="120" r="190" fill="#fb923c" opacity="0.35"/>
          <circle cx="120" cy="950" r="210" fill="#38bdf8" opacity="0.35"/>
          <rect x="0" y="900" width="1080" height="180" fill="#0f1f3d"/>
        </g>
        <rect x="145" y="150" width="790" height="715" rx="48" fill="none" stroke="#ffffff" stroke-width="12"/>
        <rect x="290" y="45" width="500" height="60" rx="30" fill="#f97316"/>
        <text x="540" y="85" text-anchor="middle" font-family="Arial, sans-serif" font-size="27" font-weight="bold" fill="#ffffff" letter-spacing="2">SALAM KENAL SEMUANYA!</text>
        <text x="540" y="968" text-anchor="middle" font-family="Arial, sans-serif" font-size="40" font-weight="bold" fill="#ffffff">BANGGA JADI BAGIAN KOMUNITAS</text>
        <text x="540" y="1018" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" fill="#7dd3fc">Kolaborasi • Karya • Inspirasi</text>
      </svg>
    `,
  },
];

export function seedIfEmpty({ force = false } = {}) {
  ensureDirectories();
  const existing = readTwibbons();
  if (existing.length > 0 && !force) {
    return existing;
  }

  const now = new Date().toISOString();
  const seeded = SEED_DESIGNS.map((design, idx) => {
    const filename = `${design.id}.png`;
    const filePath = path.join(FRAMES_DIR, filename);
    renderSvgToPng(design.svg, filePath);

    return {
      id: design.id,
      name: design.name,
      description: design.description,
      category: design.category,
      frameUrl: `/uploads/frames/${filename}`,
      thumbnailUrl: `/uploads/frames/${filename}`,
      active: true,
      usageCount: design.usageCount,
      createdAt: new Date(Date.now() - idx * 86400000).toISOString(),
      updatedAt: now,
    };
  });

  writeTwibbons(seeded);
  return seeded;
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const result = seedIfEmpty({ force: true });
  console.log(`Seeded ${result.length} Twibbon frames into ${DB_PATH}`);
}
