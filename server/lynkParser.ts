import type { DemoAccessMode, DemoInspectResult, LynkPullResult, ProductDraft } from '../src/types/site.js';

function cleanText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function deriveCheckoutUrl(rawProductUrl: string): string {
  const cleaned = rawProductUrl.trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  if (/\/checkout$/i.test(cleaned)) return cleaned;
  try {
    const parsed = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
    const segments = parsed.pathname.split('/').filter(Boolean);
    // Only auto-append /checkout on Lynk.id product URLs with username/route + slug
    if (/(^|\.)lynk\.id$/i.test(parsed.hostname) && segments.length >= 2) {
      return `${parsed.origin}/${segments.join('/')}/checkout`;
    }
  } catch {
    // fallback if invalid URL
  }
  return cleaned;
}

export function buildInteractiveDemoEmbedUrl(rawDemoUrl: string, gidOverride?: string): string {
  const trimmed = rawDemoUrl.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (!/^https?:$/i.test(url.protocol)) return '';

    // Google Sheets "Publish to web" (/spreadsheets/d/e/2PACX-.../pubhtml) must NOT be rewritten to /edit
    const gsheetPublishedMatch = url.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/e\/([a-zA-Z0-9_-]+)/);
    if (url.hostname.includes('docs.google.com') && gsheetPublishedMatch) {
      const pubId = gsheetPublishedMatch[1];
      const gidMatch = `${url.search}${url.hash}`.match(/gid=(-?\d+)/);
      const gid = gidOverride?.trim() || gidMatch?.[1] || '';
      const gidQuery = gid ? `&gid=${encodeURIComponent(gid)}` : '';
      return `https://docs.google.com/spreadsheets/d/e/${pubId}/pubhtml?widget=true&headers=false${gidQuery}`;
    }

    // Google Sheets standard URL (supports /spreadsheets/d/... and /spreadsheets/u/0/d/...):
    // Keep query string fixed (?rm=minimal) and put gid in #gid= only so switching tabs never reloads the whole spreadsheet
    const gsheetMatch = url.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
    if (url.hostname.includes('docs.google.com') && gsheetMatch) {
      const sheetId = gsheetMatch[1];
      const gidMatch = `${url.search}${url.hash}`.match(/gid=(-?\d+)/);
      const gid = gidOverride?.trim() || gidMatch?.[1] || '';
      const gidHash = gid ? `#gid=${encodeURIComponent(gid)}` : '';
      return `https://docs.google.com/spreadsheets/d/${sheetId}/edit?rm=minimal${gidHash}`;
    }

    // Google Drive file preview link
    const driveMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (url.hostname.includes('drive.google.com') && driveMatch) {
      return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
    }

    // Microsoft OneDrive / Excel Online embed interactivity
    if (
      url.hostname.includes('onedrive.live.com') ||
      url.hostname.includes('sharepoint.com') ||
      url.hostname.includes('office.com')
    ) {
      url.searchParams.set('action', 'embedview');
      url.searchParams.set('wdAllowInteractivity', 'True');
      url.searchParams.set('wdHideHeaders', 'True');
      url.searchParams.set('wdDownloadButton', 'False');
      return url.toString();
    }

    return url.toString();
  } catch {
    return '';
  }
}

interface SheetTabCacheEntry {
  tabs: Array<{ name: string; gid: string }>;
  expiresAt: number;
}

const sheetTabsCache = new Map<string, SheetTabCacheEntry>();

function decodeJsStringEscapes(raw: string): string {
  return raw
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\(["'\\/])/g, '$1');
}

export async function fetchGoogleSheetTabs(
  rawDemoUrl: string,
): Promise<Array<{ name: string; gid: string; isDefault?: boolean }>> {
  const trimmed = rawDemoUrl.trim();
  if (!trimmed) return [];

  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const gsheetPublished = url.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/e\/([a-zA-Z0-9_-]+)/);
    if (gsheetPublished) {
      return [];
    }

    const gsheetMatch = url.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
    if (!url.hostname.includes('docs.google.com') || !gsheetMatch) {
      return [];
    }

    const sheetId = gsheetMatch[1];
    const defaultGidMatch = `${url.search}${url.hash}`.match(/gid=(-?\d+)/);
    const defaultGid = defaultGidMatch?.[1] || '';

    const cached = sheetTabsCache.get(sheetId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.tabs.map((tab, idx) => ({
        ...tab,
        isDefault: defaultGid ? tab.gid === defaultGid : idx === 0,
      }));
    }

    const htmlViewUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/htmlview`;
    const res = await fetch(htmlViewUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) return [];
    const html = await res.text();

    const tabs: Array<{ name: string; gid: string }> = [];
    const seenGids = new Set<string>();
    const regex = /items\.push\(\{name:\s*"((?:[^"\\]|\\.)*)"[^}]*?(?:gid=|gid:\s*"?)(-?\d+)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(html)) !== null) {
      const name = decodeJsStringEscapes(match[1]).trim();
      const gid = match[2];
      if (!name || !gid || seenGids.has(gid)) continue;
      seenGids.add(gid);
      tabs.push({ name, gid });
    }

    if (tabs.length === 0) {
      const buttonRegex = /id=["']sheet-button-(-?\d+)["'][^>]*>([\s\S]*?)<\/li>/gi;
      while ((match = buttonRegex.exec(html)) !== null) {
        const gid = match[1];
        const name = cleanText(match[2]);
        if (!name || !gid || seenGids.has(gid)) continue;
        seenGids.add(gid);
        tabs.push({ name, gid });
      }
    }

    if (tabs.length > 0) {
      sheetTabsCache.set(sheetId, {
        tabs,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
    }

    return tabs.map((tab, idx) => ({
      ...tab,
      isDefault: defaultGid ? tab.gid === defaultGid : idx === 0,
    }));
  } catch {
    return [];
  }
}

const demoInspectCache = new Map<
  string,
  { accessMode: DemoAccessMode; accessLabel: string; expiresAt: number }
>();

async function detectGoogleSheetAccessMode(
  sheetId: string,
): Promise<{ accessMode: DemoAccessMode; accessLabel: string }> {
  const cached = demoInspectCache.get(sheetId);
  if (cached && cached.expiresAt > Date.now()) {
    return { accessMode: cached.accessMode, accessLabel: cached.accessLabel };
  }

  let accessMode: DemoAccessMode = 'unknown';
  let accessLabel = 'Menyesuaikan izin spreadsheet';

  try {
    const checkUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/edit?rm=minimal`;
    const res = await fetch(checkUrl, {
      redirect: 'manual',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(3500),
    });

    const location = res.headers.get('location') || '';
    if (
      res.status === 401 ||
      res.status === 403 ||
      /accounts\.google\.com/i.test(location)
    ) {
      accessMode = 'restricted';
      accessLabel = 'Privat — belum dibuka akses link publik (Share: Anyone with link)';
    } else if (res.ok) {
      const snippet = (await res.text()).slice(0, 120_000);
      if (/accounts\.google\.com\/ServiceLogin/i.test(snippet)) {
        accessMode = 'restricted';
        accessLabel = 'Privat — perlu login Google (Share belum dibuka ke publik)';
      } else if (
        /"canEdit":\s*false/i.test(snippet) ||
        /"isReadOnly":\s*true/i.test(snippet) ||
        /"aclRole":\s*"reader"/i.test(snippet)
      ) {
        accessMode = 'viewer';
        accessLabel = 'Hanya Lihat (Viewer) — semua sel bersifat baca-saja';
      } else {
        accessMode = 'editor';
        accessLabel = 'Interaktif (Editor) — sel input bebas diisi, sel/sheet terproteksi terkunci';
      }
    }
  } catch {
    accessMode = 'unknown';
    accessLabel = 'Menyesuaikan izin spreadsheet';
  }

  if (accessMode !== 'unknown') {
    demoInspectCache.set(sheetId, {
      accessMode,
      accessLabel,
      expiresAt: Date.now() + 2 * 60 * 1000,
    });
  }

  return { accessMode, accessLabel };
}

export async function inspectGoogleSheetDemo(
  rawDemoUrl: string,
  gidOverride?: string,
): Promise<DemoInspectResult> {
  const embedUrl = buildInteractiveDemoEmbedUrl(rawDemoUrl, gidOverride);
  if (!embedUrl) {
    return {
      ok: false,
      embedUrl: '',
      sheets: [],
      accessMode: 'unknown',
      accessLabel: 'Tautan demo tidak valid',
    };
  }

  try {
    const parsed = new URL(
      /^https?:\/\//i.test(rawDemoUrl.trim()) ? rawDemoUrl.trim() : `https://${rawDemoUrl.trim()}`,
    );
    const pubMatch = parsed.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/e\/([a-zA-Z0-9_-]+)/);
    if (parsed.hostname.includes('docs.google.com') && pubMatch) {
      return {
        ok: true,
        embedUrl,
        sheets: [],
        accessMode: 'published',
        accessLabel: 'Publikasi Web — tampilan baca saja',
      };
    }

    const sheetMatch = parsed.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
    if (parsed.hostname.includes('docs.google.com') && sheetMatch) {
      const sheetId = sheetMatch[1];
      const [access, sheets] = await Promise.all([
        detectGoogleSheetAccessMode(sheetId),
        fetchGoogleSheetTabs(rawDemoUrl).catch(() => []),
      ]);
      return {
        ok: access.accessMode !== 'restricted',
        embedUrl,
        sheets,
        accessMode: access.accessMode,
        accessLabel: access.accessLabel,
      };
    }
  } catch {
    // fallback external embed
  }

  return {
    ok: true,
    embedUrl,
    sheets: [],
    accessMode: 'external',
    accessLabel: 'Tautan Demo Eksternal',
  };
}

export function sanitizeHttpUrl(raw: string, fallback = 'https://lynk.id'): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith('/api/uploads/') ||
    trimmed.startsWith('/uploads/')
  ) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return fallback;
  if (trimmed.startsWith('lynk.id/')) return `https://${trimmed}`;
  if (trimmed.startsWith('www.')) return `https://${trimmed}`;
  const cleanBase = fallback.replace(/\/+$/, '');
  return `${cleanBase}/${trimmed.replace(/^\/+/, '')}`;
}

export function sanitizeWhatsAppUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  const phoneCandidate = trimmed.replace(/[^\d+]/g, '');
  if (/^\+?\d{7,16}$/.test(phoneCandidate)) {
    let digits = phoneCandidate.replace(/[^\d]/g, '');
    if (digits.startsWith('0')) {
      digits = `62${digits.slice(1)}`;
    } else if (digits.startsWith('8')) {
      digits = `62${digits}`;
    }
    return `https://wa.me/${digits}`;
  }
  return sanitizeHttpUrl(trimmed, 'https://wa.me/');
}

function parsePriceText(raw: string): number | null {
  const lower = raw.toLowerCase();
  if (/\bgratis\b|\bfree\b/i.test(lower)) return 0;

  const kMatch = lower.match(/(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*k\b/i);
  if (kMatch) {
    const num = Number(kMatch[1].replace(',', '.'));
    if (Number.isFinite(num)) return Math.round(num * 1000);
  }

  const rpMatch = raw.match(/(?:rp\.?\s*|idr\s*)(\d{1,3}(?:[.,]\d{3})+|\d+)/i);
  if (rpMatch) {
    const digits = rpMatch[1].replace(/[^\d]/g, '');
    if (digits) return Number(digits);
  }

  const plainDigits = raw.replace(/[^\d]/g, '');
  if (plainDigits.length >= 4 && plainDigits.length <= 9) {
    return Number(plainDigits);
  }

  return null;
}

function inferCategory(name: string, description: string): string {
  const text = `${name} ${description}`.toLowerCase();
  if (/kas|keuangan|uang|budget|neraca|laba|rugi|akuntansi|invoice|nota/.test(text)) {
    return 'Keuangan';
  }
  if (/stok|inventory|gudang|barang|restock|persediaan/.test(text)) {
    return 'Stok';
  }
  if (/jual|penjualan|omzet|sales|order|shopee|tiktok|marketplace/.test(text)) {
    return 'Penjualan';
  }
  if (/absen|karyawan|gaji|payroll|hr|shift|jadwal|project|operasional/.test(text)) {
    return 'Operasional';
  }
  return 'Template Excel';
}

function inferFormulaTag(_category: string): string {
  return '';
}

function extractCandidatesFromObject(
  node: unknown,
  defaultLynkUrl: string,
  bucket: ProductDraft[],
  seen: Set<string>,
): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) {
      extractCandidatesFromObject(item, defaultLynkUrl, bucket, seen);
    }
    return;
  }

  const obj = node as Record<string, unknown>;
  const rawTitle =
    (typeof obj.title === 'string' && obj.title) ||
    (typeof obj.name === 'string' && obj.name) ||
    (typeof obj.productName === 'string' && obj.productName) ||
    (typeof obj.label === 'string' && obj.label) ||
    '';
  const rawUrl =
    (typeof obj.url === 'string' && obj.url) ||
    (typeof obj.link === 'string' && obj.link) ||
    (typeof obj.slug === 'string' && obj.slug) ||
    (typeof obj.permalink === 'string' && obj.permalink) ||
    '';

  const hasProductSignal =
    'price' in obj ||
    'amount' in obj ||
    'finalPrice' in obj ||
    'product_id' in obj ||
    'productId' in obj ||
    (rawUrl.includes('lynk.id/') && rawTitle.length > 2);

  if (rawTitle.trim().length >= 3 && hasProductSignal) {
    const title = cleanText(rawTitle);
    const description = cleanText(
      String(obj.description ?? obj.subtitle ?? obj.summary ?? obj.short_description ?? ''),
    );
    const rawPrice = obj.finalPrice ?? obj.price ?? obj.amount ?? obj.salePrice;
    const price =
      typeof rawPrice === 'number' && Number.isFinite(rawPrice)
        ? Math.max(0, Math.round(rawPrice))
        : typeof rawPrice === 'string'
          ? parsePriceText(rawPrice)
          : null;
    const lynkUrl = sanitizeHttpUrl(rawUrl, defaultLynkUrl);
    const thumbnailUrl =
      typeof obj.image === 'string'
        ? obj.image
        : typeof obj.thumbnail === 'string'
          ? obj.thumbnail
          : typeof obj.cover === 'string'
            ? obj.cover
            : undefined;
    const category = inferCategory(title, description);
    const key = `${title.toLowerCase()}::${lynkUrl.toLowerCase()}`;

    if (!seen.has(key)) {
      seen.add(key);
      bucket.push({
        name: title,
        description:
          description ||
          `Template spreadsheet siap pakai (${title}) untuk mempercepat pekerjaan harian.`,
        price,
        lynkUrl,
        category,
        badge: '',
        formulaTag: inferFormulaTag(category),
        fileFormat: 'Excel (.xlsx)',
        thumbnailUrl: thumbnailUrl && /^https?:\/\//i.test(thumbnailUrl) ? thumbnailUrl : undefined,
        isVisible: true,
      });
    }
  }

  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      extractCandidatesFromObject(val, defaultLynkUrl, bucket, seen);
    }
  }
}

export function parseLynkHtml(html: string, defaultLynkUrl: string): ProductDraft[] {
  const candidates: ProductDraft[] = [];
  const seen = new Set<string>();

  // 1. Check Next.js __NEXT_DATA__ or JSON-LD script blocks
  const scriptMatches = html.matchAll(
    /<script[^>]*(?:id="__NEXT_DATA__"|type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const match of scriptMatches) {
    try {
      const parsed = JSON.parse(match[1]);
      extractCandidatesFromObject(parsed, defaultLynkUrl, candidates, seen);
    } catch {
      // ignore invalid JSON script blocks
    }
  }

  if (candidates.length > 0) return candidates;

  // 2. Fallback: extract anchors pointing to product slugs on lynk.id
  const anchorRegex = /<a[^>]+href=["'](https?:\/\/lynk\.id\/[^"']+|\/[a-zA-Z0-9._-]+\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of html.matchAll(anchorRegex)) {
    const href = sanitizeHttpUrl(match[1], defaultLynkUrl);
    const innerText = cleanText(match[2]);
    if (!innerText || innerText.length < 4) continue;
    if (/^(home|login|signup|register|privacy|terms|contact)$/i.test(innerText)) continue;

    const price = parsePriceText(innerText);
    const nameWithoutPrice = innerText
      .replace(/(?:rp\.?\s*|idr\s*)(\d{1,3}(?:[.,]\d{3})+|\d+)(?:\s*k)?/gi, '')
      .replace(/\b(beli|buy|gratis|free|lihat)\b/gi, '')
      .trim();

    if (nameWithoutPrice.length < 3) continue;
    const category = inferCategory(nameWithoutPrice, innerText);
    const key = `${nameWithoutPrice.toLowerCase()}::${href.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push({
        name: nameWithoutPrice,
        description: `Template siap pakai: ${nameWithoutPrice}. Pembelian instan melalui Lynk.id.`,
        price,
        lynkUrl: href,
        category,
        badge: '',
        formulaTag: inferFormulaTag(category),
        fileFormat: 'Excel (.xlsx)',
        isVisible: true,
      });
    }
  }

  return candidates;
}

export function parsePastedLynkContent(rawText: string, defaultLynkUrl: string): ProductDraft[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (/<html|<script|<a\s+href=/i.test(trimmed)) {
    const htmlItems = parseLynkHtml(trimmed, defaultLynkUrl);
    if (htmlItems.length > 0) return htmlItems;
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items: ProductDraft[] = [];
  const seen = new Set<string>();

  // Format A: pipe or tab separated lines: Name | Price | URL | Description | Category
  const structuredLines = lines.filter((line) => line.includes('|') || line.includes('\t'));
  if (structuredLines.length > 0 && structuredLines.length >= lines.length / 2) {
    for (const line of lines) {
      const parts = (line.includes('|') ? line.split('|') : line.split('\t')).map((s) => s.trim());
      const name = parts[0];
      if (!name) continue;
      const price = parts[1] ? parsePriceText(parts[1]) : null;
      const urlCandidate = parts.find((p) => /lynk\.id|https?:\/\//i.test(p)) || defaultLynkUrl;
      const description =
        parts.find((p, idx) => idx >= 2 && !/lynk\.id|https?:\/\//i.test(p)) ||
        `Template siap pakai: ${name}.`;
      const category = parts[4] || inferCategory(name, description);
      const lynkUrl = sanitizeHttpUrl(urlCandidate, defaultLynkUrl);
      const key = `${name.toLowerCase()}::${lynkUrl.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          name,
          description,
          price,
          lynkUrl,
          category,
          badge: '',
          formulaTag: inferFormulaTag(category),
          fileFormat: 'Excel (.xlsx)',
          isVisible: true,
        });
      }
    }
    return items;
  }

  // Format B: URL-per-line or free-form copied blocks from Lynk.id
  let currentName = '';
  let currentDesc: string[] = [];
  let currentPrice: number | null = null;
  let currentUrl = '';

  const flushBlock = () => {
    if (!currentName && !currentUrl) return;
    let derivedName = currentName;
    if (!derivedName && currentUrl) {
      const slug = currentUrl.split('/').filter(Boolean).pop() || 'Produk Template Excel';
      derivedName = cleanText(slug.replace(/[-_]+/g, ' ')).replace(/\b\w/g, (c) => c.toUpperCase());
    }
    if (!derivedName) return;

    const description = currentDesc.join(' ').trim() || `Template spreadsheet: ${derivedName}.`;
    const category = inferCategory(derivedName, description);
    const lynkUrl = sanitizeHttpUrl(currentUrl || defaultLynkUrl, defaultLynkUrl);
    const key = `${derivedName.toLowerCase()}::${lynkUrl.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      items.push({
        name: derivedName,
        description,
        price: currentPrice,
        lynkUrl,
        category,
        badge: '',
        formulaTag: inferFormulaTag(category),
        fileFormat: 'Excel (.xlsx)',
        isVisible: true,
      });
    }
    currentName = '';
    currentDesc = [];
    currentPrice = null;
    currentUrl = '';
  };

  for (const line of lines) {
    if (/^https?:\/\/\S+$/i.test(line) || /^lynk\.id\/\S+$/i.test(line)) {
      if (currentUrl) {
        flushBlock();
      }
      currentUrl = line;
      if (!currentName) {
        flushBlock();
      }
      continue;
    }

    const detectedPrice = parsePriceText(line);
    const isPurePriceLine =
      detectedPrice !== null &&
      line.replace(/(?:rp\.?|idr|\d|[.,k\s]|gratis|free)/gi, '').length <= 3;

    if (isPurePriceLine) {
      currentPrice = detectedPrice;
      if (currentName) {
        flushBlock();
      }
      continue;
    }

    if (!currentName) {
      currentName = line;
    } else if (currentDesc.length < 2) {
      currentDesc.push(line);
    } else {
      flushBlock();
      currentName = line;
    }
  }
  flushBlock();

  return items;
}

export async function pullProductsFromLynkUrl(
  rawUrl: string,
  defaultLynkUrl: string,
): Promise<LynkPullResult> {
  const targetUrl = sanitizeHttpUrl(rawUrl, defaultLynkUrl);

  try {
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      signal: AbortSignal.timeout(10000),
    });

    const html = await response.text();
    const looksLikeChallenge =
      response.status === 403 ||
      response.status === 429 ||
      /just a moment|cf-turnstile|captcha|verify you are human/i.test(html);

    if (!response.ok || looksLikeChallenge) {
      return {
        ok: false,
        blocked: true,
        status: response.status,
        source: 'remote',
        message:
          'Lynk.id membatasi penarikan otomatis dari server (HTTP ' +
          response.status +
          '). Salin daftar produk atau link produk dari halaman Lynk.id kamu lalu tempel di kolom Impor Cepat di bawah.',
        items: [],
      };
    }

    const items = parseLynkHtml(html, targetUrl);
    if (items.length === 0) {
      return {
        ok: false,
        blocked: false,
        status: response.status,
        source: 'remote',
        message:
          'Halaman berhasil dibuka tetapi belum ada daftar produk yang terbaca otomatis. Kamu bisa salin teks/link produk dari Lynk.id ke kolom Impor Cepat.',
        items: [],
      };
    }

    return {
      ok: true,
      status: response.status,
      source: 'remote',
      message: `Berhasil menarik ${items.length} produk dari ${targetUrl}.`,
      items,
    };
  } catch (error) {
    return {
      ok: false,
      blocked: false,
      source: 'remote',
      message: `Tidak dapat menjangkau Lynk.id saat ini (${error instanceof Error ? error.message : String(error)}). Gunakan kolom Impor Cepat untuk menempel daftar produk.`,
      items: [],
    };
  }
}
