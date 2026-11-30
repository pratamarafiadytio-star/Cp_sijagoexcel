import type { Product } from '../types/site.js';

interface LynkCatalogSeedItem {
  id: string;
  name: string;
  description: string;
  price: number | null;
  lynkUrl: string;
  category: string;
  badge: string;
  fileFormat: string;
  thumbnailUrl: string;
}

/**
 * Complete catalog of 24 templates from https://lynk.id/firdasf01
 * plus Custom Spreadsheet / Website service option.
 */
export const LYNK_CATALOG_SEED: LynkCatalogSeedItem[] = [
  {
    id: 'lynk-financial-tracker-pro',
    name: 'Financial Tracker Pro Edition',
    description:
      'Template Financial Tracker versi Pro untuk mencatat pemasukan, pengeluaran, aset, dan ringkasan kondisi keuangan secara lengkap dan otomatis.',
    price: 99000,
    lynkUrl: 'https://lynk.id/firdasf01/v2rpkvwg32l3',
    category: 'Financial Tracker',
    badge: 'New Product',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/15-01-2026/1768483978651_7103451.png',
  },
  {
    id: 'lynk-monthly-budget-avengers',
    name: 'Monthly Personal Budgeting (Avengers Edition)',
    description:
      'Template budgeting bulanan tema Avengers untuk mengatur alokasi pos kebutuhan, tabungan, dan realisasi pengeluaran tiap bulan.',
    price: 29000,
    lynkUrl: 'https://lynk.id/firdasf01/N9Y454W',
    category: 'Monthly Personal Budgeting',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906412548_6157078',
  },
  {
    id: 'lynk-monthly-budget-pink',
    name: 'Monthly Personal Budgeting (Pink Edition)',
    description:
      'Template budgeting bulanan bernuansa Pink estetik untuk memantau anggaran gaji, pengeluaran harian, dan sisa dana bulanan dengan rapi.',
    price: 29000,
    lynkUrl: 'https://lynk.id/firdasf01/pJLkg5P',
    category: 'Monthly Personal Budgeting',
    badge: 'Populer',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906461413_1548206',
  },
  {
    id: 'lynk-monthly-budget-blue',
    name: 'Monthly Personal Budgeting (Blue Edition)',
    description:
      'Template budgeting bulanan tema Blue yang bersih untuk merencanakan anggaran bulanan dan mengevaluasi pengeluaran secara cepat.',
    price: 29000,
    lynkUrl: 'https://lynk.id/firdasf01/294DlBE',
    category: 'Monthly Personal Budgeting',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906503853_7045680',
  },
  {
    id: 'lynk-annual-budget-flower',
    name: 'Annual Personal Budgeting (Flower Edition)',
    description:
      'Template perencanaan keuangan tahunan edisi Flower untuk merekap cashflow 12 bulan, target tabungan, dan evaluasi anggaran setahun penuh.',
    price: 59000,
    lynkUrl: 'https://lynk.id/firdasf01/V99maMd',
    category: 'Annual Personal Budgeting',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906623542_3775122',
  },
  {
    id: 'lynk-annual-budget-cat',
    name: 'Annual Personal Budgeting (Cat Edition)',
    description:
      'Template budgeting tahunan bertema Cat yang menggemaskan untuk melihat ringkasan pemasukan, pengeluaran, dan progres tabungan sepanjang tahun.',
    price: 59000,
    lynkUrl: 'https://lynk.id/firdasf01/4qzzw9k',
    category: 'Annual Personal Budgeting',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906721545_5781787',
  },
  {
    id: 'lynk-financial-tracker-teddy',
    name: 'Financial Tracker (Teddy Bear Edition)',
    description:
      'Financial Tracker lengkap edisi Teddy Bear untuk mencatat arus kas harian, saldo rekening, budget, dan grafik ringkasan keuangan pribadi.',
    price: 99000,
    lynkUrl: 'https://lynk.id/firdasf01/L22eM0n',
    category: 'Financial Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907117260_6695004',
  },
  {
    id: 'lynk-financial-tracker-astronot',
    name: 'Financial Tracker (Astronot Edition)',
    description:
      'Financial Tracker edisi Astronot untuk memantau transaksi keuangan, kategori pengeluaran, target tabungan, dan ringkasan visual otomatis.',
    price: 100000,
    lynkUrl: 'https://lynk.id/firdasf01/VoRkxOY',
    category: 'Financial Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907172440_8818399',
  },
  {
    id: 'lynk-financial-tracker-cat',
    name: 'Financial Tracker (Cat Edition)',
    description:
      'Financial Tracker edisi Cat dengan tampilan rapi dan dashboard otomatis untuk membantu pengelolaan keuangan harian maupun bulanan.',
    price: 100000,
    lynkUrl: 'https://lynk.id/firdasf01/bZ1nQYo',
    category: 'Financial Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906973909_1806790',
  },
  {
    id: 'lynk-financial-tracker-flower',
    name: 'Financial Tracker (Flower Edition)',
    description:
      'Financial Tracker edisi Flower dengan desain lembut untuk pencatatan kas, alokasi dana, dan grafik ringkasan otomatis.',
    price: 100000,
    lynkUrl: 'https://lynk.id/firdasf01/LqEEzdX',
    category: 'Financial Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907047358_7124279',
  },
  {
    id: 'lynk-financial-tracker-lotso',
    name: 'Financial Tracker (Lotso Edition)',
    description:
      'Financial Tracker edisi karakter Lotso dengan fitur lengkap pencatatan pemasukan, pengeluaran, dan laporan saldo terintegrasi.',
    price: 100000,
    lynkUrl: 'https://lynk.id/firdasf01/vdXrazo',
    category: 'Financial Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907310762_6847241',
  },
  {
    id: 'lynk-financial-tracker-gudetama',
    name: 'Financial Tracker (Gudetama Edition)',
    description:
      'Financial Tracker edisi Gudetama yang fun dan praktis untuk memantau uang masuk, uang keluar, dan target finansial pribadi.',
    price: 100000,
    lynkUrl: 'https://lynk.id/firdasf01/llaYmDq',
    category: 'Financial Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907265726_3628635',
  },
  {
    id: 'lynk-financial-tracker-doraemon',
    name: 'Financial Tracker Doraemon Edition',
    description:
      'Financial Tracker edisi Doraemon untuk mengelola anggaran, memonitor pos pengeluaran, dan menjaga cashflow pribadi tetap sehat.',
    price: 100000,
    lynkUrl: 'https://lynk.id/firdasf01/OApOD9E',
    category: 'Financial Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/15-03-2025/1741987719863_5614674',
  },
  {
    id: 'lynk-habit-tracker-flower',
    name: 'Habit Tracker (Flower Edition)',
    description:
      'Template Habit Tracker bertema Flower untuk membangun rutinitas harian, memantau konsistensi, dan melihat persentase progres otomatis.',
    price: 39000,
    lynkUrl: 'https://lynk.id/firdasf01/VPPDGx5',
    category: 'Habit Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907410994_2642669',
  },
  {
    id: 'lynk-habit-tracker-cat',
    name: 'Habit Tracker (Cat Edition)',
    description:
      'Template Habit Tracker edisi Cat untuk melacak kebiasaan baik harian dan mengevaluasi pencapaian target mingguan maupun bulanan.',
    price: 39000,
    lynkUrl: 'https://lynk.id/firdasf01/wnoov0X',
    category: 'Habit Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907450357_2837380',
  },
  {
    id: 'lynk-habit-tracker-bw',
    name: 'Habit Tracker (Black & White Edition)',
    description:
      'Template Habit Tracker minimalis hitam-putih yang bersih dan fokus untuk mencatat rutinitas produktif setiap hari.',
    price: 39000,
    lynkUrl: 'https://lynk.id/firdasf01/zL3Z5Jx',
    category: 'Habit Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907492344_7698106',
  },
  {
    id: 'lynk-habit-tracker-green',
    name: 'Habit Tracker (Green Edition)',
    description:
      'Template Habit Tracker nuansa hijau segar untuk menjaga konsistensi kebiasaan positif dengan ringkasan persentase otomatis.',
    price: 39000,
    lynkUrl: 'https://lynk.id/firdasf01/dbgawME',
    category: 'Habit Tracker',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907536652_8280881',
  },
  {
    id: 'lynk-weekly-planner',
    name: 'Weekly Planner',
    description:
      'Weekly Planner dengan 5 tema dalam 1 template untuk mengatur agenda mingguan, daftar prioritas tugas, dan jadwal kegiatan.',
    price: 49000,
    lynkUrl: 'https://lynk.id/firdasf01/l5wA620',
    category: 'Special Edition',
    badge: '5 Tema',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737907664536_7218250',
  },
  {
    id: 'lynk-travel-planner-unicorn',
    name: 'Travel Planner (Unicorn Edition)',
    description:
      'Template Travel Planner edisi Unicorn untuk merencanakan itinerary liburan, checklist barang bawaan, akomodasi, hingga anggaran perjalanan.',
    price: 199000,
    lynkUrl: 'https://lynk.id/firdasf01/KzXYYma',
    category: 'Special Edition',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906003387_4187038',
  },
  {
    id: 'lynk-personal-assistant',
    name: 'Personal Assistant',
    description:
      'Personal Assistant dengan 5 tema dalam 1 template untuk mengorganisir kegiatan harian, jadwal prioritas, dan keuangan pribadimu.',
    price: 159000,
    lynkUrl: 'https://lynk.id/firdasf01/DvY9BmJ',
    category: 'Special Edition',
    badge: '5 Tema',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737906293371_8122914',
  },
  {
    id: 'lynk-socmed-planner',
    name: 'Social Media Planner',
    description:
      'Socmed Planner dengan tabel interaktif untuk merencanakan kalender konten, ide postingan, jadwal upload, dan evaluasi performa.',
    price: null,
    lynkUrl: 'https://lynk.id/a/8563764841/KqRRERG',
    category: 'Special Edition',
    badge: '',
    fileFormat: 'Spreadsheet',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/27-07-2024/1722076144130_6119047',
  },
  {
    id: 'lynk-personal-package-cat',
    name: 'Personal Package (Cat Edition)',
    description:
      'Paket hemat edisi Cat berisi kumpulan template perencanaan keuangan dan tracker pribadi agar pengaturan hidup dan finansial makin teratur.',
    price: 99999,
    lynkUrl: 'https://lynk.id/firdasf01/XqZrQ48',
    category: 'Special Edition',
    badge: 'Paket Hemat',
    fileFormat: 'Spreadsheet Bundle',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/27-01-2025/1737965928678_9996311',
  },
  {
    id: 'lynk-personal-package-flower',
    name: 'Personal Package Flower Edition',
    description:
      'Paket lengkap edisi Flower berisi template budgeting, pencatatan keuangan, dan tracker personal siap pakai dalam satu koleksi estetik.',
    price: 99000,
    lynkUrl: 'https://lynk.id/firdasf01/ylZ562m',
    category: 'Special Edition',
    badge: 'Paket Hemat',
    fileFormat: 'Spreadsheet Bundle',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/27-01-2025/1737966037587_3005889',
  },
  {
    id: 'lynk-bundling-all-item',
    name: 'Bundling All Item',
    description:
      'Semua template Excel Lovers dalam satu paket bundling lengkap dengan harga jauh lebih hemat dibandingkan membeli satuan.',
    price: 899000,
    lynkUrl: 'https://lynk.id/firdasf01/gPyW5Qv',
    category: 'Special Edition',
    badge: 'Best Value',
    fileFormat: 'All Template Bundle',
    thumbnailUrl: 'https://cdn.lynkid.my.id/products/26-01-2025/1737910667417_1869214',
  },
  {
    id: 'prod-custom-spreadsheet-web',
    name: 'Custom Spreadsheet & Jasa Website Usaha',
    description:
      'Layanan pembuatan spreadsheet custom sesuai kebutuhan operasional maupun website katalog/company profile lengkap dengan panel admin.',
    price: null,
    lynkUrl: 'https://www.canva.com/design/DAGdUKGVPKU/3SULfZwTMJULy8YMH_yoDA/edit?utm_content=DAGdUKGVPKU&utm_campaign=designshare&utm_medium=link2&utm_source=sharebutton',
    category: 'Layanan Custom',
    badge: 'Custom Order',
    fileFormat: 'Custom Service',
    thumbnailUrl: '',
  },
];

function deriveSeedCheckoutUrl(rawUrl: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  if (!cleaned) return cleaned;
  if (/\/checkout$/i.test(cleaned)) return cleaned;
  try {
    const parsed = new URL(cleaned);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (/(^|\.)lynk\.id$/i.test(parsed.hostname) && segments.length >= 2) {
      return `${parsed.origin}/${segments.join('/')}/checkout`;
    }
  } catch {
    // keep rawUrl for non-standard URLs
  }
  return rawUrl;
}

export function createDefaultProducts(timestamp: string): Product[] {
  return LYNK_CATALOG_SEED.map((item, index) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    price: item.price,
    lynkUrl: item.lynkUrl,
    checkoutUrl: deriveSeedCheckoutUrl(item.lynkUrl),
    category: item.category,
    badge: item.badge,
    formulaTag: '',
    fileFormat: item.fileFormat,
    thumbnailUrl: item.thumbnailUrl,
    galleryUrls: [],
    isVisible: true,
    sortOrder: index + 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
}
