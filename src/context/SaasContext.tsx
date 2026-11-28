import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  BASE_DOMAIN,
  IssuedCredentialPayload,
  PlanTier,
  PlatformAuditLogItem,
  SchoolLevel,
  SchoolStatus,
  SchoolTenantProfile,
  SuperadminPasswordStatus,
  SuperadminUser,
  TenantSession,
} from '../types/saas';
import { PpdbApplicant } from '../types/school';

export type SaasViewMode = 'gateway' | 'superadmin' | 'tenant';

export interface CreateSchoolFormPayload {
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

interface SaasContextValue {
  saasView: SaasViewMode;
  setSaasView: (view: SaasViewMode) => void;

  // Public schools directory
  publicSchools: SchoolTenantProfile[];
  loadingPublicSchools: boolean;
  publicError: string | null;
  refreshPublicSchools: () => Promise<void>;

  // Superadmin Auth (Email+Password HMAC Bearer token or Firebase Auth, kept strictly in memory)
  superadminUser: SuperadminUser | null;
  superadminPasswordStatus: SuperadminPasswordStatus | null;
  authInitializing: boolean;
  authBusy: boolean;
  authError: string | null;
  setupSuperadminPassword: (
    email: string,
    displayName: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginSuperadminWithPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  changeSuperadminPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginSuperadminWithGoogle: () => Promise<boolean>;
  logoutSuperadmin: () => Promise<void>;
  openSuperadminConsole: () => void;

  // Superadmin Console data & mutations
  superadminSchools: SchoolTenantProfile[];
  platformAuditLogs: PlatformAuditLogItem[];
  loadingSuperadminData: boolean;
  refreshSuperadminOverview: () => Promise<void>;
  createSchool: (
    payload: CreateSchoolFormPayload
  ) => Promise<{ ok: boolean; credential?: IssuedCredentialPayload; error?: string }>;
  updateSchool: (
    schoolId: number,
    updates: Partial<Omit<CreateSchoolFormPayload, 'adminFullName' | 'adminEmail'>>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteSchool: (schoolId: number) => Promise<{ ok: boolean; error?: string }>;
  resetAdminPassword: (
    schoolId: number,
    adminId: number
  ) => Promise<{ ok: boolean; credential?: IssuedCredentialPayload; error?: string }>;
  addSchoolAdmin: (
    schoolId: number,
    fullName: string,
    email: string
  ) => Promise<{ ok: boolean; credential?: IssuedCredentialPayload; error?: string }>;
  impersonateSchool: (schoolId: number) => Promise<{ ok: boolean; error?: string }>;

  // School Admin Credential Auth (Bearer token kept strictly in memory)
  tenantSession: TenantSession | null;
  loginAsSchoolAdmin: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutTenantSession: (returnTarget?: 'public' | 'gateway' | 'superadmin') => void;

  // Active Tenant (Public or Internal)
  activeTenantSchool: SchoolTenantProfile | null;
  activeTenantWorkspace: Record<string, unknown> | null;
  activeTenantInitialPortal: 'public' | 'internal';
  loadingTenant: boolean;
  tenantError: string | null;
  tenantSuspended: boolean;
  openSchoolPublicPortal: (slug: string) => Promise<void>;
  returnToGateway: () => void;

  // Live Persistence Helpers for Active Tenant
  workspaceConflict: string | null;
  workspaceReloadNonce: number;
  reloadLatestWorkspace: () => Promise<void>;
  changeMyPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  persistTenantWorkspace: (nextState: Record<string, unknown>) => void;
  persistPublicComment: (
    articleId: string,
    author: string,
    roleLabel: string,
    content: string
  ) => Promise<void>;
  persistPublicPpdb: (
    payload: Omit<PpdbApplicant, 'id' | 'regNumber' | 'submittedAt' | 'status' | 'verifierNote'>
  ) => Promise<void>;
  resetActiveTenantWorkspace: () => Promise<Record<string, unknown> | null>;

  // Global Login Modal for visitors clicking "Portal Internal" on a school's public page
  loginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;
}

const SaasContext = createContext<SaasContextValue | null>(null);

function updateUrlSchoolSlug(slug: string | null) {
  try {
    const url = new URL(window.location.href);
    if (slug) {
      url.searchParams.set('school', slug);
    } else {
      url.searchParams.delete('school');
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history API restrictions in embedded frames
  }
}

function detectSchoolSlugFromHost(): string | null {
  try {
    const host = window.location.hostname.toLowerCase();
    const root = BASE_DOMAIN.toLowerCase();
    if (!host || host === root || !host.endsWith(`.${root}`)) return null;
    const sub = host.slice(0, -(root.length + 1));
    if (!sub || sub.includes('.') || ['www', 'app', 'admin', 'api'].includes(sub)) {
      return null;
    }
    return /^[a-z0-9-]+$/.test(sub) ? sub : null;
  } catch {
    return null;
  }
}

export function SaasProvider({ children }: { children: React.ReactNode }) {
  const [saasView, setSaasView] = useState<SaasViewMode>('gateway');

  const [publicSchools, setPublicSchools] = useState<SchoolTenantProfile[]>([]);
  const [loadingPublicSchools, setLoadingPublicSchools] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  const [superadminUser, setSuperadminUser] = useState<SuperadminUser | null>(null);
  const [superadminPasswordStatus, setSuperadminPasswordStatus] =
    useState<SuperadminPasswordStatus | null>(null);
  const [authInitializing, setAuthInitializing] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [superadminSchools, setSuperadminSchools] = useState<SchoolTenantProfile[]>([]);
  const [platformAuditLogs, setPlatformAuditLogs] = useState<PlatformAuditLogItem[]>([]);
  const [loadingSuperadminData, setLoadingSuperadminData] = useState(false);

  const [tenantSession, setTenantSession] = useState<TenantSession | null>(null);
  const [activeTenantSchool, setActiveTenantSchool] = useState<SchoolTenantProfile | null>(null);
  const [activeTenantWorkspace, setActiveTenantWorkspace] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [activeTenantInitialPortal, setActiveTenantInitialPortal] = useState<'public' | 'internal'>(
    'public'
  );
  const [loadingTenant, setLoadingTenant] = useState(false);
  const [tenantError, setTenantError] = useState<string | null>(null);
  const [tenantSuspended, setTenantSuspended] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [workspaceConflict, setWorkspaceConflict] = useState<string | null>(null);
  const [workspaceReloadNonce, setWorkspaceReloadNonce] = useState(0);

  const saveTimerRef = useRef<number | null>(null);
  const workspaceVersionRef = useRef<number | null>(null);
  const superadminTokenRef = useRef<string | null>(null);

  const getFreshFirebaseToken = useCallback(async (): Promise<string | null> => {
    const user = auth.currentUser;
    if (!user) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const getSuperadminAuthToken = useCallback(async (): Promise<string | null> => {
    if (superadminTokenRef.current) {
      return superadminTokenRef.current;
    }
    return await getFreshFirebaseToken();
  }, [getFreshFirebaseToken]);

  const refreshSuperadminPasswordStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/superadmin/status');
      if (res.ok) {
        const data = (await res.json()) as SuperadminPasswordStatus;
        setSuperadminPasswordStatus(data);
      }
    } catch {
      // Non-blocking status check
    }
  }, []);

  const refreshPublicSchools = useCallback(async () => {
    setLoadingPublicSchools(true);
    setPublicError(null);
    try {
      const res = await fetch('/api/public/schools');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat daftar sekolah.');
      }
      setPublicSchools(data.schools ?? []);
    } catch (err) {
      setPublicError(err instanceof Error ? err.message : 'Gagal memuat daftar sekolah.');
    } finally {
      setLoadingPublicSchools(false);
    }
  }, []);

  const refreshSuperadminOverview = useCallback(async () => {
    const token = await getSuperadminAuthToken();
    if (!token) return;
    setLoadingSuperadminData(true);
    try {
      const res = await fetch('/api/superadmin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat data Superadmin.');
      }
      setSuperadminSchools(data.schools ?? []);
      setPlatformAuditLogs(data.auditLogs ?? []);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal memuat konsol Superadmin.');
    } finally {
      setLoadingSuperadminData(false);
    }
  }, [getSuperadminAuthToken]);

  const openSchoolPublicPortal = useCallback(async (slug: string) => {
    setLoadingTenant(true);
    setTenantError(null);
    setTenantSuspended(false);
    setSaasView('tenant');
    setActiveTenantInitialPortal('public');
    updateUrlSchoolSlug(slug);

    try {
      const res = await fetch(`/api/public/schools/${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Portal sekolah tidak ditemukan.');
      }
      setActiveTenantSchool(data.school);
      if (data.suspended) {
        setTenantSuspended(true);
        setActiveTenantWorkspace(null);
      } else {
        setTenantSuspended(false);
        setActiveTenantWorkspace(data.workspace ?? null);
      }
    } catch (err) {
      setTenantError(err instanceof Error ? err.message : 'Gagal membuka portal sekolah.');
      setActiveTenantSchool(null);
      setActiveTenantWorkspace(null);
    } finally {
      setLoadingTenant(false);
    }
  }, []);

  // Bootstrap: load public schools, superadmin password status & check ?school=<slug> or subdomain
  useEffect(() => {
    void refreshPublicSchools();
    void refreshSuperadminPasswordStatus();
    const params = new URLSearchParams(window.location.search);
    const slugParam = params.get('school') || detectSchoolSlugFromHost();
    if (slugParam) {
      void openSchoolPublicPortal(slugParam);
    }
  }, [refreshPublicSchools, refreshSuperadminPasswordStatus, openSchoolPublicPortal]);

  // Listen to Firebase Auth state for Superadmin (do not override active email/password session)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (!superadminTokenRef.current) {
          setSuperadminUser(null);
        }
        setAuthInitializing(false);
        return;
      }
      try {
        const token = await fbUser.getIdToken();
        const res = await fetch('/api/superadmin/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok && data.user) {
          superadminTokenRef.current = null;
          setSuperadminUser(data.user);
          setAuthError(null);
        } else if (!superadminTokenRef.current) {
          setSuperadminUser(null);
          setAuthError(data.error || 'Akun Google tidak memiliki akses Superadmin.');
        }
      } catch {
        if (!superadminTokenRef.current) {
          setSuperadminUser(null);
        }
      } finally {
        setAuthInitializing(false);
      }
    });
    return () => unsub();
  }, []);

  // Load Superadmin overview whenever entering superadmin view while authenticated
  useEffect(() => {
    if (saasView === 'superadmin' && superadminUser) {
      void refreshSuperadminOverview();
    }
  }, [saasView, superadminUser, refreshSuperadminOverview]);

  const setupSuperadminPassword = useCallback(
    async (email: string, displayName: string, password: string) => {
      setAuthBusy(true);
      setAuthError(null);
      try {
        const res = await fetch('/api/auth/superadmin/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, displayName, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.token || !data.user) {
          const errMsg = data.error || 'Gagal mengaktifkan kata sandi Superadmin.';
          setAuthError(errMsg);
          return { ok: false, error: errMsg };
        }
        superadminTokenRef.current = data.token as string;
        setSuperadminUser(data.user as SuperadminUser);
        setSuperadminPasswordStatus({
          hasPasswordAccount: true,
          envPasswordConfigured: false,
          suggestedEmail: data.user.email,
        });
        setSaasView('superadmin');
        updateUrlSchoolSlug(null);
        return { ok: true };
      } catch {
        const errMsg = 'Gagal menghubungi server autentikasi Superadmin.';
        setAuthError(errMsg);
        return { ok: false, error: errMsg };
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const loginSuperadminWithPassword = useCallback(async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/superadmin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.token || !data.user) {
        const errMsg = data.error || 'Email atau kata sandi Superadmin tidak sesuai.';
        setAuthError(errMsg);
        return { ok: false, error: errMsg };
      }
      superadminTokenRef.current = data.token as string;
      setSuperadminUser(data.user as SuperadminUser);
      setSaasView('superadmin');
      updateUrlSchoolSlug(null);
      return { ok: true };
    } catch {
      const errMsg = 'Gagal menghubungi server autentikasi Superadmin.';
      setAuthError(errMsg);
      return { ok: false, error: errMsg };
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const changeSuperadminPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const token = await getSuperadminAuthToken();
      if (!token) {
        return { ok: false, error: 'Sesi Superadmin tidak ditemukan. Silakan masuk ulang.' };
      }
      try {
        const res = await fetch('/api/superadmin/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Gagal memperbarui sandi Superadmin.' };
        }
        setSuperadminUser((prev) => (prev ? { ...prev, hasPassword: true } : prev));
        void refreshSuperadminPasswordStatus();
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal menghubungi server saat memperbarui sandi.' };
      }
    },
    [getSuperadminAuthToken, refreshSuperadminPasswordStatus]
  );

  const loginSuperadminWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const token = await cred.user.getIdToken();
      const res = await fetch('/api/superadmin/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        await signOut(auth);
        setSuperadminUser(null);
        setAuthError(data.error || 'Akun ini tidak terdaftar sebagai Superadmin.');
        return false;
      }
      superadminTokenRef.current = null;
      setSuperadminUser(data.user);
      setSaasView('superadmin');
      updateUrlSchoolSlug(null);
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Jendela login Google ditutup sebelum selesai.'
          : 'Gagal masuk dengan Google. Pastikan popup tidak diblokir browser.';
      setAuthError(message);
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const logoutSuperadmin = useCallback(async () => {
    superadminTokenRef.current = null;
    try {
      await signOut(auth);
    } catch {
      // Ignore if signed in via password-only session
    }
    setSuperadminUser(null);
    setSuperadminSchools([]);
    setPlatformAuditLogs([]);
    if (tenantSession?.mode === 'impersonation') {
      setTenantSession(null);
    }
    setSaasView('gateway');
    updateUrlSchoolSlug(null);
  }, [tenantSession]);

  const openSuperadminConsole = useCallback(() => {
    if (superadminUser) {
      setSaasView('superadmin');
      updateUrlSchoolSlug(null);
    }
  }, [superadminUser]);

  const returnToGateway = useCallback(() => {
    setSaasView('gateway');
    updateUrlSchoolSlug(null);
    void refreshPublicSchools();
  }, [refreshPublicSchools]);

  const loadAuthenticatedWorkspace = useCallback(async (session: TenantSession) => {
    setLoadingTenant(true);
    setTenantError(null);
    setTenantSuspended(false);
    setWorkspaceConflict(null);
    try {
      const res = await fetch('/api/tenant/workspace', {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat ruang kerja sekolah.');
      }
      workspaceVersionRef.current = typeof data.version === 'number' ? data.version : 1;
      setActiveTenantSchool(data.school);
      setActiveTenantWorkspace(data.workspace);
      setActiveTenantInitialPortal('internal');
      setWorkspaceReloadNonce((n) => n + 1);
      setSaasView('tenant');
      updateUrlSchoolSlug(session.schoolSlug);
      return { ok: true as const };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat ruang kerja sekolah.';
      setTenantError(msg);
      return { ok: false as const, error: msg };
    } finally {
      setLoadingTenant(false);
    }
  }, []);

  const reloadLatestWorkspace = useCallback(async () => {
    if (!tenantSession) return;
    await loadAuthenticatedWorkspace(tenantSession);
  }, [tenantSession, loadAuthenticatedWorkspace]);

  const changeMyPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!tenantSession) {
        return { ok: false, error: 'Sesi login tidak ditemukan.' };
      }
      try {
        const res = await fetch('/api/tenant/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tenantSession.token}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Gagal mengganti kata sandi.' };
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal menghubungi server saat mengganti kata sandi.' };
      }
    },
    [tenantSession]
  );

  const loginAsSchoolAdmin = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await fetch('/api/auth/school-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.session) {
          return { ok: false, error: data.error || 'Email atau kata sandi salah.' };
        }
        const session = data.session as TenantSession;
        setTenantSession(session);
        setLoginModalOpen(false);
        const loaded = await loadAuthenticatedWorkspace(session);
        return loaded;
      } catch {
        return { ok: false, error: 'Gagal menghubungi server autentikasi.' };
      }
    },
    [loadAuthenticatedWorkspace]
  );

  const logoutTenantSession = useCallback(
    (returnTarget?: 'public' | 'gateway' | 'superadmin') => {
      const wasImpersonating = tenantSession?.mode === 'impersonation';
      const currentSlug = activeTenantSchool?.slug;
      setTenantSession(null);

      if (returnTarget === 'superadmin' || (wasImpersonating && returnTarget !== 'gateway')) {
        setSaasView('superadmin');
        updateUrlSchoolSlug(null);
        void refreshSuperadminOverview();
        return;
      }
      if (returnTarget === 'public' && currentSlug) {
        void openSchoolPublicPortal(currentSlug);
        return;
      }
      returnToGateway();
    },
    [
      tenantSession,
      activeTenantSchool,
      refreshSuperadminOverview,
      openSchoolPublicPortal,
      returnToGateway,
    ]
  );

  const createSchool = useCallback(
    async (payload: CreateSchoolFormPayload) => {
      const token = await getSuperadminAuthToken();
      if (!token) return { ok: false, error: 'Sesi Superadmin berakhir. Silakan login ulang.' };
      try {
        const res = await fetch('/api/superadmin/schools', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Gagal membuat sekolah baru.' };
        }
        await Promise.all([refreshSuperadminOverview(), refreshPublicSchools()]);
        return { ok: true, credential: data.credential as IssuedCredentialPayload };
      } catch {
        return { ok: false, error: 'Terjadi kesalahan jaringan saat membuat sekolah.' };
      }
    },
    [getSuperadminAuthToken, refreshSuperadminOverview, refreshPublicSchools]
  );

  const updateSchool = useCallback(
    async (
      schoolId: number,
      updates: Partial<Omit<CreateSchoolFormPayload, 'adminFullName' | 'adminEmail'>>
    ) => {
      const token = await getSuperadminAuthToken();
      if (!token) return { ok: false, error: 'Sesi Superadmin berakhir.' };
      try {
        const res = await fetch(`/api/superadmin/schools/${schoolId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updates),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Gagal memperbarui sekolah.' };
        }
        await Promise.all([refreshSuperadminOverview(), refreshPublicSchools()]);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    },
    [getSuperadminAuthToken, refreshSuperadminOverview, refreshPublicSchools]
  );

  const deleteSchool = useCallback(
    async (schoolId: number) => {
      const token = await getSuperadminAuthToken();
      if (!token) return { ok: false, error: 'Sesi Superadmin berakhir.' };
      try {
        const res = await fetch(`/api/superadmin/schools/${schoolId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Gagal menghapus sekolah.' };
        }
        await Promise.all([refreshSuperadminOverview(), refreshPublicSchools()]);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    },
    [getSuperadminAuthToken, refreshSuperadminOverview, refreshPublicSchools]
  );

  const resetAdminPassword = useCallback(
    async (schoolId: number, adminId: number) => {
      const token = await getSuperadminAuthToken();
      if (!token) return { ok: false, error: 'Sesi Superadmin berakhir.' };
      try {
        const res = await fetch(
          `/api/superadmin/schools/${schoolId}/admins/${adminId}/reset-password`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Gagal mereset sandi.' };
        }
        await refreshSuperadminOverview();
        return { ok: true, credential: data.credential as IssuedCredentialPayload };
      } catch {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    },
    [getSuperadminAuthToken, refreshSuperadminOverview]
  );

  const addSchoolAdmin = useCallback(
    async (schoolId: number, fullName: string, email: string) => {
      const token = await getSuperadminAuthToken();
      if (!token) return { ok: false, error: 'Sesi Superadmin berakhir.' };
      try {
        const res = await fetch(`/api/superadmin/schools/${schoolId}/admins`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ fullName, email }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Gagal menambahkan admin.' };
        }
        await refreshSuperadminOverview();
        return { ok: true, credential: data.credential as IssuedCredentialPayload };
      } catch {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    },
    [getSuperadminAuthToken, refreshSuperadminOverview]
  );

  const impersonateSchool = useCallback(
    async (schoolId: number) => {
      const token = await getSuperadminAuthToken();
      if (!token) return { ok: false, error: 'Sesi Superadmin berakhir.' };
      try {
        const res = await fetch(`/api/superadmin/schools/${schoolId}/impersonate`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok || !data.session) {
          return { ok: false, error: data.error || 'Gagal memulai impersonasi.' };
        }
        const session = data.session as TenantSession;
        setTenantSession(session);
        return await loadAuthenticatedWorkspace(session);
      } catch {
        return { ok: false, error: 'Gagal menghubungi server.' };
      }
    },
    [getSuperadminAuthToken, loadAuthenticatedWorkspace]
  );

  // Debounced live save to Cloud SQL with optimistic version checking
  const persistTenantWorkspace = useCallback(
    (nextState: Record<string, unknown>) => {
      if (!tenantSession || !activeTenantSchool) return;
      if (tenantSession.schoolId !== activeTenantSchool.id) return;

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      const tokenSnapshot = tenantSession.token;
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          const res = await fetch('/api/tenant/workspace', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tokenSnapshot}`,
            },
            body: JSON.stringify({
              workspace: nextState,
              expectedVersion: workspaceVersionRef.current ?? undefined,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.status === 409 && data.conflict) {
            setWorkspaceConflict(
              data.error ||
                'Data telah diperbarui oleh staf lain secara bersamaan. Muat data terbaru agar tidak saling menimpa.'
            );
            return;
          }
          if (res.ok && typeof data.version === 'number') {
            workspaceVersionRef.current = data.version;
            setWorkspaceConflict(null);
          }
        } catch {
          // Silently recover on next mutation
        }
      }, 450);
    },
    [tenantSession, activeTenantSchool]
  );

  const persistPublicComment = useCallback(
    async (articleId: string, author: string, roleLabel: string, content: string) => {
      if (!activeTenantSchool) return;
      try {
        await fetch(`/api/public/schools/${encodeURIComponent(activeTenantSchool.slug)}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleId, author, roleLabel, content }),
        });
      } catch {
        // Optimistic UI already updated
      }
    },
    [activeTenantSchool]
  );

  const persistPublicPpdb = useCallback(
    async (
      payload: Omit<PpdbApplicant, 'id' | 'regNumber' | 'submittedAt' | 'status' | 'verifierNote'>
    ) => {
      if (!activeTenantSchool) return;
      try {
        await fetch(`/api/public/schools/${encodeURIComponent(activeTenantSchool.slug)}/ppdb`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // Optimistic UI already updated
      }
    },
    [activeTenantSchool]
  );

  const resetActiveTenantWorkspace = useCallback(async () => {
    if (!tenantSession) return null;
    try {
      const res = await fetch('/api/tenant/workspace/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tenantSession.token}` },
      });
      const data = await res.json();
      if (res.ok && data.workspace) {
        if (typeof data.version === 'number') {
          workspaceVersionRef.current = data.version;
        }
        setWorkspaceConflict(null);
        setActiveTenantWorkspace(data.workspace);
        return data.workspace as Record<string, unknown>;
      }
      return null;
    } catch {
      return null;
    }
  }, [tenantSession]);

  return (
    <SaasContext.Provider
      value={{
        saasView,
        setSaasView,
        publicSchools,
        loadingPublicSchools,
        publicError,
        refreshPublicSchools,
        superadminUser,
        superadminPasswordStatus,
        authInitializing,
        authBusy,
        authError,
        setupSuperadminPassword,
        loginSuperadminWithPassword,
        changeSuperadminPassword,
        loginSuperadminWithGoogle,
        logoutSuperadmin,
        openSuperadminConsole,
        superadminSchools,
        platformAuditLogs,
        loadingSuperadminData,
        refreshSuperadminOverview,
        createSchool,
        updateSchool,
        deleteSchool,
        resetAdminPassword,
        addSchoolAdmin,
        impersonateSchool,
        tenantSession,
        loginAsSchoolAdmin,
        logoutTenantSession,
        activeTenantSchool,
        activeTenantWorkspace,
        activeTenantInitialPortal,
        loadingTenant,
        tenantError,
        tenantSuspended,
        openSchoolPublicPortal,
        returnToGateway,
        workspaceConflict,
        workspaceReloadNonce,
        reloadLatestWorkspace,
        changeMyPassword,
        persistTenantWorkspace,
        persistPublicComment,
        persistPublicPpdb,
        resetActiveTenantWorkspace,
        loginModalOpen,
        setLoginModalOpen,
      }}
    >
      {children}
    </SaasContext.Provider>
  );
}

export function useSaas() {
  const ctx = useContext(SaasContext);
  if (!ctx) throw new Error('useSaas must be used inside SaasProvider');
  return ctx;
}
