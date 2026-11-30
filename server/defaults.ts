import type { SiteDatabase } from '../src/types/site.js';

export function createDefaultDatabase(ownerName = 'Admin', ownerPin = ''): SiteDatabase {
  const timestamp = new Date().toISOString();
  return {
    version: 1,
    settings: {
      brandName: 'Excel Lovers',
      heroBadge: 'Pengolahan Data & Jasa Pembuatan Website',
      heroTitlePrefix: 'Data rapi,',
      heroTitleItalic: 'kerja ringan.',
      heroDescription:
        'Excel Lovers × Daysheet.id membantu pengolahan data harian melalui template spreadsheet siap pakai serta jasa pembuatan website profil usaha, etalase katalog, hingga sistem admin yang rapi.',
      heroPrimaryCta: 'Lihat etalase',
      heroSecondaryCta: 'Diskusi di TikTok',
      heroMetricLabel: 'Pemasukan Bulanan',
      heroMetricValue: 'Rp 18.450.000',
      heroMetricGrowth: '+24,6%',
      aboutEyebrow: 'Tentang Excel Lovers',
      aboutTitle: 'Punya kendala spreadsheet atau butuh dibuatkan website usaha?',
      aboutDescription:
        'Ceritakan kebutuhan yang sering kamu temui sehari-hari—mulai dari pencatatan kas & stok di Excel sampai pembuatan website katalog produk, company profile, dan panel admin yang mudah dipakai. Percakapan kita lanjutkan santai lewat TikTok.',
      aboutCtaText: 'Bahas kebutuhan lewat TikTok',
      showcaseEyebrow: 'Etalase Produk & Jasa',
      showcaseTitle: 'Template & layanan siap pakai untuk usahamu',
      showcaseDescription:
        'Pilih template pengolahan data atau jasa pembuatan website sesuai kebutuhan. Klik beli atau detail untuk melihat pratinjau lengkap dan melanjutkan lewat Lynk.id.',
      emptyStateTitle: 'Etalase website sedang disiapkan',
      emptyStateDescription:
        'Belum ada produk yang ditampilkan di halaman ini. Kamu tetap bisa membuka toko utama kami di Lynk.id untuk melihat seluruh koleksi digital.',
      emptyStateCta: 'Buka Toko di Lynk.id',
      tiktokHandle: '@akunmu',
      tiktokUrl: 'https://www.tiktok.com/',
      whatsappLabel: 'WhatsApp Admin',
      whatsappUrl: '',
      instagramHandle: '@akunmu',
      instagramUrl: 'https://www.instagram.com/',
      lynkUsername: 'toko',
      lynkUrl: 'https://lynk.id',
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
    },
    painPoints: [
      {
        id: 'pp-1',
        title: 'Input berulang yang menyita waktu',
        description:
          'Harus menyalin angka yang sama ke banyak sheet? Susun satu lembar input utama agar rekap lain otomatis terisi.',
        formulaHint: '=RAPI()',
        isVisible: true,
        sortOrder: 1,
      },
      {
        id: 'pp-2',
        title: 'Laporan keuangan & stok sulit dipantau',
        description:
          'Data menumpuk tapi susah lihat untung-rugi dan sisa stok? Tampilkan ringkasan saldo serta peringatan restock yang langsung jelas.',
        formulaHint: '=RAPI()',
        isVisible: true,
        sortOrder: 2,
      },
      {
        id: 'pp-3',
        title: 'Butuh website katalog & panel admin yang rapi',
        description:
          'Ingin punya website resmi untuk menampilkan produk, terima pesanan, dan ubah isi halaman sendiri tanpa ribet? Kami buatkan sampai siap pakai.',
        formulaHint: '=RAPI()',
        isVisible: true,
        sortOrder: 3,
      },
    ],
    products: [
      {
        id: 'prod-kas-harian',
        name: 'Template Rekap Kas Harian',
        description:
          'Catat uang masuk dan keluar setiap hari, lalu lihat saldo akhir bulan dalam satu lembar Excel.',
        price: 25000,
        lynkUrl: 'https://lynk.id',
        category: 'Keuangan',
        badge: 'Populer',
        formulaTag: '',
        fileFormat: 'Excel (.xlsx)',
        thumbnailUrl: '/covers/kas-harian.jpg',
        galleryUrls: [],
        isVisible: true,
        sortOrder: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: 'prod-pantau-stok',
        name: 'Tracker Stok & Restock Barang',
        description:
          'Pantau stok masuk, keluar, dan peringatan stok menipis otomatis agar jualan tidak mendadak kehabisan barang.',
        price: 35000,
        lynkUrl: 'https://lynk.id',
        category: 'Stok',
        badge: 'Rekomendasi',
        formulaTag: '',
        fileFormat: 'Excel (.xlsx)',
        thumbnailUrl: '/covers/tracker-stok.jpg',
        galleryUrls: [],
        isVisible: true,
        sortOrder: 2,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: 'prod-rekap-penjualan',
        name: 'Dashboard Rekap Penjualan Bulanan',
        description:
          'Rangkum omzet per produk, channel, dan tren bulanan lengkap dengan grafik otomatis yang siap dipresentasikan.',
        price: 49000,
        lynkUrl: 'https://lynk.id',
        category: 'Penjualan',
        badge: '',
        formulaTag: '',
        fileFormat: 'Excel (.xlsx)',
        thumbnailUrl: '/covers/rekap-penjualan.jpg',
        galleryUrls: [],
        isVisible: true,
        sortOrder: 3,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: 'prod-jasa-website',
        name: 'Jasa Pembuatan Website Usaha & Etalase',
        description:
          'Pembuatan website company profile, landing page, atau etalase katalog lengkap dengan panel admin agar mudah tambah produk dan ubah konten sendiri.',
        price: null,
        lynkUrl: 'https://lynk.id',
        category: 'Jasa Website',
        badge: 'Layanan Custom',
        formulaTag: '',
        fileFormat: 'Website Custom',
        thumbnailUrl: '/covers/jasa-website.jpg',
        galleryUrls: [],
        isVisible: true,
        sortOrder: 4,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],
    admin: {
      ownerName,
      pin: ownerPin,
    },
  };
}
