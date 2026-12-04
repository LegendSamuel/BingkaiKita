export const TWIBBONS = [
  {
    id: 'light-kids-gbi-betlehem',
    name: 'Light Kids — GBI Betlehem Tanah Lengkang',
    description:
      'Bingkai Twibbon resmi Light Kids GBI Betlehem Tanah Lengkang. Masukkan fotomu di tengah bingkai dan bagikan keceriaan bersama!',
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
