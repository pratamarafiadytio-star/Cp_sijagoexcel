import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Loads variables from .env in project root without overriding existing process.env values.
 */
export function loadEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;

  try {
    const content = fs.readFileSync(envPath, 'utf-8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // ignore malformed .env
  }
}

loadEnvFile();

// Ephemeral fallback ensures no static hardcoded secret ever ships in source code
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function parseAllowedOrigins(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const rawRestUrl = (process.env.SUPABASE_REST_URL || '').trim().replace(/\/+$/, '');

export const env = {
  nodeEnv: (process.env.NODE_ENV || 'development').trim(),
  port: Number(process.env.PORT || 3001),
  ownerName: (process.env.OWNER_NAME || 'Admin').trim(),
  ownerPin: (process.env.OWNER_PIN || '').trim(),
  adminTokenSecret: (process.env.ADMIN_TOKEN_SECRET || '').trim() || EPHEMERAL_FALLBACK_SECRET,
  adminTokenTtlHours: Math.max(1, Number(process.env.ADMIN_TOKEN_TTL_HOURS || 168)),
  allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
  dbDriver: ((process.env.DB_DRIVER || 'json').trim().toLowerCase() === 'supabase'
    ? 'supabase'
    : 'json') as 'supabase' | 'json',
  supabaseUrl: rawSupabaseUrl,
  supabaseRestUrl: rawRestUrl || (rawSupabaseUrl ? `${rawSupabaseUrl}/rest/v1` : ''),
  supabasePublishableKey: (process.env.SUPABASE_PUBLISHABLE_KEY || '').trim(),
  supabaseSecretKey: (process.env.SUPABASE_SECRET_KEY || '').trim(),
  lynkApiKey: (process.env.LYNK_API_KEY || '').trim(),
} as const;

/**
 * Reads LYNK_API_KEY from process.env or refreshes from local .env if added while server is running.
 */
export function getLynkApiKey(): string {
  const fromProcess = (process.env.LYNK_API_KEY || '').trim();
  if (fromProcess) return fromProcess;

  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return '';
  try {
    const content = fs.readFileSync(envPath, 'utf-8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      if (key !== 'LYNK_API_KEY') continue;
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (val) {
        process.env.LYNK_API_KEY = val;
        return val;
      }
    }
  } catch {
    // ignore read error
  }
  return '';
}

export function hashPinScrypt(plainPin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPin.trim(), salt, 32).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function hashPinSha256(plainPin: string): string {
  const digest = crypto.createHash('sha256').update(plainPin.trim()).digest('hex');
  return `sha256:${digest}`;
}

export function verifyStoredPin(candidatePin: string, storedValue: string): boolean {
  const cleanCandidate = candidatePin.trim();
  const cleanStored = storedValue.trim();
  if (!cleanCandidate || !cleanStored) return false;

  if (cleanStored.startsWith('scrypt:')) {
    const [, salt, hashHex] = cleanStored.split(':');
    if (!salt || !hashHex) return false;
    const derived = crypto.scryptSync(cleanCandidate, salt, 32);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  if (cleanStored.startsWith('sha256:')) {
    const hashHex = cleanStored.slice('sha256:'.length).trim();
    const derived = crypto.createHash('sha256').update(cleanCandidate).digest();
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  const candBuf = Buffer.from(cleanCandidate, 'utf-8');
  const storedBuf = Buffer.from(cleanStored, 'utf-8');
  if (candBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candBuf, storedBuf);
}
