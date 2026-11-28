import crypto from 'crypto';

// Ephemeral in-memory fallback if TENANT_SESSION_SECRET is not configured in env
const SESSION_SECRET =
  process.env.TENANT_SESSION_SECRET && process.env.TENANT_SESSION_SECRET.length >= 16
    ? process.env.TENANT_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export interface TenantTokenPayload {
  mode: 'school_admin' | 'impersonation';
  role?: 'admin' | 'teacher' | 'student' | 'parent';
  schoolId: number;
  schoolSlug: string;
  adminId?: number;
  adminName: string;
  adminEmail: string;
  impersonatedBy?: string;
  exp: number;
}

export interface SuperadminTokenPayload {
  mode: 'superadmin';
  uid: string;
  email: string;
  displayName: string;
  role: string;
  exp: number;
}

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyConstantTimeString(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function generateInitialPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const pick = (len: number) => {
    const bytes = crypto.randomBytes(len);
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  };
  return `Sgk-${pick(4)}-${pick(4)}`;
}

export function signTenantToken(
  payload: Omit<TenantTokenPayload, 'exp'>,
  ttlSeconds = 60 * 60 * 12
): string {
  const fullPayload: TenantTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyTenantToken(token: string): TenantTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigA = Buffer.from(providedSig, 'utf8');
  const sigB = Buffer.from(expectedSig, 'utf8');
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TenantTokenPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (!decoded.schoolId || !decoded.schoolSlug || !decoded.mode) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function signSuperadminToken(
  payload: Omit<SuperadminTokenPayload, 'exp' | 'mode'>,
  ttlSeconds = 60 * 60 * 12
): string {
  const fullPayload: SuperadminTokenPayload = {
    ...payload,
    mode: 'superadmin',
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`sa:${encoded}`)
    .digest('base64url');
  return `sa.${encoded}.${sig}`;
}

export function verifySuperadminToken(token: string): SuperadminTokenPayload | null {
  if (!token.startsWith('sa.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`sa:${encoded}`)
    .digest('base64url');

  const sigA = Buffer.from(providedSig, 'utf8');
  const sigB = Buffer.from(expectedSig, 'utf8');
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SuperadminTokenPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (decoded.mode !== 'superadmin' || !decoded.uid || !decoded.email) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

export function isValidHexColor(raw: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(raw.trim());
}
