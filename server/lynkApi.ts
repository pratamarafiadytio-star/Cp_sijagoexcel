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

interface BestsellerPreset {
  rank: number;
  badge: string;
  category: string;
  hdImageUrl: string;
  fallbackName: string;
  description: string;
  features: string[];
  fallbackRating?: string;
}

// Top 3 Daysheet.id Best Sellers paired with crisp lossless HD previews from daysheet.id
const DAYSHEET_BESTSELLER_IDS = ['41mmqo71ln5v', 'jg5erj23l7ve', 'pyrexx1d1e4d'] as const;

const DAYSHEET_BESTSELLER_META: Record<string, BestsellerPreset> = {
  '41mmqo71ln5v': {
    rank: 1,
    badge: 'Terlaris #1',
    category: 'Personal Finance',
    hdImageUrl: 'https://daysheet.id/Financev3.png',
    fallbackName: 'Financial Planner V3',
    description:
      'Template pengelolaan keuangan pribadi untuk mencatat pemasukan, pengeluaran, tabungan, dan saldo bank dalam satu tempat dengan dashboard otomatis.',
    features: ['Arus kas', 'Rekap pemasukan & pengeluaran', 'Ringkasan keuangan bulanan'],
    fallbackRating: '⭐5.0 | 125 terjual',
  },
  jg5erj23l7ve: {
    rank: 2,
    badge: 'Terlaris #2',
    category: 'F&B Finance',
    hdImageUrl: 'https://daysheet.id/f%26b.png',
    fallbackName: 'Finance FnB + HPP Calculator',
    description:
      'Sistem spreadsheet untuk mencatat penjualan dan keuangan bisnis F&B, menghitung HPP termasuk upah karyawan, serta memantau omzet dan laba otomatis.',
    features: ['Ringkasan KPI', 'Visualisasi data', 'Filter laporan berkala'],
  },
  pyrexx1d1e4d: {
    rank: 3,
    badge: 'Terlaris #3',
    category: 'Inventory',
    hdImageUrl: 'https://daysheet.id/produk1.png',
    fallbackName: 'Inventory Control V1',
    description:
      'Semua pencatatan stok jadi lebih rapi dalam satu template: stok masuk, keluar, opname, adjustment, hingga monitoring kondisi stok real-time.',
    features: ['Ringkasan stok', 'Pencatatan barang masuk & keluar', 'Monitoring kondisi stok'],
    fallbackRating: '⭐5.0 | 7 terjual',
  },
};

const DAYSHEET_BESTSELLER_FALLBACK: DaysheetLynkProduct[] = DAYSHEET_BESTSELLER_IDS.map((id) => {
  const meta = DAYSHEET_BESTSELLER_META[id];
  return {
    id,
    name: meta.fallbackName,
    price: null,
    originalPrice: null,
    currency: 'IDR',
    imageUrl: meta.hdImageUrl,
    productUrl: `https://lynk.id/daysheet/${id}`,
    checkoutUrl: `https://lynk.id/daysheet/${id}/checkout`,
    type: 'digital',
    category: meta.category,
    badge: meta.badge,
    features: meta.features,
    description: meta.description,
    ratingText: meta.fallbackRating || '',
  };
});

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
    items: DAYSHEET_BESTSELLER_FALLBACK,
    ...(reason ? { error: reason } : {}),
  };
}

/**
 * Fetches Daysheet.id's Top 3 Best Seller storefront items via Lynk.id Open API (/v1/me & /v1/blocks)
 * enriched with crisp HD preview images from daysheet.id and an in-memory cache.
 */
export async function fetchDaysheetLynkCatalog(apiKey: string): Promise<DaysheetCatalogResponse> {
  const cleanKey = apiKey.trim();

  if (!cleanKey) {
    return buildFallbackCatalog('LYNK_API_KEY belum diatur — menampilkan 3 produk terlaris Daysheet.id.');
  }

  const keyTag = `top3:${cleanKey.slice(-10)}`;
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

    const bestsellerSet = new Set<string>(DAYSHEET_BESTSELLER_IDS);
    const selectedBlocks = rawBlocks
      .filter((item) => {
        const id = typeof item.block_id === 'string' ? item.block_id.trim() : '';
        return bestsellerSet.has(id) && Boolean(sanitizeHttpUrl(item.checkout_url));
      })
      .sort((a, b) => {
        const rankA = DAYSHEET_BESTSELLER_META[String(a.block_id || '').trim()]?.rank ?? 99;
        const rankB = DAYSHEET_BESTSELLER_META[String(b.block_id || '').trim()]?.rank ?? 99;
        return rankA - rankB;
      })
      .slice(0, 3);

    if (selectedBlocks.length === 0) {
      return buildFallbackCatalog('Produk terlaris tidak ditemukan di API — memakai katalog bawaan.');
    }

    const detailMap = new Map<string, { description: string; ratingText: string }>();
    const detailResults = await Promise.allSettled(
      selectedBlocks.map(async (item) => {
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

    const items: DaysheetLynkProduct[] = selectedBlocks.map((item) => {
      const blockId = String(item.block_id || '').trim();
      const meta = DAYSHEET_BESTSELLER_META[blockId];
      const checkoutUrl = sanitizeHttpUrl(item.checkout_url);
      const productUrl = checkoutUrl.replace(/\/checkout(?:\?.*)?$/i, '') || storeUrl;
      const detailInfo = detailMap.get(blockId);

      return {
        id: blockId,
        name: String(item.name || meta?.fallbackName || '').trim(),
        price: null,
        originalPrice: null,
        currency: (item.currency || 'IDR').trim(),
        imageUrl: meta?.hdImageUrl || sanitizeHttpUrl(item.image_url),
        productUrl,
        checkoutUrl,
        type: (item.type || 'digital').trim(),
        category: meta?.category || 'Daysheet.id',
        badge: meta?.badge || 'Terlaris',
        features: meta?.features || [],
        description: detailInfo?.description || meta?.description || '',
        ratingText: detailInfo?.ratingText || meta?.fallbackRating || '',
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
      err instanceof Error ? err.message : 'Gagal menghubungi Lynk.id API — menampilkan 3 produk terlaris Daysheet.id.',
    );
  }
}
