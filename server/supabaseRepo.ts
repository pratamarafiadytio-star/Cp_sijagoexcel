import type {
  AnalyticsEventType,
  AnalyticsSummary,
  PainPoint,
  Product,
  ProductDraft,
  PublicSitePayload,
  SiteDatabase,
  SiteSettings,
} from '../src/types/site.js';
import { deriveCheckoutUrl, sanitizeHttpUrl, sanitizeWhatsAppUrl } from './lynkParser.js';
import { hashPinSha256Async, verifyEdgePin } from './edgeCrypto.js';

function nowIso(): string {
  return new Date().toISOString();
}

function sanitizeMediaList(urls: unknown): string[] {
  if (!Array.isArray(urls)) return [];
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const item of urls) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const safe = sanitizeHttpUrl(trimmed, '');
    if (!safe || seen.has(safe)) continue;
    seen.add(safe);
    cleaned.push(safe);
  }
  return cleaned;
}

function mapSettingsFromRow(row: Record<string, unknown>, fallback: SiteSettings): SiteSettings {
  const rawThemeObj =
    row.theme && typeof row.theme === 'object' ? (row.theme as Record<string, unknown>) : null;
  const heroFeaturedIds = Array.isArray(rawThemeObj?.heroFeaturedIds)
    ? rawThemeObj.heroFeaturedIds
        .map((id) => String(id).trim())
        .filter(Boolean)
        .slice(0, 3)
    : fallback.heroFeaturedIds;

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
    heroFeaturedIds,
    theme: rawThemeObj
      ? (rawThemeObj as unknown as SiteSettings['theme'])
      : fallback.theme,
    updatedAt: String(row.updated_at ?? nowIso()),
  };
}

function mapSettingsToRow(s: Partial<SiteSettings>): Record<string, unknown> {
  const row: Record<string, unknown> = { updated_at: nowIso() };
  if (s.brandName !== undefined) row.brand_name = s.brandName;
  if (s.heroBadge !== undefined) row.hero_badge = s.heroBadge;
  if (s.heroTitlePrefix !== undefined) row.hero_title_prefix = s.heroTitlePrefix;
  if (s.heroTitleItalic !== undefined) row.hero_title_italic = s.heroTitleItalic;
  if (s.heroDescription !== undefined) row.hero_description = s.heroDescription;
  if (s.heroPrimaryCta !== undefined) row.hero_primary_cta = s.heroPrimaryCta;
  if (s.heroSecondaryCta !== undefined) row.hero_secondary_cta = s.heroSecondaryCta;
  if (s.heroMetricLabel !== undefined) row.hero_metric_label = s.heroMetricLabel;
  if (s.heroMetricValue !== undefined) row.hero_metric_value = s.heroMetricValue;
  if (s.heroMetricGrowth !== undefined) row.hero_metric_growth = s.heroMetricGrowth;
  if (s.heroVideoUrl !== undefined) row.hero_video_url = s.heroVideoUrl;
  if (s.aboutEyebrow !== undefined) row.about_eyebrow = s.aboutEyebrow;
  if (s.aboutTitle !== undefined) row.about_title = s.aboutTitle;
  if (s.aboutDescription !== undefined) row.about_description = s.aboutDescription;
  if (s.aboutCtaText !== undefined) row.about_cta_text = s.aboutCtaText;
  if (s.showcaseEyebrow !== undefined) row.showcase_eyebrow = s.showcaseEyebrow;
  if (s.showcaseTitle !== undefined) row.showcase_title = s.showcaseTitle;
  if (s.showcaseDescription !== undefined) row.showcase_description = s.showcaseDescription;
  if (s.emptyStateTitle !== undefined) row.empty_state_title = s.emptyStateTitle;
  if (s.emptyStateDescription !== undefined) row.empty_state_description = s.emptyStateDescription;
  if (s.emptyStateCta !== undefined) row.empty_state_cta = s.emptyStateCta;
  if (s.tiktokHandle !== undefined) row.tiktok_handle = s.tiktokHandle;
  if (s.tiktokUrl !== undefined) row.tiktok_url = s.tiktokUrl;
  if (s.whatsappLabel !== undefined) row.whatsapp_label = s.whatsappLabel;
  if (s.whatsappUrl !== undefined) row.whatsapp_url = sanitizeWhatsAppUrl(s.whatsappUrl);
  if (s.whatsappGreeting !== undefined) row.whatsapp_greeting = s.whatsappGreeting;
  if (s.whatsappGreeting !== undefined) row.whatsapp_greeting = s.whatsappGreeting;
  if (s.instagramHandle !== undefined) row.instagram_handle = s.instagramHandle;
  if (s.instagramUrl !== undefined) row.instagram_url = s.instagramUrl;
  if (s.lynkUsername !== undefined) row.lynk_username = s.lynkUsername;
  if (s.lynkUrl !== undefined) row.lynk_url = s.lynkUrl;
  if (s.footerNote !== undefined) row.footer_note = s.footerNote;
  if (s.projectsCountLabel !== undefined) row.projects_count_label = s.projectsCountLabel;
  if (s.serviceSpreadsheetTitle !== undefined)
    row.service_spreadsheet_title = s.serviceSpreadsheetTitle;
  if (s.serviceSpreadsheetDesc !== undefined)
    row.service_spreadsheet_desc = s.serviceSpreadsheetDesc;
  if (s.serviceWebsiteTitle !== undefined) row.service_website_title = s.serviceWebsiteTitle;
  if (s.serviceWebsiteDesc !== undefined) row.service_website_desc = s.serviceWebsiteDesc;
  if (s.theme !== undefined) row.theme = s.theme;
  return row;
}

function mapPainPointFromRow(row: Record<string, unknown>): PainPoint {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    isVisible: row.is_visible !== false,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapProductFromRow(row: Record<string, unknown>): Product {
  const demoUrl = row.demo_url ? String(row.demo_url) : '';
  const lynkUrl = String(row.lynk_url ?? '');
  const rawCheckout = row.checkout_url ? String(row.checkout_url) : '';
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    description: String(row.description ?? ''),
    price: row.price === null || row.price === undefined ? null : Number(row.price),
    lynkUrl,
    checkoutUrl: deriveCheckoutUrl(rawCheckout || lynkUrl),
    demoUrl,
    hasDemo: Boolean(demoUrl.trim()),
    category: String(row.category ?? 'Umum'),
    badge: String(row.badge ?? ''),
    fileFormat: row.file_format ? String(row.file_format) : 'Excel (.xlsx)',
    thumbnailUrl: row.thumbnail_url ? String(row.thumbnail_url) : undefined,
    galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls.map(String) : [],
    isVisible: row.is_visible !== false,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at ?? nowIso()),
    updatedAt: String(row.updated_at ?? nowIso()),
  };
}

export class SupabaseRestRepository {
  private readonly restBaseUrl: string;
  private readonly secretKey: string;
  private readonly fallbackFactory: () => SiteDatabase;

  constructor(restBaseUrl: string, secretKey: string, fallbackFactory: () => SiteDatabase) {
    this.restBaseUrl = restBaseUrl.replace(/\/+$/, '');
    this.secretKey = secretKey.trim();
    this.fallbackFactory = fallbackFactory;
  }

  private headers(extra?: Record<string, string>): Record<string, string> {
    const base: Record<string, string> = {
      apikey: this.secretKey,
      'Content-Type': 'application/json',
    };
    // Legacy service_role JWTs require Bearer header; modern sb_secret_* keys work with apikey only
    if (this.secretKey.startsWith('eyJ')) {
      base.Authorization = `Bearer ${this.secretKey}`;
    }
    return { ...base, ...(extra ?? {}) };
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.restBaseUrl}${path}`, {
      ...init,
      headers: this.headers(init?.headers as Record<string, string> | undefined),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(`Supabase REST error (${res.status}): ${bodyText || res.statusText}`);
    }
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  async checkSchemaReady(): Promise<{ ready: boolean; message?: string }> {
    try {
      const res = await fetch(`${this.restBaseUrl}/site_settings?select=id&limit=1`, {
        headers: this.headers(),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) return { ready: true };
      const body = await res.text().catch(() => '');
      return { ready: false, message: body || `HTTP ${res.status}` };
    } catch (error) {
      return { ready: false, message: error instanceof Error ? error.message : String(error) };
    }
  }

  private async fetchAllRaw(): Promise<{
    settings: SiteSettings;
    painPoints: PainPoint[];
    products: Product[];
    ownerName: string;
    pin: string;
  }> {
    const defaults = this.fallbackFactory();
    const [settingsRows, painRows, productRows, adminRows] = await Promise.all([
      this.request<Record<string, unknown>[]>('/site_settings?id=eq.1&select=*'),
      this.request<Record<string, unknown>[]>('/pain_points?select=*&order=sort_order.asc'),
      this.request<Record<string, unknown>[]>('/products?select=*&order=sort_order.asc,created_at.asc'),
      this.request<Record<string, unknown>[]>('/admin_config?id=eq.1&select=*'),
    ]);

    const settings =
      settingsRows && settingsRows.length > 0
        ? mapSettingsFromRow(settingsRows[0], defaults.settings)
        : defaults.settings;
    const painPoints = (painRows || []).map(mapPainPointFromRow);
    const products = (productRows || []).map(mapProductFromRow);
    const adminRow = adminRows?.[0];

    return {
      settings,
      painPoints,
      products,
      ownerName: adminRow?.owner_name ? String(adminRow.owner_name) : defaults.admin.ownerName,
      pin: adminRow?.pin_hash ? String(adminRow.pin_hash) : defaults.admin.pin,
    };
  }

  async getPublicPayload(): Promise<PublicSitePayload> {
    const raw = await this.fetchAllRaw();
    return {
      version: 1,
      settings: raw.settings,
      painPoints: raw.painPoints,
      ownerName: raw.ownerName,
      products: raw.products.map(({ demoUrl, ...pub }) => ({
        ...pub,
        hasDemo: Boolean(demoUrl && demoUrl.trim()),
      })),
    };
  }

  async getAdminPayload(): Promise<PublicSitePayload> {
    const raw = await this.fetchAllRaw();
    return {
      version: 1,
      settings: raw.settings,
      painPoints: raw.painPoints,
      ownerName: raw.ownerName,
      products: raw.products,
    };
  }

  async getProductDemoUrl(id: string): Promise<string | null> {
    const rows = await this.request<Record<string, unknown>[]>(
      `/products?id=eq.${encodeURIComponent(id)}&is_visible=eq.true&select=demo_url&limit=1`,
    );
    const url = rows?.[0]?.demo_url ? String(rows[0].demo_url).trim() : '';
    return url || null;
  }

  async getPin(): Promise<string> {
    const rows = await this.request<Record<string, unknown>[]>(
      '/admin_config?id=eq.1&select=pin_hash&limit=1',
    );
    return rows?.[0]?.pin_hash ? String(rows[0].pin_hash) : this.fallbackFactory().admin.pin;
  }

  async verifyPin(pin: string, envFallbackPin = ''): Promise<{ ok: boolean; ownerName: string }> {
    const defaults = this.fallbackFactory();
    const rows = await this.request<Record<string, unknown>[]>(
      '/admin_config?id=eq.1&select=owner_name,pin_hash&limit=1',
    );
    const dbPin = rows?.[0]?.pin_hash ? String(rows[0].pin_hash).trim() : '';
    const activePin = dbPin || envFallbackPin || defaults.admin.pin;
    const ownerName = rows?.[0]?.owner_name ? String(rows[0].owner_name) : defaults.admin.ownerName;
    const ok = activePin ? await verifyEdgePin(pin, activePin) : false;
    return { ok, ownerName };
  }

  async updateAdminConfig(input: { ownerName?: string; newPin?: string }): Promise<{ ownerName: string }> {
    const defaults = this.fallbackFactory();
    const patch: Record<string, unknown> = { id: 1, updated_at: nowIso() };
    if (input.ownerName?.trim()) patch.owner_name = input.ownerName.trim();
    if (input.newPin?.trim()) patch.pin_hash = await hashPinSha256Async(input.newPin.trim());

    const rows = await this.request<Record<string, unknown>[]>('/admin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(patch),
    });
    return { ownerName: String(rows?.[0]?.owner_name ?? input.ownerName ?? defaults.admin.ownerName) };
  }

  async updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    let nextPatch: Partial<SiteSettings> = patch;
    if (patch.theme !== undefined || patch.heroFeaturedIds !== undefined) {
      const existingRows = await this.request<Record<string, unknown>[]>(
        '/site_settings?id=eq.1&select=theme&limit=1',
      );
      const currentTheme =
        existingRows?.[0]?.theme && typeof existingRows[0].theme === 'object'
          ? (existingRows[0].theme as Record<string, unknown>)
          : {};
      const mergedTheme: Record<string, unknown> = {
        ...currentTheme,
        ...(patch.theme && typeof patch.theme === 'object' ? patch.theme : {}),
        ...(patch.heroFeaturedIds !== undefined
          ? {
              heroFeaturedIds: patch.heroFeaturedIds
                .map((id) => String(id).trim())
                .filter(Boolean)
                .slice(0, 3),
            }
          : {}),
      };
      nextPatch = {
        ...patch,
        theme: mergedTheme as unknown as SiteSettings['theme'],
      };
    }

    const row = { id: 1, ...mapSettingsToRow(nextPatch) };
    const rows = await this.request<Record<string, unknown>[]>('/site_settings?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(row),
    });
    const defaults = this.fallbackFactory().settings;
    return rows?.[0] ? mapSettingsFromRow(rows[0], defaults) : { ...defaults, ...nextPatch };
  }

  async updatePainPoints(painPoints: PainPoint[]): Promise<PainPoint[]> {
    // Delete existing rows then insert fresh list cleanly
    await this.request('/pain_points?id=neq.__none__', { method: 'DELETE' });
    if (painPoints.length === 0) return [];

    const payload = painPoints.map((item, idx) => ({
      id: item.id || `pp-${crypto.randomUUID().slice(0, 8)}`,
      title: item.title.trim(),
      description: item.description.trim(),
      is_visible: item.isVisible ?? true,
      sort_order: idx + 1,
    }));

    const rows = await this.request<Record<string, unknown>[]>('/pain_points', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });
    return (rows || []).map(mapPainPointFromRow);
  }

  async createProduct(input: {
    name: string;
    description: string;
    price: number | null;
    lynkUrl: string;
    checkoutUrl?: string;
    demoUrl?: string;
    category?: string;
    badge?: string;
    formulaTag?: string;
    fileFormat?: string;
    thumbnailUrl?: string;
    galleryUrls?: string[];
    isVisible?: boolean;
  }): Promise<Product> {
    const existing = await this.request<Record<string, unknown>[]>(
      '/products?select=sort_order&order=sort_order.desc&limit=1',
    );
    const maxOrder = Number(existing?.[0]?.sort_order ?? 0);
    const settingsRows = await this.request<Record<string, unknown>[]>(
      '/site_settings?id=eq.1&select=lynk_url&limit=1',
    );
    const fallbackLynk = settingsRows?.[0]?.lynk_url
      ? String(settingsRows[0].lynk_url)
      : 'https://lynk.id';

    const safeLynk = sanitizeHttpUrl(input.lynkUrl, fallbackLynk);
    const safeCheckout = input.checkoutUrl?.trim()
      ? deriveCheckoutUrl(sanitizeHttpUrl(input.checkoutUrl, safeLynk))
      : deriveCheckoutUrl(safeLynk);
    const safeDemo = input.demoUrl?.trim() ? sanitizeHttpUrl(input.demoUrl, '') : '';
    const now = nowIso();

    const row = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim(),
      description: input.description.trim(),
      price: input.price,
      lynk_url: safeLynk,
      checkout_url: safeCheckout,
      demo_url: safeDemo,
      category: input.category?.trim() || 'Umum',
      badge: input.badge?.trim() || '',
      file_format: input.fileFormat?.trim() || 'Excel (.xlsx)',
      thumbnail_url: input.thumbnailUrl?.trim() ? sanitizeHttpUrl(input.thumbnailUrl, '') : '',
      gallery_urls: sanitizeMediaList(input.galleryUrls),
      is_visible: input.isVisible ?? true,
      sort_order: maxOrder + 1,
      created_at: now,
      updated_at: now,
    };

    const rows = await this.request<Record<string, unknown>[]>('/products', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(row),
    });
    return mapProductFromRow(rows[0]);
  }

  async bulkCreateProducts(
    items: ProductDraft[],
    options: { skipDuplicates?: boolean } = {},
  ): Promise<{ added: Product[]; skipped: number }> {
    const skipDuplicates = options.skipDuplicates ?? true;
    const raw = await this.fetchAllRaw();
    const existingNames = new Set(raw.products.map((p) => p.name.trim().toLowerCase()));
    let maxOrder = raw.products.reduce((acc, p) => Math.max(acc, p.sortOrder), 0);
    const fallbackLynk = raw.settings.lynkUrl || 'https://lynk.id';

    const toInsert: Record<string, unknown>[] = [];
    let skipped = 0;
    const now = nowIso();

    for (const item of items) {
      const cleanName = item.name.trim();
      if (!cleanName) continue;
      if (skipDuplicates && existingNames.has(cleanName.toLowerCase())) {
        skipped += 1;
        continue;
      }
      existingNames.add(cleanName.toLowerCase());
      maxOrder += 1;
      const safeLynk = sanitizeHttpUrl(item.lynkUrl || fallbackLynk, fallbackLynk);
      const safeCheckout = item.checkoutUrl?.trim()
        ? deriveCheckoutUrl(sanitizeHttpUrl(item.checkoutUrl, safeLynk))
        : deriveCheckoutUrl(safeLynk);
      const safeDemo = item.demoUrl?.trim() ? sanitizeHttpUrl(item.demoUrl, '') : '';

      toInsert.push({
        id: `prod-${crypto.randomUUID().slice(0, 8)}`,
        name: cleanName,
        description: item.description?.trim() || '',
        price: item.price ?? null,
        lynk_url: safeLynk,
        checkout_url: safeCheckout,
        demo_url: safeDemo,
        category: item.category?.trim() || 'Template Excel',
        badge: item.badge?.trim() || '',
        file_format: item.fileFormat?.trim() || 'Excel (.xlsx)',
        thumbnail_url: item.thumbnailUrl?.trim() ? sanitizeHttpUrl(item.thumbnailUrl, '') : '',
        gallery_urls: sanitizeMediaList(item.galleryUrls),
        is_visible: item.isVisible ?? true,
        sort_order: maxOrder,
        created_at: now,
        updated_at: now,
      });
    }

    if (toInsert.length === 0) return { added: [], skipped };

    const rows = await this.request<Record<string, unknown>[]>('/products', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(toInsert),
    });
    return { added: (rows || []).map(mapProductFromRow), skipped };
  }

  async updateProduct(
    id: string,
    patch: Partial<Omit<Product, 'id' | 'createdAt'>>,
  ): Promise<Product | null> {
    const existingRows = await this.request<Record<string, unknown>[]>(
      `/products?id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
    );
    if (!existingRows || existingRows.length === 0) return null;
    const current = mapProductFromRow(existingRows[0]);

    const nextLynk =
      patch.lynkUrl !== undefined ? sanitizeHttpUrl(patch.lynkUrl, current.lynkUrl) : current.lynkUrl;
    const nextCheckout =
      patch.checkoutUrl !== undefined
        ? patch.checkoutUrl.trim()
          ? deriveCheckoutUrl(sanitizeHttpUrl(patch.checkoutUrl, nextLynk))
          : deriveCheckoutUrl(nextLynk)
        : deriveCheckoutUrl(current.checkoutUrl || nextLynk);
    const nextDemo =
      patch.demoUrl !== undefined
        ? patch.demoUrl.trim()
          ? sanitizeHttpUrl(patch.demoUrl, '')
          : ''
        : current.demoUrl || '';

    const updateRow: Record<string, unknown> = {
      updated_at: nowIso(),
      lynk_url: nextLynk,
      checkout_url: nextCheckout,
      demo_url: nextDemo,
    };
    if (patch.name !== undefined) updateRow.name = patch.name.trim();
    if (patch.description !== undefined) updateRow.description = patch.description.trim();
    if (patch.price !== undefined) updateRow.price = patch.price;
    if (patch.category !== undefined) updateRow.category = patch.category.trim();
    if (patch.badge !== undefined) updateRow.badge = patch.badge.trim();
    if (patch.fileFormat !== undefined) updateRow.file_format = patch.fileFormat.trim();
    if (patch.thumbnailUrl !== undefined) {
      updateRow.thumbnail_url = patch.thumbnailUrl.trim()
        ? sanitizeHttpUrl(patch.thumbnailUrl, '')
        : '';
    }
    if (patch.galleryUrls !== undefined) {
      updateRow.gallery_urls = sanitizeMediaList(patch.galleryUrls);
    }
    if (patch.isVisible !== undefined) updateRow.is_visible = patch.isVisible;
    if (patch.sortOrder !== undefined) updateRow.sort_order = patch.sortOrder;

    const rows = await this.request<Record<string, unknown>[]>(
      `/products?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updateRow),
      },
    );
    return rows?.[0] ? mapProductFromRow(rows[0]) : null;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const rows = await this.request<Record<string, unknown>[]>(
      `/products?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' },
      },
    );
    return Boolean(rows && rows.length > 0);
  }

  async reorderProducts(orderedIds: string[]): Promise<Product[]> {
    const raw = await this.fetchAllRaw();
    const map = new Map(raw.products.map((p) => [p.id, p]));
    const next: Product[] = [];
    for (const id of orderedIds) {
      const found = map.get(id);
      if (found) {
        next.push(found);
        map.delete(id);
      }
    }
    for (const leftover of map.values()) next.push(leftover);

    await Promise.all(
      next.map((p, idx) =>
        this.request(`/products?id=eq.${encodeURIComponent(p.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ sort_order: idx + 1 }),
        }),
      ),
    );
    return next.map((p, idx) => ({ ...p, sortOrder: idx + 1 }));
  }

  async syncFromDatabase(db: SiteDatabase): Promise<void> {
    await this.updateSettings(db.settings);
    await this.updateAdminConfig({ ownerName: db.admin.ownerName, newPin: db.admin.pin });
    await this.updatePainPoints(db.painPoints);

    await this.request('/products?id=neq.__none__', { method: 'DELETE' });
    if (db.products.length > 0) {
      const rows = db.products.map((p, idx) => ({
        id: p.id || `prod-${crypto.randomUUID().slice(0, 8)}`,
        name: p.name,
        description: p.description || '',
        price: p.price ?? null,
        lynk_url: p.lynkUrl,
        checkout_url: p.checkoutUrl || deriveCheckoutUrl(p.lynkUrl),
        demo_url: p.demoUrl || '',
        category: p.category || 'Umum',
        badge: p.badge || '',
        file_format: p.fileFormat || 'Excel (.xlsx)',
        thumbnail_url: p.thumbnailUrl || '',
        gallery_urls: sanitizeMediaList(p.galleryUrls),
        is_visible: p.isVisible !== false,
        sort_order: idx + 1,
        created_at: p.createdAt || nowIso(),
        updated_at: p.updatedAt || nowIso(),
      }));
      await this.request('/products', {
        method: 'POST',
        body: JSON.stringify(rows),
      });
    }
  }

  async exportDatabase(): Promise<PublicSitePayload> {
    return this.getAdminPayload();
  }

  async importDatabase(payload: Partial<PublicSitePayload>): Promise<PublicSitePayload> {
    if (payload.settings) {
      await this.updateSettings(payload.settings);
    }
    if (Array.isArray(payload.painPoints)) {
      await this.updatePainPoints(payload.painPoints);
    }
    if (Array.isArray(payload.products)) {
      await this.request('/products?id=neq.__none__', { method: 'DELETE' });
      if (payload.products.length > 0) {
        const rows = payload.products.map((p, idx) => ({
          id: p.id || `prod-${crypto.randomUUID().slice(0, 8)}`,
          name: p.name,
          description: p.description || '',
          price: p.price ?? null,
          lynk_url: p.lynkUrl,
          checkout_url: p.checkoutUrl || deriveCheckoutUrl(p.lynkUrl),
          demo_url: p.demoUrl || '',
          category: p.category || 'Umum',
          badge: p.badge || '',
          file_format: p.fileFormat || 'Excel (.xlsx)',
          thumbnail_url: p.thumbnailUrl || '',
          gallery_urls: sanitizeMediaList(p.galleryUrls),
          is_visible: p.isVisible !== false,
          sort_order: idx + 1,
          created_at: p.createdAt || nowIso(),
          updated_at: p.updatedAt || nowIso(),
        }));
        await this.request('/products', { method: 'POST', body: JSON.stringify(rows) });
      }
    }
    return this.getAdminPayload();
  }

  async resetToDefault(): Promise<PublicSitePayload> {
    const fresh = this.fallbackFactory();
    await this.syncFromDatabase(fresh);
    return this.getAdminPayload();
  }

  async trackAnalytics(
    eventType: AnalyticsEventType,
    productId: string,
    ipHash: string,
  ): Promise<void> {
    if (!ipHash) return;
    if (eventType !== 'web_view' && !productId) return;
    try {
      await this.request('/analytics_uniques?on_conflict=event_type,product_id,ip_hash', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify({
          event_type: eventType,
          product_id: eventType === 'web_view' ? '' : productId,
          ip_hash: ipHash,
        }),
      });
    } catch {
      // ignore if analytics_uniques table has not been applied yet
    }
  }

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    try {
      const [events, productRows] = await Promise.all([
        this.request<Array<{ event_type: string; product_id: string }>>(
          '/analytics_uniques?select=event_type,product_id&limit=50000',
        ),
        this.request<Array<{ id: string }>>('/products?select=id&order=sort_order.asc,created_at.asc'),
      ]);

      let webViews = 0;
      let totalProdViews = 0;
      let totalProdClicks = 0;
      const statsMap = new Map<string, { views: number; clicks: number }>();

      for (const p of productRows || []) {
        statsMap.set(String(p.id), { views: 0, clicks: 0 });
      }

      for (const ev of events || []) {
        if (ev.event_type === 'web_view') {
          webViews += 1;
        } else if (ev.event_type === 'product_view') {
          totalProdViews += 1;
          const cur = statsMap.get(ev.product_id) ?? { views: 0, clicks: 0 };
          cur.views += 1;
          statsMap.set(ev.product_id, cur);
        } else if (ev.event_type === 'product_click') {
          totalProdClicks += 1;
          const cur = statsMap.get(ev.product_id) ?? { views: 0, clicks: 0 };
          cur.clicks += 1;
          statsMap.set(ev.product_id, cur);
        }
      }

      return {
        totalUniqueWebViews: webViews,
        totalUniqueProductViews: totalProdViews,
        totalUniqueProductClicks: totalProdClicks,
        products: Array.from(statsMap.entries()).map(([productId, val]) => ({
          productId,
          uniqueViews: val.views,
          uniqueClicks: val.clicks,
        })),
        updatedAt: nowIso(),
      };
    } catch {
      return {
        totalUniqueWebViews: 0,
        totalUniqueProductViews: 0,
        totalUniqueProductClicks: 0,
        products: [],
        updatedAt: nowIso(),
      };
    }
  }

  async hasFeedbackFromIp(ipHash: string): Promise<boolean> {
    if (!ipHash) return false;
    try {
      const rows = await this.request<Array<{ id: string }>>(
        `/site_feedback?ip_hash=eq.${encodeURIComponent(ipHash)}&select=id&limit=1`,
      );
      return Boolean(rows && rows.length > 0);
    } catch {
      return false;
    }
  }

  async submitFeedback(input: {
    senderName: string;
    message: string;
    ipHash: string;
  }): Promise<{
    ok: boolean;
    alreadySubmitted?: boolean;
    error?: string;
    item?: { id: string; senderName: string; message: string; createdAt: string };
  }> {
    if (!input.ipHash) {
      return { ok: false, error: 'Gagal memverifikasi IP pengunjung.' };
    }
    const existing = await this.hasFeedbackFromIp(input.ipHash);
    if (existing) {
      return {
        ok: false,
        alreadySubmitted: true,
        error: 'Alamat IP Anda sudah mengirim masukan. Maksimal 1 masukan per IP untuk mencegah spam.',
      };
    }
    const row = {
      id: `fb-${crypto.randomUUID().slice(0, 10)}`,
      sender_name: input.senderName.trim().slice(0, 60) || 'Pengunjung',
      message: input.message.trim().slice(0, 600),
      ip_hash: input.ipHash,
      created_at: nowIso(),
    };
    try {
      const inserted = await this.request<Array<Record<string, unknown>>>('/site_feedback', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(row),
      });
      const first = inserted?.[0];
      return {
        ok: true,
        alreadySubmitted: true,
        item: {
          id: String(first?.id ?? row.id),
          senderName: String(first?.sender_name ?? row.sender_name),
          message: String(first?.message ?? row.message),
          createdAt: String(first?.created_at ?? row.created_at),
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/23505|duplicate|unique/i.test(msg)) {
        return {
          ok: false,
          alreadySubmitted: true,
          error: 'Alamat IP Anda sudah mengirim masukan. Maksimal 1 masukan per IP untuk mencegah spam.',
        };
      }
      throw err;
    }
  }

  async listFeedback(): Promise<
    Array<{ id: string; senderName: string; message: string; createdAt: string }>
  > {
    try {
      const rows = await this.request<Array<Record<string, unknown>>>(
        '/site_feedback?select=id,sender_name,message,created_at&order=created_at.desc&limit=100',
      );
      return (rows || []).map((r) => ({
        id: String(r.id),
        senderName: String(r.sender_name ?? 'Pengunjung'),
        message: String(r.message ?? ''),
        createdAt: String(r.created_at ?? nowIso()),
      }));
    } catch {
      return [];
    }
  }

  async deleteFeedback(id: string): Promise<boolean> {
    const rows = await this.request<Array<Record<string, unknown>>>(
      `/site_feedback?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' },
      },
    );
    return Boolean(rows && rows.length > 0);
  }
}
