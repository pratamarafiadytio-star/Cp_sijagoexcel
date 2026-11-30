import type {
  AnalyticsEventType,
  AnalyticsSummary,
  DemoSheetTab,
  LynkPullResult,
  PainPoint,
  Product,
  ProductDraft,
  PublicSitePayload,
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

export function resolveProductCheckoutUrl(
  checkoutUrl: string | undefined,
  lynkUrl: string,
  fallback = 'https://lynk.id',
): string {
  if (checkoutUrl && checkoutUrl.trim()) {
    return normalizeExternalUrl(checkoutUrl, fallback);
  }
  const normalizedProduct = normalizeExternalUrl(lynkUrl, fallback);
  if (/\/checkout$/i.test(normalizedProduct)) return normalizedProduct;
  try {
    const parsed = new URL(normalizedProduct);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length >= 2) {
      return `${parsed.origin}/${segments.join('/')}/checkout`;
    }
  } catch {
    // ignore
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

function saveCache(data: PublicSitePayload): void {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota issues
  }
}

function loadCache(): PublicSitePayload | null {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    return raw ? (JSON.parse(raw) as PublicSitePayload) : null;
  } catch {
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
      'Pilih template pengolahan data atau jasa pembuatan website sesuai kebutuhan. Klik beli atau detail untuk melanjutkan lewat Lynk.id.',
    emptyStateTitle: 'Etalase website sedang disiapkan',
    emptyStateDescription:
      'Belum ada produk yang ditampilkan di halaman ini. Kamu tetap bisa membuka toko utama kami di Lynk.id untuk melihat seluruh koleksi digital.',
    emptyStateCta: 'Buka Toko di Lynk.id',
    tiktokHandle: '@akunmu',
    tiktokUrl: 'https://www.tiktok.com/',
    whatsappLabel: 'WhatsApp Admin',
    whatsappUrl: '',
    whatsappGreeting: 'Halo! Saya mau tanya seputar template & layanan website di sini.',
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
  products: [
    {
      id: 'prod-kas-harian',
      name: 'Template Rekap Kas Harian',
      description:
        'Catat uang masuk dan keluar setiap hari, lalu lihat saldo akhir bulan dalam satu lembar Excel.',
      price: 25000,
      lynkUrl: 'https://lynk.id',
      checkoutUrl: 'https://lynk.id',
      category: 'Keuangan',
      badge: 'Populer',
      formulaTag: '',
      fileFormat: 'Excel (.xlsx)',
      thumbnailUrl: '',
      galleryUrls: [],
      isVisible: true,
      sortOrder: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prod-rekap-penjualan',
      name: 'Dashboard Rekap Penjualan Bulanan',
      description:
        'Rangkum omzet per produk, channel, dan tren bulanan lengkap dengan grafik otomatis yang siap dipresentasikan.',
      price: 49000,
      lynkUrl: 'https://lynk.id',
      checkoutUrl: 'https://lynk.id',
      category: 'Penjualan',
      badge: '',
      formulaTag: '',
      fileFormat: 'Excel (.xlsx)',
      thumbnailUrl: '',
      galleryUrls: [],
      isVisible: true,
      sortOrder: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prod-pantau-stok',
      name: 'Tracker Stok & Restock Barang',
      description:
        'Pantau stok masuk, keluar, dan peringatan stok menipis otomatis agar jualan tidak mendadak kehabisan barang.',
      price: 35000,
      lynkUrl: 'https://lynk.id',
      checkoutUrl: 'https://lynk.id',
      category: 'Stok',
      badge: 'Rekomendasi',
      formulaTag: '',
      fileFormat: 'Excel (.xlsx)',
      thumbnailUrl: '',
      galleryUrls: [],
      isVisible: true,
      sortOrder: 3,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prod-jasa-website',
      name: 'Jasa Pembuatan Website Usaha & Etalase',
      description:
        'Pembuatan website company profile, landing page, atau etalase katalog lengkap dengan panel admin agar mudah tambah produk dan ubah konten sendiri.',
      price: null,
      lynkUrl: 'https://lynk.id',
      checkoutUrl: 'https://lynk.id',
      category: 'Jasa Website',
      badge: 'Layanan Custom',
      formulaTag: '',
      fileFormat: 'Website Custom',
      thumbnailUrl: '',
      galleryUrls: [],
      isVisible: true,
      sortOrder: 4,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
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
): Promise<{ ok: boolean; ownerName: string; token?: string }> {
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

      // Live Express/Cloudflare backend response (200 / 401 / 429) is always authoritative
      if (res.ok && contentType.includes('application/json')) {
        backendApiAvailable = true;
        const data = (await res.json()) as { ok: boolean; ownerName: string; token?: string };
        if (data.ok && data.token) {
          setStoredAdminToken(data.token);
        }
        return data;
      }

      if (res.status !== 404 && res.status !== 405 && contentType.includes('application/json')) {
        backendApiAvailable = true;
        return { ok: false, ownerName: getOfflineDb().ownerName || 'Admin' };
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
    return await apiFetch<Product>('/api/products', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const row = await callSupabaseAdmin<Record<string, unknown>>('admin_upsert_product', {
        p_product: input,
      });
      return mapProductRow(row, 0);
    }
    const current = getOfflineDb();
    const now = new Date().toISOString();
    const created: Product = {
      ...input,
      id: `prod-${Date.now()}`,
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
  try {
    return await apiFetch<Product>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      const row = await callSupabaseAdmin<Record<string, unknown>>('admin_upsert_product', {
        p_product: { id, ...patch },
      });
      return mapProductRow(row, 0);
    }
    const current = getOfflineDb();
    let updatedItem: Product | null = null;
    const nextProducts = current.products.map((p) => {
      if (p.id !== id) return p;
      updatedItem = { ...p, ...patch, updatedAt: new Date().toISOString() };
      return updatedItem;
    });
    if (!updatedItem) throw new Error('Produk tidak ditemukan');
    saveCache({ ...current, products: nextProducts });
    return updatedItem;
  }
}

export async function deleteProduct(id: string): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    if (!(err instanceof ApiUnavailableError)) throw err;
    if (isSupabaseClientConfigured()) {
      await callSupabaseAdmin<boolean>('admin_delete_product', { p_id: id });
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

export async function fetchDemoSheets(productId: string): Promise<DemoSheetTab[]> {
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
  if (shouldTryBackendApi()) {
    try {
      const res = await fetch(apiUrl('/api/health'), { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        backendApiAvailable = true;
        return apiUrl(
          gid
            ? `/api/demo/${encodeURIComponent(productId)}?gid=${encodeURIComponent(gid)}`
            : `/api/demo/${encodeURIComponent(productId)}`,
        );
      }
      backendApiAvailable = false;
    } catch {
      backendApiAvailable = false;
    }
  }

  if (isSupabaseClientConfigured()) {
    try {
      const url = await supabaseRpc<string>('get_demo_embed_url', { p_product_id: productId });
      if (url) return url;
    } catch {
      // ignore
    }
  }

  return '';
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
