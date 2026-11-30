const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(digest);
}

export async function hashPinSha256Async(plainPin: string): Promise<string> {
  const hex = await sha256Hex(plainPin.trim());
  return `sha256:${hex}`;
}

export async function verifyEdgePin(candidatePin: string, storedValue: string): Promise<boolean> {
  const cleanCandidate = candidatePin.trim();
  const cleanStored = storedValue.trim();
  if (!cleanCandidate || !cleanStored) return false;

  if (cleanStored.startsWith('sha256:')) {
    const hashHex = cleanStored.slice('sha256:'.length).trim().toLowerCase();
    const derivedHex = await sha256Hex(cleanCandidate);
    return constantTimeEqual(derivedHex, hashHex);
  }

  // Legacy plain text (for first-time setup before changing PIN)
  return constantTimeEqual(cleanCandidate, cleanStored);
}

async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return toHex(sig);
}

export async function createEdgeAdminToken(
  secretSalt: string,
  storedPinSecret: string,
): Promise<string> {
  const issuedAt = Date.now().toString();
  const sig = await hmacSha256Hex(`${secretSalt}:${storedPinSecret}`, issuedAt);
  return `${issuedAt}.${sig}`;
}

export async function verifyEdgeAdminToken(
  token: string,
  secretSalt: string,
  storedPinSecret: string,
  ttlHours = 168,
): Promise<boolean> {
  if (!storedPinSecret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [issuedAt, sig] = parts;
  if (!issuedAt || !sig) return false;

  const ageMs = Date.now() - Number(issuedAt);
  const maxAgeMs = Math.max(1, ttlHours) * 60 * 60 * 1000;
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > maxAgeMs) {
    return false;
  }

  const expected = await hmacSha256Hex(`${secretSalt}:${storedPinSecret}`, issuedAt);
  return constantTimeEqual(sig, expected);
}
