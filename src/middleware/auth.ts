import type { NextFunction, Request, Response } from 'express';
import { count, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { platformUsers, schoolAdmins, schools } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  type TenantTokenPayload,
  verifySuperadminToken,
  verifyTenantToken,
} from '../server/security.ts';

const OWNER_SUPERADMIN_EMAILS = new Set(
  [
    'allif.gobimbel@gmail.com',
    ...(process.env.SUPERADMIN_EMAIL ? [process.env.SUPERADMIN_EMAIL] : []),
    ...(process.env.SUPERADMIN_EMAILS ? process.env.SUPERADMIN_EMAILS.split(',') : []),
  ]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export interface SuperadminRequest extends Request {
  superadmin?: {
    uid: string;
    email: string;
    displayName: string;
    role: string;
    hasPassword: boolean;
  };
}

export interface TenantAuthRequest extends Request {
  tenantAuth?: TenantTokenPayload;
}

async function upsertPlatformUser(uid: string, email: string, displayName: string) {
  const normalizedEmail = email.toLowerCase();

  // Check if user already exists
  const existing = await db
    .select()
    .from(platformUsers)
    .where(eq(platformUsers.uid, uid))
    .limit(1);

  if (existing.length > 0) {
    const nextRole = OWNER_SUPERADMIN_EMAILS.has(normalizedEmail)
      ? 'superadmin'
      : existing[0].role;

    const updated = await db
      .insert(platformUsers)
      .values({
        uid,
        email: normalizedEmail,
        displayName,
        role: nextRole,
      })
      .onConflictDoUpdate({
        target: platformUsers.uid,
        set: {
          email: normalizedEmail,
          displayName,
          role: nextRole,
        },
      })
      .returning();
    return updated[0];
  }

  // First-ever platform user or allowlisted owner gets superadmin
  const [{ value: existingSuperadminCount }] = await db
    .select({ value: count() })
    .from(platformUsers)
    .where(eq(platformUsers.role, 'superadmin'));

  const assignedRole =
    OWNER_SUPERADMIN_EMAILS.has(normalizedEmail) || Number(existingSuperadminCount) === 0
      ? 'superadmin'
      : 'viewer';

  const inserted = await db
    .insert(platformUsers)
    .values({
      uid,
      email: normalizedEmail,
      displayName,
      role: assignedRole,
    })
    .onConflictDoUpdate({
      target: platformUsers.uid,
      set: {
        email: normalizedEmail,
        displayName,
      },
    })
    .returning();

  return inserted[0];
}

export async function requireSuperadmin(
  req: SuperadminRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res
      .status(401)
      .json({ error: 'Sesi Superadmin tidak ditemukan. Silakan masuk terlebih dahulu.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  // 1. Check server-signed Superadmin email+password Bearer token
  const signedSuperadmin = verifySuperadminToken(token);
  if (signedSuperadmin) {
    try {
      if (
        signedSuperadmin.uid === 'env-superadmin' &&
        process.env.SUPERADMIN_PASSWORD &&
        process.env.SUPERADMIN_PASSWORD.trim().length > 0
      ) {
        req.superadmin = {
          uid: signedSuperadmin.uid,
          email: signedSuperadmin.email,
          displayName: signedSuperadmin.displayName,
          role: 'superadmin',
          hasPassword: true,
        };
        return next();
      }

      const rows = await db
        .select()
        .from(platformUsers)
        .where(eq(platformUsers.uid, signedSuperadmin.uid))
        .limit(1);

      if (rows.length === 0 || rows[0].role !== 'superadmin') {
        return res.status(403).json({
          error: 'Akun ini tidak memiliki hak akses Superadmin Sangkara Edu.',
        });
      }

      req.superadmin = {
        uid: rows[0].uid,
        email: rows[0].email,
        displayName: rows[0].displayName,
        role: rows[0].role,
        hasPassword: Boolean(rows[0].passwordHash),
      };
      return next();
    } catch (error) {
      console.error('Superadmin token verification failed:', error);
      return res.status(500).json({ error: 'Gagal memverifikasi sesi Superadmin.' });
    }
  }

  // 2. Fallback to Firebase Google ID token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || '';
    const displayName = decoded.name || email.split('@')[0] || 'Superadmin';

    const platformUser = await upsertPlatformUser(decoded.uid, email, displayName);
    if (platformUser.role !== 'superadmin') {
      return res.status(403).json({
        error: 'Akun Google ini tidak memiliki hak akses Superadmin Sangkara Edu.',
      });
    }

    req.superadmin = {
      uid: platformUser.uid,
      email: platformUser.email,
      displayName: platformUser.displayName,
      role: platformUser.role,
      hasPassword: Boolean(platformUser.passwordHash),
    };
    return next();
  } catch (error) {
    console.error('Superadmin auth verification failed:', error);
    return res
      .status(401)
      .json({ error: 'Sesi Superadmin tidak valid atau telah kedaluwarsa. Silakan masuk ulang.' });
  }
}

export async function requireTenantAuth(
  req: TenantAuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Autentikasi Admin Sekolah diperlukan.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyTenantToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Sesi login sekolah tidak valid atau sudah berakhir.' });
  }

  try {
    const schoolRows = await db
      .select()
      .from(schools)
      .where(eq(schools.id, payload.schoolId))
      .limit(1);

    if (schoolRows.length === 0) {
      return res.status(404).json({ error: 'Tenant sekolah tidak ditemukan.' });
    }

    const school = schoolRows[0];
    if (payload.mode === 'school_admin') {
      if (school.status === 'Suspended') {
        return res.status(403).json({
          error: 'Akses sekolah sedang ditangguhkan (Suspended). Hubungi Superadmin Sangkara Edu.',
        });
      }
      if (payload.adminId) {
        const adminRows = await db
          .select()
          .from(schoolAdmins)
          .where(eq(schoolAdmins.id, payload.adminId))
          .limit(1);
        if (adminRows.length === 0 || !adminRows[0].isActive) {
          return res.status(403).json({ error: 'Akun Admin Sekolah ini telah dinonaktifkan.' });
        }
      }
    }

    req.tenantAuth = payload;
    return next();
  } catch (error) {
    console.error('Tenant auth check failed:', error);
    return res.status(500).json({ error: 'Gagal memverifikasi sesi sekolah.' });
  }
}
