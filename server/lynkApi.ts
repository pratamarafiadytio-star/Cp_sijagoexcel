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
    image_url?: string | null;
    description_text?: string;
  };
}

const LYNK_API_BASE = 'https://api.lynk.id/v1';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface BestsellerPreset {
  rank: number;
  badge: string;
  category: string;
  fallbackImageUrl: string;
  fallbackName: string;
  description: string;
  features: string[];
  fallbackRating?: string;
}

// Target 3 featured Daysheet.id products from Lynk.id:
// Inventory Control v1, Finance FnB + HPP Calculator, Financial Planner v3
const DAYSHEET_FEATURED_IDS = ['41mmqo71ln5v', 'jg5erj23l7ve', 'pyrexx1d1e4d'] as const;

const DAYSHEET_FEATURED_META: Record<string, BestsellerPreset> = {
  '41mmqo71ln5v': {
    rank: 1,
    badge: 'Terlaris #1',
    category: 'Personal Finance',
    fallbackImageUrl: 'https://cdn.lynkid.my.id/products/18-11-2025/1763459491967_2121492.webp',
    fallbackName: 'Financial Planner v3',
    description:
      'Template pengelolaan keuangan pribadi untuk mencatat pemasukan, pengeluaran, tabungan, dan saldo bank dalam satu tempat dengan dashboard otomatis.',
    features: ['Arus kas', 'Rekap pemasukan & pengeluaran', 'Ringkasan keuangan bulanan'],
    fallbackRating: '⭐5.0 | 125 terjual',
  },
  jg5erj23l7ve: {
    rank: 2,
    badge: 'Terlaris #2',
    category: 'F&B Finance',
    fallbackImageUrl: 'https://cdn.lynkid.my.id/products/07-09-2025/1757236439532_2328309.webp',
    fallbackName: 'Finance FnB + HPP Calculator',
    description:
      'Sistem spreadsheet untuk mencatat penjualan dan keuangan bisnis F&B, menghitung HPP termasuk upah karyawan, serta memantau omzet dan laba otomatis.',
    features: ['Ringkasan KPI', 'Visualisasi data', 'Filter laporan berkala'],
    fallbackRating: '⭐5.0 | 98 terjual',
  },
  pyrexx1d1e4d: {
    rank: 3,
    badge: 'Terlaris #3',
    category: 'Inventory',
    fallbackImageUrl: 'https://cdn.lynkid.my.id/products/10-07-2026/1783701545322_9137069.webp',
    fallbackName: 'Inventory Control v1',
    description:
      'Semua pencatatan stok jadi lebih rapi dalam satu template: stok masuk, keluar, opname, adjustment, hingga monitoring kondisi stok real-time.',
    features: ['Ringkasan stok', 'Pencatatan barang masuk & keluar', 'Monitoring kondisi stok'],
    fallbackRating: '⭐5.0 | 7 terjual',
  },
};

function matchFeaturedBlockId(item: LynkBlockItem): string | null {
  const id = typeof item.block_id === 'string' ? item.block_id.trim() : '';
  if (id && id in DAYSHEET_FEATURED_META) return id;
  const name = typeof item.name === 'string' ? item.name.trim().toLowerCase() : '';
  if (/financial\s*planner\s*v?3\b/.test(name)) return '41mmqo71ln5v';
  if (/finance\s*f\s*&?\s*b/.test(name)) return 'jg5erj23l7ve';
  if (/inventory\s*control/.test(name)) return 'pyrexx1d1e4d';
  return null;
}

const DAYSHEET_FEATURED_FALLBACK: DaysheetLynkProduct[] = DAYSHEET_FEATURED_IDS.map((id) => {
  const meta = DAYSHEET_FEATURED_META[id];
  return {
    id,
    name: meta.fallbackName,
    price: null,
    originalPrice: null,
    currency: 'IDR',
    imageUrl: meta.fallbackImageUrl,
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
    items: DAYSHEET_FEATURED_FALLBACK,
    ...(reason ? { error: reason } : {}),
  };
}

/**
 * Fetches Daysheet.id's 3 featured products via Lynk.id Open API (/v1/me, /v1/blocks, /v1/blocks/{block_id})
 * using each block's live Lynk.id `image_url` directly with in-memory caching.
 */
export async function fetchDaysheetLynkCatalog(apiKey: string): Promise<DaysheetCatalogResponse> {
  const cleanKey = apiKey.trim();

  if (!cleanKey) {
    return buildFallbackCatalog('LYNK_API_KEY belum diatur — menampilkan 3 produk terlaris Daysheet.id.');
  }

  const keyTag = `lynk-cover-v2:${cleanKey.slice(-10)}`;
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
    for (let page = 0; page < 10; page += 1) {
      const qs = cursor ? `?limit=50&cursor=${encodeURIComponent(cursor)}` : '?limit=50';
      const listRes = await fetchLynkJson<LynkBlocksListResponse>(`/blocks${qs}`, cleanKey, 6500);
      const batch = Array.isArray(listRes?.data?.items) ? listRes.data.items : [];
      rawBlocks.push(...batch);
      const next = typeof listRes?.data?.next_cursor === 'string' ? listRes.data.next_cursor.trim() : '';
      if (!next) break;
      cursor = next;
    }

    const matchedEntries = rawBlocks
      .map((item) => ({ item, matchedKey: matchFeaturedBlockId(item) }))
      .filter(
        (entry): entry is { item: LynkBlockItem; matchedKey: string } =>
          Boolean(entry.matchedKey) && Boolean(sanitizeHttpUrl(entry.item.checkout_url)),
      )
      .sort((a, b) => {
        const rankA = DAYSHEET_FEATURED_META[a.matchedKey]?.rank ?? 99;
        const rankB = DAYSHEET_FEATURED_META[b.matchedKey]?.rank ?? 99;
        return rankA - rankB;
      })
      .slice(0, 3);

    if (matchedEntries.length === 0) {
      return buildFallbackCatalog('Produk terlaris tidak ditemukan di API — memakai katalog bawaan.');
    }

    const detailMap = new Map<
      string,
      { description: string; ratingText: string; imageUrl: string }
    >();
    const detailResults = await Promise.allSettled(
      matchedEntries.map(async ({ item }) => {
        const blockId = typeof item.block_id === 'string' ? item.block_id.trim() : '';
        if (!blockId) return null;
        const detail = await fetchLynkJson<LynkBlockDetailResponse>(
          `/blocks/${encodeURIComponent(blockId)}`,
          cleanKey,
          4000,
        );
        const parsed = cleanBlockDescription(detail?.data?.description_text);
        return {
          blockId,
          imageUrl: sanitizeHttpUrl(detail?.data?.image_url),
          ...parsed,
        };
      }),
    );
    for (const res of detailResults) {
      if (res.status === 'fulfilled' && res.value) {
        detailMap.set(res.value.blockId, {
          description: res.value.description,
          ratingText: res.value.ratingText,
          imageUrl: res.value.imageUrl,
        });
      }
    }

    const items: DaysheetLynkProduct[] = matchedEntries.map(({ item, matchedKey }) => {
      const blockId = String(item.block_id || matchedKey).trim();
      const meta = DAYSHEET_FEATURED_META[matchedKey];
      const checkoutUrl = sanitizeHttpUrl(item.checkout_url);
      const productUrl = checkoutUrl.replace(/\/checkout(?:\?.*)?$/i, '') || storeUrl;
      const detailInfo = detailMap.get(blockId);
      const apiImageUrl =
        detailInfo?.imageUrl ||
        sanitizeHttpUrl(item.image_url) ||
        meta?.fallbackImageUrl ||
        '';

      return {
        id: blockId,
        name: String(item.name || meta?.fallbackName || '').trim(),
        price: null,
        originalPrice: null,
        currency: (item.currency || 'IDR').trim(),
        imageUrl: apiImageUrl,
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
