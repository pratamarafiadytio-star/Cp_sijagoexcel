import type { DemoAccessMode, DemoInspectResult } from '../src/types/site.js';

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
    // Keeps native Google Sheets cell/sheet protection rules & reliable gid navigation intact
    const gsheetMatch = url.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
    if (url.hostname.includes('docs.google.com') && gsheetMatch) {
      const sheetId = gsheetMatch[1];
      const gidMatch = `${url.search}${url.hash}`.match(/gid=(-?\d+)/);
      const gid = gidOverride?.trim() || gidMatch?.[1] || '';
      const gidQuery = gid ? `&gid=${encodeURIComponent(gid)}` : '';
      const gidHash = gid ? `#gid=${encodeURIComponent(gid)}` : '';
      return `https://docs.google.com/spreadsheets/d/${sheetId}/edit?rm=minimal&ui=2${gidQuery}${gidHash}`;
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
      ((res.status === 301 || res.status === 302 || res.status === 303) &&
        /accounts\.google\.com/i.test(location))
    ) {
      accessMode = 'restricted';
      accessLabel = 'Privat — belum dibuka akses link publik (Share: Anyone with link)';
    } else if (res.ok) {
      const snippet = (await res.text()).slice(0, 120_000);
      if (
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
