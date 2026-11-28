import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  addPublicComment,
  addPublicPpdbApplicant,
  addSchoolAdminAccount,
  authenticateSchoolAdmin,
  authenticateSuperadminWithPassword,
  changeSchoolAdminPassword,
  changeSuperadminPassword,
  createSchoolTenant,
  deleteSchoolTenant,
  getPublicSchoolBundleBySlug,
  getSchoolForImpersonation,
  getSuperadminPasswordStatus,
  getTenantWorkspaceBySchoolId,
  listPublicSchools,
  listSuperadminOverview,
  resetSchoolAdminPassword,
  resetTenantWorkspaceToDemo,
  saveTenantWorkspaceBySchoolId,
  setupInitialSuperadminPassword,
  updateSchoolTenant,
} from './src/db/repository.ts';
import {
  requireSuperadmin,
  requireTenantAuth,
  type SuperadminRequest,
  type TenantAuthRequest,
} from './src/middleware/auth.ts';
import { createRateLimiter } from './src/server/rateLimit.ts';
import { signSuperadminToken, signTenantToken } from './src/server/security.ts';
import { injectDynamicSeoHtml } from './src/server/seoHtml.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: 'school-login',
    message: 'Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.',
    keyBuilder: (req) => String(req.body?.email ?? '').trim().toLowerCase().slice(0, 80),
  });

  const passwordChangeLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 8,
    keyPrefix: 'change-password',
    message: 'Terlalu banyak permintaan ganti sandi. Silakan tunggu beberapa menit.',
  });

  const superadminLoginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: 'superadmin-login',
    message: 'Terlalu banyak percobaan login Superadmin. Silakan coba lagi dalam 15 menit.',
    keyBuilder: (req) => String(req.body?.email ?? '').trim().toLowerCase().slice(0, 80),
  });

  const publicSubmitLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyPrefix: 'public-submit',
    message: 'Terlalu banyak kiriman dari jaringan ini. Mohon coba kembali beberapa saat lagi.',
  });

  // --- PUBLIC SAAS & TENANT ROUTES ---

  app.get('/api/public/schools', async (_req, res) => {
    try {
      const list = await listPublicSchools();
      res.json({ schools: list });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat daftar sekolah.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/public/schools/:slug', async (req, res) => {
    try {
      const bundle = await getPublicSchoolBundleBySlug(req.params.slug);
      if (!bundle) {
        return res.status(404).json({ error: 'Portal sekolah tidak ditemukan.' });
      }
      return res.json(bundle);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat portal sekolah.';
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/public/schools/:slug/comments', publicSubmitLimiter, async (req, res) => {
    const { articleId, author, roleLabel, content } = req.body ?? {};
    if (!articleId || !author || !content) {
      return res.status(400).json({ error: 'Artikel, nama penulis, dan isi komentar wajib diisi.' });
    }
    try {
      const nextState = await addPublicComment(
        req.params.slug,
        String(articleId),
        String(author).slice(0, 100),
        String(roleLabel || 'Pembaca Publik').slice(0, 60),
        String(content).slice(0, 2000)
      );
      if (!nextState) {
        return res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      }
      return res.status(201).json({ workspace: nextState });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal menyimpan komentar.';
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/public/schools/:slug/ppdb', publicSubmitLimiter, async (req, res) => {
    const body = req.body ?? {};
    if (!body.fullName || !body.nisn || !body.originSchool || !body.parentName) {
      return res.status(400).json({ error: 'Data pendaftaran PPDB belum lengkap.' });
    }
    try {
      const created = await addPublicPpdbApplicant(req.params.slug, {
        fullName: String(body.fullName).trim().slice(0, 120),
        nisn: String(body.nisn).trim().slice(0, 30),
        gender: body.gender === 'L' ? 'L' : 'P',
        originSchool: String(body.originSchool).trim().slice(0, 120),
        track: body.track || 'Prestasi Akademik',
        averageScore: Number(body.averageScore) || 88,
        parentName: String(body.parentName).trim().slice(0, 120),
        parentPhone: String(body.parentPhone || '').trim().slice(0, 30),
      });
      if (!created) {
        return res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      }
      return res.status(201).json({ applicant: created });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal mengirim pendaftaran PPDB.';
      return res.status(500).json({ error: msg });
    }
  });

  // --- SCHOOL ADMIN AUTHENTICATION ---

  app.post('/api/auth/school-login', loginLimiter, async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
    }
    try {
      const authResult = await authenticateSchoolAdmin(String(email), String(password));
      if (!authResult.ok) {
        return res.status(authResult.status).json({ error: authResult.error });
      }

      const accountRole = (['admin', 'teacher', 'student', 'parent'].includes(authResult.admin.role)
        ? authResult.admin.role
        : 'admin') as 'admin' | 'teacher' | 'student' | 'parent';

      const token = signTenantToken({
        mode: 'school_admin',
        role: accountRole,
        schoolId: authResult.school.id,
        schoolSlug: authResult.school.slug,
        adminId: authResult.admin.id,
        adminName: authResult.admin.fullName,
        adminEmail: authResult.admin.email,
      });

      return res.json({
        session: {
          token,
          mode: 'school_admin',
          role: accountRole,
          schoolId: authResult.school.id,
          schoolSlug: authResult.school.slug,
          schoolName: authResult.school.name,
          adminName: authResult.admin.fullName,
          adminEmail: authResult.admin.email,
        },
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk ke portal sekolah.';
      return res.status(500).json({ error: msg });
    }
  });

  // --- SUPERADMIN EMAIL & PASSWORD AUTHENTICATION ---

  app.get('/api/auth/superadmin/status', async (_req, res) => {
    try {
      const status = await getSuperadminPasswordStatus();
      return res.json(status);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memeriksa status Superadmin.';
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/auth/superadmin/setup', superadminLoginLimiter, async (req, res) => {
    const { email, displayName, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan kata sandi Superadmin wajib diisi.' });
    }
    try {
      const result = await setupInitialSuperadminPassword(
        String(email),
        String(displayName || ''),
        String(password)
      );
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      const token = signSuperadminToken({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        role: result.user.role,
      });
      return res.status(201).json({ token, user: result.user });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal mengaktifkan sandi Superadmin.';
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/auth/superadmin/login', superadminLoginLimiter, async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan kata sandi Superadmin wajib diisi.' });
    }
    try {
      const result = await authenticateSuperadminWithPassword(String(email), String(password));
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      const token = signSuperadminToken({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        role: result.user.role,
      });
      return res.json({ token, user: result.user });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk sebagai Superadmin.';
      return res.status(500).json({ error: msg });
    }
  });

  // --- SUPERADMIN CONSOLE ROUTES (EMAIL/PASSWORD OR FIREBASE GOOGLE AUTH PROTECTED) ---

  app.get('/api/superadmin/me', requireSuperadmin, (req: SuperadminRequest, res) => {
    res.json({ user: req.superadmin });
  });

  app.post(
    '/api/superadmin/change-password',
    passwordChangeLimiter,
    requireSuperadmin,
    async (req: SuperadminRequest, res) => {
      const { currentPassword, newPassword } = req.body ?? {};
      if (!newPassword) {
        return res.status(400).json({ error: 'Kata sandi baru wajib diisi.' });
      }
      try {
        const result = await changeSuperadminPassword(
          req.superadmin!.uid,
          req.superadmin!.email,
          currentPassword ? String(currentPassword) : undefined,
          String(newPassword)
        );
        if (!result.ok) {
          return res.status(result.status).json({ error: result.error });
        }
        return res.json({ ok: true, message: 'Kata sandi Superadmin berhasil diperbarui.' });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Gagal memperbarui sandi Superadmin.';
        return res.status(500).json({ error: msg });
      }
    }
  );

  app.get('/api/superadmin/overview', requireSuperadmin, async (_req: SuperadminRequest, res) => {
    try {
      const overview = await listSuperadminOverview();
      res.json(overview);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat ringkasan Superadmin.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/superadmin/schools', requireSuperadmin, async (req: SuperadminRequest, res) => {
    const body = req.body ?? {};
    if (!body.name || !body.adminFullName || !body.adminEmail) {
      return res
        .status(400)
        .json({ error: 'Nama sekolah, nama admin, dan email admin wajib diisi.' });
    }
    try {
      const result = await createSchoolTenant(
        {
          name: String(body.name),
          slug: String(body.slug || body.name),
          level: body.level || 'SMA',
          accreditation: String(body.accreditation || 'A (Unggul)'),
          address: String(body.address || 'Jl. Pendidikan No. 1, Indonesia'),
          phone: String(body.phone || '(021) 700-1200'),
          email: String(body.email || ''),
          principalName: String(body.principalName || 'Kepala Sekolah'),
          accentColor: String(body.accentColor || '#1E3A8A'),
          planTier: body.planTier || 'Pro',
          studentQuota: Number(body.studentQuota) || 500,
          status: body.status || 'Aktif',
          adminFullName: String(body.adminFullName),
          adminEmail: String(body.adminEmail),
        },
        req.superadmin!.email
      );
      return res.status(201).json(result);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal membuat sekolah baru.';
      return res.status(400).json({ error: msg });
    }
  });

  app.patch('/api/superadmin/schools/:id', requireSuperadmin, async (req: SuperadminRequest, res) => {
    const schoolId = Number(req.params.id);
    if (!Number.isInteger(schoolId) || schoolId <= 0) {
      return res.status(400).json({ error: 'ID sekolah tidak valid.' });
    }
    try {
      const updated = await updateSchoolTenant(schoolId, req.body ?? {}, req.superadmin!.email);
      return res.json({ school: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memperbarui sekolah.';
      return res.status(400).json({ error: msg });
    }
  });

  app.delete('/api/superadmin/schools/:id', requireSuperadmin, async (req: SuperadminRequest, res) => {
    const schoolId = Number(req.params.id);
    if (!Number.isInteger(schoolId) || schoolId <= 0) {
      return res.status(400).json({ error: 'ID sekolah tidak valid.' });
    }
    try {
      const result = await deleteSchoolTenant(schoolId, req.superadmin!.email);
      return res.json(result);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal menghapus sekolah.';
      return res.status(500).json({ error: msg });
    }
  });

  app.post(
    '/api/superadmin/schools/:id/admins',
    requireSuperadmin,
    async (req: SuperadminRequest, res) => {
      const schoolId = Number(req.params.id);
      const { fullName, email } = req.body ?? {};
      if (!Number.isInteger(schoolId) || !fullName || !email) {
        return res.status(400).json({ error: 'Nama lengkap dan email admin wajib diisi.' });
      }
      try {
        const result = await addSchoolAdminAccount(
          schoolId,
          String(fullName),
          String(email),
          req.superadmin!.email
        );
        return res.status(201).json(result);
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Gagal menambah akun admin.';
        return res.status(400).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/superadmin/schools/:id/admins/:adminId/reset-password',
    requireSuperadmin,
    async (req: SuperadminRequest, res) => {
      const schoolId = Number(req.params.id);
      const adminId = Number(req.params.adminId);
      if (!Number.isInteger(schoolId) || !Number.isInteger(adminId)) {
        return res.status(400).json({ error: 'Parameter sekolah/admin tidak valid.' });
      }
      try {
        const credential = await resetSchoolAdminPassword(
          schoolId,
          adminId,
          req.superadmin!.email
        );
        return res.json({ credential });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Gagal mereset kata sandi.';
        return res.status(400).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/superadmin/schools/:id/impersonate',
    requireSuperadmin,
    async (req: SuperadminRequest, res) => {
      const schoolId = Number(req.params.id);
      if (!Number.isInteger(schoolId) || schoolId <= 0) {
        return res.status(400).json({ error: 'ID sekolah tidak valid.' });
      }
      try {
        const target = await getSchoolForImpersonation(schoolId, req.superadmin!.email);
        if (!target) {
          return res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
        }

        const adminName = target.primaryAdmin?.fullName || `Admin ${target.school.name}`;
        const adminEmail =
          target.primaryAdmin?.email || `admin@${target.school.slug}.sangkaraedu.id`;

        const token = signTenantToken(
          {
            mode: 'impersonation',
            role: 'admin',
            schoolId: target.school.id,
            schoolSlug: target.school.slug,
            adminId: target.primaryAdmin?.id,
            adminName,
            adminEmail,
            impersonatedBy: req.superadmin!.email,
          },
          60 * 60 * 2
        );

        return res.json({
          session: {
            token,
            mode: 'impersonation',
            role: 'admin',
            schoolId: target.school.id,
            schoolSlug: target.school.slug,
            schoolName: target.school.name,
            adminName,
            adminEmail,
            impersonatedBy: req.superadmin!.email,
          },
        });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Gagal memulai sesi impersonasi.';
        return res.status(500).json({ error: msg });
      }
    }
  );

  // --- TENANT WORKSPACE ROUTES (SCHOOL ADMIN / IMPERSONATION PROTECTED) ---

  app.get('/api/tenant/workspace', requireTenantAuth, async (req: TenantAuthRequest, res) => {
    try {
      const bundle = await getTenantWorkspaceBySchoolId(req.tenantAuth!.schoolId);
      if (!bundle) {
        return res.status(404).json({ error: 'Ruang kerja sekolah tidak ditemukan.' });
      }
      return res.json(bundle);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat ruang kerja sekolah.';
      return res.status(500).json({ error: msg });
    }
  });

  app.put('/api/tenant/workspace', requireTenantAuth, async (req: TenantAuthRequest, res) => {
    const { workspace, expectedVersion } = req.body ?? {};
    if (!workspace || typeof workspace !== 'object') {
      return res.status(400).json({ error: 'Payload ruang kerja tidak valid.' });
    }
    try {
      const result = await saveTenantWorkspaceBySchoolId(
        req.tenantAuth!.schoolId,
        workspace as Record<string, unknown>,
        typeof expectedVersion === 'number' ? expectedVersion : undefined
      );
      if (result.conflict) {
        return res.status(409).json({
          conflict: true,
          error:
            'Data ruang kerja telah diperbarui oleh staf lain secara bersamaan. Muat data terbaru agar perubahan tidak saling menimpa.',
          version: result.latestVersion,
          workspace: result.latestWorkspace,
        });
      }
      return res.json({ ok: true, version: result.version, counts: result.counts });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal menyimpan perubahan.';
      const statusCode = msg.includes('Kuota siswa') ? 403 : 500;
      return res.status(statusCode).json({ error: msg });
    }
  });

  app.post('/api/tenant/workspace/reset', requireTenantAuth, async (req: TenantAuthRequest, res) => {
    try {
      const result = await resetTenantWorkspaceToDemo(req.tenantAuth!.schoolId);
      if (!result) {
        return res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      }
      return res.json(result);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal mereset data demo.';
      return res.status(500).json({ error: msg });
    }
  });

  app.post(
    '/api/tenant/change-password',
    passwordChangeLimiter,
    requireTenantAuth,
    async (req: TenantAuthRequest, res) => {
      if (req.tenantAuth?.mode !== 'school_admin' || !req.tenantAuth.adminId) {
        return res.status(403).json({
          error:
            'Ubah kata sandi mandiri hanya tersedia untuk sesi login Admin Sekolah (bukan mode impersonasi).',
        });
      }
      const { currentPassword, newPassword } = req.body ?? {};
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Kata sandi lama dan kata sandi baru wajib diisi.' });
      }
      try {
        const result = await changeSchoolAdminPassword(
          req.tenantAuth.schoolId,
          req.tenantAuth.adminId,
          String(currentPassword),
          String(newPassword)
        );
        if (!result.ok) {
          return res.status(result.status).json({ error: result.error });
        }
        return res.json({ ok: true, message: 'Kata sandi akun berhasil diperbarui.' });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Gagal mengganti kata sandi.';
        return res.status(500).json({ error: msg });
      }
    }
  );

  // --- VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD) WITH SERVER-SIDE SEO ---

  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) return next();
      try {
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const seoHtml = await injectDynamicSeoHtml(rawHtml, req);
        const transformed = await vite.transformIndexHtml(req.originalUrl, seoHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    app.use(express.static(distPath, { index: false }));
    app.get('*', async (req, res) => {
      try {
        const rawHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');
        const seoHtml = await injectDynamicSeoHtml(rawHtml, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(seoHtml);
      } catch {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sangkara Edu SaaS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Sangkara Edu server:', err);
  process.exit(1);
});
