import type {
  AnalyticsEventType,
  AnalyticsSummary,
  DaysheetCatalogResponse,
  DemoAccessMode,
  DemoInspectResult,
  DemoSheetTab,
  FeedbackSubmitResult,
  LynkPullResult,
  PainPoint,
  Product,
  ProductDraft,
  PublicSitePayload,
  SiteFeedback,
  SiteSettings,
} from '../types/site';
import {
  isSupabaseClientConfigured,
  mapPainPointRow,
  mapProductRow,
  mapRpcPayload,
  mapSettingsRow,
  supabaseRpc,
  SupabaseUnauthorizedError,
} from './supabaseClient';
import { createDefaultProducts } from '../data/lynkCatalog';

const LOCAL_CACHE_KEY = 'si_jago_excel_site_cache_v1';
const ADMIN_TOKEN_KEY = 'si_jago_excel_admin_token_v1';
const OFFLINE_PIN_HASH_KEY = 'si_jago_excel_offline_pin_hash_v1';

export type StorageMode = 'api' | 'offline-cache';

class ApiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiUnavailableError';
  }
}

async function hashPinSha256(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(pin.trim());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getOfflineDb(): PublicSitePayload {
  return loadCache() ?? { ...FALLBACK_PAYLOAD };
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (!API_BASE_URL) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function publicAssetUrl(rawPath: string | undefined): string {
  const trimmed = rawPath?.trim() || '';
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/api/')) return trimmed;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (trimmed.startsWith('/')) {
    return `${normalizedBase}${trimmed.slice(1)}`;
  }
  return trimmed;
}

export function formatRupiah(price: number | null | undefined): string {
  if (price === null || price === undefined || Number.isNaN(price)) return '';
  if (price === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function normalizeExternalUrl(raw: string, fallback = 'https://lynk.id'): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return fallback;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('lynk.id/')) return `https://${trimmed}`;
  if (trimmed.startsWith('www.')) return `https://${trimmed}`;
  const cleanBase = fallback.replace(/\/+$/, '');
  return `${cleanBase}/${trimmed.replace(/^\/+/, '')}`;
}

export function resolveWhatsAppUrl(raw: string | undefined, defaultMessage?: string): string {
  const trimmed = raw?.trim() || '';
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';

  let resolved = '';
  if (/^https?:\/\//i.test(trimmed)) {
    resolved = trimmed;
  } else if (/^(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//i.test(trimmed)) {
    resolved = `https://${trimmed}`;
  } else {
    const phoneCandidate = trimmed.replace(/[^\d+]/g, '');
    if (/^\+?\d{7,16}$/.test(phoneCandidate)) {
      let digits = phoneCandidate.replace(/[^\d]/g, '');
      if (digits.startsWith('0')) {
        digits = `62${digits.slice(1)}`;
      } else if (digits.startsWith('8')) {
        digits = `62${digits}`;
      }
      resolved = `https://wa.me/${digits}`;
    } else {
      resolved = normalizeExternalUrl(trimmed, 'https://wa.me/');
    }
  }

  if (defaultMessage && resolved.includes('wa.me/') && !/[?&]text=/.test(resolved)) {
    const sep = resolved.includes('?') ? '&' : '?';
    return `${resolved}${sep}text=${encodeURIComponent(defaultMessage)}`;
  }

  return resolved;
}

function isLynkProductUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    return /(^|\.)lynk\.id$/i.test(parsed.hostname) && segments.length >= 2;
  } catch {
    return false;
  }
}

export function ensureCheckoutSuffix(rawUrl: string, fallback = 'https://lynk.id'): string {
  const normalized = normalizeExternalUrl(rawUrl, fallback).replace(/\/+$/, '');
  if (!normalized) return fallback;
  if (/\/checkout$/i.test(normalized)) return normalized;
  try {
    const parsed = new URL(normalized);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length >= 1) {
      return `${parsed.origin}/${segments.join('/')}/checkout`;
    }
  } catch {
    // ignore
  }
  return `${normalized}/checkout`;
}

export function resolveProductCheckoutUrl(
  checkoutUrl: string | undefined,
  lynkUrl: string,
  fallback = 'https://lynk.id',
): string {
  const normalizedProduct = normalizeExternalUrl(lynkUrl, fallback);
  const hasExplicitCheckout = Boolean(checkoutUrl && checkoutUrl.trim());
  if (hasExplicitCheckout) {
    const normalizedCheckout = normalizeExternalUrl(checkoutUrl!, normalizedProduct);
    if (/\/checkout$/i.test(normalizedCheckout)) return normalizedCheckout;
    if (isLynkProductUrl(normalizedCheckout)) {
      return ensureCheckoutSuffix(normalizedCheckout, normalizedProduct);
    }
    return normalizedCheckout;
  }

  if (isLynkProductUrl(normalizedProduct)) {
    return ensureCheckoutSuffix(normalizedProduct, fallback);
  }
  return normalizedProduct;
}

export function getStoredAdminToken(): string {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

let memoryCachedSite: PublicSitePayload | null | undefined;

function saveCache(data: PublicSitePayload): void {
  memoryCachedSite = data;
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota issues
  }
}

function loadCache(): PublicSitePayload | null {
  if (memoryCachedSite !== undefined) {
    return memoryCachedSite;
  }
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    memoryCachedSite = raw ? (JSON.parse(raw) as PublicSitePayload) : null;
    return memoryCachedSite;
  } catch {
    memoryCachedSite = null;
    return null;
  }
}

export function getInitialSitePayload(): PublicSitePayload {
  return loadCache() ?? FALLBACK_PAYLOAD;
}

export function hasCachedSitePayload(): boolean {
  return loadCache() !== null;
}

// Track whether a Node/Cloudflare /api backend exists so static hosts skip dead 404 round trips
let backendApiAvailable: boolean | null =
  typeof window !== 'undefined' &&
  !API_BASE_URL &&
  window.location.hostname.endsWith('.github.io')
    ? false
    : null;

function shouldTryBackendApi(): boolean {
  return backendApiAvailable !== false;
}

export const FALLBACK_PAYLOAD: PublicSitePayload = {
  version: 1,
  ownerName: 'Admin',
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
    updatedAt: new Date().toISOString(),
  },
  painPoints: [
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
      title: 'Rumus yang membingungkan',
      description:
        'Sering pusing dengan error #REF! atau #N/A saat deadline laporan? Gunakan struktur rumus bersih yang sudah teruji.',
      formulaHint: '=IFERROR()',
      isVisible: true,
      sortOrder: 2,
    },
    {
      id: 'pp-3',
      title: 'Laporan bulanan sulit dibaca',
      description:
        'Data menumpuk tapi susah lihat untung-rugi? Tampilkan ringkasan saldo dan grafik pemasukan bulanan yang langsung jelas.',
      formulaHint: '=SUMIFS()',
      isVisible: true,
      sortOrder: 3,
    },
  ],
  products: createDefaultProducts(new Date().toISOString()),
};

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  if (!shouldTryBackendApi()) {
    throw new ApiUnavailableError('Hosting statis tanpa backend API');
  }
  const token = getStoredAdminToken();
  let res: Response;
  try {
    res = await fetch(apiUrl(url), {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch (err) {
    backendApiAvailable = false;
    throw new ApiUnavailableError(err instanceof Error ? err.message : 'Backend tidak terhubung');
  }

  const contentType = res.headers.get('content-type') || '';
  if ((res.status === 404 || res.status === 405) && !contentType.includes('application/json')) {
    backendApiAvailable = false;
    throw new ApiUnavailableError(`Endpoint ${url} tidak tersedia pada hosting statis`);
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = errBody.error || errBody.message || `Request failed (${res.status})`;
    if (res.status === 401) {
      setStoredAdminToken(null);
      throw new UnauthorizedError(msg);
    }
    throw new Error(msg);
  }

  if (!contentType.includes('application/json')) {
    backendApiAvailable = false;
    throw new ApiUnavailableError(`Respons non-JSON dari ${url}`);
  }
  backendApiAvailable = true;
  return (await res.json()) as T;
}

async function callSupabaseAdmin<T>(fnName: string, params: Record<string, unknown>): Promise<T> {
  try {
    return await supabaseRpc<T>(fnName, { p_token: getStoredAdminToken(), ...params });
  } catch (err) {
    if (err instanceof SupabaseUnauthorizedError) {
      setStoredAdminToken(null);
      throw new UnauthorizedError(err.message);
    }
    throw err;
  }
}

export async function fetchSiteData(): Promise<{ data: PublicSitePayload; mode: StorageMode }> {
  try {
    const data = await apiFetch<PublicSitePayload>('/api/site');
    saveCache(data);
    return { data, mode: 'api' };
  } catch {
    if (isSupabaseClientConfigured()) {
      try {
        const raw = await supabaseRpc<{
          ownerName?: string;
          settings?: Record<string, unknown> | null;
          painPoints?: Record<string, unknown>[];
          products?: Record<string, unknown>[];
        }>('get_public_site');
        const mapped = mapRpcPayload(raw, FALLBACK_PAYLOAD);
        saveCache(mapped);
        return { data: mapped, mode: 'api' };
      } catch {
        // fallback cleanly to localStorage cache if Supabase schema.sql isn't run yet
      }
    }
    const cached = loadCache() ?? FALLBACK_PAYLOAD;
    return { data: cached, mode: 'offline-cache' };
  }
}

export async function fetchAdminSiteData(): Promise<{ data: PublicSitePayload; mode: StorageMode }> {
  try {
    const data = await apiFetch<PublicSitePayload>('/api/admin/site');
    return { data, mode: 'api' };
  } catch (err) {
    if (err instanceof ApiUnavailableError && isSupabaseClientConfigured() && getStoredAdminToken()) {
      try {
        const raw = await callSupabaseAdmin<{
          ownerName?: string;
          settings?: Record<string, unknown> | null;
          painPoints?: Record<string, unknown>[];
          products?: Record<string, unknown>[];
        }>('get_admin_site', {});
        return { data: mapRpcPayload(raw, FALLBACK_PAYLOAD), mode: 'api' };
      } catch (rpcErr) {
        if (rpcErr instanceof UnauthorizedError) {
          throw rpcErr;
        }
      }
    }
    return fetchSiteData();
  }
}

export async function verifyOwnerPin(
  pin: string,
): Promise<{ ok: boolean; ownerName: string; token?: string; message?: string }> {
  const cleanPin = pin.trim();
  if (!cleanPin) return { ok: false, ownerName: getOfflineDb().ownerName || 'Admin' };

  if (shouldTryBackendApi()) {
    try {
      const res = await fetch(apiUrl('/api/admin/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleanPin }),
      });
      const contentType = res.headers.get('content-type') || '';

      // Live Express/Cloudflare backend response (200 / 401 / 429 / 500) is always authoritative
      if (res.ok && contentType.includes('application/json')) {
        backendApiAvailable = true;
        const data = (await res.json()) as {
          ok: boolean;
          ownerName: string;
          token?: string;
          message?: string;
        };
        if (data.ok && data.token) {
          setStoredAdminToken(data.token);
        }
        return data;
      }

      if (res.status !== 404 && res.status !== 405 && contentType.includes('application/json')) {
        backendApiAvailable = true;
        const errData = (await res.json().catch(() => ({}))) as {
          message?: string;
          error?: string;
        };
        return {
          ok: false,
          ownerName: getOfflineDb().ownerName || 'Admin',
          message: errData.message || errData.error,
        };
      }

      backendApiAvailable = false;
    } catch {
      backendApiAvailable = false;
    }
  }

  // Serverless GitHub Pages -> verify directly inside Supabase PostgreSQL RPC
  if (isSupabaseClientConfigured()) {
    try {
      const rpcRes = await supabaseRpc<{ ok: boolean; ownerName: string; token?: string }>(
        'verify_owner_pin',
        { p_pin: cleanPin },
      );
      if (rpcRes.ok && rpcRes.token) {
        setStoredAdminToken(rpcRes.token);
      }
      return rpcRes;
    } catch {
      // Fallback only if verify_owner_pin RPC isn't installed in Supabase yet
    }
  }

  try {
    const envHash = (import.meta.env.VITE_OFFLINE_PIN_HASH || '').trim().toLowerCase();
    const expectedHash = localStorage.getItem(OFFLINE_PIN_HASH_KEY) || envHash;
    if (expectedHash) {
      const enteredHash = await hashPinSha256(cleanPin);
      if (enteredHash === expectedHash) {
        const token = `offline-${Date.now()}`;
        setStoredAdminToken(token);
        return { ok: true, ownerName: getOfflineDb().ownerName || 'Admin', token };
      }
    }
  } catch {
    // ignore
  }

  return { ok: false, ownerName: getOfflineDb().ownerName || 'Admin' };
}

export async function updateAdminConfig(input: {
  ownerName?: string;
  newPin?: string;
}): Promise<{ ownerName: string }> {
  try {
    const data = await apiFetch<{ ownerName: string; token?: string }>('/api/admin/config', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    if (data.token) {
      setStoredAdminToken(data.token);
    }
    return { ownerName: data.ownerName };
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const res = await callSupabaseAdmin<{ ownerName: string }>('admin_update_config', {
        p_owner_name: input.ownerName ?? '',
        p_new_pin: input.newPin ?? '',
      });
      return res;
    }
    const current = getOfflineDb();
    const nextOwner = input.ownerName?.trim() || current.ownerName;
    if (input.newPin?.trim()) {
      const hashed = await hashPinSha256(input.newPin.trim());
      localStorage.setItem(OFFLINE_PIN_HASH_KEY, hashed);
    }
    saveCache({ ...current, ownerName: nextOwner });
    return { ownerName: nextOwner };
  }
}

export async function updateSiteSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  try {
    const updated = await apiFetch<SiteSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    const cached = loadCache();
    if (cached) saveCache({ ...cached, settings: updated });
    return updated;
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const row = await callSupabaseAdmin<Record<string, unknown>>('admin_save_settings', {
        p_settings: patch,
      });
      const updated = mapSettingsRow(row, getOfflineDb().settings);
      const cached = loadCache();
      if (cached) saveCache({ ...cached, settings: updated });
      return updated;
    }
    const current = getOfflineDb();
    const updated: SiteSettings = {
      ...current.settings,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    saveCache({ ...current, settings: updated });
    return updated;
  }
}

export async function updatePainPoints(painPoints: PainPoint[]): Promise<PainPoint[]> {
  try {
    const res = await apiFetch<{ painPoints: PainPoint[] }>('/api/pain-points', {
      method: 'PUT',
      body: JSON.stringify({ painPoints }),
    });
    const cached = loadCache();
    if (cached) saveCache({ ...cached, painPoints: res.painPoints });
    return res.painPoints;
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const rows = await callSupabaseAdmin<Record<string, unknown>[]>('admin_save_pain_points', {
        p_pain_points: painPoints,
      });
      const mapped = (rows || []).map((r, i) => mapPainPointRow(r, i));
      const cached = loadCache();
      if (cached) saveCache({ ...cached, painPoints: mapped });
      return mapped;
    }
    const current = getOfflineDb();
    saveCache({ ...current, painPoints });
    return painPoints;
  }
}

export async function createProduct(input: ProductDraft): Promise<Product> {
  try {
    const created = await apiFetch<Product>('/api/products', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    const cached = loadCache();
    if (cached) saveCache({ ...cached, products: [...cached.products, created] });
    return created;
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const row = await callSupabaseAdmin<Record<string, unknown>>('admin_upsert_product', {
        p_product: input,
      });
      const created = mapProductRow(row, 0);
      const cached = loadCache();
      if (cached) saveCache({ ...cached, products: [...cached.products, created] });
      return created;
    }
    const current = getOfflineDb();
    const now = new Date().toISOString();
    const created: Product = {
      ...input,
      id: `prod-${Date.now()}`,
      hasDemo: Boolean(input.demoUrl?.trim()),
      sortOrder: current.products.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    saveCache({ ...current, products: [...current.products, created] });
    return created;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Gagal membaca file ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export async function uploadProductImages(files: File[]): Promise<string[]> {
  if (files.length === 0) return [];
  const encoded = await Promise.all(
    files.map(async (file) => ({
      filename: file.name,
      dataUrl: await readFileAsDataUrl(file),
    })),
  );
  try {
    const res = await apiFetch<{ urls: string[] }>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ files: encoded }),
    });
    return res.urls;
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    return encoded.map((item) => item.dataUrl);
  }
}

export async function bulkImportProducts(
  items: ProductDraft[],
  skipDuplicates = true,
): Promise<{ added: Product[]; skipped: number }> {
  return apiFetch<{ added: Product[]; skipped: number }>('/api/products/bulk', {
    method: 'POST',
    body: JSON.stringify({ items, skipDuplicates }),
  });
}

export async function pullLynkProducts(params: {
  mode: 'remote' | 'paste';
  url?: string;
  rawText?: string;
}): Promise<LynkPullResult> {
  return apiFetch<LynkPullResult>('/api/lynk/pull', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function updateProduct(
  id: string,
  patch: Partial<Omit<Product, 'id' | 'createdAt'>>,
): Promise<Product> {
  demoInfoCache.delete(id);
  try {
    const updated = await apiFetch<Product>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    const cached = loadCache();
    if (cached) {
      saveCache({
        ...cached,
        products: cached.products.map((p) => (p.id === id ? updated : p)),
      });
    }
    return updated;
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const row = await callSupabaseAdmin<Record<string, unknown>>('admin_upsert_product', {
        p_product: { id, ...patch },
      });
      const updated = mapProductRow(row, 0);
      const cached = loadCache();
      if (cached) {
        saveCache({
          ...cached,
          products: cached.products.map((p) => (p.id === id ? updated : p)),
        });
      }
      return updated;
    }
    const current = getOfflineDb();
    let updatedItem: Product | null = null;
    const nextProducts = current.products.map((p) => {
      if (p.id !== id) return p;
      const merged = { ...p, ...patch, updatedAt: new Date().toISOString() };
      updatedItem = {
        ...merged,
        hasDemo: Boolean(merged.demoUrl?.trim()),
      };
      return updatedItem;
    });
    if (!updatedItem) throw new Error('Produk tidak ditemukan');
    saveCache({ ...current, products: nextProducts });
    return updatedItem;
  }
}

export async function deleteProduct(id: string): Promise<void> {
  demoInfoCache.delete(id);
  try {
    await apiFetch<{ ok: boolean }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const cached = loadCache();
    if (cached) {
      saveCache({ ...cached, products: cached.products.filter((p) => p.id !== id) });
    }
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      await callSupabaseAdmin<boolean>('admin_delete_product', { p_id: id });
      const cached = loadCache();
      if (cached) {
        saveCache({ ...cached, products: cached.products.filter((p) => p.id !== id) });
      }
      return;
    }
    const current = getOfflineDb();
    saveCache({ ...current, products: current.products.filter((p) => p.id !== id) });
  }
}

export async function reorderProducts(orderedIds: string[]): Promise<Product[]> {
  try {
    const res = await apiFetch<{ products: Product[] }>('/api/products/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    });
    return res.products;
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const rows = await callSupabaseAdmin<Record<string, unknown>[]>('admin_reorder_products', {
        p_ordered_ids: orderedIds,
      });
      return (rows || []).map((r, i) => mapProductRow(r, i));
    }
    const current = getOfflineDb();
    const map = new Map(current.products.map((p) => [p.id, p]));
    const next: Product[] = [];
    orderedIds.forEach((id) => {
      const found = map.get(id);
      if (found) {
        next.push(found);
        map.delete(id);
      }
    });
    for (const leftover of map.values()) next.push(leftover);
    const reordered = next.map((p, idx) => ({ ...p, sortOrder: idx + 1 }));
    saveCache({ ...current, products: reordered });
    return reordered;
  }
}

const demoInfoCache = new Map<string, { result: DemoInspectResult; expiresAt: number }>();

function formatClientDemoUrl(rawUrl: string, gid?: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (!/^https?:$/i.test(parsed.protocol)) return '';

    const pubMatch = parsed.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/e\/([a-zA-Z0-9_-]+)/);
    if (parsed.hostname.includes('docs.google.com') && pubMatch) {
      const existingGid = `${parsed.search}${parsed.hash}`.match(/gid=(-?\d+)/)?.[1] || '';
      const activeGid = gid?.trim() || existingGid;
      const gidQuery = activeGid ? `&gid=${encodeURIComponent(activeGid)}` : '';
      return `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pubhtml?widget=true&headers=false${gidQuery}`;
    }

    const sheetMatch = parsed.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
    if (parsed.hostname.includes('docs.google.com') && sheetMatch) {
      const existingGid = `${parsed.search}${parsed.hash}`.match(/gid=(-?\d+)/)?.[1] || '';
      const activeGid = gid?.trim() || existingGid;
      const gidQuery = activeGid ? `&gid=${encodeURIComponent(activeGid)}` : '';
      const gidHash = activeGid ? `#gid=${encodeURIComponent(activeGid)}` : '';
      return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/edit?rm=minimal&ui=2${gidQuery}${gidHash}`;
    }

    const driveMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (parsed.hostname.includes('drive.google.com') && driveMatch) {
      return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
    }

    return parsed.toString();
  } catch {
    return '';
  }
}

export async function resolveDemoInfo(
  productId: string,
  gid?: string,
): Promise<DemoInspectResult> {
  const cached = demoInfoCache.get(productId);
  if (cached && cached.expiresAt > Date.now()) {
    const base = cached.result;
    const nextUrl = gid ? formatClientDemoUrl(base.embedUrl, gid) || base.embedUrl : base.embedUrl;
    const nextSheets =
      gid && base.sheets.length > 0
        ? base.sheets.map((s) => ({ ...s, isDefault: s.gid === gid }))
        : base.sheets;
    return { ...base, embedUrl: nextUrl, sheets: nextSheets };
  }

  if (shouldTryBackendApi()) {
    try {
      const query = gid ? `?gid=${encodeURIComponent(gid)}` : '';
      const res = await fetch(apiUrl(`/api/demo/${encodeURIComponent(productId)}/info${query}`), {
        cache: 'no-store',
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        backendApiAvailable = true;
        const data = (await res.json()) as Partial<DemoInspectResult>;
        const embedUrl = formatClientDemoUrl(data.embedUrl || '', gid) || data.embedUrl || '';
        const sheets = Array.isArray(data.sheets) ? data.sheets : [];
        const result: DemoInspectResult = {
          ok: data.ok !== false && Boolean(embedUrl),
          embedUrl,
          sheets,
          accessMode: (data.accessMode as DemoAccessMode) || 'unknown',
          accessLabel: data.accessLabel || 'Menyesuaikan izin spreadsheet',
        };
        if (embedUrl && (sheets.length > 0 || !embedUrl.includes('/spreadsheets/d/'))) {
          demoInfoCache.set(productId, {
            result,
            expiresAt: Date.now() + 5 * 60 * 1000,
          });
        }
        return result;
      }
      if (res.status === 404 || res.status === 400) {
        if (contentType.includes('application/json')) {
          backendApiAvailable = true;
          return {
            ok: false,
            embedUrl: '',
            sheets: [],
            accessMode: 'unknown',
            accessLabel: 'Demo tidak ditemukan',
          };
        }
        backendApiAvailable = false;
      }
    } catch {
      backendApiAvailable = false;
    }
  }

  if (isSupabaseClientConfigured()) {
    try {
      const rawUrl = await supabaseRpc<string>('get_demo_embed_url', { p_product_id: productId });
      if (rawUrl) {
        const formatted = formatClientDemoUrl(rawUrl, gid) || rawUrl;
        const result: DemoInspectResult = {
          ok: true,
          embedUrl: formatted,
          sheets: [],
          accessMode: formatted.includes('/d/e/') ? 'published' : 'editor',
          accessLabel: formatted.includes('/d/e/')
            ? 'Publikasi Web — baca saja'
            : 'Interaktif — sesuai proteksi sel di spreadsheet',
        };
        demoInfoCache.set(productId, {
          result,
          expiresAt: Date.now() + 5 * 60 * 1000,
        });
        return result;
      }
    } catch {
      // fallback to local cache below
    }
  }

  const offline = getOfflineDb();
  const localProduct = offline.products.find((p) => p.id === productId);
  if (localProduct?.demoUrl?.trim()) {
    const formatted = formatClientDemoUrl(localProduct.demoUrl, gid);
    return {
      ok: Boolean(formatted),
      embedUrl: formatted,
      sheets: [],
      accessMode: formatted.includes('/d/e/') ? 'published' : 'editor',
      accessLabel: 'Mode Lokal',
    };
  }

  return {
    ok: false,
    embedUrl: '',
    sheets: [],
    accessMode: 'unknown',
    accessLabel: 'Demo tidak tersedia',
  };
}

export async function inspectAdminDemoUrl(demoUrl: string): Promise<DemoInspectResult> {
  try {
    return await apiFetch<DemoInspectResult>('/api/demo/inspect', {
      method: 'POST',
      body: JSON.stringify({ demoUrl }),
    });
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    const formatted = formatClientDemoUrl(demoUrl);
    return {
      ok: Boolean(formatted),
      embedUrl: formatted,
      sheets: [],
      accessMode: formatted.includes('/d/e/') ? 'published' : formatted ? 'editor' : 'unknown',
      accessLabel: formatted
        ? 'Format tautan Google Sheets valid (pastikan Share: Anyone with link)'
        : 'Format tautan belum valid',
    };
  }
}

export async function fetchDemoSheets(productId: string): Promise<DemoSheetTab[]> {
  const cached = demoInfoCache.get(productId);
  if (cached && cached.expiresAt > Date.now() && cached.result.sheets.length > 0) {
    return cached.result.sheets;
  }
  if (!shouldTryBackendApi()) return [];
  try {
    const res = await fetch(apiUrl(`/api/demo/${encodeURIComponent(productId)}/sheets`), {
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return [];
    const data = (await res.json()) as { sheets?: DemoSheetTab[] };
    return Array.isArray(data.sheets) ? data.sheets : [];
  } catch {
    return [];
  }
}

export async function resolveDemoEmbedUrl(productId: string, gid?: string): Promise<string> {
  const info = await resolveDemoInfo(productId, gid);
  return info.embedUrl;
}

export async function exportDatabase(): Promise<PublicSitePayload> {
  try {
    return await apiFetch<PublicSitePayload>('/api/db/export');
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    return getOfflineDb();
  }
}

export async function importDatabase(payload: Partial<PublicSitePayload>): Promise<PublicSitePayload> {
  try {
    return await apiFetch<PublicSitePayload>('/api/db/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    const current = getOfflineDb();
    const next: PublicSitePayload = {
      ...current,
      settings: payload.settings ? { ...current.settings, ...payload.settings } : current.settings,
      painPoints: Array.isArray(payload.painPoints) ? payload.painPoints : current.painPoints,
      products: Array.isArray(payload.products) ? payload.products : current.products,
    };
    saveCache(next);
    return next;
  }
}

export async function resetDatabase(): Promise<PublicSitePayload> {
  try {
    return await apiFetch<PublicSitePayload>('/api/db/reset', {
      method: 'POST',
    });
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    saveCache(FALLBACK_PAYLOAD);
    return FALLBACK_PAYLOAD;
  }
}

export interface DatabaseHealthStatus {
  ok: boolean;
  driver: string;
  supabaseConfigured?: boolean;
  schemaReady: boolean;
  storage: string;
  message?: string;
}

export async function fetchDatabaseHealth(): Promise<DatabaseHealthStatus> {
  try {
    return await apiFetch<DatabaseHealthStatus>('/api/health');
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      try {
        await supabaseRpc('get_public_site');
        return {
          ok: true,
          driver: 'supabase',
          supabaseConfigured: true,
          schemaReady: true,
          storage: 'Supabase Cloud (Serverless RPC)',
        };
      } catch (rpcErr) {
        return {
          ok: false,
          driver: 'supabase',
          supabaseConfigured: true,
          schemaReady: false,
          storage: 'Supabase Cloud',
          message: rpcErr instanceof Error ? rpcErr.message : 'Skema SQL Supabase belum dijalankan',
        };
      }
    }
    return {
      ok: true,
      driver: 'offline-cache',
      supabaseConfigured: false,
      schemaReady: false,
      storage: 'Browser LocalStorage (GitHub Pages)',
    };
  }
}

export async function fetchSqlSchema(): Promise<{ sql: string }> {
  return apiFetch<{ sql: string }>('/api/db/schema');
}

export async function syncLocalToSupabase(): Promise<{ ok: boolean; message: string }> {
  return apiFetch<{ ok: boolean; message: string }>('/api/db/sync-supabase', {
    method: 'POST',
  });
}

const SESSION_ANALYTICS_PREFIX = 'si_jago_excel_tracked_';
const OFFLINE_ANALYTICS_KEY = 'si_jago_excel_offline_analytics_v1';

function recordOfflineAnalytics(eventType: AnalyticsEventType, productId = ''): void {
  try {
    const raw = localStorage.getItem(OFFLINE_ANALYTICS_KEY);
    const data = raw
      ? (JSON.parse(raw) as {
          webViews: number;
          views: Record<string, number>;
          clicks: Record<string, number>;
        })
      : { webViews: 0, views: {}, clicks: {} };
    if (eventType === 'web_view') data.webViews += 1;
    else if (eventType === 'product_view' && productId) {
      data.views[productId] = (data.views[productId] || 0) + 1;
    } else if (eventType === 'product_click' && productId) {
      data.clicks[productId] = (data.clicks[productId] || 0) + 1;
    }
    localStorage.setItem(OFFLINE_ANALYTICS_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export async function trackAnalyticsEvent(
  eventType: AnalyticsEventType,
  productId = '',
): Promise<void> {
  const cleanId = eventType === 'web_view' ? '' : productId.trim();
  if (eventType !== 'web_view' && !cleanId) return;

  // Avoid duplicate network requests within the same tab session (server/Supabase also enforces unique per IP)
  const sessionKey = `${SESSION_ANALYTICS_PREFIX}${eventType}_${cleanId}`;
  try {
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, '1');
  } catch {
    // ignore sessionStorage errors
  }

  recordOfflineAnalytics(eventType, cleanId);

  if (shouldTryBackendApi()) {
    try {
      const res = await fetch(apiUrl('/api/analytics/track'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType, productId: cleanId }),
        keepalive: true,
      });
      if (res.ok) return;
      if (res.status === 404 || res.status === 405) {
        backendApiAvailable = false;
      }
    } catch {
      backendApiAvailable = false;
    }
  }

  if (isSupabaseClientConfigured()) {
    try {
      await supabaseRpc('track_analytics_event', {
        p_event_type: eventType,
        p_product_id: cleanId,
      });
    } catch {
      // ignore tracking errors silently so UX stays smooth
    }
  }
}

export async function fetchAdminAnalytics(): Promise<AnalyticsSummary> {
  try {
    return await apiFetch<AnalyticsSummary>('/api/admin/analytics');
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;

    if (isSupabaseClientConfigured()) {
      try {
        return await callSupabaseAdmin<AnalyticsSummary>('get_admin_analytics', {});
      } catch (rpcErr) {
        if (rpcErr instanceof UnauthorizedError) throw rpcErr;
      }
    }

    const offline = getOfflineDb();
    try {
      const raw = localStorage.getItem(OFFLINE_ANALYTICS_KEY);
      const parsed = raw
        ? (JSON.parse(raw) as {
            webViews: number;
            views: Record<string, number>;
            clicks: Record<string, number>;
          })
        : { webViews: 0, views: {}, clicks: {} };
      let totalViews = 0;
      let totalClicks = 0;
      const products = offline.products.map((p) => {
        const v = parsed.views[p.id] || 0;
        const c = parsed.clicks[p.id] || 0;
        totalViews += v;
        totalClicks += c;
        return { productId: p.id, uniqueViews: v, uniqueClicks: c };
      });
      return {
        totalUniqueWebViews: parsed.webViews || 0,
        totalUniqueProductViews: totalViews,
        totalUniqueProductClicks: totalClicks,
        products,
        updatedAt: new Date().toISOString(),
      };
    } catch {
      return {
        totalUniqueWebViews: 0,
        totalUniqueProductViews: 0,
        totalUniqueProductClicks: 0,
        products: [],
        updatedAt: new Date().toISOString(),
      };
    }
  }
}

const FEEDBACK_SUBMITTED_KEY = 'si_jago_excel_feedback_sent_v1';
const OFFLINE_FEEDBACK_LIST_KEY = 'si_jago_excel_offline_feedback_v1';

export async function fetchFeedbackStatus(): Promise<boolean> {
  if (shouldTryBackendApi()) {
    try {
      const res = await fetch(apiUrl('/api/feedback/status'), { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        backendApiAvailable = true;
        const data = (await res.json()) as { alreadySubmitted?: boolean };
        if (data.alreadySubmitted) {
          try {
            localStorage.setItem(FEEDBACK_SUBMITTED_KEY, '1');
          } catch {
            // ignore
          }
        }
        return Boolean(data.alreadySubmitted);
      }
      if (res.status === 404 || res.status === 405) backendApiAvailable = false;
    } catch {
      backendApiAvailable = false;
    }
  }

  if (isSupabaseClientConfigured()) {
    try {
      const rpc = await supabaseRpc<{ alreadySubmitted?: boolean }>('get_feedback_status', {});
      if (rpc?.alreadySubmitted) {
        try {
          localStorage.setItem(FEEDBACK_SUBMITTED_KEY, '1');
        } catch {
          // ignore
        }
        return true;
      }
      return false;
    } catch {
      // fall through
    }
  }

  try {
    return localStorage.getItem(FEEDBACK_SUBMITTED_KEY) === '1';
  } catch {
    return false;
  }
}

export async function submitSiteFeedback(input: {
  senderName: string;
  message: string;
  website?: string;
}): Promise<FeedbackSubmitResult> {
  const cleanName = input.senderName.trim().slice(0, 60) || 'Pengunjung';
  const cleanMsg = input.message.trim();
  if (cleanMsg.length < 5) {
    return { ok: false, error: 'Masukan minimal 5 karakter.' };
  }
  if (cleanMsg.length > 600) {
    return { ok: false, error: 'Masukan maksimal 600 karakter.' };
  }

  if (shouldTryBackendApi()) {
    try {
      const res = await fetch(apiUrl('/api/feedback'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: cleanName,
          message: cleanMsg.slice(0, 600),
          website: input.website || '',
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        backendApiAvailable = true;
        const data = (await res.json()) as FeedbackSubmitResult;
        if (data.ok || data.alreadySubmitted) {
          try {
            localStorage.setItem(FEEDBACK_SUBMITTED_KEY, '1');
          } catch {
            // ignore
          }
        }
        return data;
      }
      if (res.status === 404 || res.status === 405) backendApiAvailable = false;
    } catch {
      backendApiAvailable = false;
    }
  }

  if (isSupabaseClientConfigured()) {
    try {
      const rpc = await supabaseRpc<FeedbackSubmitResult>('submit_site_feedback', {
        p_name: cleanName,
        p_message: cleanMsg.slice(0, 600),
      });
      if (rpc.ok || rpc.alreadySubmitted) {
        try {
          localStorage.setItem(FEEDBACK_SUBMITTED_KEY, '1');
        } catch {
          // ignore
        }
      }
      return rpc;
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal mengirim masukan ke server.',
      };
    }
  }

  try {
    if (localStorage.getItem(FEEDBACK_SUBMITTED_KEY) === '1') {
      return {
        ok: false,
        alreadySubmitted: true,
        error: 'Anda sudah mengirim masukan sebelumnya.',
      };
    }
    const raw = localStorage.getItem(OFFLINE_FEEDBACK_LIST_KEY);
    const list: SiteFeedback[] = raw ? JSON.parse(raw) : [];
    const entry: SiteFeedback = {
      id: `fb-${Date.now().toString(36)}`,
      senderName: cleanName,
      message: cleanMsg.slice(0, 600),
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(OFFLINE_FEEDBACK_LIST_KEY, JSON.stringify([entry, ...list].slice(0, 100)));
    localStorage.setItem(FEEDBACK_SUBMITTED_KEY, '1');
    return { ok: true, alreadySubmitted: true, item: entry };
  } catch {
    return { ok: false, error: 'Gagal menyimpan masukan.' };
  }
}

export async function fetchAdminFeedback(): Promise<SiteFeedback[]> {
  try {
    const res = await apiFetch<{ items: SiteFeedback[] }>('/api/admin/feedback');
    return Array.isArray(res.items) ? res.items : [];
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      try {
        const res = await callSupabaseAdmin<SiteFeedback[]>('get_admin_feedback', {});
        return Array.isArray(res) ? res : [];
      } catch (rpcErr) {
        if (rpcErr instanceof UnauthorizedError) throw rpcErr;
      }
    }
    try {
      const raw = localStorage.getItem(OFFLINE_FEEDBACK_LIST_KEY);
      return raw ? (JSON.parse(raw) as SiteFeedback[]) : [];
    } catch {
      return [];
    }
  }
}

export async function deleteAdminFeedback(id: string): Promise<void> {
  try {
    await apiFetch(`/api/admin/feedback/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      await callSupabaseAdmin<boolean>('admin_delete_feedback', { p_id: id });
      return;
    }
    try {
      const raw = localStorage.getItem(OFFLINE_FEEDBACK_LIST_KEY);
      const list: SiteFeedback[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem(
        OFFLINE_FEEDBACK_LIST_KEY,
        JSON.stringify(list.filter((item) => item.id !== id)),
      );
    } catch {
      // ignore
    }
  }
}

export async function fetchDaysheetProducts(): Promise<DaysheetCatalogResponse> {
  const fallback: DaysheetCatalogResponse = {
    ok: false,
    storeName: 'Daysheet.id',
    username: 'daysheet',
    storeUrl: 'https://lynk.id/daysheet',
    items: [],
  };
  if (!shouldTryBackendApi()) return fallback;
  try {
    const res = await fetch(apiUrl('/api/daysheet/products'), {
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return fallback;
    }
    return (await res.json()) as DaysheetCatalogResponse;
  } catch {
    return fallback;
  }
}
