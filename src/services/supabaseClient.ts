import type { PainPoint, Product, PublicSitePayload, SiteSettings } from '../types/site';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export function isSupabaseClientConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export class SupabaseUnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SupabaseUnauthorizedError';
  }
}

export async function supabaseRpc<T>(fnName: string, params: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (errText.includes('UNAUTHORIZED') || res.status === 401) {
      throw new SupabaseUnauthorizedError('Sesi admin sudah berakhir. Masukkan PIN kembali.');
    }
    throw new Error(errText || `Supabase RPC ${fnName} gagal (${res.status})`);
  }

  return (await res.json()) as T;
}

export function mapSettingsRow(row: Record<string, unknown> | null | undefined, fallback: SiteSettings): SiteSettings {
  if (!row) return fallback;
  return {
    brandName: String(row.brand_name ?? fallback.brandName),
    heroBadge: String(row.hero_badge ?? fallback.heroBadge),
    heroTitlePrefix: String(row.hero_title_prefix ?? fallback.heroTitlePrefix),
    heroTitleItalic: String(row.hero_title_italic ?? fallback.heroTitleItalic),
    heroDescription: String(row.hero_description ?? fallback.heroDescription),
    heroPrimaryCta: String(row.hero_primary_cta ?? fallback.heroPrimaryCta),
    heroSecondaryCta: String(row.hero_secondary_cta ?? fallback.heroSecondaryCta),
    heroMetricLabel: String(row.hero_metric_label ?? fallback.heroMetricLabel),
    heroMetricValue: String(row.hero_metric_value ?? fallback.heroMetricValue),
    heroMetricGrowth: String(row.hero_metric_growth ?? fallback.heroMetricGrowth),
    heroVideoUrl: row.hero_video_url ? String(row.hero_video_url) : '',
    aboutEyebrow: String(row.about_eyebrow ?? fallback.aboutEyebrow),
    aboutTitle: String(row.about_title ?? fallback.aboutTitle),
    aboutDescription: String(row.about_description ?? fallback.aboutDescription),
    aboutCtaText: String(row.about_cta_text ?? fallback.aboutCtaText),
    showcaseEyebrow: String(row.showcase_eyebrow ?? fallback.showcaseEyebrow),
    showcaseTitle: String(row.showcase_title ?? fallback.showcaseTitle),
    showcaseDescription: String(row.showcase_description ?? fallback.showcaseDescription),
    emptyStateTitle: String(row.empty_state_title ?? fallback.emptyStateTitle),
    emptyStateDescription: String(row.empty_state_description ?? fallback.emptyStateDescription),
    emptyStateCta: String(row.empty_state_cta ?? fallback.emptyStateCta),
    tiktokHandle: String(row.tiktok_handle ?? fallback.tiktokHandle),
    tiktokUrl: String(row.tiktok_url ?? fallback.tiktokUrl),
    whatsappLabel: row.whatsapp_label ? String(row.whatsapp_label) : fallback.whatsappLabel,
    whatsappUrl: row.whatsapp_url ? String(row.whatsapp_url) : '',
    whatsappGreeting: row.whatsapp_greeting
      ? String(row.whatsapp_greeting)
      : fallback.whatsappGreeting,
    instagramHandle: row.instagram_handle ? String(row.instagram_handle) : fallback.instagramHandle,
    instagramUrl: row.instagram_url ? String(row.instagram_url) : '',
    lynkUsername: String(row.lynk_username ?? fallback.lynkUsername),
    lynkUrl: String(row.lynk_url ?? fallback.lynkUrl),
    footerNote: String(row.footer_note ?? fallback.footerNote),
    projectsCountLabel: row.projects_count_label
      ? String(row.projects_count_label)
      : fallback.projectsCountLabel,
    serviceSpreadsheetTitle: row.service_spreadsheet_title
      ? String(row.service_spreadsheet_title)
      : fallback.serviceSpreadsheetTitle,
    serviceSpreadsheetDesc: row.service_spreadsheet_desc
      ? String(row.service_spreadsheet_desc)
      : fallback.serviceSpreadsheetDesc,
    serviceWebsiteTitle: row.service_website_title
      ? String(row.service_website_title)
      : fallback.serviceWebsiteTitle,
    serviceWebsiteDesc: row.service_website_desc
      ? String(row.service_website_desc)
      : fallback.serviceWebsiteDesc,
    heroFeaturedIds:
      row.theme &&
      typeof row.theme === 'object' &&
      Array.isArray((row.theme as Record<string, unknown>).heroFeaturedIds)
        ? ((row.theme as Record<string, unknown>).heroFeaturedIds as unknown[])
            .map((id) => String(id).trim())
            .filter(Boolean)
            .slice(0, 3)
        : fallback.heroFeaturedIds,
    theme:
      row.theme && typeof row.theme === 'object'
        ? (row.theme as SiteSettings['theme'])
        : fallback.theme,
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export function mapPainPointRow(row: Record<string, unknown>, idx: number): PainPoint {
  return {
    id: String(row.id ?? `pp-${idx + 1}`),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    formulaHint: '=RAPI()',
    isVisible: row.is_visible !== false,
    sortOrder: Number(row.sort_order ?? idx + 1),
  };
}

function resolveSupabaseCheckoutUrl(rawCheckout: unknown, rawLynk: string): string {
  const checkout = typeof rawCheckout === 'string' ? rawCheckout.trim().replace(/\/+$/, '') : '';
  const lynk = rawLynk.trim().replace(/\/+$/, '');
  const candidate = checkout || lynk;
  if (!candidate) return '';
  if (/\/checkout$/i.test(candidate)) return candidate;
  try {
    const parsed = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (/(^|\.)lynk\.id$/i.test(parsed.hostname) && segments.length >= 2) {
      return `${parsed.origin}/${segments.join('/')}/checkout`;
    }
  } catch {
    // keep candidate
  }
  return candidate;
}

export function mapProductRow(row: Record<string, unknown>, idx: number): Product {
  const demoUrl = row.demo_url ? String(row.demo_url) : '';
  const lynkUrl = String(row.lynk_url ?? 'https://lynk.id');
  return {
    id: String(row.id ?? `prod-${idx + 1}`),
    name: String(row.name ?? ''),
    description: String(row.description ?? ''),
    price: row.price === null || row.price === undefined ? null : Number(row.price),
    lynkUrl,
    checkoutUrl: resolveSupabaseCheckoutUrl(row.checkout_url, lynkUrl),
    demoUrl: demoUrl || undefined,
    hasDemo: Boolean(row.has_demo ?? demoUrl.trim()),
    category: String(row.category ?? 'Umum'),
    badge: String(row.badge ?? ''),
    fileFormat: row.file_format ? String(row.file_format) : 'Excel (.xlsx)',
    thumbnailUrl: row.thumbnail_url ? String(row.thumbnail_url) : undefined,
    galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls.map(String) : [],
    isVisible: row.is_visible !== false,
    sortOrder: Number(row.sort_order ?? idx + 1),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export function mapRpcPayload(
  raw: {
    ownerName?: string;
    settings?: Record<string, unknown> | null;
    painPoints?: Record<string, unknown>[];
    products?: Record<string, unknown>[];
  },
  fallback: PublicSitePayload,
): PublicSitePayload {
  return {
    version: 1,
    ownerName: raw.ownerName ? String(raw.ownerName) : fallback.ownerName,
    settings: mapSettingsRow(raw.settings, fallback.settings),
    painPoints: Array.isArray(raw.painPoints)
      ? raw.painPoints.map((row, idx) => mapPainPointRow(row, idx))
      : fallback.painPoints,
    products: Array.isArray(raw.products)
      ? raw.products.map((row, idx) => mapProductRow(row, idx))
      : fallback.products,
  };
}
