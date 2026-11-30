import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  PainPoint,
  Product,
  ProductDraft,
  PublicSitePayload,
  SiteDatabase,
  SiteSettings,
} from '../src/types/site.js';
import { deriveCheckoutUrl, sanitizeHttpUrl, sanitizeWhatsAppUrl } from './lynkParser.js';
import { env, hashPinScrypt, verifyStoredPin } from './env.js';
import { SupabaseRestRepository } from './supabaseRepo.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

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

export function createDefaultDatabase(): SiteDatabase {
  const timestamp = nowIso();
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
      tiktokHandle: '@rings016',
      tiktokUrl: 'https://www.tiktok.com/@rings016',
      whatsappLabel: 'WhatsApp Admin',
      whatsappUrl: 'https://wa.me/6281234567890',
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
      updatedAt: timestamp,
    },
    painPoints: [
      {
        id: 'pp-1',
        title: 'Input berulang yang menyita waktu',
        description:
          'Harus menyalin angka yang sama ke banyak sheet? Susun satu lembar input utama agar rekap lain otomatis terisi.',
        isVisible: true,
        sortOrder: 1,
      },
      {
        id: 'pp-2',
        title: 'Laporan keuangan & stok sulit dipantau',
        description:
          'Data menumpuk tapi susah lihat untung-rugi dan sisa stok? Tampilkan ringkasan saldo serta peringatan restock yang langsung jelas.',
        isVisible: true,
        sortOrder: 2,
      },
      {
        id: 'pp-3',
        title: 'Butuh website katalog & panel admin yang rapi',
        description:
          'Ingin punya website resmi untuk menampilkan produk, terima pesanan, dan ubah isi halaman sendiri tanpa ribet? Kami buatkan sampai siap pakai.',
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
        lynkUrl: 'https://lynk.id/firdasf01',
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
        lynkUrl: 'https://lynk.id/firdasf01',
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
        lynkUrl: 'https://lynk.id/firdasf01',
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
        lynkUrl: 'https://lynk.id/firdasf01',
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
      ownerName: env.ownerName,
      pin: env.ownerPin,
    },
  };
}

/**
 * Local JSON Database Repository.
 * Struktur dan method dirancang agar mudah diganti ke PostgreSQL / Supabase
 * tanpa mengubah komponen frontend ataupun kontrak API.
 */
class JsonDatabaseRepository {
  private writeLock: Promise<void> = Promise.resolve();

  async ensureInitialized(): Promise<SiteDatabase> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      const raw = await fs.readFile(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as SiteDatabase;
      return parsed;
    } catch {
      const initial = createDefaultDatabase();
      await this.writeRaw(initial);
      return initial;
    }
  }

  private async writeRaw(data: SiteDatabase): Promise<void> {
    const tmpFile = `${DB_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    await fs.rename(tmpFile, DB_FILE);
  }

  private async mutate<T>(fn: (db: SiteDatabase) => T | Promise<T>): Promise<T> {
    const run = this.writeLock.then(async () => {
      const db = await this.ensureInitialized();
      const result = await fn(db);
      await this.writeRaw(db);
      return result;
    });
    this.writeLock = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async getPublicPayload(): Promise<PublicSitePayload> {
    const db = await this.ensureInitialized();
    const { admin, ...rest } = db;
    return {
      ...rest,
      ownerName: admin.ownerName,
      products: [...rest.products]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(({ demoUrl, ...pub }) => ({
          ...pub,
          hasDemo: Boolean(demoUrl && demoUrl.trim()),
        })),
      painPoints: [...rest.painPoints].sort((a, b) => a.sortOrder - b.sortOrder),
    };
  }

  async getAdminPayload(): Promise<PublicSitePayload> {
    const db = await this.ensureInitialized();
    const { admin, ...rest } = db;
    return {
      ...rest,
      ownerName: admin.ownerName,
      products: [...rest.products]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((prod) => ({
          ...prod,
          hasDemo: Boolean(prod.demoUrl && prod.demoUrl.trim()),
        })),
      painPoints: [...rest.painPoints].sort((a, b) => a.sortOrder - b.sortOrder),
    };
  }

  async getProductDemoUrl(id: string): Promise<string | null> {
    const db = await this.ensureInitialized();
    const found = db.products.find((p) => p.id === id && p.isVisible !== false);
    if (!found || !found.demoUrl?.trim()) return null;
    return found.demoUrl.trim();
  }

  async getPin(): Promise<string> {
    const db = await this.ensureInitialized();
    return db.admin.pin;
  }

  async verifyPin(pin: string): Promise<{ ok: boolean; ownerName: string }> {
    const db = await this.ensureInitialized();
    const ok = verifyStoredPin(pin, db.admin.pin) || verifyStoredPin(pin, env.ownerPin);
    return {
      ok,
      ownerName: db.admin.ownerName,
    };
  }

  async updateAdminConfig(input: { ownerName?: string; newPin?: string }): Promise<{ ownerName: string }> {
    return this.mutate((db) => {
      if (input.ownerName?.trim()) {
        db.admin.ownerName = input.ownerName.trim();
      }
      if (input.newPin?.trim()) {
        db.admin.pin = hashPinScrypt(input.newPin.trim());
      }
      return { ownerName: db.admin.ownerName };
    });
  }

  async updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    return this.mutate((db) => {
      const sanitizedPatch = { ...patch };
      if (typeof sanitizedPatch.tiktokUrl === 'string') {
        sanitizedPatch.tiktokUrl = sanitizeHttpUrl(
          sanitizedPatch.tiktokUrl,
          'https://www.tiktok.com/@rings016',
        );
      }
      if (typeof sanitizedPatch.instagramUrl === 'string') {
        sanitizedPatch.instagramUrl = sanitizedPatch.instagramUrl.trim()
          ? sanitizeHttpUrl(sanitizedPatch.instagramUrl, 'https://www.instagram.com/')
          : '';
      }
      if (typeof sanitizedPatch.whatsappUrl === 'string') {
        sanitizedPatch.whatsappUrl = sanitizeWhatsAppUrl(sanitizedPatch.whatsappUrl);
      }
      if (typeof sanitizedPatch.lynkUrl === 'string') {
        sanitizedPatch.lynkUrl = sanitizeHttpUrl(
          sanitizedPatch.lynkUrl,
          'https://lynk.id/firdasf01',
        );
      }
      db.settings = {
        ...db.settings,
        ...sanitizedPatch,
        updatedAt: nowIso(),
      };
      return db.settings;
    });
  }

  async updatePainPoints(painPoints: PainPoint[]): Promise<PainPoint[]> {
    return this.mutate((db) => {
      db.painPoints = painPoints.map((item, index) => ({
        id: item.id || `pp-${crypto.randomUUID().slice(0, 8)}`,
        title: item.title.trim(),
        description: item.description.trim(),
        formulaHint: item.formulaHint?.trim() || '=RAPI()',
        isVisible: item.isVisible ?? true,
        sortOrder: index + 1,
      }));
      return db.painPoints;
    });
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
    return this.mutate((db) => {
      const now = nowIso();
      const maxOrder = db.products.reduce((acc, p) => Math.max(acc, p.sortOrder), 0);
      const safeLynkUrl = sanitizeHttpUrl(input.lynkUrl, db.settings.lynkUrl);
      const safeCheckoutUrl = input.checkoutUrl?.trim()
        ? sanitizeHttpUrl(input.checkoutUrl, safeLynkUrl)
        : deriveCheckoutUrl(safeLynkUrl);
      const safeDemoUrl = input.demoUrl?.trim() ? sanitizeHttpUrl(input.demoUrl, '') : '';
      const product: Product = {
        id: `prod-${crypto.randomUUID().slice(0, 8)}`,
        name: input.name.trim(),
        description: input.description.trim(),
        price: input.price,
        lynkUrl: safeLynkUrl,
        checkoutUrl: safeCheckoutUrl,
        demoUrl: safeDemoUrl,
        hasDemo: Boolean(safeDemoUrl),
        category: input.category?.trim() || 'Umum',
        badge: input.badge?.trim() || '',
        formulaTag: input.formulaTag?.trim() || '',
        fileFormat: input.fileFormat?.trim() || 'Excel (.xlsx)',
        thumbnailUrl: input.thumbnailUrl?.trim()
          ? sanitizeHttpUrl(input.thumbnailUrl, '')
          : undefined,
        galleryUrls: sanitizeMediaList(input.galleryUrls),
        isVisible: input.isVisible ?? true,
        sortOrder: maxOrder + 1,
        createdAt: now,
        updatedAt: now,
      };
      db.products.push(product);
      return product;
    });
  }

  async bulkCreateProducts(
    items: ProductDraft[],
    options: { skipDuplicates?: boolean } = {},
  ): Promise<{ added: Product[]; skipped: number }> {
    return this.mutate((db) => {
      const now = nowIso();
      const skipDuplicates = options.skipDuplicates ?? true;
      const existingNames = new Set(db.products.map((p) => p.name.trim().toLowerCase()));
      let maxOrder = db.products.reduce((acc, p) => Math.max(acc, p.sortOrder), 0);
      const added: Product[] = [];
      let skipped = 0;

      for (const item of items) {
        const cleanName = item.name.trim();
        if (!cleanName) continue;
        if (skipDuplicates && existingNames.has(cleanName.toLowerCase())) {
          skipped += 1;
          continue;
        }
        existingNames.add(cleanName.toLowerCase());
        maxOrder += 1;
        const safeLynkUrl = sanitizeHttpUrl(item.lynkUrl || db.settings.lynkUrl, db.settings.lynkUrl);
        const safeCheckoutUrl = item.checkoutUrl?.trim()
          ? sanitizeHttpUrl(item.checkoutUrl, safeLynkUrl)
          : deriveCheckoutUrl(safeLynkUrl);
        const safeDemoUrl = item.demoUrl?.trim() ? sanitizeHttpUrl(item.demoUrl, '') : '';
        const product: Product = {
          id: `prod-${crypto.randomUUID().slice(0, 8)}`,
          name: cleanName,
          description: item.description?.trim() || '',
          price: item.price ?? null,
          lynkUrl: safeLynkUrl,
          checkoutUrl: safeCheckoutUrl,
          demoUrl: safeDemoUrl,
          hasDemo: Boolean(safeDemoUrl),
          category: item.category?.trim() || 'Template Excel',
          badge: item.badge?.trim() || '',
          formulaTag: item.formulaTag?.trim() || '',
          fileFormat: item.fileFormat?.trim() || 'Excel (.xlsx)',
          thumbnailUrl: item.thumbnailUrl?.trim()
            ? sanitizeHttpUrl(item.thumbnailUrl, '')
            : undefined,
          galleryUrls: sanitizeMediaList(item.galleryUrls),
          isVisible: item.isVisible ?? true,
          sortOrder: maxOrder,
          createdAt: now,
          updatedAt: now,
        };
        db.products.push(product);
        added.push(product);
      }

      return { added, skipped };
    });
  }

  async updateProduct(
    id: string,
    patch: Partial<Omit<Product, 'id' | 'createdAt'>>,
  ): Promise<Product | null> {
    return this.mutate((db) => {
      const index = db.products.findIndex((p) => p.id === id);
      if (index === -1) return null;
      const current = db.products[index];
      const nextLynkUrl =
        patch.lynkUrl !== undefined
          ? sanitizeHttpUrl(patch.lynkUrl, db.settings.lynkUrl)
          : current.lynkUrl;
      const nextCheckoutUrl =
        patch.checkoutUrl !== undefined
          ? patch.checkoutUrl.trim()
            ? sanitizeHttpUrl(patch.checkoutUrl, nextLynkUrl)
            : deriveCheckoutUrl(nextLynkUrl)
          : current.checkoutUrl || deriveCheckoutUrl(nextLynkUrl);
      const nextDemoUrl =
        patch.demoUrl !== undefined
          ? patch.demoUrl.trim()
            ? sanitizeHttpUrl(patch.demoUrl, '')
            : ''
          : current.demoUrl || '';
      const updated: Product = {
        ...current,
        ...patch,
        name: patch.name !== undefined ? patch.name.trim() : current.name,
        description:
          patch.description !== undefined ? patch.description.trim() : current.description,
        lynkUrl: nextLynkUrl,
        checkoutUrl: nextCheckoutUrl,
        demoUrl: nextDemoUrl,
        hasDemo: Boolean(nextDemoUrl),
        category: patch.category !== undefined ? patch.category.trim() : current.category,
        badge: patch.badge !== undefined ? patch.badge.trim() : current.badge,
        formulaTag:
          patch.formulaTag !== undefined ? patch.formulaTag.trim() : current.formulaTag,
        fileFormat:
          patch.fileFormat !== undefined
            ? patch.fileFormat.trim()
            : current.fileFormat || 'Excel (.xlsx)',
        thumbnailUrl:
          patch.thumbnailUrl !== undefined
            ? patch.thumbnailUrl.trim()
              ? sanitizeHttpUrl(patch.thumbnailUrl, '')
              : undefined
            : current.thumbnailUrl,
        galleryUrls:
          patch.galleryUrls !== undefined
            ? sanitizeMediaList(patch.galleryUrls)
            : sanitizeMediaList(current.galleryUrls),
        updatedAt: nowIso(),
      };
      db.products[index] = updated;
      return updated;
    });
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.mutate((db) => {
      const before = db.products.length;
      db.products = db.products.filter((p) => p.id !== id);
      db.products.forEach((p, idx) => {
        p.sortOrder = idx + 1;
      });
      return db.products.length < before;
    });
  }

  async reorderProducts(orderedIds: string[]): Promise<Product[]> {
    return this.mutate((db) => {
      const map = new Map(db.products.map((p) => [p.id, p]));
      const next: Product[] = [];
      orderedIds.forEach((id) => {
        const found = map.get(id);
        if (found) {
          next.push(found);
          map.delete(id);
        }
      });
      for (const leftover of map.values()) {
        next.push(leftover);
      }
      db.products = next.map((p, idx) => ({ ...p, sortOrder: idx + 1 }));
      return db.products;
    });
  }

  async exportDatabase(): Promise<PublicSitePayload> {
    return this.getPublicPayload();
  }

  async importDatabase(payload: Partial<PublicSitePayload>): Promise<PublicSitePayload> {
    await this.mutate((db) => {
      if (payload.settings) {
        db.settings = { ...db.settings, ...payload.settings, updatedAt: nowIso() };
      }
      if (Array.isArray(payload.painPoints)) {
        db.painPoints = payload.painPoints.map((item, idx) => ({
          ...item,
          id: item.id || `pp-${crypto.randomUUID().slice(0, 8)}`,
          sortOrder: idx + 1,
        }));
      }
      if (Array.isArray(payload.products)) {
        db.products = payload.products.map((item, idx) => ({
          ...item,
          id: item.id || `prod-${crypto.randomUUID().slice(0, 8)}`,
          sortOrder: idx + 1,
        }));
      }
    });
    return this.getPublicPayload();
  }

  async resetToDefault(): Promise<PublicSitePayload> {
    await this.mutate((db) => {
      const fresh = createDefaultDatabase();
      db.settings = fresh.settings;
      db.painPoints = fresh.painPoints;
      db.products = fresh.products;
    });
    return this.getPublicPayload();
  }

  async readRaw(): Promise<SiteDatabase> {
    return this.ensureInitialized();
  }
}

export interface DatabaseStatusInfo {
  driver: 'supabase' | 'json';
  supabaseConfigured: boolean;
  supabaseSchemaReady: boolean;
  supabaseMessage?: string;
}

class HybridDatabaseRepository {
  private readonly jsonRepo = new JsonDatabaseRepository();
  private readonly supabaseRepo: SupabaseRestRepository | null;
  private activeDriver: 'supabase' | 'json' = 'json';
  private lastSupabaseMessage: string | undefined;

  constructor() {
    if (env.dbDriver === 'supabase' && env.supabaseRestUrl && env.supabaseSecretKey) {
      this.supabaseRepo = new SupabaseRestRepository(
        env.supabaseRestUrl,
        env.supabaseSecretKey,
        createDefaultDatabase,
      );
    } else {
      this.supabaseRepo = null;
    }
  }

  private async resolveDriver(): Promise<'supabase' | 'json'> {
    if (!this.supabaseRepo) {
      this.activeDriver = 'json';
      return 'json';
    }
    const check = await this.supabaseRepo.checkSchemaReady();
    if (check.ready) {
      this.activeDriver = 'supabase';
      this.lastSupabaseMessage = undefined;
      return 'supabase';
    }
    this.activeDriver = 'json';
    this.lastSupabaseMessage = check.message || 'Tabel Supabase belum dibuat';
    return 'json';
  }

  async ensureInitialized(): Promise<void> {
    await this.jsonRepo.ensureInitialized();
    const driver = await this.resolveDriver();
    if (driver === 'supabase') {
      console.log('[Excel Lovers] Database terhubung ke Supabase REST API.');
    } else if (this.supabaseRepo) {
      console.log(
        `[Excel Lovers] Supabase menunggu skema SQL (${this.lastSupabaseMessage || 'belum siap'}); sementara memakai data/db.json.`,
      );
    }
  }

  async getStatus(): Promise<DatabaseStatusInfo> {
    const driver = await this.resolveDriver();
    return {
      driver,
      supabaseConfigured: Boolean(this.supabaseRepo),
      supabaseSchemaReady: driver === 'supabase',
      supabaseMessage: this.lastSupabaseMessage,
    };
  }

  private async active(): Promise<JsonDatabaseRepository | SupabaseRestRepository> {
    const driver = await this.resolveDriver();
    return driver === 'supabase' && this.supabaseRepo ? this.supabaseRepo : this.jsonRepo;
  }

  async getPublicPayload(): Promise<PublicSitePayload> {
    return (await this.active()).getPublicPayload();
  }

  async getAdminPayload(): Promise<PublicSitePayload> {
    return (await this.active()).getAdminPayload();
  }

  async getProductDemoUrl(id: string): Promise<string | null> {
    return (await this.active()).getProductDemoUrl(id);
  }

  async getPin(): Promise<string> {
    return (await this.active()).getPin();
  }

  async verifyPin(pin: string): Promise<{ ok: boolean; ownerName: string }> {
    return (await this.active()).verifyPin(pin);
  }

  async updateAdminConfig(input: { ownerName?: string; newPin?: string }): Promise<{ ownerName: string }> {
    return (await this.active()).updateAdminConfig(input);
  }

  async updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    return (await this.active()).updateSettings(patch);
  }

  async updatePainPoints(painPoints: PainPoint[]): Promise<PainPoint[]> {
    return (await this.active()).updatePainPoints(painPoints);
  }

  async createProduct(input: Parameters<JsonDatabaseRepository['createProduct']>[0]): Promise<Product> {
    return (await this.active()).createProduct(input);
  }

  async bulkCreateProducts(
    items: ProductDraft[],
    options?: { skipDuplicates?: boolean },
  ): Promise<{ added: Product[]; skipped: number }> {
    return (await this.active()).bulkCreateProducts(items, options);
  }

  async updateProduct(
    id: string,
    patch: Partial<Omit<Product, 'id' | 'createdAt'>>,
  ): Promise<Product | null> {
    return (await this.active()).updateProduct(id, patch);
  }

  async deleteProduct(id: string): Promise<boolean> {
    return (await this.active()).deleteProduct(id);
  }

  async reorderProducts(orderedIds: string[]): Promise<Product[]> {
    return (await this.active()).reorderProducts(orderedIds);
  }

  async exportDatabase(): Promise<PublicSitePayload> {
    return (await this.active()).exportDatabase();
  }

  async importDatabase(payload: Partial<PublicSitePayload>): Promise<PublicSitePayload> {
    return (await this.active()).importDatabase(payload);
  }

  async resetToDefault(): Promise<PublicSitePayload> {
    return (await this.active()).resetToDefault();
  }

  async syncLocalToSupabase(): Promise<{ ok: boolean; productsCount: number; painPointsCount: number }> {
    if (!this.supabaseRepo) {
      throw new Error('Kredensial Supabase belum diisi di file .env.');
    }
    const check = await this.supabaseRepo.checkSchemaReady();
    if (!check.ready) {
      throw new Error(
        `Tabel Supabase belum siap (${check.message || 'jalankan database/schema.sql di SQL Editor Supabase terlebih dahulu'}).`,
      );
    }
    const localDb = await this.jsonRepo.readRaw();
    await this.supabaseRepo.syncFromDatabase(localDb);
    return {
      ok: true,
      productsCount: localDb.products.length,
      painPointsCount: localDb.painPoints.length,
    };
  }
}

export const dbRepo = new HybridDatabaseRepository();
