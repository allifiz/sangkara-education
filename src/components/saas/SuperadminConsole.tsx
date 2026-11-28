import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  ExternalLink,
  History,
  KeyRound,
  LogOut,
  MessageCircle,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { CreateSchoolFormPayload, useSaas } from '../../context/SaasContext';
import {
  BASE_DOMAIN,
  IssuedCredentialPayload,
  PLAN_TIERS,
  PlanTier,
  SCHOOL_ACCENT_PRESETS,
  SchoolLevel,
  SchoolStatus,
  SchoolTenantProfile,
} from '../../types/saas';
import { ConfirmDialog } from '../common/ConfirmDialog';

function slugifyClient(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function formatIsoTime(iso: string | null): string {
  if (!iso) return 'Belum pernah masuk';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function SuperadminConsole() {
  const {
    superadminUser,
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
    openSchoolPublicPortal,
    returnToGateway,
    logoutSuperadmin,
    changeSuperadminPassword,
  } = useSaas();

  const [activeSection, setActiveSection] = useState<'tenants' | 'audits'>('tenants');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | SchoolStatus>('Semua');

  // Create School Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [formLevel, setFormLevel] = useState<SchoolLevel>('SMA');
  const [formAccreditation, setFormAccreditation] = useState('A (Unggul)');
  const [formPrincipal, setFormPrincipal] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAccent, setFormAccent] = useState('#1E3A8A');
  const [formPlan, setFormPlan] = useState<PlanTier>('Pro');
  const [formQuota, setFormQuota] = useState(500);
  const [formStatus, setFormStatus] = useState<SchoolStatus>('Aktif');
  const [formAdminName, setFormAdminName] = useState('');
  const [formAdminEmail, setFormAdminEmail] = useState('');
  const [adminEmailTouched, setAdminEmailTouched] = useState(false);

  // Edit School Modal
  const [editingSchool, setEditingSchool] = useState<SchoolTenantProfile | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Manage Credentials Modal
  const [credSchoolId, setCredSchoolId] = useState<number | null>(null);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [credBusy, setCredBusy] = useState(false);
  const [credError, setCredError] = useState<string | null>(null);

  // One-Time Issued Credential Handoff Modal
  const [issuedCredential, setIssuedCredential] = useState<IssuedCredentialPayload | null>(null);
  const [copiedField, setCopiedField] = useState<'all' | 'password' | null>(null);

  // Confirmations, manual WA billing & action feedback
  const [deleteTarget, setDeleteTarget] = useState<SchoolTenantProfile | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<SchoolTenantProfile | null>(null);
  const [waBillingSchool, setWaBillingSchool] = useState<SchoolTenantProfile | null>(null);
  const [waBillingPeriod, setWaBillingPeriod] = useState('Desember 2026');
  const [waBillingAmount, setWaBillingAmount] = useState(750000);
  const [waPaymentNote, setWaPaymentNote] = useState('Transfer BCA / Mandiri a.n. Sangkara Edu');
  const [waCopied, setWaCopied] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  // Superadmin Change / Set Password Modal
  const [saPwModalOpen, setSaPwModalOpen] = useState(false);
  const [saCurrentPw, setSaCurrentPw] = useState('');
  const [saNewPw, setSaNewPw] = useState('');
  const [saConfirmPw, setSaConfirmPw] = useState('');
  const [saPwBusy, setSaPwBusy] = useState(false);
  const [saPwError, setSaPwError] = useState<string | null>(null);

  const credSchool = useMemo(
    () => superadminSchools.find((s) => s.id === credSchoolId) ?? null,
    [superadminSchools, credSchoolId]
  );

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return superadminSchools.filter((s) => {
      const matchStatus = statusFilter === 'Semua' || s.status === statusFilter;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        (s.admins ?? []).some((a) => a.email.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [superadminSchools, search, statusFilter]);

  const metrics = useMemo(() => {
    const total = superadminSchools.length;
    const active = superadminSchools.filter((s) => s.status === 'Aktif').length;
    const trial = superadminSchools.filter((s) => s.status === 'Trial').length;
    const suspended = superadminSchools.filter((s) => s.status === 'Suspended').length;
    const totalStudents = superadminSchools.reduce((sum, s) => sum + s.studentCount, 0);
    const totalQuota = superadminSchools.reduce((sum, s) => sum + s.studentQuota, 0);
    const totalAdmins = superadminSchools.reduce((sum, s) => sum + (s.admins?.length ?? 0), 0);
    return { total, active, trial, suspended, totalStudents, totalQuota, totalAdmins };
  }, [superadminSchools]);

  const showNotice = (msg: string) => {
    setFeedbackNotice(msg);
    window.setTimeout(() => setFeedbackNotice(null), 4200);
  };

  const resetCreateForm = () => {
    setFormName('');
    setFormSlug('');
    setSlugTouched(false);
    setFormLevel('SMA');
    setFormAccreditation('A (Unggul)');
    setFormPrincipal('');
    setFormAddress('');
    setFormPhone('');
    setFormEmail('');
    setFormAccent('#1E3A8A');
    setFormPlan('Pro');
    setFormQuota(500);
    setFormStatus('Aktif');
    setFormAdminName('');
    setFormAdminEmail('');
    setAdminEmailTouched(false);
    setCreateError(null);
  };

  const handleNameChange = (val: string) => {
    setFormName(val);
    if (!slugTouched) {
      const autoSlug = slugifyClient(val);
      setFormSlug(autoSlug);
      if (!adminEmailTouched && autoSlug) {
        setFormAdminEmail(`admin@${autoSlug}.${BASE_DOMAIN}`);
      }
    }
  };

  const handleSlugChange = (val: string) => {
    setSlugTouched(true);
    const cleaned = slugifyClient(val);
    setFormSlug(cleaned);
    if (!adminEmailTouched && cleaned) {
      setFormAdminEmail(`admin@${cleaned}.${BASE_DOMAIN}`);
    }
  };

  const handlePlanChange = (tier: PlanTier) => {
    setFormPlan(tier);
    const found = PLAN_TIERS.find((p) => p.tier === tier);
    if (found) setFormQuota(found.quota);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateBusy(true);
    setCreateError(null);

    const payload: CreateSchoolFormPayload = {
      name: formName.trim(),
      slug: formSlug.trim() || slugifyClient(formName),
      level: formLevel,
      accreditation: formAccreditation.trim() || 'A (Unggul)',
      principalName: formPrincipal.trim() || 'Kepala Sekolah',
      address: formAddress.trim() || 'Jl. Pendidikan No. 1, Indonesia',
      phone: formPhone.trim() || '(021) 700-1200',
      email: formEmail.trim() || `humas@${formSlug || 'sekolah'}.${BASE_DOMAIN}`,
      accentColor: formAccent,
      planTier: formPlan,
      studentQuota: formQuota,
      status: formStatus,
      adminFullName: formAdminName.trim(),
      adminEmail: formAdminEmail.trim(),
    };

    const res = await createSchool(payload);
    setCreateBusy(false);

    if (!res.ok) {
      setCreateError(res.error || 'Gagal membuat sekolah baru.');
      return;
    }

    setShowCreateModal(false);
    resetCreateForm();
    if (res.credential) {
      setIssuedCredential(res.credential);
    }
    showNotice(`Sekolah ${payload.name} berhasil ditambahkan dan siap digunakan.`);
  };

  const openEditModal = (school: SchoolTenantProfile) => {
    setEditingSchool({ ...school });
    setEditError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchool) return;
    setEditBusy(true);
    setEditError(null);

    const res = await updateSchool(editingSchool.id, {
      name: editingSchool.name,
      slug: editingSchool.slug,
      level: editingSchool.level,
      accreditation: editingSchool.accreditation,
      address: editingSchool.address,
      phone: editingSchool.phone,
      email: editingSchool.email,
      principalName: editingSchool.principalName,
      accentColor: editingSchool.accentColor,
      planTier: editingSchool.planTier,
      studentQuota: editingSchool.studentQuota,
      status: editingSchool.status,
    });

    setEditBusy(false);
    if (!res.ok) {
      setEditError(res.error || 'Gagal menyimpan perubahan.');
      return;
    }

    setEditingSchool(null);
    showNotice(`Pengaturan ${editingSchool.name} berhasil diperbarui.`);
  };

  const handleToggleSuspend = async () => {
    if (!suspendTarget) return;
    const nextStatus: SchoolStatus = suspendTarget.status === 'Suspended' ? 'Aktif' : 'Suspended';
    const res = await updateSchool(suspendTarget.id, { status: nextStatus });
    setSuspendTarget(null);
    if (res.ok) {
      showNotice(
        nextStatus === 'Suspended'
          ? `Akses ${suspendTarget.name} telah ditangguhkan (Suspended).`
          : `Layanan ${suspendTarget.name} telah diaktifkan kembali.`
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    const res = await deleteSchool(deleteTarget.id);
    setDeleteTarget(null);
    if (res.ok) {
      showNotice(`Tenant ${name} telah dihapus dari platform.`);
    }
  };

  const handleResetPassword = async (schoolId: number, adminId: number) => {
    setCredBusy(true);
    setCredError(null);
    const res = await resetAdminPassword(schoolId, adminId);
    setCredBusy(false);
    if (!res.ok) {
      setCredError(res.error || 'Gagal mereset sandi.');
      return;
    }
    if (res.credential) {
      setIssuedCredential(res.credential);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credSchool || !newAdminName.trim() || !newAdminEmail.trim()) return;
    setCredBusy(true);
    setCredError(null);
    const res = await addSchoolAdmin(credSchool.id, newAdminName.trim(), newAdminEmail.trim());
    setCredBusy(false);
    if (!res.ok) {
      setCredError(res.error || 'Gagal menambahkan staf admin.');
      return;
    }
    setNewAdminName('');
    setNewAdminEmail('');
    if (res.credential) {
      setIssuedCredential(res.credential);
    }
  };

  const handleCopyCredential = async (mode: 'all' | 'password') => {
    if (!issuedCredential) return;
    const portalUrl = `${window.location.origin}/?school=${issuedCredential.schoolSlug}`;
    const text =
      mode === 'password'
        ? issuedCredential.plainPassword
        : [
            `Kredensial Admin Sekolah — ${issuedCredential.schoolName}`,
            `Platform: Sangkara Edu`,
            `Portal Sekolah: ${portalUrl}`,
            `Nama Staf Admin: ${issuedCredential.adminName}`,
            `Email Login: ${issuedCredential.adminEmail}`,
            `Kata Sandi: ${issuedCredential.plainPassword}`,
          ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(mode);
      window.setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const openWaBillingModal = (school: SchoolTenantProfile) => {
    const tierMeta = PLAN_TIERS.find((p) => p.tier === school.planTier);
    setWaBillingSchool(school);
    setWaBillingAmount(tierMeta?.monthlyPriceIdr ?? 750000);
    setWaCopied(false);
  };

  const waBillingMessage = useMemo(() => {
    if (!waBillingSchool) return '';
    return [
      `Yth. Bapak/Ibu Pengelola ${waBillingSchool.name},`,
      '',
      `Berikut kami sampaikan informasi tagihan layanan platform Sangkara Edu untuk periode *${waBillingPeriod}*:`,
      `• Sekolah: ${waBillingSchool.name}`,
      `• Portal: https://${waBillingSchool.slug}.${BASE_DOMAIN}`,
      `• Paket Aktif: ${waBillingSchool.planTier} (Kuota hingga ${waBillingSchool.studentQuota} siswa)`,
      `• Nominal Tagihan: Rp ${waBillingAmount.toLocaleString('id-ID')}`,
      `• Pembayaran via: ${waPaymentNote}`,
      '',
      'Mohon kirimkan bukti transfer melalui balasan WhatsApp ini agar status langganan sekolah tetap aktif. Terima kasih atas kepercayaannya kepada Sangkara Edu.',
    ].join('\n');
  }, [waBillingSchool, waBillingPeriod, waBillingAmount, waPaymentNote]);

  const handleCopyWaBilling = async () => {
    if (!waBillingMessage) return;
    try {
      await navigator.clipboard.writeText(waBillingMessage);
      setWaCopied(true);
      window.setTimeout(() => setWaCopied(false), 2200);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleSaPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saNewPw !== saConfirmPw) {
      setSaPwError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setSaPwBusy(true);
    setSaPwError(null);
    const res = await changeSuperadminPassword(saCurrentPw, saNewPw);
    setSaPwBusy(false);
    if (!res.ok) {
      setSaPwError(res.error || 'Gagal memperbarui kata sandi Superadmin.');
      return;
    }
    setSaPwModalOpen(false);
    setSaCurrentPw('');
    setSaNewPw('');
    setSaConfirmPw('');
    showNotice('Kata sandi Superadmin berhasil diperbarui.');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center">
          <div>
            <p className="font-serif text-base font-semibold text-slate-900 tracking-tight">
              Sangkara Edu
            </p>
            <p className="text-[11px] text-slate-500">Superadmin Console</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Navigasi Superadmin">
          <button
            type="button"
            onClick={() => setActiveSection('tenants')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeSection === 'tenants'
                ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Tenant Sekolah</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('audits')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeSection === 'audits'
                ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4 shrink-0" />
            <span>Log Aktivitas Platform</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
          <div>
            <p className="text-xs font-semibold text-slate-900 truncate">
              {superadminUser?.displayName || 'Superadmin'}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">{superadminUser?.email}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSaPwError(null);
                setSaCurrentPw('');
                setSaNewPw('');
                setSaConfirmPw('');
                setSaPwModalOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{superadminUser?.hasPassword ? 'Ubah Sandi Superadmin' : 'Atur Sandi Superadmin'}</span>
            </button>
            <button
              type="button"
              onClick={returnToGateway}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Halaman Gerbang SaaS</span>
            </button>
            <button
              type="button"
              onClick={logoutSuperadmin}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-red-50 rounded-md transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Superadmin</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
            <span className="text-slate-400 hidden sm:inline">Sangkara Edu</span>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="font-semibold text-slate-900 truncate">
              {activeSection === 'tenants'
                ? 'Manajemen Tenant Sekolah'
                : 'Log Aktivitas Platform'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshSuperadminOverview()}
              disabled={loadingSuperadminData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingSuperadminData ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Segarkan</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetCreateForm();
                setShowCreateModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Sekolah Baru</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto space-y-6">
          {/* Mobile Section Tabs */}
          <div className="flex lg:hidden items-center justify-between gap-2 pb-2 border-b border-slate-200">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setActiveSection('tenants')}
                className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  activeSection === 'tenants' ? 'bg-[#1E3A8A] text-white' : 'text-slate-600'
                }`}
              >
                Tenant Sekolah
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('audits')}
                className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  activeSection === 'audits' ? 'bg-[#1E3A8A] text-white' : 'text-slate-600'
                }`}
              >
                Log Aktivitas
              </button>
            </div>
            <button
              type="button"
              onClick={returnToGateway}
              className="text-xs font-medium text-[#1E3A8A] cursor-pointer"
            >
              Gerbang
            </button>
          </div>

          {feedbackNotice && (
            <div className="bg-emerald-50 border border-emerald-200 text-[#14532D] px-4 py-3 rounded-md text-xs font-medium flex items-center justify-between gap-3">
              <span>{feedbackNotice}</span>
              <button
                type="button"
                onClick={() => setFeedbackNotice(null)}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 4-Column Tabular SaaS KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Total Sekolah Terdaftar</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
                {metrics.total}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                <span className="text-[#15803D] font-medium">{metrics.active} Aktif</span> ·{' '}
                {metrics.trial} Trial ·{' '}
                <span className={metrics.suspended > 0 ? 'text-[#B91C1C] font-medium' : ''}>
                  {metrics.suspended} Suspended
                </span>
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Okupansi Kuota Siswa</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
                {metrics.totalStudents}{' '}
                <span className="text-sm font-sans font-normal text-slate-500">
                  / {metrics.totalQuota.toLocaleString('id-ID')}
                </span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Akumulasi siswa lintas seluruh tenant
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Akun Admin Sekolah</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
                {metrics.totalAdmins}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Kredensial staf admin aktif terkelola
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Provisioning Template</p>
              <p className="text-lg font-semibold text-slate-900 mt-2">20 Modul Siap Demo</p>
              <p className="text-xs text-[#15803D] mt-1">
                Otomatis terisi saat sekolah baru dibuat
              </p>
            </div>
          </div>

          {activeSection === 'tenants' ? (
            <section className="space-y-4">
              {/* Filter Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama sekolah, subdomain, atau email admin..."
                    className="w-full bg-white border border-slate-300 rounded-md pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start sm:self-auto">
                  {(['Semua', 'Aktif', 'Trial', 'Suspended'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                        statusFilter === st
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tenants Table */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                        <th className="py-3 px-4 font-medium">Sekolah & Subdomain</th>
                        <th className="py-3 px-4 font-medium">Paket & Kuota Siswa</th>
                        <th className="py-3 px-4 font-medium">Admin Sekolah</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 font-medium text-right">Aksi Pengelolaan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loadingSuperadminData && superadminSchools.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                            Memuat data tenant sekolah...
                          </td>
                        </tr>
                      ) : filteredSchools.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                            Tidak ada sekolah yang cocok dengan filter pencarian.
                          </td>
                        </tr>
                      ) : (
                        filteredSchools.map((school) => {
                          const quotaPct = Math.min(
                            100,
                            Math.round((school.studentCount / Math.max(1, school.studentQuota)) * 100)
                          );
                          const primaryAdmin = school.admins?.[0];
                          const statusColor =
                            school.status === 'Aktif'
                              ? 'text-[#15803D]'
                              : school.status === 'Trial'
                              ? 'text-[#B45309]'
                              : 'text-[#B91C1C]';

                          return (
                            <tr key={school.id} className="hover:bg-slate-50/70">
                              <td className="py-3.5 px-4">
                                <div className="flex items-start gap-2.5">
                                  <span
                                    className="w-3 h-3 rounded-sm mt-1 shrink-0"
                                    style={{ backgroundColor: school.accentColor }}
                                    title={`Warna aksen ${school.accentColor}`}
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-900">{school.name}</p>
                                    <p className="font-mono text-xs text-slate-500 mt-0.5">
                                      {school.slug}.{BASE_DOMAIN} · {school.level}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3.5 px-4">
                                <p className="text-xs font-medium text-slate-900">
                                  {school.planTier}{' '}
                                  <span className="font-mono text-slate-500 tabular-nums">
                                    ({school.studentCount}/{school.studentQuota} siswa)
                                  </span>
                                </p>
                                <div className="w-36 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.max(4, quotaPct)}%`,
                                      backgroundColor:
                                        quotaPct >= 90 ? '#B91C1C' : school.accentColor,
                                    }}
                                  />
                                </div>
                              </td>

                              <td className="py-3.5 px-4">
                                {primaryAdmin ? (
                                  <div>
                                    <p className="text-xs font-medium text-slate-900">
                                      {primaryAdmin.fullName}
                                    </p>
                                    <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                                      {primaryAdmin.email}
                                      {(school.admins?.length ?? 0) > 1
                                        ? ` (+${(school.admins?.length ?? 1) - 1} lainnya)`
                                        : ''}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-400">Belum ada admin</span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className={`text-xs font-semibold ${statusColor}`}>
                                  {school.status}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void impersonateSchool(school.id)}
                                    title="Masuk langsung sebagai Admin sekolah ini"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded transition-colors cursor-pointer"
                                  >
                                    <UserCog className="w-3.5 h-3.5" />
                                    <span>Impersonasi</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCredSchoolId(school.id);
                                      setCredError(null);
                                      setNewAdminName('');
                                      setNewAdminEmail('');
                                    }}
                                    title="Kelola akun admin & reset sandi"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded transition-colors cursor-pointer"
                                  >
                                    <KeyRound className="w-3.5 h-3.5" />
                                    <span>Kredensial</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openWaBillingModal(school)}
                                    title="Salin pesan tagihan manual via WhatsApp"
                                    className="p-1.5 text-slate-500 hover:text-[#15803D] cursor-pointer"
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openSchoolPublicPortal(school.slug)}
                                    title="Buka halaman publik sekolah"
                                    className="p-1.5 text-slate-500 hover:text-[#1E3A8A] cursor-pointer"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEditModal(school)}
                                    title="Edit identitas, tema & paket"
                                    className="p-1.5 text-slate-500 hover:text-[#1E3A8A] cursor-pointer"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setSuspendTarget(school)}
                                    title={
                                      school.status === 'Suspended'
                                        ? 'Aktifkan kembali sekolah'
                                        : 'Tangguhkan (Suspend) sekolah'
                                    }
                                    className={`p-1.5 cursor-pointer ${
                                      school.status === 'Suspended'
                                        ? 'text-[#15803D] hover:text-emerald-800'
                                        : 'text-amber-600 hover:text-amber-800'
                                    }`}
                                  >
                                    {school.status === 'Suspended' ? (
                                      <PlayCircle className="w-4 h-4" />
                                    ) : (
                                      <PauseCircle className="w-4 h-4" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(school)}
                                    title="Hapus tenant sekolah"
                                    className="p-1.5 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                  Log Aktivitas Platform Sangkara Edu
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rekaman pembuatan sekolah, perubahan paket, penangguhan, reset sandi, dan sesi
                  impersonasi.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                      <th className="py-3 px-4 font-medium">Waktu</th>
                      <th className="py-3 px-4 font-medium">Aktor</th>
                      <th className="py-3 px-4 font-medium">Aksi</th>
                      <th className="py-3 px-4 font-medium">Sekolah Sasaran</th>
                      <th className="py-3 px-4 font-medium">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {platformAuditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                          Belum ada rekaman aktivitas platform.
                        </td>
                      </tr>
                    ) : (
                      platformAuditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                            {formatIsoTime(log.createdAt)}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                            {log.actorEmail}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold text-slate-900 whitespace-nowrap">
                            {log.action}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-[#1E3A8A] whitespace-nowrap">
                            {log.targetSchoolName}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">{log.detail}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* WIZARD MODAL: TAMBAH SEKOLAH BARU */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full p-6 shadow-2xl my-auto max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Provisioning Tenant Baru · Sangkara Edu</p>
                <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                  Tambah Sekolah & Terbitkan Kredensial Admin
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Tutup modal"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-6">
              {/* Section 1: School Identity */}
              <div className="space-y-4">
                <p className="text-xs font-semibold text-slate-900">1. Identitas & Tema Sekolah</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nama Resmi Sekolah *
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="Contoh: SMA Harapan Bangsa"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Jenjang</label>
                    <select
                      value={formLevel}
                      onChange={(e) => setFormLevel(e.target.value as SchoolLevel)}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    >
                      <option value="SMA">SMA</option>
                      <option value="SMK">SMK</option>
                      <option value="MA">MA</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Subdomain Tenant *
                    </label>
                    <div className="flex items-center border border-slate-300 rounded-md overflow-hidden focus-within:border-[#1E3A8A]">
                      <input
                        type="text"
                        required
                        value={formSlug}
                        onChange={(e) => handleSlugChange(e.target.value)}
                        placeholder="sma-harapan-bangsa"
                        className="flex-1 min-w-0 px-3 py-2 text-sm font-mono focus:outline-none"
                      />
                      <span className="px-2.5 py-2 bg-slate-50 border-l border-slate-200 text-xs font-mono text-slate-500 whitespace-nowrap">
                        .{BASE_DOMAIN}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Kepala Sekolah
                    </label>
                    <input
                      type="text"
                      value={formPrincipal}
                      onChange={(e) => setFormPrincipal(e.target.value)}
                      placeholder="Contoh: Drs. Hendra Wijaya, M.Pd."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Alamat Kampus Sekolah
                    </label>
                    <input
                      type="text"
                      value={formAddress}
                      onChange={(e) => setFormAddress(e.target.value)}
                      placeholder="Jl. Merdeka Raya No. 45, Bandung"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Akreditasi
                    </label>
                    <input
                      type="text"
                      value={formAccreditation}
                      onChange={(e) => setFormAccreditation(e.target.value)}
                      placeholder="A (Unggul)"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Telepon Sekolah
                    </label>
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="(022) 420-8811"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Warna Aksen Portal Sekolah
                    </label>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {SCHOOL_ACCENT_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setFormAccent(preset.hex)}
                          title={preset.label}
                          className={`w-7 h-7 rounded border-2 transition-transform cursor-pointer ${
                            formAccent === preset.hex
                              ? 'border-slate-900 scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Pilih warna kustom"
                        value={formAccent}
                        onChange={(e) => setFormAccent(e.target.value)}
                        className="w-7 h-7 border border-slate-300 rounded cursor-pointer p-0.5"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Plan & Quota */}
              <div className="pt-4 border-t border-slate-200 space-y-4">
                <p className="text-xs font-semibold text-slate-900">
                  2. Paket Langganan, Kuota Siswa & Status
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PLAN_TIERS.map((p) => {
                    const selected = formPlan === p.tier;
                    return (
                      <button
                        key={p.tier}
                        type="button"
                        onClick={() => handlePlanChange(p.tier)}
                        className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#1E3A8A] bg-[#1E3A8A]/[0.05]'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900">{p.tier}</p>
                        <p className="font-mono text-xs text-[#1E3A8A] mt-0.5 tabular-nums">
                          Kuota {p.quota.toLocaleString('id-ID')} siswa
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">{p.description}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Batas Kuota Siswa
                    </label>
                    <input
                      type="number"
                      min={20}
                      max={10000}
                      value={formQuota}
                      onChange={(e) => setFormQuota(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono tabular-nums focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Status Awal Layanan
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as SchoolStatus)}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Trial">Trial</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3: First School Admin Credential */}
              <div className="pt-4 border-t border-slate-200 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    3. Akun Admin Sekolah Pertama
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kata sandi awal akan dibuat otomatis oleh server dan ditampilkan satu kali
                    setelah sekolah selesai dibuat.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nama Staf Admin Sekolah *
                    </label>
                    <input
                      type="text"
                      required
                      value={formAdminName}
                      onChange={(e) => setFormAdminName(e.target.value)}
                      placeholder="Contoh: Rina Kartika, S.Kom."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Email Login Admin *
                    </label>
                    <input
                      type="email"
                      required
                      value={formAdminEmail}
                      onChange={(e) => {
                        setAdminEmailTouched(true);
                        setFormAdminEmail(e.target.value);
                      }}
                      placeholder={`admin@sma-harapan.${BASE_DOMAIN}`}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {createError && (
                <p
                  role="alert"
                  className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2"
                >
                  {createError}
                </p>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
                <p className="text-[11px] text-slate-500">
                  Otomatis menyertakan template sampel 20 modul siap demo.
                </p>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={createBusy}
                    className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {createBusy ? 'Membuat Sekolah...' : 'Buat Sekolah & Kredensial'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT PROFIL, TEMA & PAKET SEKOLAH */}
      {editingSchool && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingSchool(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 shadow-2xl my-auto max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Pengaturan Tenant — {editingSchool.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingSchool(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    required
                    value={editingSchool.name}
                    onChange={(e) =>
                      setEditingSchool({ ...editingSchool, name: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Subdomain</label>
                  <input
                    type="text"
                    required
                    value={editingSchool.slug}
                    onChange={(e) =>
                      setEditingSchool({ ...editingSchool, slug: slugifyClient(e.target.value) })
                    }
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Paket</label>
                  <select
                    value={editingSchool.planTier}
                    onChange={(e) => {
                      const tier = e.target.value as PlanTier;
                      const def = PLAN_TIERS.find((p) => p.tier === tier);
                      setEditingSchool({
                        ...editingSchool,
                        planTier: tier,
                        studentQuota: def ? def.quota : editingSchool.studentQuota,
                      });
                    }}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  >
                    <option value="Starter">Starter</option>
                    <option value="Pro">Pro</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Kuota Siswa
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={10000}
                    value={editingSchool.studentQuota}
                    onChange={(e) =>
                      setEditingSchool({
                        ...editingSchool,
                        studentQuota: Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono tabular-nums focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                  <select
                    value={editingSchool.status}
                    onChange={(e) =>
                      setEditingSchool({
                        ...editingSchool,
                        status: e.target.value as SchoolStatus,
                      })
                    }
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Trial">Trial</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={editingSchool.principalName}
                  onChange={(e) =>
                    setEditingSchool({ ...editingSchool, principalName: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Alamat</label>
                <input
                  type="text"
                  value={editingSchool.address}
                  onChange={(e) =>
                    setEditingSchool({ ...editingSchool, address: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Warna Aksen Sekolah
                </label>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {SCHOOL_ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() =>
                        setEditingSchool({ ...editingSchool, accentColor: preset.hex })
                      }
                      className={`w-7 h-7 rounded border-2 cursor-pointer ${
                        editingSchool.accentColor === preset.hex
                          ? 'border-slate-900 scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={editingSchool.accentColor}
                    onChange={(e) =>
                      setEditingSchool({ ...editingSchool, accentColor: e.target.value })
                    }
                    className="w-7 h-7 border border-slate-300 rounded cursor-pointer p-0.5"
                  />
                </div>
              </div>

              {editError && (
                <p className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {editError}
                </p>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingSchool(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md cursor-pointer"
                >
                  {editBusy ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: KELOLA KREDENSIAL & RESET SANDI ADMIN SEKOLAH */}
      {credSchool && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setCredSchoolId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 shadow-2xl my-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Manajemen Akses Staf Admin</p>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                  Kredensial Admin — {credSchool.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCredSchoolId(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-slate-700">Akun Admin Terdaftar</p>
              {(credSchool.admins ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada akun admin terdaftar.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                  {(credSchool.admins ?? []).map((adm) => (
                    <div
                      key={adm.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{adm.fullName}</p>
                        <p className="font-mono text-xs text-slate-600 truncate">{adm.email}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Login terakhir: {formatIsoTime(adm.lastLoginAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={credBusy}
                        onClick={() => void handleResetPassword(credSchool.id, adm.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Reset Sandi</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleAddAdmin}
              className="pt-4 border-t border-slate-200 space-y-3"
            >
              <p className="text-xs font-semibold text-slate-900">
                Tambah Staf Admin Baru untuk Sekolah Ini
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Nama lengkap staf admin"
                  className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder={`staf@${credSchool.slug}.${BASE_DOMAIN}`}
                  className="border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              {credError && (
                <p className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {credError}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={credBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Terbitkan Kredensial Baru</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SERAH TERIMA KREDENSIAL (SEKALI TAMPIL) */}
      {issuedCredential && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {issuedCredential.isReset
                    ? 'Kata Sandi Admin Berhasil Direset'
                    : 'Kredensial Admin Sekolah Diterbitkan'}
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Salin kredensial di bawah ini sekarang dan serahkan kepada staf Admin{' '}
                  <strong>{issuedCredential.schoolName}</strong>. Demi keamanan, kata sandi tidak
                  dapat dilihat kembali setelah jendela ini ditutup.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Sekolah</span>
                <span className="font-semibold text-slate-900 text-right">
                  {issuedCredential.schoolName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Portal Subdomain</span>
                <span className="font-mono text-slate-800">
                  {issuedCredential.schoolSlug}.{BASE_DOMAIN}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Email Login Admin</span>
                <span className="font-mono font-semibold text-slate-900">
                  {issuedCredential.adminEmail}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-4">
                <span className="text-slate-500">Kata Sandi Awal</span>
                <div className="flex items-center gap-2">
                  <code className="font-mono text-sm font-semibold text-[#1E3A8A] bg-white border border-slate-300 px-2.5 py-1 rounded">
                    {issuedCredential.plainPassword}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyCredential('password')}
                    className="p-1.5 border border-slate-300 bg-white hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
                    title="Salin kata sandi"
                  >
                    {copiedField === 'password' ? (
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => void handleCopyCredential('all')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md cursor-pointer"
              >
                {copiedField === 'all' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Kredensial Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Paket Kredensial</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIssuedCredential(null)}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
              >
                Selesai & Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Suspend / Activate */}
      <ConfirmDialog
        open={Boolean(suspendTarget)}
        title={
          suspendTarget?.status === 'Suspended'
            ? 'Aktifkan Kembali Layanan Sekolah'
            : 'Tangguhkan (Suspend) Akses Sekolah'
        }
        description={
          suspendTarget?.status === 'Suspended'
            ? `Portal publik dan akses login Admin untuk ${suspendTarget?.name} akan dibuka kembali.`
            : `Jika ditangguhkan, Portal Publik dan akses login Admin Sekolah ${suspendTarget?.name} akan diblokir sementara hingga Anda mengaktifkannya kembali.`
        }
        confirmLabel={suspendTarget?.status === 'Suspended' ? 'Aktifkan Sekolah' : 'Tangguhkan'}
        onConfirm={() => void handleToggleSuspend()}
        onCancel={() => setSuspendTarget(null)}
      />

      {/* Manual WhatsApp Billing Message Modal */}
      {waBillingSchool && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setWaBillingSchool(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wa-billing-title"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Penagihan Manual · WhatsApp</p>
                <h2 id="wa-billing-title" className="text-base font-semibold text-slate-900 mt-0.5">
                  Template Tagihan — {waBillingSchool.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setWaBillingSchool(null)}
                aria-label="Tutup template tagihan"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Periode Tagihan
                </label>
                <input
                  type="text"
                  value={waBillingPeriod}
                  onChange={(e) => setWaBillingPeriod(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-1.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={waBillingAmount}
                  onChange={(e) => setWaBillingAmount(Number(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-md px-3 py-1.5 text-sm font-mono tabular-nums focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tujuan Pembayaran / Rekening
              </label>
              <input
                type="text"
                value={waPaymentNote}
                onChange={(e) => setWaPaymentNote(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3 py-1.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-700 mb-1">Pratinjau Pesan WhatsApp</p>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3.5 leading-relaxed max-h-52 overflow-y-auto">
                {waBillingMessage}
              </pre>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-slate-500">
                Kontak sekolah: {waBillingSchool.phone}
              </p>
              <button
                type="button"
                onClick={() => void handleCopyWaBilling()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#14532D] hover:bg-[#0F3F22] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {waCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Pesan WA Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Pesan WhatsApp</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Superadmin Change / Set Password Modal */}
      {saPwModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setSaPwModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sa-pw-modal-title"
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <h2 id="sa-pw-modal-title" className="font-serif text-lg font-semibold text-slate-900">
                  {superadminUser?.hasPassword ? 'Ubah Kata Sandi Superadmin' : 'Atur Kata Sandi Superadmin'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{superadminUser?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSaPwModalOpen(false)}
                aria-label="Tutup dialog sandi Superadmin"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaPasswordSubmit} className="mt-4 space-y-3.5">
              {superadminUser?.hasPassword && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kata Sandi Saat Ini
                  </label>
                  <input
                    type="password"
                    required
                    value={saCurrentPw}
                    onChange={(e) => setSaCurrentPw(e.target.value)}
                    placeholder="Masukkan kata sandi aktif"
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={saNewPw}
                  onChange={(e) => setSaNewPw(e.target.value)}
                  placeholder="Min. 8 karakter (huruf & angka)"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={saConfirmPw}
                  onChange={(e) => setSaConfirmPw(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              {saPwError && (
                <p
                  role="alert"
                  className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2"
                >
                  {saPwError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSaPwModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saPwBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{saPwBusy ? 'Menyimpan...' : 'Simpan Sandi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Tenant */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Permanen Tenant Sekolah"
        description={`Menghapus "${deleteTarget?.name ?? ''}" akan menghapus seluruh data 20 modul ruang kerja dan seluruh akun Admin sekolah tersebut secara permanen.`}
        confirmLabel="Hapus Sekolah"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
