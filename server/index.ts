import { env, getLynkApiKey } from './env.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { dbRepo } from './db.js';
import {
  buildInteractiveDemoEmbedUrl,
  fetchGoogleSheetTabs,
  inspectGoogleSheetDemo,
  parsePastedLynkContent,
  pullProductsFromLynkUrl,
} from './lynkParser.js';
import { fetchDaysheetLynkCatalog } from './lynkApi.js';

const app = express();
const PORT = env.port;
const TOKEN_SECRET_SALT = env.adminTokenSecret;
const TOKEN_TTL_MS = env.adminTokenTtlHours * 60 * 60 * 1000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

// Simple in-memory rate limiter for failed admin PIN attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_PIN_ATTEMPTS = 8;
const PIN_WINDOW_MS = 10 * 60 * 1000;

// Anti-DoS burst throttle per IP for feedback endpoint
const feedbackAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_FEEDBACK_ATTEMPTS_PER_MIN = 5;

function getClientIpHash(req: Request): string {
  const cfIp = typeof req.headers['cf-connecting-ip'] === 'string' ? req.headers['cf-connecting-ip'] : '';
  const fwdIp =
    typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0]?.trim() || ''
      : '';
  const realIp = typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'] : '';
  const rawIp = cfIp || fwdIp || realIp || req.ip || req.socket.remoteAddress || 'unknown';
  return crypto.createHash('sha256').update(rawIp).digest('hex');
}

const ALLOWED_MEDIA_MIMES: Record<string, { ext: string; maxBytes: number }> = {
  'image/jpeg': { ext: 'jpg', maxBytes: 8 * 1024 * 1024 },
  'image/jpg': { ext: 'jpg', maxBytes: 8 * 1024 * 1024 },
  'image/png': { ext: 'png', maxBytes: 8 * 1024 * 1024 },
  'image/webp': { ext: 'webp', maxBytes: 8 * 1024 * 1024 },
  'image/gif': { ext: 'gif', maxBytes: 8 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', maxBytes: 20 * 1024 * 1024 },
  'video/webm': { ext: 'webm', maxBytes: 20 * 1024 * 1024 },
};

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(
  cors({
    origin: env.allowedOrigins.length > 0 ? env.allowedOrigins : true,
  }),
);
app.use(express.json({ limit: '30mb' }));
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/api/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

function createAdminToken(storedPinSecret: string): string {
  const issuedAt = Date.now().toString();
  const sig = crypto
    .createHmac('sha256', `${TOKEN_SECRET_SALT}:${storedPinSecret}`)
    .update(issuedAt)
    .digest('hex');
  return `${issuedAt}.${sig}`;
}

function verifyAdminToken(token: string, storedPinSecret: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [issuedAt, sig] = parts;
  if (!issuedAt || !sig) return false;
  const ageMs = Date.now() - Number(issuedAt);
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > TOKEN_TTL_MS) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', `${TOKEN_SECRET_SALT}:${storedPinSecret}`)
    .update(issuedAt)
    .digest('hex');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const headerToken = typeof req.headers['x-admin-token'] === 'string' ? req.headers['x-admin-token'] : '';
    const token = bearer || headerToken;
    const currentPin = await dbRepo.getPin();

    if (!currentPin || !token || !verifyAdminToken(token, currentPin)) {
      res.status(401).json({ error: 'Sesi admin belum aktif atau sudah kedaluwarsa. Silakan masukkan PIN lagi.' });
      return;
    }
    next();
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
}

function parseOptionalPrice(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 0) {
    return Math.round(num);
  }
  return null;
}

// Health & database readiness check
app.get('/api/health', async (_req, res) => {
  try {
    const status = await dbRepo.getStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ ok: false, error: String(error) });
  }
});

// Get entire public site payload (demoUrl stripped for privacy)
app.get('/api/site', async (_req, res) => {
  try {
    const payload = await dbRepo.getPublicPayload();
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: 'Gagal memuat data website', detail: String(error) });
  }
});

// Get live Daysheet.id products via Lynk.id Open API (LYNK_API_KEY kept server-side)
app.get('/api/daysheet/products', async (_req, res) => {
  try {
    const payload = await fetchDaysheetLynkCatalog(getLynkApiKey());
    if (payload.ok) {
      res.setHeader('Cache-Control', 'public, max-age=300');
    }
    res.json(payload);
  } catch (error) {
    res.status(500).json({ ok: false, items: [], error: String(error) });
  }
});

// Get full admin payload including demoUrl
app.get('/api/admin/site', requireAdmin, async (_req, res) => {
  try {
    const payload = await dbRepo.getAdminPayload();
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: 'Gagal memuat data admin', detail: String(error) });
  }
});

// Track unique IP visitor web views, template views, and template clicks
app.post('/api/analytics/track', async (req, res) => {
  try {
    const eventType = req.body?.eventType;
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    if (eventType !== 'web_view' && eventType !== 'product_view' && eventType !== 'product_click') {
      return res.status(400).json({ ok: false });
    }
    const cfIp = typeof req.headers['cf-connecting-ip'] === 'string' ? req.headers['cf-connecting-ip'] : '';
    const fwdIp =
      typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim() || ''
        : '';
    const realIp = typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'] : '';
    const rawIp = cfIp || fwdIp || realIp || req.ip || req.socket.remoteAddress || 'unknown';
    const ipHash = crypto.createHash('sha256').update(rawIp).digest('hex');

    await dbRepo.trackAnalytics(eventType, productId, ipHash);
    return res.json({ ok: true });
  } catch {
    return res.json({ ok: false });
  }
});

// Get unique IP analytics summary for Admin Dashboard
app.get('/api/admin/analytics', requireAdmin, async (_req, res) => {
  try {
    const summary = await dbRepo.getAnalyticsSummary();
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: 'Gagal memuat laporan statistik', detail: String(error) });
  }
});

// Public feedback status check (strict 1 comment per IP)
app.get('/api/feedback/status', async (req, res) => {
  try {
    const ipHash = getClientIpHash(req);
    const alreadySubmitted = await dbRepo.hasFeedbackFromIp(ipHash);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ alreadySubmitted });
  } catch {
    return res.json({ alreadySubmitted: false });
  }
});

// Submit visitor feedback (strict 1 IP = 1 comment + burst anti-DoS + honeypot + bounded payload)
app.post('/api/feedback', async (req, res) => {
  try {
    const ipHash = getClientIpHash(req);
    const now = Date.now();
    const rate = feedbackAttempts.get(ipHash);
    if (rate && rate.resetAt > now && rate.count >= MAX_FEEDBACK_ATTEMPTS_PER_MIN) {
      return res.status(429).json({
        ok: false,
        error: 'Terlalu banyak permintaan dari IP Anda. Coba lagi sebentar.',
      });
    }
    feedbackAttempts.set(ipHash, {
      count: rate && rate.resetAt > now ? rate.count + 1 : 1,
      resetAt: rate && rate.resetAt > now ? rate.resetAt : now + 60_000,
    });
    if (feedbackAttempts.size > 5000) {
      feedbackAttempts.clear();
    }

    const body = req.body ?? {};
    // Honeypot field filled by automated spam bots
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return res.status(400).json({ ok: false, error: 'Permintaan tidak valid.' });
    }

    const senderName = typeof body.senderName === 'string' ? body.senderName.trim() : 'Pengunjung';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (message.length < 5) {
      return res.status(400).json({ ok: false, error: 'Masukan minimal 5 karakter.' });
    }
    if (message.length > 600) {
      return res.status(400).json({ ok: false, error: 'Masukan maksimal 600 karakter.' });
    }

    const result = await dbRepo.submitFeedback({
      senderName: senderName.slice(0, 60) || 'Pengunjung',
      message: message.slice(0, 600),
      ipHash,
    });

    if (!result.ok) {
      return res.status(result.alreadySubmitted ? 409 : 400).json(result);
    }
    return res.status(201).json(result);
  } catch (error) {
    return res.status(500).json({ ok: false, error: String(error) });
  }
});

// Admin feedback list & deletion
app.get('/api/admin/feedback', requireAdmin, async (_req, res) => {
  try {
    const items = await dbRepo.listFeedback();
    res.json({ items });
  } catch (error) {
    res.status(500).json({ error: 'Gagal memuat pesan masukan', detail: String(error) });
  }
});

app.delete('/api/admin/feedback/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await dbRepo.deleteFeedback(String(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Masukan tidak ditemukan' });
    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: 'Gagal menghapus masukan', detail: String(error) });
  }
});

// Discover sheet tabs server-side for locked interactive switcher without leaking raw sheet URL
app.get('/api/demo/:id/sheets', async (req, res) => {
  try {
    const rawDemoUrl = await dbRepo.getProductDemoUrl(req.params.id);
    if (!rawDemoUrl) {
      return res.json({ sheets: [] });
    }
    const sheets = await fetchGoogleSheetTabs(rawDemoUrl);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.json({ sheets });
  } catch {
    return res.json({ sheets: [] });
  }
});

// Fast unified demo metadata + real access inspection + embed URL endpoint
app.get('/api/demo/:id/info', async (req, res) => {
  try {
    const rawDemoUrl = await dbRepo.getProductDemoUrl(req.params.id);
    if (!rawDemoUrl) {
      return res.status(404).json({ ok: false, error: 'Demo tidak tersedia untuk produk ini.' });
    }
    const gid = typeof req.query.gid === 'string' ? req.query.gid : undefined;
    const inspected = await inspectGoogleSheetDemo(rawDemoUrl, gid);
    if (!inspected.embedUrl) {
      return res.status(400).json({ ok: false, error: 'Tautan demo tidak valid.' });
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.json(inspected);
  } catch (error) {
    return res.status(500).json({ ok: false, error: String(error) });
  }
});

// Admin endpoint: inspect a pasted demo URL's live access permissions & tabs
app.post('/api/demo/inspect', requireAdmin, async (req, res) => {
  try {
    const demoUrl = typeof req.body?.demoUrl === 'string' ? req.body.demoUrl.trim() : '';
    if (!demoUrl) {
      return res.status(400).json({ ok: false, error: 'Tautan demo kosong.' });
    }
    const inspected = await inspectGoogleSheetDemo(demoUrl);
    return res.json(inspected);
  } catch (error) {
    return res.status(500).json({ ok: false, error: String(error) });
  }
});

// Secure demo iframe proxy redirect (hides raw sheet URL from /api/site & converts to minimal interactive embed)
app.get('/api/demo/:id', async (req, res) => {
  try {
    const rawDemoUrl = await dbRepo.getProductDemoUrl(req.params.id);
    if (!rawDemoUrl) {
      return res.status(404).send('Demo tidak tersedia untuk produk ini.');
    }
    const gid = typeof req.query.gid === 'string' ? req.query.gid : undefined;
    const embedUrl = buildInteractiveDemoEmbedUrl(rawDemoUrl, gid);
    if (!embedUrl) {
      return res.status(400).send('Tautan demo tidak valid.');
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.redirect(302, embedUrl);
  } catch (error) {
    return res.status(500).send(String(error));
  }
});

// Verify owner PIN for /admin & /kelola (with brute-force protection)
app.post('/api/admin/verify', async (req, res) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = loginAttempts.get(clientIp);
    if (record && record.resetAt > now && record.count >= MAX_PIN_ATTEMPTS) {
      return res.status(429).json({
        ok: false,
        message: 'Terlalu banyak percobaan PIN. Tunggu beberapa menit lalu coba lagi.',
      });
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin : '';
    const result = await dbRepo.verifyPin(pin);
    if (!result.ok) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      loginAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + PIN_WINDOW_MS,
      });
      return res.status(401).json({ ok: false, message: 'PIN pemilik belum cocok' });
    }

    loginAttempts.delete(clientIp);
    const storedSecret = await dbRepo.getPin();
    const token = createAdminToken(storedSecret);
    return res.json({ ...result, token });
  } catch (error) {
    return res.status(500).json({ error: String(error) });
  }
});

// Update owner profile / PIN
app.put('/api/admin/config', requireAdmin, async (req, res) => {
  try {
    const { ownerName, newPin } = req.body ?? {};
    const updated = await dbRepo.updateAdminConfig({ ownerName, newPin });
    const latestPin = await dbRepo.getPin();
    const token = createAdminToken(latestPin);
    res.json({ ...updated, token });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Update site profile, hero, about, showcase, and links (TikTok / Lynk.id)
app.put('/api/settings', requireAdmin, async (req, res) => {
  try {
    const updated = await dbRepo.updateSettings(req.body ?? {});
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Gagal menyimpan pengaturan halaman', detail: String(error) });
  }
});

// Replace / update pain points list
app.put('/api/pain-points', requireAdmin, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.painPoints) ? req.body.painPoints : [];
    const updated = await dbRepo.updatePainPoints(items);
    res.json({ painPoints: updated });
  } catch (error) {
    res.status(500).json({ error: 'Gagal memperbarui daftar kendala', detail: String(error) });
  }
});

// Upload product image(s) (main photo + sub-photos)
app.post('/api/uploads', requireAdmin, async (req, res) => {
  try {
    await fsp.mkdir(UPLOADS_DIR, { recursive: true });
    const rawFiles = Array.isArray(req.body?.files)
      ? req.body.files
      : req.body?.dataUrl
        ? [{ filename: req.body.filename, dataUrl: req.body.dataUrl }]
        : [];

    if (rawFiles.length === 0) {
      return res.status(400).json({ error: 'Tidak ada file gambar yang dikirim.' });
    }

    const uploadedUrls: string[] = [];
    for (const entry of rawFiles) {
      const dataUrl = typeof entry?.dataUrl === 'string' ? entry.dataUrl : '';
      const match = dataUrl.match(/^data:((?:image|video)\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return res.status(400).json({
          error: 'Format file tidak valid (gunakan JPG, PNG, WebP, GIF, MP4, atau WebM).',
        });
      }
      const mime = match[1].toLowerCase();
      const rule = ALLOWED_MEDIA_MIMES[mime];
      if (!rule) {
        return res.status(400).json({ error: `Tipe file ${mime} belum didukung.` });
      }
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.byteLength > rule.maxBytes) {
        return res.status(400).json({
          error: `Ukuran file terlalu besar (maks. ${Math.round(rule.maxBytes / (1024 * 1024))} MB).`,
        });
      }
      const prefix = mime.startsWith('video/') ? 'vid' : 'img';
      const outName = `${prefix}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${rule.ext}`;
      await fsp.writeFile(path.join(UPLOADS_DIR, outName), buffer);
      uploadedUrls.push(`/api/uploads/${outName}`);
    }

    return res.status(201).json({
      url: uploadedUrls[0],
      urls: uploadedUrls,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Gagal mengunggah foto produk', detail: String(error) });
  }
});

// Delete an uploaded image file safely
app.delete('/api/uploads/:filename', requireAdmin, async (req, res) => {
  try {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return res.status(400).json({ error: 'Nama file tidak valid' });
    }
    const target = path.join(UPLOADS_DIR, filename);
    await fsp.unlink(target).catch(() => undefined);
    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: String(error) });
  }
});

// Pull or parse products from Lynk.id URL or pasted storefront content
app.post('/api/lynk/pull', requireAdmin, async (req, res) => {
  try {
    const site = await dbRepo.getPublicPayload();
    const defaultUrl = site.settings.lynkUrl || 'https://lynk.id';
    const mode = req.body?.mode === 'paste' ? 'paste' : 'remote';

    if (mode === 'paste') {
      const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText : '';
      const items = parsePastedLynkContent(rawText, defaultUrl);
      return res.json({
        ok: items.length > 0,
        source: 'paste',
        message:
          items.length > 0
            ? `Berhasil membaca ${items.length} produk dari teks yang ditempel.`
            : 'Belum ada produk yang terbaca. Pastikan setiap baris berisi nama produk atau tautan Lynk.id.',
        items,
      });
    }

    const url = typeof req.body?.url === 'string' && req.body.url.trim() ? req.body.url : defaultUrl;
    const result = await pullProductsFromLynkUrl(url, defaultUrl);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ error: 'Gagal memproses data Lynk.id', detail: String(error) });
  }
});

// Bulk import products (from Lynk.id pull/paste)
app.post('/api/products/bulk', requireAdmin, async (req, res) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const skipDuplicates = req.body?.skipDuplicates !== false;
    const sanitized = rawItems
      .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item: Record<string, unknown>) => ({
        name: String(item.name ?? ''),
        description: String(item.description ?? ''),
        price: parseOptionalPrice(item.price),
        lynkUrl: String(item.lynkUrl ?? ''),
        checkoutUrl: item.checkoutUrl ? String(item.checkoutUrl) : undefined,
        demoUrl: item.demoUrl ? String(item.demoUrl) : undefined,
        category: item.category ? String(item.category) : 'Template Excel',
        badge: item.badge ? String(item.badge) : '',
        formulaTag: item.formulaTag ? String(item.formulaTag) : '',
        fileFormat: item.fileFormat ? String(item.fileFormat) : 'Excel (.xlsx)',
        thumbnailUrl: item.thumbnailUrl ? String(item.thumbnailUrl) : undefined,
        galleryUrls: Array.isArray(item.galleryUrls) ? item.galleryUrls.map(String) : [],
        isVisible: item.isVisible !== undefined ? Boolean(item.isVisible) : true,
      }));

    const result = await dbRepo.bulkCreateProducts(sanitized, { skipDuplicates });
    return res.status(201).json(result);
  } catch (error) {
    return res.status(500).json({ error: 'Gagal mengimpor produk', detail: String(error) });
  }
});

// Create new product
app.post('/api/products', requireAdmin, async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      lynkUrl,
      checkoutUrl,
      demoUrl,
      category,
      badge,
      formulaTag,
      fileFormat,
      thumbnailUrl,
      galleryUrls,
      isVisible,
    } = req.body ?? {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Nama produk wajib diisi' });
    }
    if (!lynkUrl || !String(lynkUrl).trim()) {
      return res.status(400).json({ error: 'Link pembelian Lynk.id wajib diisi' });
    }

    const created = await dbRepo.createProduct({
      name: String(name),
      description: String(description ?? ''),
      price: parseOptionalPrice(price),
      lynkUrl: String(lynkUrl),
      checkoutUrl: checkoutUrl ? String(checkoutUrl) : undefined,
      demoUrl: demoUrl ? String(demoUrl) : undefined,
      category: category ? String(category) : 'Umum',
      badge: badge ? String(badge) : '',
      formulaTag: formulaTag ? String(formulaTag) : '',
      fileFormat: fileFormat ? String(fileFormat) : 'Excel (.xlsx)',
      thumbnailUrl: thumbnailUrl ? String(thumbnailUrl) : undefined,
      galleryUrls: Array.isArray(galleryUrls) ? galleryUrls.map(String) : [],
      isVisible: isVisible !== undefined ? Boolean(isVisible) : true,
    });
    return res.status(201).json(created);
  } catch (error) {
    return res.status(500).json({ error: 'Gagal menambahkan produk', detail: String(error) });
  }
});

// Reorder products (placed before :id route)
app.put('/api/products/reorder', requireAdmin, async (req, res) => {
  try {
    const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
    const products = await dbRepo.reorderProducts(orderedIds);
    res.json({ products });
  } catch (error) {
    res.status(500).json({ error: 'Gagal mengurutkan produk', detail: String(error) });
  }
});

// Update existing product
app.put('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id);
    const body = req.body ?? {};
    const patch: Record<string, unknown> = { ...body };

    if ('price' in body) {
      patch.price = parseOptionalPrice(body.price);
    }

    const updated = await dbRepo.updateProduct(id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Produk tidak ditemukan' });
    }
    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ error: 'Gagal memperbarui produk', detail: String(error) });
  }
});

// Delete product
app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await dbRepo.deleteProduct(String(req.params.id));
    if (!deleted) {
      return res.status(404).json({ error: 'Produk tidak ditemukan' });
    }
    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: 'Gagal menghapus produk', detail: String(error) });
  }
});

// Export & Import JSON backup (migration-ready)
app.get('/api/db/export', requireAdmin, async (_req, res) => {
  try {
    const data = await dbRepo.exportDatabase();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/db/import', requireAdmin, async (req, res) => {
  try {
    const data = await dbRepo.importDatabase(req.body ?? {});
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Format backup tidak valid', detail: String(error) });
  }
});

app.post('/api/db/reset', requireAdmin, async (_req, res) => {
  try {
    const data = await dbRepo.resetToDefault();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Download SQL schema & sync local data to Supabase
app.get('/api/db/schema', requireAdmin, async (_req, res) => {
  try {
    const sqlPath = path.resolve(process.cwd(), 'database', 'schema.sql');
    const sql = await fsp.readFile(sqlPath, 'utf-8');
    res.json({ sql });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/db/sync-supabase', requireAdmin, async (_req, res) => {
  try {
    const result = await dbRepo.syncLocalToSupabase();
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : String(error) });
  }
});

// Serve built frontend in production if dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile('index.html', { root: distDir });
  });
}

dbRepo.ensureInitialized().then(() => {
  app.listen(PORT, () => {
    console.log(`[Si Jago Excel] API server berjalan di http://localhost:${PORT}`);
  });
});
