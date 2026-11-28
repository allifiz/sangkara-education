import crypto from 'crypto';
import { and, count, desc, eq, isNotNull, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  platformAuditLogs,
  platformUsers,
  schoolAdmins,
  schools,
  schoolWorkspaces,
} from './schema.ts';
import {
  generateInitialPassword,
  hashPassword,
  isValidHexColor,
  normalizeSlug,
  verifyConstantTimeString,
  verifyPassword,
} from '../server/security.ts';
import { buildPersonalizedSchoolWorkspace } from '../server/workspaceSeed.ts';
import type {
  PlanTier,
  PlatformAuditLogItem,
  SchoolAccountRole,
  SchoolLevel,
  SchoolStatus,
  SchoolTenantProfile,
} from '../types/saas.ts';
import type { Article, PpdbApplicant } from '../types/school.ts';

const SERVER_BASE_DOMAIN = process.env.BASE_DOMAIN || 'sangkarakarya.my.id';
let flagshipSeedPromise: Promise<void> | null = null;

function mapSchoolRow(
  school: typeof schools.$inferSelect,
  workspace?: { studentCount: number; teacherCount: number; articleCount: number },
  admins?: Array<typeof schoolAdmins.$inferSelect>
): SchoolTenantProfile {
  return {
    id: school.id,
    slug: school.slug,
    name: school.name,
    level: school.level as SchoolLevel,
    accreditation: school.accreditation,
    address: school.address,
    phone: school.phone,
    email: school.email,
    principalName: school.principalName,
    accentColor: school.accentColor,
    planTier: school.planTier as PlanTier,
    studentQuota: school.studentQuota,
    status: school.status as SchoolStatus,
    studentCount: workspace?.studentCount ?? 0,
    teacherCount: workspace?.teacherCount ?? 0,
    articleCount: workspace?.articleCount ?? 0,
    createdAt: school.createdAt.toISOString(),
    updatedAt: school.updatedAt.toISOString(),
    admins: admins?.map((a) => ({
      id: a.id,
      schoolId: a.schoolId,
      fullName: a.fullName,
      email: a.email,
      role: (['admin', 'teacher', 'student', 'parent'].includes(a.role)
        ? a.role
        : 'admin') as SchoolAccountRole,
      isActive: a.isActive,
      lastLoginAt: a.lastLoginAt ? a.lastLoginAt.toISOString() : null,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

function extractCounts(stateJson: Record<string, unknown>) {
  const students = Array.isArray(stateJson.students) ? stateJson.students.length : 0;
  const teachers = Array.isArray(stateJson.teachers) ? stateJson.teachers.length : 0;
  const articles = Array.isArray(stateJson.articles) ? stateJson.articles.length : 0;
  return { studentCount: students, teacherCount: teachers, articleCount: articles };
}

export async function ensureFlagshipSchoolSeeded(): Promise<void> {
  if (!flagshipSeedPromise) {
    flagshipSeedPromise = (async () => {
      try {
        const [{ value: schoolTotal }] = await db.select({ value: count() }).from(schools);
        if (Number(schoolTotal) > 0) return;

        const flagship = {
          slug: 'sma-cendekia',
          name: 'SMA Cendekia Nusantara',
          level: 'SMA',
          accreditation: 'A (Unggul)',
          address: 'Jl. Cendekia No. 18, Kebayoran Baru, Jakarta Selatan',
          phone: '(021) 720-4812',
          email: 'humas@sma-cendekia.sangkaraedu.id',
          principalName: 'Dr. Ratna Wulandari, M.Pd.',
          accentColor: '#1E3A8A',
          planTier: 'Enterprise',
          studentQuota: 2000,
          status: 'Aktif',
        };

        const insertedSchools = await db
          .insert(schools)
          .values(flagship)
          .onConflictDoNothing({ target: schools.slug })
          .returning();

        const created =
          insertedSchools[0] ??
          (await db.select().from(schools).where(eq(schools.slug, flagship.slug)).limit(1))[0];

        if (!created) return;

        const workspace = buildPersonalizedSchoolWorkspace({
          name: created.name,
          slug: created.slug,
          principalName: created.principalName,
          address: created.address,
          email: created.email,
        });
        const counts = extractCounts(workspace as unknown as Record<string, unknown>);

        await db
          .insert(schoolWorkspaces)
          .values({
            schoolId: created.id,
            stateJson: workspace,
            ...counts,
          })
          .onConflictDoNothing({ target: schoolWorkspaces.schoolId });

        // Seed flagship school admin record (Superadmin can click "Reset Sandi" or "Impersonasi Admin" anytime)
        const initialHash = hashPassword(generateInitialPassword());
        await db
          .insert(schoolAdmins)
          .values({
            schoolId: created.id,
            fullName: 'Budi Santoso, S.Kom.',
            email: 'admin@sma-cendekia.sangkaraedu.id',
            passwordHash: initialHash,
            isActive: true,
          })
          .onConflictDoNothing({ target: schoolAdmins.email });

        await db.insert(platformAuditLogs).values({
          actorEmail: 'system@sangkaraedu.id',
          action: 'Bootstrap Tenant Flagship',
          targetSchoolName: created.name,
          detail: 'Tenant perdana SMA Cendekia Nusantara berhasil diinisialisasi ke Cloud SQL.',
        });
      } catch (error) {
        flagshipSeedPromise = null;
        console.error('Flagship seed failed:', error);
        throw new Error('Gagal menyiapkan data awal platform.', { cause: error });
      }
    })();
  }
  return flagshipSeedPromise;
}

export async function listPublicSchools(): Promise<SchoolTenantProfile[]> {
  try {
    await ensureFlagshipSchoolSeeded();
    const allSchools = await db.select().from(schools).orderBy(desc(schools.createdAt));
    const allWorkspaces = await db
      .select({
        schoolId: schoolWorkspaces.schoolId,
        studentCount: schoolWorkspaces.studentCount,
        teacherCount: schoolWorkspaces.teacherCount,
        articleCount: schoolWorkspaces.articleCount,
      })
      .from(schoolWorkspaces);

    const wsMap = new Map(allWorkspaces.map((w) => [w.schoolId, w]));
    return allSchools
      .filter((s) => s.status !== 'Suspended')
      .map((s) => mapSchoolRow(s, wsMap.get(s.id)));
  } catch (error) {
    console.error('listPublicSchools failed:', error);
    throw new Error('Gagal memuat daftar sekolah aktif.', { cause: error });
  }
}

export async function getPublicSchoolBundleBySlug(slug: string) {
  try {
    await ensureFlagshipSchoolSeeded();
    const cleanSlug = normalizeSlug(slug);
    const rows = await db
      .select()
      .from(schools)
      .where(eq(schools.slug, cleanSlug))
      .limit(1);

    if (rows.length === 0) return null;
    const school = rows[0];
    if (school.status === 'Suspended') {
      return { suspended: true as const, school: mapSchoolRow(school) };
    }

    const wsRows = await db
      .select()
      .from(schoolWorkspaces)
      .where(eq(schoolWorkspaces.schoolId, school.id))
      .limit(1);

    const stateJson = (wsRows[0]?.stateJson ?? {}) as Record<string, unknown>;
    return {
      suspended: false as const,
      school: mapSchoolRow(school, wsRows[0]),
      workspace: stateJson,
    };
  } catch (error) {
    console.error('getPublicSchoolBundleBySlug failed:', error);
    throw new Error('Gagal memuat halaman portal sekolah.', { cause: error });
  }
}

export async function getSchoolSeoBySlug(slug: string) {
  try {
    await ensureFlagshipSchoolSeeded();
    const cleanSlug = normalizeSlug(slug);
    if (!cleanSlug) return null;
    const rows = await db
      .select({
        slug: schools.slug,
        name: schools.name,
        level: schools.level,
        accreditation: schools.accreditation,
        address: schools.address,
        phone: schools.phone,
        email: schools.email,
        accentColor: schools.accentColor,
        status: schools.status,
      })
      .from(schools)
      .where(eq(schools.slug, cleanSlug))
      .limit(1);

    if (rows.length === 0 || rows[0].status === 'Suspended') return null;
    return rows[0];
  } catch {
    return null;
  }
}

export async function mutatePublicSchoolWorkspace(
  slug: string,
  mutator: (state: Record<string, unknown>) => Record<string, unknown>
) {
  try {
    const cleanSlug = normalizeSlug(slug);
    const schoolRows = await db
      .select()
      .from(schools)
      .where(eq(schools.slug, cleanSlug))
      .limit(1);

    if (schoolRows.length === 0) return null;
    const school = schoolRows[0];
    if (school.status === 'Suspended') {
      throw new Error('Portal sekolah ini sedang ditangguhkan.');
    }

    const wsRows = await db
      .select()
      .from(schoolWorkspaces)
      .where(eq(schoolWorkspaces.schoolId, school.id))
      .limit(1);

    if (wsRows.length === 0) return null;
    const currentState = wsRows[0].stateJson as Record<string, unknown>;
    const nextState = mutator(currentState);
    const counts = extractCounts(nextState);

    await db
      .update(schoolWorkspaces)
      .set({
        stateJson: nextState,
        version: sql`${schoolWorkspaces.version} + 1`,
        ...counts,
        updatedAt: new Date(),
      })
      .where(eq(schoolWorkspaces.schoolId, school.id));

    return nextState;
  } catch (error) {
    console.error('mutatePublicSchoolWorkspace failed:', error);
    if (error instanceof Error && error.message.includes('ditangguhkan')) {
      throw error;
    }
    throw new Error('Gagal menyimpan interaksi publik ke database.', { cause: error });
  }
}

export async function addPublicComment(
  slug: string,
  articleId: string,
  author: string,
  roleLabel: string,
  content: string
) {
  return mutatePublicSchoolWorkspace(slug, (state) => {
    const articles = (Array.isArray(state.articles) ? state.articles : []) as Article[];
    const stamp = `25 Nov 2026 · ${new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const updatedArticles = articles.map((art) =>
      art.id === articleId
        ? {
            ...art,
            comments: [
              {
                id: `cmt-${Date.now()}`,
                author: author.trim(),
                roleLabel: roleLabel.trim() || 'Warga / Pembaca Publik',
                content: content.trim(),
                createdAt: stamp,
                likes: 0,
                replies: [],
              },
              ...art.comments,
            ],
          }
        : art
    );
    return { ...state, articles: updatedArticles };
  });
}

export async function addPublicPpdbApplicant(
  slug: string,
  payload: Omit<PpdbApplicant, 'id' | 'regNumber' | 'submittedAt' | 'status' | 'verifierNote'>
) {
  let createdRecord: PpdbApplicant | null = null;
  await mutatePublicSchoolWorkspace(slug, (state) => {
    const existing = (Array.isArray(state.ppdbApplicants)
      ? state.ppdbApplicants
      : []) as PpdbApplicant[];
    const seq = String(existing.length + 1).padStart(4, '0');
    createdRecord = {
      ...payload,
      id: `ppdb-${Date.now()}`,
      regNumber: `PPDB-2027-${seq}`,
      submittedAt: `25 Nov 2026 · ${new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      status: 'Menunggu Verifikasi',
      verifierNote: 'Pendaftaran diterima dari Portal Publik, menunggu verifikasi panitia.',
    };
    return {
      ...state,
      ppdbApplicants: [createdRecord, ...existing],
    };
  });
  return createdRecord;
}

export async function listSuperadminOverview(): Promise<{
  schools: SchoolTenantProfile[];
  auditLogs: PlatformAuditLogItem[];
}> {
  try {
    await ensureFlagshipSchoolSeeded();
    const [allSchools, allWorkspaces, allAdmins, logs] = await Promise.all([
      db.select().from(schools).orderBy(desc(schools.createdAt)),
      db
        .select({
          schoolId: schoolWorkspaces.schoolId,
          studentCount: schoolWorkspaces.studentCount,
          teacherCount: schoolWorkspaces.teacherCount,
          articleCount: schoolWorkspaces.articleCount,
        })
        .from(schoolWorkspaces),
      db.select().from(schoolAdmins).orderBy(desc(schoolAdmins.createdAt)),
      db.select().from(platformAuditLogs).orderBy(desc(platformAuditLogs.createdAt)).limit(40),
    ]);

    const wsMap = new Map(allWorkspaces.map((w) => [w.schoolId, w]));
    const adminMap = new Map<number, Array<typeof schoolAdmins.$inferSelect>>();
    for (const adm of allAdmins) {
      const arr = adminMap.get(adm.schoolId) ?? [];
      arr.push(adm);
      adminMap.set(adm.schoolId, arr);
    }

    return {
      schools: allSchools.map((s) => mapSchoolRow(s, wsMap.get(s.id), adminMap.get(s.id) ?? [])),
      auditLogs: logs.map((l) => ({
        id: l.id,
        actorEmail: l.actorEmail,
        action: l.action,
        targetSchoolName: l.targetSchoolName,
        detail: l.detail,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('listSuperadminOverview failed:', error);
    throw new Error('Gagal memuat data console Superadmin.', { cause: error });
  }
}

export interface CreateSchoolTenantInput {
  name: string;
  slug: string;
  level: SchoolLevel;
  accreditation: string;
  address: string;
  phone: string;
  email: string;
  principalName: string;
  accentColor: string;
  planTier: PlanTier;
  studentQuota: number;
  status: SchoolStatus;
  adminFullName: string;
  adminEmail: string;
}

export async function createSchoolTenant(input: CreateSchoolTenantInput, actorEmail: string) {
  const cleanSlug = normalizeSlug(input.slug || input.name);
  if (cleanSlug.length < 3) {
    throw new Error('Subdomain sekolah minimal terdiri dari 3 karakter huruf atau angka.');
  }
  const cleanAdminEmail = input.adminEmail.trim().toLowerCase();
  if (!cleanAdminEmail.includes('@')) {
    throw new Error('Format email Admin Sekolah tidak valid.');
  }
  const safeAccent = isValidHexColor(input.accentColor) ? input.accentColor.trim() : '#1E3A8A';

  try {
    const existingSlug = await db
      .select({ id: schools.id })
      .from(schools)
      .where(eq(schools.slug, cleanSlug))
      .limit(1);
    if (existingSlug.length > 0) {
      throw new Error(`Subdomain "${cleanSlug}" sudah digunakan oleh sekolah lain.`);
    }

    const existingEmail = await db
      .select({ id: schoolAdmins.id })
      .from(schoolAdmins)
      .where(eq(schoolAdmins.email, cleanAdminEmail))
      .limit(1);
    if (existingEmail.length > 0) {
      throw new Error(`Email Admin "${cleanAdminEmail}" sudah terdaftar di sistem.`);
    }

    const plainPassword = generateInitialPassword();
    const passwordHash = hashPassword(plainPassword);

    const [createdSchool] = await db
      .insert(schools)
      .values({
        slug: cleanSlug,
        name: input.name.trim(),
        level: input.level,
        accreditation: input.accreditation.trim() || 'A (Unggul)',
        address: input.address.trim(),
        phone: input.phone.trim() || '(021) 700-0000',
        email: input.email.trim().toLowerCase() || `humas@${cleanSlug}.${SERVER_BASE_DOMAIN}`,
        principalName: input.principalName.trim(),
        accentColor: safeAccent,
        planTier: input.planTier,
        studentQuota: Math.max(20, Math.min(10000, Number(input.studentQuota) || 500)),
        status: input.status,
      })
      .returning();

    const [createdAdmin] = await db
      .insert(schoolAdmins)
      .values({
        schoolId: createdSchool.id,
        fullName: input.adminFullName.trim(),
        email: cleanAdminEmail,
        passwordHash,
        isActive: true,
      })
      .returning();

    const seededWorkspace = buildPersonalizedSchoolWorkspace({
      name: createdSchool.name,
      slug: createdSchool.slug,
      principalName: createdSchool.principalName,
      address: createdSchool.address,
      email: createdSchool.email,
    });
    const counts = extractCounts(seededWorkspace as unknown as Record<string, unknown>);

    await db.insert(schoolWorkspaces).values({
      schoolId: createdSchool.id,
      stateJson: seededWorkspace,
      ...counts,
    });

    await db.insert(platformAuditLogs).values({
      actorEmail,
      action: 'Tambah Sekolah Baru',
      targetSchoolName: createdSchool.name,
      detail: `Subdomain ${createdSchool.slug}.${SERVER_BASE_DOMAIN} · Paket ${createdSchool.planTier} (kuota ${createdSchool.studentQuota} siswa) · Admin ${createdAdmin.email}.`,
    });

    return {
      school: mapSchoolRow(createdSchool, counts, [createdAdmin]),
      credential: {
        schoolName: createdSchool.name,
        schoolSlug: createdSchool.slug,
        adminName: createdAdmin.fullName,
        adminEmail: createdAdmin.email,
        plainPassword,
        isReset: false,
      },
    };
  } catch (error) {
    console.error('createSchoolTenant failed:', error);
    if (
      error instanceof Error &&
      (error.message.includes('sudah digunakan') ||
        error.message.includes('sudah terdaftar') ||
        error.message.includes('tidak valid') ||
        error.message.includes('minimal'))
    ) {
      throw error;
    }
    throw new Error('Gagal membuat sekolah baru di database.', { cause: error });
  }
}

export async function updateSchoolTenant(
  schoolId: number,
  updates: Partial<{
    name: string;
    slug: string;
    level: SchoolLevel;
    accreditation: string;
    address: string;
    phone: string;
    email: string;
    principalName: string;
    accentColor: string;
    planTier: PlanTier;
    studentQuota: number;
    status: SchoolStatus;
  }>,
  actorEmail: string
) {
  try {
    const existingRows = await db
      .select()
      .from(schools)
      .where(eq(schools.id, schoolId))
      .limit(1);
    if (existingRows.length === 0) {
      throw new Error('Sekolah tidak ditemukan.');
    }
    const current = existingRows[0];

    let nextSlug = current.slug;
    if (updates.slug && normalizeSlug(updates.slug) !== current.slug) {
      nextSlug = normalizeSlug(updates.slug);
      if (nextSlug.length < 3) {
        throw new Error('Subdomain minimal 3 karakter.');
      }
      const conflict = await db
        .select({ id: schools.id })
        .from(schools)
        .where(eq(schools.slug, nextSlug))
        .limit(1);
      if (conflict.length > 0 && conflict[0].id !== schoolId) {
        throw new Error(`Subdomain "${nextSlug}" sudah dipakai sekolah lain.`);
      }
    }

    const safeAccent =
      updates.accentColor && isValidHexColor(updates.accentColor)
        ? updates.accentColor.trim()
        : current.accentColor;

    const [updated] = await db
      .update(schools)
      .set({
        name: updates.name?.trim() || current.name,
        slug: nextSlug,
        level: updates.level || current.level,
        accreditation: updates.accreditation?.trim() || current.accreditation,
        address: updates.address?.trim() || current.address,
        phone: updates.phone?.trim() || current.phone,
        email: updates.email?.trim().toLowerCase() || current.email,
        principalName: updates.principalName?.trim() || current.principalName,
        accentColor: safeAccent,
        planTier: updates.planTier || current.planTier,
        studentQuota:
          updates.studentQuota !== undefined
            ? Math.max(20, Math.min(10000, Number(updates.studentQuota)))
            : current.studentQuota,
        status: updates.status || current.status,
        updatedAt: new Date(),
      })
      .where(eq(schools.id, schoolId))
      .returning();

    const actionLabel =
      updates.status && updates.status !== current.status
        ? `Ubah Status (${updates.status})`
        : 'Perbarui Profil & Paket Sekolah';

    await db.insert(platformAuditLogs).values({
      actorEmail,
      action: actionLabel,
      targetSchoolName: updated.name,
      detail: `Status: ${updated.status} · Paket: ${updated.planTier} (kuota ${updated.studentQuota} siswa) · Subdomain: ${updated.slug}.${SERVER_BASE_DOMAIN}`,
    });

    const [wsRows, adminRows] = await Promise.all([
      db.select().from(schoolWorkspaces).where(eq(schoolWorkspaces.schoolId, schoolId)).limit(1),
      db.select().from(schoolAdmins).where(eq(schoolAdmins.schoolId, schoolId)),
    ]);

    return mapSchoolRow(updated, wsRows[0], adminRows);
  } catch (error) {
    console.error('updateSchoolTenant failed:', error);
    if (
      error instanceof Error &&
      (error.message.includes('tidak ditemukan') ||
        error.message.includes('sudah dipakai') ||
        error.message.includes('minimal'))
    ) {
      throw error;
    }
    throw new Error('Gagal memperbarui data sekolah.', { cause: error });
  }
}

export async function deleteSchoolTenant(schoolId: number, actorEmail: string) {
  try {
    const rows = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    if (rows.length === 0) throw new Error('Sekolah tidak ditemukan.');
    const target = rows[0];

    await db.delete(schools).where(eq(schools.id, schoolId));

    await db.insert(platformAuditLogs).values({
      actorEmail,
      action: 'Hapus Tenant Sekolah',
      targetSchoolName: target.name,
      detail: `Seluruh ruang kerja dan akun admin subdomain ${target.slug}.${SERVER_BASE_DOMAIN} dihapus.`,
    });
    return { deletedId: schoolId };
  } catch (error) {
    console.error('deleteSchoolTenant failed:', error);
    throw new Error('Gagal menghapus tenant sekolah.', { cause: error });
  }
}

export async function resetSchoolAdminPassword(
  schoolId: number,
  adminId: number,
  actorEmail: string
) {
  try {
    const [schoolRows, adminRows] = await Promise.all([
      db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
      db
        .select()
        .from(schoolAdmins)
        .where(and(eq(schoolAdmins.id, adminId), eq(schoolAdmins.schoolId, schoolId)))
        .limit(1),
    ]);

    if (schoolRows.length === 0 || adminRows.length === 0) {
      throw new Error('Akun Admin Sekolah tidak ditemukan.');
    }

    const school = schoolRows[0];
    const admin = adminRows[0];
    const plainPassword = generateInitialPassword();
    const passwordHash = hashPassword(plainPassword);

    await db
      .update(schoolAdmins)
      .set({ passwordHash, isActive: true })
      .where(eq(schoolAdmins.id, admin.id));

    await db.insert(platformAuditLogs).values({
      actorEmail,
      action: 'Reset Sandi Admin Sekolah',
      targetSchoolName: school.name,
      detail: `Kata sandi baru diterbitkan untuk ${admin.fullName} (${admin.email}).`,
    });

    return {
      schoolName: school.name,
      schoolSlug: school.slug,
      adminName: admin.fullName,
      adminEmail: admin.email,
      plainPassword,
      isReset: true,
    };
  } catch (error) {
    console.error('resetSchoolAdminPassword failed:', error);
    throw new Error('Gagal mereset kata sandi admin sekolah.', { cause: error });
  }
}

export async function addSchoolAdminAccount(
  schoolId: number,
  fullName: string,
  email: string,
  actorEmail: string
) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail.includes('@')) {
    throw new Error('Format email Admin tidak valid.');
  }

  try {
    const schoolRows = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    if (schoolRows.length === 0) throw new Error('Sekolah tidak ditemukan.');
    const school = schoolRows[0];

    const existing = await db
      .select({ id: schoolAdmins.id })
      .from(schoolAdmins)
      .where(eq(schoolAdmins.email, cleanEmail))
      .limit(1);
    if (existing.length > 0) {
      throw new Error(`Email "${cleanEmail}" sudah digunakan.`);
    }

    const plainPassword = generateInitialPassword();
    const [createdAdmin] = await db
      .insert(schoolAdmins)
      .values({
        schoolId,
        fullName: fullName.trim(),
        email: cleanEmail,
        passwordHash: hashPassword(plainPassword),
        isActive: true,
      })
      .returning();

    await db.insert(platformAuditLogs).values({
      actorEmail,
      action: 'Tambah Akun Admin Sekolah',
      targetSchoolName: school.name,
      detail: `Kredensial baru diterbitkan untuk ${createdAdmin.fullName} (${createdAdmin.email}).`,
    });

    return {
      admin: {
        id: createdAdmin.id,
        schoolId: createdAdmin.schoolId,
        fullName: createdAdmin.fullName,
        email: createdAdmin.email,
        isActive: createdAdmin.isActive,
        lastLoginAt: null,
        createdAt: createdAdmin.createdAt.toISOString(),
      },
      credential: {
        schoolName: school.name,
        schoolSlug: school.slug,
        adminName: createdAdmin.fullName,
        adminEmail: createdAdmin.email,
        plainPassword,
        isReset: false,
      },
    };
  } catch (error) {
    console.error('addSchoolAdminAccount failed:', error);
    if (error instanceof Error && error.message.includes('sudah digunakan')) {
      throw error;
    }
    throw new Error('Gagal menambahkan kredensial admin baru.', { cause: error });
  }
}

export async function authenticateSchoolAdmin(email: string, plainPassword: string) {
  const cleanEmail = email.trim().toLowerCase();
  try {
    await ensureFlagshipSchoolSeeded();
    const rows = await db
      .select({
        admin: schoolAdmins,
        school: schools,
      })
      .from(schoolAdmins)
      .innerJoin(schools, eq(schoolAdmins.schoolId, schools.id))
      .where(eq(schoolAdmins.email, cleanEmail))
      .limit(1);

    if (rows.length === 0) {
      return { ok: false as const, status: 401, error: 'Email atau kata sandi Admin Sekolah tidak sesuai.' };
    }

    const { admin, school } = rows[0];
    if (!admin.isActive) {
      return { ok: false as const, status: 403, error: 'Akun Admin Sekolah ini sedang dinonaktifkan.' };
    }

    const valid = verifyPassword(plainPassword, admin.passwordHash);
    if (!valid) {
      return { ok: false as const, status: 401, error: 'Email atau kata sandi Admin Sekolah tidak sesuai.' };
    }

    if (school.status === 'Suspended') {
      return {
        ok: false as const,
        status: 403,
        error: `Akses untuk ${school.name} sedang ditangguhkan (Suspended). Hubungi Superadmin Sangkara Edu.`,
      };
    }

    await db
      .update(schoolAdmins)
      .set({ lastLoginAt: new Date() })
      .where(eq(schoolAdmins.id, admin.id));

    return { ok: true as const, admin, school };
  } catch (error) {
    console.error('authenticateSchoolAdmin failed:', error);
    throw new Error('Gagal memproses autentikasi Admin Sekolah.', { cause: error });
  }
}

export async function getSchoolForImpersonation(schoolId: number, actorEmail: string) {
  try {
    const schoolRows = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    if (schoolRows.length === 0) return null;
    const school = schoolRows[0];

    const adminRows = await db
      .select()
      .from(schoolAdmins)
      .where(eq(schoolAdmins.schoolId, schoolId))
      .limit(1);

    await db.insert(platformAuditLogs).values({
      actorEmail,
      action: 'Impersonasi Admin Sekolah',
      targetSchoolName: school.name,
      detail: `Superadmin memasuki ruang kerja internal ${school.name} (${school.slug}.${SERVER_BASE_DOMAIN}).`,
    });

    return {
      school,
      primaryAdmin: adminRows[0] ?? null,
    };
  } catch (error) {
    console.error('getSchoolForImpersonation failed:', error);
    throw new Error('Gagal membuka sesi impersonasi sekolah.', { cause: error });
  }
}

export async function changeSchoolAdminPassword(
  schoolId: number,
  adminId: number,
  currentPassword: string,
  newPassword: string
) {
  const trimmedNew = newPassword.trim();
  if (trimmedNew.length < 8 || !/[A-Za-z]/.test(trimmedNew) || !/\d/.test(trimmedNew)) {
    return {
      ok: false as const,
      status: 400,
      error: 'Kata sandi baru minimal 8 karakter dan wajib mengandung huruf serta angka.',
    };
  }
  if (trimmedNew === currentPassword) {
    return {
      ok: false as const,
      status: 400,
      error: 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
    };
  }

  try {
    const [schoolRows, adminRows] = await Promise.all([
      db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
      db
        .select()
        .from(schoolAdmins)
        .where(and(eq(schoolAdmins.id, adminId), eq(schoolAdmins.schoolId, schoolId)))
        .limit(1),
    ]);

    if (schoolRows.length === 0 || adminRows.length === 0) {
      return { ok: false as const, status: 404, error: 'Akun Admin Sekolah tidak ditemukan.' };
    }

    const admin = adminRows[0];
    const school = schoolRows[0];
    if (!verifyPassword(currentPassword, admin.passwordHash)) {
      return { ok: false as const, status: 401, error: 'Kata sandi saat ini tidak sesuai.' };
    }

    const nextHash = hashPassword(trimmedNew);
    await db
      .update(schoolAdmins)
      .set({ passwordHash: nextHash })
      .where(eq(schoolAdmins.id, admin.id));

    await db.insert(platformAuditLogs).values({
      actorEmail: admin.email,
      action: 'Ubah Kata Sandi Mandiri',
      targetSchoolName: school.name,
      detail: `Staf admin ${admin.fullName} memperbarui kata sandi akunnya sendiri.`,
    });

    return { ok: true as const };
  } catch (error) {
    console.error('changeSchoolAdminPassword failed:', error);
    throw new Error('Gagal memperbarui kata sandi Admin Sekolah.', { cause: error });
  }
}

export async function getTenantWorkspaceBySchoolId(schoolId: number) {
  try {
    const [schoolRows, wsRows] = await Promise.all([
      db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
      db.select().from(schoolWorkspaces).where(eq(schoolWorkspaces.schoolId, schoolId)).limit(1),
    ]);

    if (schoolRows.length === 0 || wsRows.length === 0) return null;
    return {
      school: mapSchoolRow(schoolRows[0], wsRows[0]),
      workspace: wsRows[0].stateJson as Record<string, unknown>,
      version: wsRows[0].version,
    };
  } catch (error) {
    console.error('getTenantWorkspaceBySchoolId failed:', error);
    throw new Error('Gagal memuat ruang kerja sekolah.', { cause: error });
  }
}

export async function saveTenantWorkspaceBySchoolId(
  schoolId: number,
  stateJson: Record<string, unknown>,
  expectedVersion?: number
) {
  try {
    const schoolRows = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    if (schoolRows.length === 0) {
      throw new Error('Tenant sekolah tidak ditemukan.');
    }
    const school = schoolRows[0];
    const counts = extractCounts(stateJson);

    if (counts.studentCount > school.studentQuota) {
      throw new Error(
        `Kuota siswa paket ${school.planTier} terlampaui (${counts.studentCount}/${school.studentQuota}). Hubungi Superadmin untuk upgrade paket.`
      );
    }

    const whereClause =
      typeof expectedVersion === 'number' && Number.isInteger(expectedVersion) && expectedVersion > 0
        ? and(eq(schoolWorkspaces.schoolId, schoolId), eq(schoolWorkspaces.version, expectedVersion))
        : eq(schoolWorkspaces.schoolId, schoolId);

    const updated = await db
      .update(schoolWorkspaces)
      .set({
        stateJson,
        version: sql`${schoolWorkspaces.version} + 1`,
        ...counts,
        updatedAt: new Date(),
      })
      .where(whereClause)
      .returning({ version: schoolWorkspaces.version });

    if (updated.length === 0) {
      const latestRows = await db
        .select()
        .from(schoolWorkspaces)
        .where(eq(schoolWorkspaces.schoolId, schoolId))
        .limit(1);
      return {
        conflict: true as const,
        latestVersion: latestRows[0]?.version ?? 1,
        latestWorkspace: (latestRows[0]?.stateJson ?? {}) as Record<string, unknown>,
      };
    }

    return {
      conflict: false as const,
      version: updated[0].version,
      counts,
    };
  } catch (error) {
    console.error('saveTenantWorkspaceBySchoolId failed:', error);
    if (error instanceof Error && error.message.includes('Kuota siswa')) {
      throw error;
    }
    throw new Error('Gagal menyimpan perubahan ruang kerja sekolah.', { cause: error });
  }
}

export async function resetTenantWorkspaceToDemo(schoolId: number) {
  try {
    const schoolRows = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
    if (schoolRows.length === 0) return null;
    const school = schoolRows[0];

    const seededWorkspace = buildPersonalizedSchoolWorkspace({
      name: school.name,
      slug: school.slug,
      principalName: school.principalName,
      address: school.address,
      email: school.email,
    });
    const counts = extractCounts(seededWorkspace as unknown as Record<string, unknown>);

    const updated = await db
      .update(schoolWorkspaces)
      .set({
        stateJson: seededWorkspace,
        version: sql`${schoolWorkspaces.version} + 1`,
        ...counts,
        updatedAt: new Date(),
      })
      .where(eq(schoolWorkspaces.schoolId, schoolId))
      .returning({ version: schoolWorkspaces.version });

    return {
      workspace: seededWorkspace,
      version: updated[0]?.version ?? 1,
    };
  } catch (error) {
    console.error('resetTenantWorkspaceToDemo failed:', error);
    throw new Error('Gagal mereset data demo sekolah.', { cause: error });
  }
}

// --- SUPERADMIN EMAIL & PASSWORD AUTHENTICATION ---

function getAllowedEnvSuperadminEmails(): string[] {
  return [
    ...(process.env.SUPERADMIN_EMAIL ? [process.env.SUPERADMIN_EMAIL] : []),
    ...(process.env.SUPERADMIN_EMAILS ? process.env.SUPERADMIN_EMAILS.split(',') : []),
    'allif.gobimbel@gmail.com',
  ]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function getSuperadminPasswordStatus() {
  try {
    const envPasswordConfigured = Boolean(
      process.env.SUPERADMIN_PASSWORD && process.env.SUPERADMIN_PASSWORD.trim().length > 0
    );

    const [withPasswordRows, anySuperadminRows] = await Promise.all([
      db
        .select({ id: platformUsers.id })
        .from(platformUsers)
        .where(and(eq(platformUsers.role, 'superadmin'), isNotNull(platformUsers.passwordHash)))
        .limit(1),
      db
        .select({ email: platformUsers.email })
        .from(platformUsers)
        .where(eq(platformUsers.role, 'superadmin'))
        .limit(1),
    ]);

    const suggestedEmail =
      process.env.SUPERADMIN_EMAIL?.trim().toLowerCase() ||
      anySuperadminRows[0]?.email ||
      'allif.gobimbel@gmail.com';

    return {
      hasPasswordAccount: withPasswordRows.length > 0,
      envPasswordConfigured,
      suggestedEmail,
    };
  } catch (error) {
    console.error('getSuperadminPasswordStatus failed:', error);
    throw new Error('Gagal memeriksa status autentikasi Superadmin.', { cause: error });
  }
}

export async function setupInitialSuperadminPassword(
  email: string,
  displayName: string,
  plainPassword: string
) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = displayName.trim() || cleanEmail.split('@')[0] || 'Superadmin';
  const cleanPassword = plainPassword.trim();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false as const, status: 400, error: 'Alamat email Superadmin tidak valid.' };
  }
  if (cleanPassword.length < 8 || !/[A-Za-z]/.test(cleanPassword) || !/\d/.test(cleanPassword)) {
    return {
      ok: false as const,
      status: 400,
      error: 'Kata sandi minimal 8 karakter dan wajib mengandung huruf serta angka.',
    };
  }

  if (process.env.SUPERADMIN_PASSWORD && process.env.SUPERADMIN_PASSWORD.trim().length > 0) {
    return {
      ok: false as const,
      status: 403,
      error: 'Sandi Superadmin telah dikonfigurasi melalui environment server.',
    };
  }

  try {
    const existingWithPass = await db
      .select({ id: platformUsers.id })
      .from(platformUsers)
      .where(and(eq(platformUsers.role, 'superadmin'), isNotNull(platformUsers.passwordHash)))
      .limit(1);

    if (existingWithPass.length > 0) {
      return {
        ok: false as const,
        status: 403,
        error: 'Sandi Superadmin sudah pernah diaktifkan. Silakan masuk menggunakan email dan kata sandi Anda.',
      };
    }

    const passwordHash = hashPassword(cleanPassword);

    // If a superadmin record with this email already exists (e.g., from Google login), attach the passwordHash to it
    const existingByEmail = await db
      .select()
      .from(platformUsers)
      .where(eq(platformUsers.email, cleanEmail))
      .limit(1);

    let savedUser: typeof platformUsers.$inferSelect;
    if (existingByEmail.length > 0) {
      const updated = await db
        .update(platformUsers)
        .set({
          displayName: cleanName,
          role: 'superadmin',
          passwordHash,
        })
        .where(eq(platformUsers.id, existingByEmail[0].id))
        .returning();
      savedUser = updated[0];
    } else {
      const inserted = await db
        .insert(platformUsers)
        .values({
          uid: `local:${crypto.randomUUID()}`,
          email: cleanEmail,
          displayName: cleanName,
          role: 'superadmin',
          passwordHash,
        })
        .returning();
      savedUser = inserted[0];
    }

    await db.insert(platformAuditLogs).values({
      actorEmail: savedUser.email,
      action: 'Aktivasi Sandi Superadmin',
      targetSchoolName: 'Platform Sangkara Edu',
      detail: `Autentikasi email & kata sandi diaktifkan untuk Superadmin ${savedUser.email}.`,
    });

    return {
      ok: true as const,
      user: {
        uid: savedUser.uid,
        email: savedUser.email,
        displayName: savedUser.displayName,
        role: savedUser.role,
        hasPassword: true,
      },
    };
  } catch (error) {
    console.error('setupInitialSuperadminPassword failed:', error);
    throw new Error('Gagal mengaktifkan sandi Superadmin.', { cause: error });
  }
}

export async function authenticateSuperadminWithPassword(email: string, plainPassword: string) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !plainPassword) {
    return {
      ok: false as const,
      status: 400,
      error: 'Email dan kata sandi Superadmin wajib diisi.',
    };
  }

  try {
    // 1. Optional server-side environment override always takes precedence when configured
    const envPass = process.env.SUPERADMIN_PASSWORD?.trim();
    if (envPass && envPass.length > 0) {
      const allowedEnvEmails = getAllowedEnvSuperadminEmails();
      if (allowedEnvEmails.includes(cleanEmail) && verifyConstantTimeString(plainPassword, envPass)) {
        const existingRows = await db
          .select()
          .from(platformUsers)
          .where(eq(platformUsers.email, cleanEmail))
          .limit(1);
        const existing = existingRows[0];
        return {
          ok: true as const,
          user: {
            uid: existing?.uid || 'env-superadmin',
            email: cleanEmail,
            displayName: existing?.displayName || 'Superadmin Sangkara Edu',
            role: 'superadmin',
            hasPassword: true,
          },
        };
      }
      return {
        ok: false as const,
        status: 401,
        error: 'Email atau kata sandi Superadmin tidak sesuai.',
      };
    }

    // 2. Verify against scrypt hash in Cloud SQL platform_users
    const rows = await db
      .select()
      .from(platformUsers)
      .where(and(eq(platformUsers.email, cleanEmail), eq(platformUsers.role, 'superadmin')))
      .limit(1);

    if (rows.length === 0) {
      return {
        ok: false as const,
        status: 401,
        error: 'Email atau kata sandi Superadmin tidak sesuai.',
      };
    }

    const userRow = rows[0];
    if (!userRow.passwordHash || !verifyPassword(plainPassword, userRow.passwordHash)) {
      return {
        ok: false as const,
        status: 401,
        error: 'Email atau kata sandi Superadmin tidak sesuai.',
      };
    }

    return {
      ok: true as const,
      user: {
        uid: userRow.uid,
        email: userRow.email,
        displayName: userRow.displayName,
        role: userRow.role,
        hasPassword: true,
      },
    };
  } catch (error) {
    console.error('authenticateSuperadminWithPassword failed:', error);
    throw new Error('Gagal memproses login Superadmin.', { cause: error });
  }
}

export async function changeSuperadminPassword(
  uid: string,
  email: string,
  currentPassword: string | undefined,
  newPassword: string
) {
  const trimmedNew = newPassword.trim();
  if (trimmedNew.length < 8 || !/[A-Za-z]/.test(trimmedNew) || !/\d/.test(trimmedNew)) {
    return {
      ok: false as const,
      status: 400,
      error: 'Kata sandi baru minimal 8 karakter dan wajib mengandung huruf serta angka.',
    };
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(platformUsers)
      .where(eq(platformUsers.uid, uid))
      .limit(1);

    const target =
      rows[0] ??
      (
        await db
          .select()
          .from(platformUsers)
          .where(and(eq(platformUsers.email, cleanEmail), eq(platformUsers.role, 'superadmin')))
          .limit(1)
      )[0];

    if (!target) {
      return { ok: false as const, status: 404, error: 'Akun Superadmin tidak ditemukan di database.' };
    }

    if (target.passwordHash) {
      if (!currentPassword || !verifyPassword(currentPassword, target.passwordHash)) {
        return { ok: false as const, status: 401, error: 'Kata sandi saat ini tidak sesuai.' };
      }
      if (trimmedNew === currentPassword) {
        return {
          ok: false as const,
          status: 400,
          error: 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
        };
      }
    }

    const nextHash = hashPassword(trimmedNew);
    await db
      .update(platformUsers)
      .set({ passwordHash: nextHash })
      .where(eq(platformUsers.id, target.id));

    await db.insert(platformAuditLogs).values({
      actorEmail: target.email,
      action: 'Ubah Sandi Superadmin',
      targetSchoolName: 'Platform Sangkara Edu',
      detail: `Superadmin ${target.email} memperbarui kata sandi akses konsol.`,
    });

    return { ok: true as const };
  } catch (error) {
    console.error('changeSuperadminPassword failed:', error);
    throw new Error('Gagal memperbarui kata sandi Superadmin.', { cause: error });
  }
}
