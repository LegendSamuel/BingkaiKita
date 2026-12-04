export const TWIBBONS = [
  {
    id: 'light-kids-gbi-betlehem',
    name: 'Light Kids Christmas — GBI Betlehem Taman Kencana',
    description:
      'Bingkai Twibbon Natal Light Kids GBI Betlehem Taman Kencana. Masukkan fotomu di tengah bingkai dan bagikan keceriaan bersama!',
    category: 'Keagamaan',
    frameUrl: '/frames/light-kids-gbi-betlehem.png',
    thumbnailUrl: '/frames/light-kids-gbi-betlehem.png',
    active: true,
    usageCount: 0,
  },
];

export const TWIBBON_CATEGORIES = [
  'Semua',
  ...new Set(TWIBBONS.map((twibbon) => twibbon.category)),
];
