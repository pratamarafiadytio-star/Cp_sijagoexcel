import type { DaysheetCatalogResponse, DaysheetLynkProduct } from '../src/types/site.js';

interface LynkSellerMeResponse {
  code?: string;
  status?: string;
  data?: {
    store_name?: string;
    username?: string;
  };
}

interface LynkBlockItem {
  block_id?: string;
  name?: string;
  price?: number | null;
  original_price?: number | null;
  min_price?: number | null;
  price_type?: string;
  currency?: string;
  image_url?: string | null;
  checkout_url?: string;
  type?: string;
}

interface LynkBlocksListResponse {
  status?: string;
  data?: {
    items?: LynkBlockItem[];
    next_cursor?: string | null;
  };
}

interface LynkBlockDetailResponse {
  status?: string;
  data?: {
    block_id?: string;
    description_text?: string;
  };
}

const LYNK_API_BASE = 'https://api.lynk.id/v1';
const CACHE_TTL_MS = 5 * 60 * 1000;

const DAYSHEET_PUBLIC_DESCRIPTIONS: Record<string, string> = {
  lgowlmeo67od:
    'Template perencanaan keuangan versi 2 untuk mengatur cash flow, alokasi pos pengeluaran, tabungan, dan tracking keuangan secara rapi.',
  '2jxn9935jdwq':
    'Pencatatan keuangan harian yang simpel, ringan, dan anti-ribet untuk mencatat pemasukan, belanja harian, dan sisa saldo tabungan.',
  jg5erj23l7ve:
    'Sistem spreadsheet untuk mencatat penjualan dan keuangan bisnis, menghitung HPP termasuk upah karyawan, serta memantau omzet dan laba otomatis.',
  '52ge1e7j2dxk':
    'Kalkulator Harga Pokok Penjualan (HPP) presisi untuk menghitung biaya bahan baku, upah kerja, kemasan, hingga estimasi margin keuntungan per porsi.',
  '41mmqo71ln5v':
    'Template pengelolaan keuangan pribadi terlengkap untuk mencatat pemasukan, pengeluaran, tabungan, dan saldo bank otomatis di dashboard.',
  pyrexx1d1e4d:
    'Semua pencatatan stok jadi lebih rapi dalam satu template: stok masuk, keluar, opname, adjustment, hingga monitoring kondisi stok.',
};

const DAYSHEET_PUBLIC_FALLBACK: DaysheetLynkProduct[] = [
  {
    id: '41mmqo71ln5v',
    name: 'Financial Planner v3',
    price: 57500,
    originalPrice: 70000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/18-11-2025/1763459491967_2121492.webp',
    productUrl: 'https://lynk.id/daysheet/41mmqo71ln5v',
    checkoutUrl: 'https://lynk.id/daysheet/41mmqo71ln5v/checkout',
    type: 'digital',
    description: DAYSHEET_PUBLIC_DESCRIPTIONS['41mmqo71ln5v'],
    ratingText: '⭐5.0 | 125 terjual',
  },
  {
    id: 'jg5erj23l7ve',
    name: 'Finance FnB + HPP Calculator',
    price: 138500,
    originalPrice: 180000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/07-09-2025/1757236439532_2328309.webp',
    productUrl: 'https://lynk.id/daysheet/jg5erj23l7ve',
    checkoutUrl: 'https://lynk.id/daysheet/jg5erj23l7ve/checkout',
    type: 'digital',
    description: DAYSHEET_PUBLIC_DESCRIPTIONS.jg5erj23l7ve,
  },
  {
    id: 'pyrexx1d1e4d',
    name: 'Inventory Control v1',
    price: 99500,
    originalPrice: 125000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/10-07-2026/1783701545322_9137069.webp',
    productUrl: 'https://lynk.id/daysheet/pyrexx1d1e4d',
    checkoutUrl: 'https://lynk.id/daysheet/pyrexx1d1e4d/checkout',
    type: 'digital',
    description: DAYSHEET_PUBLIC_DESCRIPTIONS.pyrexx1d1e4d,
    ratingText: '⭐5.0 | 7 terjual',
  },
  {
    id: '52ge1e7j2dxk',
    name: 'HPP Calculator FnB',
    price: 42500,
    originalPrice: 60000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/06-10-2025/1759741372874_1157384.webp',
    productUrl: 'https://lynk.id/daysheet/52ge1e7j2dxk',
    checkoutUrl: 'https://lynk.id/daysheet/52ge1e7j2dxk/checkout',
    type: 'digital',
    description: DAYSHEET_PUBLIC_DESCRIPTIONS['52ge1e7j2dxk'],
  },
  {
    id: 'lgowlmeo67od',
    name: 'Financial Planner v2',
    price: 47500,
    originalPrice: 70000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/10-06-2025/1749564052115_9435337.webp',
    productUrl: 'https://lynk.id/daysheet/lgowlmeo67od',
    checkoutUrl: 'https://lynk.id/daysheet/lgowlmeo67od/checkout',
    type: 'digital',
    description: DAYSHEET_PUBLIC_DESCRIPTIONS.lgowlmeo67od,
  },
  {
    id: '2jxn9935jdwq',
    name: 'Simple Personal Budgeting',
    price: 49500,
    originalPrice: 75000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/20-07-2025/1753020601124_2966514.webp',
    productUrl: 'https://lynk.id/daysheet/2jxn9935jdwq',
    checkoutUrl: 'https://lynk.id/daysheet/2jxn9935jdwq/checkout',
    type: 'digital',
    description: DAYSHEET_PUBLIC_DESCRIPTIONS['2jxn9935jdwq'],
  },
  {
    id: '624r4l16mxq9',
    name: '🎓 Campus Planner',
    price: 49500,
    originalPrice: 70000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/06-06-2025/1749220650690_7293467.webp',
    productUrl: 'https://lynk.id/daysheet/624r4l16mxq9',
    checkoutUrl: 'https://lynk.id/daysheet/624r4l16mxq9/checkout',
    type: 'digital',
  },
  {
    id: 'Olx86vx',
    name: 'Financial Planner',
    price: 39500,
    originalPrice: 50000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/19-12-2024/1734563622705_9836826',
    productUrl: 'https://lynk.id/daysheet/Olx86vx',
    checkoutUrl: 'https://lynk.id/daysheet/Olx86vx/checkout',
    type: 'digital',
    ratingText: '⭐4.9 | 400 terjual',
  },
  {
    id: 'VdLel8Z',
    name: 'Habbit Tracker',
    price: 15500,
    originalPrice: 35000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/06-06-2025/1749225126734_4823834.webp',
    productUrl: 'https://lynk.id/daysheet/VdLel8Z',
    checkoutUrl: 'https://lynk.id/daysheet/VdLel8Z/checkout',
    type: 'digital',
  },
  {
    id: 'E4qZaLJ',
    name: '✍️ Agenda Calender',
    price: 15500,
    originalPrice: 35000,
    currency: 'IDR',
    imageUrl: 'https://cdn.lynkid.my.id/products/08-06-2025/1749377773903_2589062.webp',
    productUrl: 'https://lynk.id/daysheet/E4qZaLJ',
    checkoutUrl: 'https://lynk.id/daysheet/E4qZaLJ/checkout',
    type: 'digital',
  },
];

interface CacheEntry {
  keyHash: string;
  expiresAt: number;
  payload: DaysheetCatalogResponse;
}

let catalogCache: CacheEntry | null = null;

function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return '';
  return trimmed;
}

function cleanBlockDescription(raw: unknown): { description: string; ratingText: string } {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { description: '', ratingText: '' };
  }
  const normalized = raw.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const ratingMatch = normalized.match(/⭐\s*[\d.,]+(?:\s*\|\s*[\d.,]+\s*terjual)?/i);
  const ratingText = ratingMatch ? ratingMatch[0].replace(/\s+/g, ' ').trim() : '';

  let body = normalized;
  if (ratingMatch) {
    body = body.replace(ratingMatch[0], '').trim();
  }
  const disclaimerIdx = body.search(/\bdisclaimer\s*:/i);
  if (disclaimerIdx >= 0) {
    body = body.slice(0, disclaimerIdx).trim();
  }
  if (body.length > 180) {
    body = `${body.slice(0, 177).trim()}...`;
  }
  return { description: body, ratingText };
}

async function fetchLynkJson<T>(path: string, apiKey: string, timeoutMs = 6000): Promise<T | null> {
  const res = await fetch(`${LYNK_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

function buildFallbackCatalog(reason?: string): DaysheetCatalogResponse {
  return {
    ok: true,
    storeName: 'Daysheet.id',
    username: 'daysheet',
    storeUrl: 'https://lynk.id/daysheet',
    items: DAYSHEET_PUBLIC_FALLBACK,
    ...(reason ? { error: reason } : {}),
  };
}

/**
 * Fetches Daysheet.id storefront items via Lynk.id Open API (/v1/me & /v1/blocks)
 * with a short in-memory cache and public catalog fallback when LYNK_API_KEY is absent.
 */
export async function fetchDaysheetLynkCatalog(apiKey: string): Promise<DaysheetCatalogResponse> {
  const cleanKey = apiKey.trim();

  if (!cleanKey) {
    return buildFallbackCatalog('LYNK_API_KEY belum diatur — menampilkan katalog Daysheet.id bawaan.');
  }

  const keyTag = cleanKey.slice(-10);
  if (catalogCache && catalogCache.keyHash === keyTag && catalogCache.expiresAt > Date.now()) {
    return { ...catalogCache.payload, cached: true };
  }

  try {
    const me = await fetchLynkJson<LynkSellerMeResponse>('/me', cleanKey, 5000);
    const username = me?.data?.username?.trim() || 'daysheet';
    const storeName = me?.data?.store_name?.trim() || 'Daysheet.id';
    const storeUrl = `https://lynk.id/${encodeURIComponent(username)}`;

    const rawBlocks: LynkBlockItem[] = [];
    let cursor = '';
    for (let page = 0; page < 5; page += 1) {
      const qs = cursor ? `?limit=50&cursor=${encodeURIComponent(cursor)}` : '?limit=50';
      const listRes = await fetchLynkJson<LynkBlocksListResponse>(`/blocks${qs}`, cleanKey, 6500);
      const batch = Array.isArray(listRes?.data?.items) ? listRes.data.items : [];
      rawBlocks.push(...batch);
      const next = typeof listRes?.data?.next_cursor === 'string' ? listRes.data.next_cursor.trim() : '';
      if (!next) break;
      cursor = next;
    }

    const filteredBlocks = rawBlocks.filter((item) => {
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      if (!name) return false;
      const checkoutUrl = sanitizeHttpUrl(item.checkout_url);
      if (!checkoutUrl) return false;
      const hasImage = Boolean(sanitizeHttpUrl(item.image_url));
      const isDraftTest =
        /^test(ing)?$/i.test(name) &&
        !hasImage &&
        (item.price === null || item.price === undefined);
      return !isDraftTest;
    });

    if (filteredBlocks.length === 0) {
      return buildFallbackCatalog('Respon API Lynk.id kosong — menampilkan katalog Daysheet.id bawaan.');
    }

    const detailMap = new Map<string, { description: string; ratingText: string }>();
    if (filteredBlocks.length > 0 && filteredBlocks.length <= 24) {
      const detailResults = await Promise.allSettled(
        filteredBlocks.map(async (item) => {
          const blockId = typeof item.block_id === 'string' ? item.block_id.trim() : '';
          if (!blockId) return null;
          const detail = await fetchLynkJson<LynkBlockDetailResponse>(
            `/blocks/${encodeURIComponent(blockId)}`,
            cleanKey,
            4000,
          );
          if (!detail?.data?.description_text) return null;
          return {
            blockId,
            parsed: cleanBlockDescription(detail.data.description_text),
          };
        }),
      );
      for (const res of detailResults) {
        if (res.status === 'fulfilled' && res.value) {
          detailMap.set(res.value.blockId, res.value.parsed);
        }
      }
    }

    const items: DaysheetLynkProduct[] = filteredBlocks.map((item, idx) => {
      const blockId = (item.block_id || `lynk-${idx + 1}`).trim();
      const checkoutUrl = sanitizeHttpUrl(item.checkout_url);
      const productUrl = checkoutUrl.replace(/\/checkout(?:\?.*)?$/i, '') || storeUrl;
      const imageUrl = sanitizeHttpUrl(item.image_url);
      const parsedPrice =
        typeof item.price === 'number' && Number.isFinite(item.price)
          ? Math.round(item.price)
          : typeof item.min_price === 'number' && Number.isFinite(item.min_price)
            ? Math.round(item.min_price)
            : null;
      const parsedOriginal =
        typeof item.original_price === 'number' && Number.isFinite(item.original_price)
          ? Math.round(item.original_price)
          : null;
      const detailInfo = detailMap.get(blockId);

      return {
        id: blockId,
        name: String(item.name || '').trim(),
        price: parsedPrice,
        originalPrice:
          parsedOriginal && parsedPrice !== null && parsedOriginal > parsedPrice
            ? parsedOriginal
            : null,
        currency: (item.currency || 'IDR').trim(),
        imageUrl,
        productUrl,
        checkoutUrl,
        type: (item.type || 'digital').trim(),
        description: detailInfo?.description || DAYSHEET_PUBLIC_DESCRIPTIONS[blockId] || '',
        ratingText: detailInfo?.ratingText || '',
      };
    });

    const payload: DaysheetCatalogResponse = {
      ok: true,
      storeName,
      username,
      storeUrl,
      items,
    };

    catalogCache = {
      keyHash: keyTag,
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    };

    return payload;
  } catch (err) {
    return buildFallbackCatalog(
      err instanceof Error ? err.message : 'Gagal menghubungi Lynk.id API — menampilkan katalog Daysheet.id bawaan.',
    );
  }
}
