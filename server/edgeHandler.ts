import { createDefaultDatabase } from './defaults.js';
import {
  createEdgeAdminToken,
  sha256Hex,
  verifyEdgeAdminToken,
  verifyEdgePin,
} from './edgeCrypto.js';
import {
  buildInteractiveDemoEmbedUrl,
  fetchGoogleSheetTabs,
  inspectGoogleSheetDemo,
  parsePastedLynkContent,
  pullProductsFromLynkUrl,
} from './lynkParser.js';
import { fetchDaysheetLynkCatalog } from './lynkApi.js';
import { SupabaseRestRepository } from './supabaseRepo.js';
import type { PainPoint, ProductDraft, PublicSitePayload, SiteSettings } from '../src/types/site.js';

export interface EdgeEnv {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_REST_URL?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_SERVICE_KEY?: string;
  OWNER_NAME?: string;
  OWNER_PIN?: string;
  ADMIN_TOKEN_SECRET?: string;
  ADMIN_TOKEN_TTL_HOURS?: string;
  ALLOWED_ORIGINS?: string;
  LYNK_API_KEY?: string;
}

function buildCorsHeaders(request: Request, env: EdgeEnv): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  const allowedList = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const allowOrigin =
    allowedList.length === 0 ? origin || '*' : allowedList.includes(origin) ? origin : allowedList[0];

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders,
      ...(extraHeaders ?? {}),
    },
  });
}

function parseOptionalPrice(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 0) return Math.round(num);
  return null;
}

function resolveRestUrl(env: EdgeEnv): string {
  const rest = (env.SUPABASE_REST_URL || '').trim().replace(/\/+$/, '');
  if (rest) return rest;
  const base = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  return base ? `${base}/rest/v1` : '';
}

function resolveSecretKey(env: EdgeEnv): string {
  return (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY || '').trim();
}

function createRepo(env: EdgeEnv): SupabaseRestRepository | null {
  const restUrl = resolveRestUrl(env);
  const secretKey = resolveSecretKey(env);
  if (!restUrl || !secretKey) return null;

  const ownerName = (env.OWNER_NAME || 'Admin').trim();
  const ownerPin = (env.OWNER_PIN || '').trim();
  return new SupabaseRestRepository(restUrl, secretKey, () =>
    createDefaultDatabase(ownerName, ownerPin),
  );
}

async function authenticateAdmin(
  request: Request,
  env: EdgeEnv,
  repo: SupabaseRestRepository,
): Promise<{ ok: true; currentPin: string } | { ok: false; response: Response }> {
  const cors = buildCorsHeaders(request, env);
  const tokenSecret = (env.ADMIN_TOKEN_SECRET || '').trim();
  if (!tokenSecret) {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'ADMIN_TOKEN_SECRET belum diatur di Cloudflare Environment Variables.' },
        500,
        cors,
      ),
    };
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = request.headers.get('x-admin-token') || '';
  const token = bearer || headerToken;
  const currentPin = await repo.getPin();
  const ttlHours = Number(env.ADMIN_TOKEN_TTL_HOURS || 168);

  if (!currentPin || !token || !(await verifyEdgeAdminToken(token, tokenSecret, currentPin, ttlHours))) {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'Sesi admin belum aktif atau sudah kedaluwarsa. Silakan masukkan PIN lagi.' },
        401,
        cors,
      ),
    };
  }

  return { ok: true, currentPin };
}

async function readJsonBody<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    return {} as T;
  }
}

let publicSiteCache: { key: string; expiresAt: number; payload: PublicSitePayload } | null = null;
const PUBLIC_SITE_CACHE_TTL_MS = 15_000;

export async function handleEdgeApiRequest(request: Request, env: EdgeEnv): Promise<Response> {
  const cors = buildCorsHeaders(request, env);
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  // Public Daysheet.id live catalog via Lynk.id Open API (independent of Supabase)
  if (pathname === '/api/daysheet/products' && request.method === 'GET') {
    const payload = await fetchDaysheetLynkCatalog(env.LYNK_API_KEY || '');
    return jsonResponse(
      payload,
      200,
      cors,
      payload.ok
        ? { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' }
        : undefined,
    );
  }

  const repo = createRepo(env);

  if (!repo) {
    return jsonResponse(
      {
        ok: false,
        driver: 'supabase',
        supabaseConfigured: false,
        envStatus: {
          hasSupabaseUrl: Boolean(resolveRestUrl(env)),
          hasSupabaseSecretKey: Boolean(resolveSecretKey(env)),
          hasOwnerPin: Boolean((env.OWNER_PIN || '').trim()),
          hasAdminTokenSecret: Boolean((env.ADMIN_TOKEN_SECRET || '').trim()),
          hasLynkApiKey: Boolean((env.LYNK_API_KEY || '').trim()),
        },
        error: 'Kredensial SUPABASE_REST_URL / SUPABASE_SECRET_KEY belum diatur di Cloudflare.',
      },
      500,
      cors,
    );
  }

  try {
    // 1. Health check
    if (pathname === '/api/health' && request.method === 'GET') {
      const check = await repo.checkSchemaReady();
      return jsonResponse(
        {
          ok: check.ready,
          driver: 'supabase',
          supabaseConfigured: true,
          schemaReady: check.ready,
          hasLynkApiKey: Boolean((env.LYNK_API_KEY || '').trim()),
          storage: check.ready
            ? 'Supabase Cloud (Cloudflare Edge)'
            : 'Supabase menunggu skema SQL',
          message: check.message,
        },
        200,
        cors,
      );
    }

    // 2. Public site payload (no demoUrl) with short warm-isolate Edge cache
    if (pathname === '/api/site' && request.method === 'GET') {
      const cacheKey = resolveRestUrl(env);
      if (
        publicSiteCache &&
        publicSiteCache.key === cacheKey &&
        publicSiteCache.expiresAt > Date.now()
      ) {
        return jsonResponse(publicSiteCache.payload, 200, cors, {
          'Cache-Control': 'public, max-age=15, stale-while-revalidate=60',
        });
      }
      const payload = await repo.getPublicPayload();
      publicSiteCache = {
        key: cacheKey,
        expiresAt: Date.now() + PUBLIC_SITE_CACHE_TTL_MS,
        payload,
      };
      return jsonResponse(payload, 200, cors, {
        'Cache-Control': 'public, max-age=15, stale-while-revalidate=60',
      });
    }

    // 2b. Public unique-IP analytics tracking
    if (pathname === '/api/analytics/track' && request.method === 'POST') {
      const body = await readJsonBody<{ eventType?: unknown; productId?: unknown }>(request);
      const eventType = body.eventType;
      const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
      if (
        eventType !== 'web_view' &&
        eventType !== 'product_view' &&
        eventType !== 'product_click'
      ) {
        return jsonResponse({ ok: false }, 400, cors);
      }
      const cfIp = request.headers.get('cf-connecting-ip') || '';
      const fwdIp = (request.headers.get('x-forwarded-for') || '').split(',')[0]?.trim() || '';
      const realIp = request.headers.get('x-real-ip') || '';
      const rawIp = cfIp || fwdIp || realIp || request.headers.get('user-agent') || 'anonymous';
      const ipHash = await sha256Hex(rawIp);
      await repo.trackAnalytics(eventType, productId, ipHash);
      return jsonResponse({ ok: true }, 200, cors);
    }

    // 2c. Public feedback status & strict 1-IP-1-feedback submission
    if (pathname === '/api/feedback/status' && request.method === 'GET') {
      const cfIp = request.headers.get('cf-connecting-ip') || '';
      const fwdIp = (request.headers.get('x-forwarded-for') || '').split(',')[0]?.trim() || '';
      const realIp = request.headers.get('x-real-ip') || '';
      const rawIp = cfIp || fwdIp || realIp || request.headers.get('user-agent') || 'anonymous';
      const ipHash = await sha256Hex(rawIp);
      const alreadySubmitted = await repo.hasFeedbackFromIp(ipHash);
      return jsonResponse({ alreadySubmitted }, 200, cors);
    }

    if (pathname === '/api/feedback' && request.method === 'POST') {
      const body = await readJsonBody<{
        senderName?: unknown;
        message?: unknown;
        website?: unknown;
      }>(request);
      if (typeof body.website === 'string' && body.website.trim() !== '') {
        return jsonResponse({ ok: false, error: 'Permintaan tidak valid.' }, 400, cors);
      }
      const senderName = typeof body.senderName === 'string' ? body.senderName.trim() : 'Pengunjung';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (message.length < 5) {
        return jsonResponse({ ok: false, error: 'Masukan minimal 5 karakter.' }, 400, cors);
      }
      if (message.length > 600) {
        return jsonResponse({ ok: false, error: 'Masukan maksimal 600 karakter.' }, 400, cors);
      }
      const cfIp = request.headers.get('cf-connecting-ip') || '';
      const fwdIp = (request.headers.get('x-forwarded-for') || '').split(',')[0]?.trim() || '';
      const realIp = request.headers.get('x-real-ip') || '';
      const rawIp = cfIp || fwdIp || realIp || request.headers.get('user-agent') || 'anonymous';
      const ipHash = await sha256Hex(rawIp);
      const result = await repo.submitFeedback({
        senderName: senderName.slice(0, 60) || 'Pengunjung',
        message: message.slice(0, 600),
        ipHash,
      });
      return jsonResponse(result, result.ok ? 201 : result.alreadySubmitted ? 409 : 400, cors);
    }

    // 3. Protected demo sheet tabs discovery
    const sheetsMatch = pathname.match(/^\/api\/demo\/([^/]+)\/sheets$/);
    if (sheetsMatch && request.method === 'GET') {
      const id = decodeURIComponent(sheetsMatch[1]);
      const rawDemoUrl = await repo.getProductDemoUrl(id);
      if (!rawDemoUrl) return jsonResponse({ sheets: [] }, 200, cors);
      const sheets = await fetchGoogleSheetTabs(rawDemoUrl);
      return jsonResponse({ sheets }, 200, cors, { 'X-Robots-Tag': 'noindex, nofollow' });
    }

    // 3b. Fast unified demo metadata + real access inspection + embed URL endpoint
    const infoMatch = pathname.match(/^\/api\/demo\/([^/]+)\/info$/);
    if (infoMatch && request.method === 'GET') {
      const id = decodeURIComponent(infoMatch[1]);
      const rawDemoUrl = await repo.getProductDemoUrl(id);
      if (!rawDemoUrl) {
        return jsonResponse({ ok: false, error: 'Demo tidak tersedia untuk produk ini.' }, 404, cors);
      }
      const gid = url.searchParams.get('gid') || undefined;
      const inspected = await inspectGoogleSheetDemo(rawDemoUrl, gid);
      if (!inspected.embedUrl) {
        return jsonResponse({ ok: false, error: 'Tautan demo tidak valid.' }, 400, cors);
      }
      return jsonResponse(inspected, 200, cors, {
        'X-Robots-Tag': 'noindex, nofollow',
      });
    }

    // 4. Protected demo embed redirect
    const demoMatch = pathname.match(/^\/api\/demo\/([^/]+)$/);
    if (demoMatch && request.method === 'GET') {
      const id = decodeURIComponent(demoMatch[1]);
      const rawDemoUrl = await repo.getProductDemoUrl(id);
      if (!rawDemoUrl) {
        return new Response('Demo tidak tersedia untuk produk ini.', { status: 404, headers: cors });
      }
      const gid = url.searchParams.get('gid') || undefined;
      const embedUrl = buildInteractiveDemoEmbedUrl(rawDemoUrl, gid);
      if (!embedUrl) {
        return new Response('Tautan demo tidak valid.', { status: 400, headers: cors });
      }
      return new Response(null, {
        status: 302,
        headers: {
          Location: embedUrl,
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
          ...cors,
        },
      });
    }

    // 5. Verify PIN login
    if (pathname === '/api/admin/verify' && request.method === 'POST') {
      const tokenSecret = (env.ADMIN_TOKEN_SECRET || '').trim();
      if (!tokenSecret) {
        return jsonResponse(
          { ok: false, message: 'ADMIN_TOKEN_SECRET belum diatur di Cloudflare Environment Variables.' },
          500,
          cors,
        );
      }
      const body = await readJsonBody<{ pin?: unknown }>(request);
      const pin = typeof body.pin === 'string' ? body.pin : '';
      const envPin = (env.OWNER_PIN || '').trim();
      const result = await repo.verifyPin(pin, envPin);
      if (!result.ok) {
        return jsonResponse({ ok: false, message: 'PIN pemilik belum cocok' }, 401, cors);
      }
      const storedSecret = await repo.getPin();
      const effectiveSecret = storedSecret || envPin;
      if (!(await verifyEdgePin(pin, effectiveSecret)) && !storedSecret) {
        return jsonResponse({ ok: false, message: 'Konfigurasi PIN belum diatur' }, 401, cors);
      }
      const token = await createEdgeAdminToken(tokenSecret, effectiveSecret);
      return jsonResponse({ ...result, token }, 200, cors);
    }

    // --- All routes below require valid Admin HMAC token ---
    const auth = await authenticateAdmin(request, env, repo);
    if (!auth.ok) return auth.response;

    if (request.method !== 'GET') {
      publicSiteCache = null;
    }

    // 6. Full admin payload (with demoUrl)
    if (pathname === '/api/admin/site' && request.method === 'GET') {
      const payload = await repo.getAdminPayload();
      return jsonResponse(payload, 200, cors);
    }

    // 6b. Admin analytics summary (unique IP web views, template views & clicks)
    if (pathname === '/api/admin/analytics' && request.method === 'GET') {
      const summary = await repo.getAnalyticsSummary();
      return jsonResponse(summary, 200, cors);
    }

    // 6c. Admin feedback list & deletion
    if (pathname === '/api/admin/feedback' && request.method === 'GET') {
      const items = await repo.listFeedback();
      return jsonResponse({ items }, 200, cors);
    }

    const fbDeleteMatch = pathname.match(/^\/api\/admin\/feedback\/([^/]+)$/);
    if (fbDeleteMatch && request.method === 'DELETE') {
      const ok = await repo.deleteFeedback(decodeURIComponent(fbDeleteMatch[1]));
      if (!ok) return jsonResponse({ error: 'Masukan tidak ditemukan' }, 404, cors);
      return jsonResponse({ ok: true }, 200, cors);
    }

    // 6d. Admin inspect a pasted demo URL's live access & tabs
    if (pathname === '/api/demo/inspect' && request.method === 'POST') {
      const body = await readJsonBody<{ demoUrl?: unknown }>(request);
      const demoUrl = typeof body.demoUrl === 'string' ? body.demoUrl.trim() : '';
      if (!demoUrl) {
        return jsonResponse({ ok: false, error: 'Tautan demo kosong.' }, 400, cors);
      }
      const inspected = await inspectGoogleSheetDemo(demoUrl);
      return jsonResponse(inspected, 200, cors);
    }

    // 7. Update owner / PIN
    if (pathname === '/api/admin/config' && request.method === 'PUT') {
      const body = await readJsonBody<{ ownerName?: string; newPin?: string }>(request);
      const updated = await repo.updateAdminConfig(body);
      const latestPin = await repo.getPin();
      const tokenSecret = (env.ADMIN_TOKEN_SECRET || '').trim();
      const token = await createEdgeAdminToken(tokenSecret, latestPin);
      return jsonResponse({ ...updated, token }, 200, cors);
    }

    // 8. Update settings
    if (pathname === '/api/settings' && request.method === 'PUT') {
      const body = await readJsonBody<Partial<SiteSettings>>(request);
      const updated = await repo.updateSettings(body);
      return jsonResponse(updated, 200, cors);
    }

    // 9. Update pain points
    if (pathname === '/api/pain-points' && request.method === 'PUT') {
      const body = await readJsonBody<{ painPoints?: PainPoint[] }>(request);
      const updated = await repo.updatePainPoints(Array.isArray(body.painPoints) ? body.painPoints : []);
      return jsonResponse({ painPoints: updated }, 200, cors);
    }

    // 10. Upload media fallback on Edge (no local filesystem -> return inline dataUrls for images)
    if (pathname === '/api/uploads' && request.method === 'POST') {
      const body = await readJsonBody<{ files?: Array<{ filename?: string; dataUrl?: string }> }>(request);
      const files = Array.isArray(body.files) ? body.files : [];
      const urls = files
        .map((f) => (typeof f.dataUrl === 'string' ? f.dataUrl : ''))
        .filter((u) => /^data:(image|video)\//i.test(u));
      if (urls.length === 0) {
        return jsonResponse(
          { error: 'Tidak ada file media valid. Untuk video besar di mode Worker, gunakan URL video eksternal.' },
          400,
          cors,
        );
      }
      return jsonResponse({ urls }, 201, cors);
    }

    // 11. Pull / parse Lynk.id products
    if (pathname === '/api/lynk/pull' && request.method === 'POST') {
      const site = await repo.getPublicPayload();
      const defaultUrl = site.settings.lynkUrl || 'https://lynk.id';
      const body = await readJsonBody<{ mode?: string; url?: string; rawText?: string }>(request);
      const mode = body.mode === 'paste' ? 'paste' : 'remote';

      if (mode === 'paste') {
        const items = parsePastedLynkContent(body.rawText || '', defaultUrl);
        return jsonResponse(
          {
            ok: items.length > 0,
            source: 'paste',
            message:
              items.length > 0
                ? `Berhasil membaca ${items.length} produk dari teks yang ditempel.`
                : 'Tidak menemukan daftar produk dari teks tersebut.',
            items,
          },
          200,
          cors,
        );
      }

      const targetUrl = typeof body.url === 'string' && body.url.trim() ? body.url.trim() : defaultUrl;
      const pulled = await pullProductsFromLynkUrl(targetUrl, defaultUrl);
      return jsonResponse(pulled, 200, cors);
    }

    // 12. Create product
    if (pathname === '/api/products' && request.method === 'POST') {
      const body = await readJsonBody<Record<string, unknown>>(request);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const lynkUrl = typeof body.lynkUrl === 'string' ? body.lynkUrl.trim() : '';
      if (!name || !lynkUrl) {
        return jsonResponse({ error: 'Nama produk dan tautan Lynk.id wajib diisi.' }, 400, cors);
      }
      const created = await repo.createProduct({
        name,
        description: typeof body.description === 'string' ? body.description : '',
        price: parseOptionalPrice(body.price),
        lynkUrl,
        checkoutUrl: typeof body.checkoutUrl === 'string' ? body.checkoutUrl : '',
        demoUrl: typeof body.demoUrl === 'string' ? body.demoUrl : '',
        category: typeof body.category === 'string' ? body.category : 'Umum',
        badge: typeof body.badge === 'string' ? body.badge : '',
        fileFormat: typeof body.fileFormat === 'string' ? body.fileFormat : 'Excel (.xlsx)',
        thumbnailUrl: typeof body.thumbnailUrl === 'string' ? body.thumbnailUrl : '',
        galleryUrls: Array.isArray(body.galleryUrls) ? (body.galleryUrls as string[]) : [],
        isVisible: typeof body.isVisible === 'boolean' ? body.isVisible : true,
      });
      return jsonResponse(created, 201, cors);
    }

    // 13. Bulk create products
    if (pathname === '/api/products/bulk' && request.method === 'POST') {
      const body = await readJsonBody<{ items?: ProductDraft[]; skipDuplicates?: boolean }>(request);
      const result = await repo.bulkCreateProducts(Array.isArray(body.items) ? body.items : [], {
        skipDuplicates: body.skipDuplicates !== false,
      });
      return jsonResponse(result, 201, cors);
    }

    // 14. Reorder products
    if (pathname === '/api/products/reorder' && request.method === 'PUT') {
      const body = await readJsonBody<{ orderedIds?: string[] }>(request);
      const products = await repo.reorderProducts(Array.isArray(body.orderedIds) ? body.orderedIds : []);
      return jsonResponse({ products }, 200, cors);
    }

    // 15. Update or Delete single product
    const productMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
    if (productMatch) {
      const id = decodeURIComponent(productMatch[1]);
      if (request.method === 'PUT') {
        const body = await readJsonBody<Record<string, unknown>>(request);
        const patch: Record<string, unknown> = { ...body };
        if ('price' in body) patch.price = parseOptionalPrice(body.price);
        const updated = await repo.updateProduct(id, patch);
        if (!updated) return jsonResponse({ error: 'Produk tidak ditemukan' }, 404, cors);
        return jsonResponse(updated, 200, cors);
      }
      if (request.method === 'DELETE') {
        const deleted = await repo.deleteProduct(id);
        if (!deleted) return jsonResponse({ error: 'Produk tidak ditemukan' }, 404, cors);
        return jsonResponse({ ok: true }, 200, cors);
      }
    }

    // 16. Export / Import / Reset database
    if (pathname === '/api/db/export' && request.method === 'GET') {
      const data = await repo.exportDatabase();
      return jsonResponse(data, 200, cors);
    }

    if (pathname === '/api/db/import' && request.method === 'POST') {
      const body = await readJsonBody<Partial<PublicSitePayload>>(request);
      const data = await repo.importDatabase(body);
      return jsonResponse(data, 200, cors);
    }

    if (pathname === '/api/db/reset' && request.method === 'POST') {
      const data = await repo.resetToDefault();
      return jsonResponse(data, 200, cors);
    }

    if (pathname === '/api/db/schema' && request.method === 'GET') {
      return jsonResponse(
        {
          sql: '-- Buka file database/schema.sql di repository GitHub untuk menyalin skema SQL Supabase lengkap.',
        },
        200,
        cors,
      );
    }

    return jsonResponse({ error: `Endpoint tidak ditemukan: ${pathname}` }, 404, cors);
  } catch (error) {
    return jsonResponse(
      { error: 'Terjadi kesalahan server Edge', detail: error instanceof Error ? error.message : String(error) },
      500,
      cors,
    );
  }
}
