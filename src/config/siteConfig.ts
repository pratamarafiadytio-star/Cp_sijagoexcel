import type { PainPoint, SiteSettings } from '../types/site.js';

export const SITE_BRAND = {
  name: 'Excel Lovers',
  partnerName: 'Daysheet.id',
  partnerUrl: 'https://daysheet.id',
  partnerProductsUrl: 'https://daysheet.id/produk',
  partnerLynkUrl: 'https://lynk.id/daysheet',
  logoPath: '/excel-lovers-logo.png',
  partnerLogoPath: '/daysheet-logo.png',
} as const;

export const STOREFRONT_CONFIG = {
  pageSize: 9,
  heroFeaturedLimit: 3,
  daysheetFeaturedLimit: 3,
  feedbackTopics: ['Request Template', 'Saran Tampilan', 'Link & Demo', 'Lainnya'] as const,
  splashHoldMs: 1150,
  splashFadeOutMs: 680,
} as const;

export function createDefaultSiteSettings(timestamp = new Date().toISOString()): SiteSettings {
  return {
    brandName: SITE_BRAND.name,
    heroBadge: 'Pengolahan Data & Jasa Pembuatan Website',
    heroTitlePrefix: 'Data rapi,',
    heroTitleItalic: 'kerja ringan.',
    heroDescription: `${SITE_BRAND.name} × ${SITE_BRAND.partnerName} membantu pengolahan data harian melalui template spreadsheet siap pakai serta jasa pembuatan website profil usaha, etalase katalog, hingga sistem admin yang rapi.`,
    heroPrimaryCta: 'Lihat etalase',
    heroSecondaryCta: 'Diskusi di TikTok',
    heroMetricLabel: 'Pemasukan Bulanan',
    heroMetricValue: 'Rp 18.450.000',
    heroMetricGrowth: '+24,6%',
    aboutEyebrow: `Tentang ${SITE_BRAND.name}`,
    aboutTitle: 'Punya kendala spreadsheet atau butuh dibuatkan website usaha?',
    aboutDescription:
      'Ceritakan kebutuhan yang sering kamu temui sehari-hari—mulai dari pencatatan kas & stok di Excel sampai pembuatan website katalog produk, company profile, dan panel admin yang mudah dipakai.',
    aboutCtaText: 'Bahas kebutuhan lewat TikTok',
    showcaseEyebrow: 'Etalase Produk & Jasa',
    showcaseTitle: 'Template & layanan siap pakai untuk usahamu',
    showcaseDescription:
      'Pilih template pengolahan data, budgeting, financial tracker, habit tracker, atau layanan custom sesuai kebutuhanmu.',
    emptyStateTitle: 'Etalase website sedang disiapkan',
    emptyStateDescription:
      'Belum ada produk yang ditampilkan saat ini. Kamu tetap bisa menghubungi admin langsung untuk konsultasi kebutuhanmu.',
    emptyStateCta: 'Konsultasi Sekarang',
    tiktokHandle: '@rings016',
    tiktokUrl: 'https://www.tiktok.com/@rings016',
    whatsappLabel: 'WhatsApp',
    whatsappUrl: '',
    whatsappGreeting: 'Halo! Saya mau tanya seputar template & layanan website di sini.',
    instagramHandle: '@sijagoexcel',
    instagramUrl: 'https://www.instagram.com/',
    lynkUsername: 'firdasf01',
    lynkUrl: 'https://lynk.id/firdasf01',
    footerNote:
      'Membantu merapikan catatan kas, stok barang, rekap penjualan, serta membangun website yang rapi untuk mendukung usahamu.',
    projectsCountLabel: '150+',
    serviceSpreadsheetTitle: 'Pengolahan Data & Spreadsheet',
    serviceSpreadsheetDesc:
      'Catatan kas harian, tracker stok otomatis, dan rekap penjualan bulanan berbasis Excel atau Google Sheets yang ringan dipakai.',
    serviceWebsiteTitle: 'Jasa Pembuatan Website',
    serviceWebsiteDesc:
      'Website profil usaha, etalase produk digital/fisik, landing page promosi, lengkap dengan panel admin agar mudah kamu kelola sendiri.',
    theme: {
      fontPreset: 'editorial',
      primaryColor: '#99325A',
      accentColor: '#BC3469',
      borderColor: '#F4CADA',
      backgroundColor: '#FFFAF9',
      textColor: '#3E2333',
      showGridLines: true,
    },
    updatedAt: timestamp,
  };
}

export function createDefaultPainPoints(): PainPoint[] {
  return [
    {
      id: 'pp-1',
      title: 'Input berulang yang menyita waktu',
      description:
        'Harus menyalin angka yang sama ke banyak sheet? Susun satu lembar input utama agar rekap lain otomatis terisi.',
      formulaHint: '=XLOOKUP()',
      isVisible: true,
      sortOrder: 1,
    },
    {
      id: 'pp-2',
      title: 'Laporan keuangan & stok sulit dipantau',
      description:
        'Data menumpuk tapi susah lihat untung-rugi dan sisa stok? Tampilkan ringkasan saldo serta peringatan restock yang langsung jelas.',
      formulaHint: '=IFERROR()',
      isVisible: true,
      sortOrder: 2,
    },
    {
      id: 'pp-3',
      title: 'Butuh website katalog & panel admin yang rapi',
      description:
        'Ingin punya website resmi untuk menampilkan produk, terima pesanan, dan ubah isi halaman sendiri tanpa ribet? Kami buatkan sampai siap pakai.',
      formulaHint: '=SUMIFS()',
      isVisible: true,
      sortOrder: 3,
    },
  ];
}
