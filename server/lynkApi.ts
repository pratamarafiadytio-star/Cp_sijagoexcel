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

/**
 * Fetches Daysheet.id storefront items via Lynk.id Open API (/v1/me & /v1/blocks)
 * with a short in-memory cache so public page loads stay fast on both Node and Cloudflare Edge.
 */
export async function fetchDaysheetLynkCatalog(apiKey: string): Promise<DaysheetCatalogResponse> {
  const cleanKey = apiKey.trim();
  const baseFallback: DaysheetCatalogResponse = {
    ok: false,
    storeName: 'Daysheet.id',
    username: 'daysheet',
    storeUrl: 'https://lynk.id/daysheet',
    items: [],
  };

  if (!cleanKey) {
    return {
      ...baseFallback,
      error: 'LYNK_API_KEY belum diatur di server.',
    };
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
        originalPrice: parsedOriginal && parsedPrice !== null && parsedOriginal > parsedPrice ? parsedOriginal : null,
        currency: (item.currency || 'IDR').trim(),
        imageUrl,
        productUrl,
        checkoutUrl,
        type: (item.type || 'digital').trim(),
        description: detailInfo?.description || '',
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
    return {
      ...baseFallback,
      error: err instanceof Error ? err.message : 'Gagal memuat katalog Daysheet.id dari Lynk.id.',
    };
  }
}
