import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCheck,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileSignature,
  GraduationCap,
  HeartPulse,
  KeyRound,
  LogOut,
  Megaphone,
  Menu,
  MonitorCheck,
  Newspaper,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSaas } from '../../context/SaasContext';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { BASE_DOMAIN } from '../../types/saas';
import { InternalTab, UserRole } from '../../types/school';
import { AlumniTracerView } from './AlumniTracerView';
import { AnnouncementsCounselingView } from './AnnouncementsCounselingView';
import { AssignmentsView } from './AssignmentsView';
import { AttendanceView } from './AttendanceView';
import { AutoScheduleView } from './AutoScheduleView';
import { CalendarAuditView } from './CalendarAuditView';
import { CbtExamView } from './CbtExamView';
import { CmsArticlesView } from './CmsArticlesView';
import { CommandNavEntry, CommandPaletteModal } from './CommandPaletteModal';
import { CurriculumView } from './CurriculumView';
import { DashboardAnalytics } from './DashboardAnalytics';
import { DirectoryView } from './DirectoryView';
import { ExtracurricularUksView } from './ExtracurricularUksView';
import { FacilitiesView } from './FacilitiesView';
import { FinanceSppView } from './FinanceSppView';
import { GradingView } from './GradingView';
import { LettersView } from './LettersView';
import { LibraryView } from './LibraryView';
import { PpdbAdminView } from './PpdbAdminView';
import { StudentIdCardModal } from './StudentIdCardModal';

interface NavGroup {
  label: string;
  items: Array<{
    id: InternalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: UserRole[];
  }>;
}

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  meta: string;
  tab: InternalTab;
  tone: 'info' | 'warning' | 'urgent';
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Ringkasan',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard Analitik',
        icon: BarChart3,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'calendar',
        label: 'Kalender & Audit Log',
        icon: CalendarDays,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
    ],
  },
  {
    label: 'Civitas & Penerimaan',
    items: [
      {
        id: 'ppdb',
        label: 'Seleksi PPDB Online',
        icon: UserPlus,
        roles: ['admin'],
      },
      {
        id: 'students',
        label: 'Data Siswa',
        icon: GraduationCap,
        roles: ['admin', 'teacher'],
      },
      {
        id: 'teachers',
        label: 'Data Guru',
        icon: Users,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'staff',
        label: 'Data Staf',
        icon: Briefcase,
        roles: ['admin'],
      },
      {
        id: 'alumni',
        label: 'Alumni & Tracer PTN',
        icon: Award,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
    ],
  },
  {
    label: 'Akademik & Kurikulum',
    items: [
      {
        id: 'attendance',
        label: 'Absensi & Jurnal Guru',
        icon: UserCheck,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'curriculum',
        label: 'RPP & Modul Ajar',
        icon: BookOpen,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'assignments',
        label: 'Tugas & Pengumpulan',
        icon: FileCheck2,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'cbt',
        label: 'Ujian Online (CBT)',
        icon: MonitorCheck,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'grading',
        label: 'Penilaian & e-Rapor P5',
        icon: ClipboardCheck,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'schedule',
        label: 'Jadwal Otomatis',
        icon: CalendarClock,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
    ],
  },
  {
    label: 'Layanan, Ekskul & Redaksi',
    items: [
      {
        id: 'extracurricular',
        label: 'Ekskul & UKS',
        icon: HeartPulse,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'letters',
        label: 'Persuratan (e-Surat)',
        icon: FileSignature,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'facilities',
        label: 'Sarpras & Reservasi Lab',
        icon: Building2,
        roles: ['admin', 'teacher', 'student'],
      },
      {
        id: 'finance',
        label: 'Pembayaran SPP',
        icon: CreditCard,
        roles: ['admin', 'parent', 'student'],
      },
      {
        id: 'library',
        label: 'Perpustakaan',
        icon: BookMarked,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'announcements',
        label: 'Pengumuman & BK',
        icon: Megaphone,
        roles: ['admin', 'teacher', 'student', 'parent'],
      },
      {
        id: 'cms',
        label: 'Redaksi & Moderasi',
        icon: Newspaper,
        roles: ['admin', 'teacher'],
      },
    ],
  },
];

const TAB_TITLES: Record<InternalTab, string> = {
  dashboard: 'Dashboard Analitik',
  calendar: 'Kalender Akademik & Audit Log',
  ppdb: 'Seleksi PPDB Online',
  students: 'Data Siswa & Siklus Akademik',
  teachers: 'Data Guru',
  staff: 'Data Staf',
  alumni: 'Portal Alumni & Tracer Study PTN',
  attendance: 'Absensi Real-Time & Jurnal Mengajar',
  curriculum: 'RPP & Modul Ajar',
  assignments: 'Tugas & Pengumpulan',
  cbt: 'Ujian Online (CBT) & Bank Soal',
  grading: 'Penilaian Kurikulum Merdeka & e-Rapor P5',
  schedule: 'Jadwal Otomatis',
  extracurricular: 'Ekstrakurikuler & Catatan UKS',
  letters: 'Persuratan Digital (e-Surat)',
  facilities: 'Sarana Prasarana & Reservasi Ruang',
  finance: 'Pembayaran SPP & Kuitansi',
  library: 'Perpustakaan & Sirkulasi',
  announcements: 'Pengumuman & Catatan BK',
  cms: 'Redaksi Artikel & Moderasi',
};

const ROLES: Array<{ id: UserRole; label: string }> = [
  { id: 'admin', label: 'Admin' },
  { id: 'teacher', label: 'Guru' },
  { id: 'student', label: 'Siswa' },
  { id: 'parent', label: 'Orang Tua' },
];

export function InternalLayout() {
  const {
    tenantSession,
    logoutTenantSession,
    workspaceConflict,
    reloadLatestWorkspace,
    changeMyPassword,
  } = useSaas();
  const {
    tenantSchool,
    activeRole,
    setActiveRole,
    activeTab,
    setActiveTab,
    setPortalMode,
    resetSimulation,
    pushToast,
    academicCycle,
    readNotificationIds,
    markNotificationsRead,
    tuitionBills,
    ppdbApplicants,
    officialLetters,
    uksVisits,
    cbtExams,
    cbtAttempts,
    submissions,
    academicEvents,
  } = useSchool();

  const schoolName = tenantSchool?.name ?? 'SMA Cendekia Nusantara';
  const schoolAccent = tenantSchool?.accentColor ?? '#1E3A8A';
  const isImpersonating = tenantSession?.mode === 'impersonation';
  const canSwitchRoles = !tenantSession || isImpersonating || tenantSession.role === 'admin';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [idCardStudentId, setIdCardStudentId] = useState<string | null>(null);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      setPwError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setPwBusy(true);
    setPwError(null);
    const res = await changeMyPassword(currentPw, newPw);
    setPwBusy(false);
    if (!res.ok) {
      setPwError(res.error || 'Gagal mengganti kata sandi.');
      return;
    }
    setPwModalOpen(false);
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    pushToast('Kata sandi diperbarui', 'Gunakan kata sandi baru pada sesi login berikutnya.');
  };

  const persona = ROLE_PERSONAS[activeRole];

  const commandNavEntries = useMemo<CommandNavEntry[]>(
    () =>
      NAV_GROUPS.flatMap((group) =>
        group.items.map((item) => ({
          id: item.id,
          label: item.label,
          group: group.label,
          roles: item.roles,
        }))
      ),
    []
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNotifOpen(false);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openIdCard = (studentId?: string) => {
    setIdCardStudentId(studentId ?? null);
    setIdCardOpen(true);
  };

  // Dynamic role-aware centralized notifications
  const notifications = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];

    if (activeRole === 'admin') {
      const pendingPpdb = ppdbApplicants.filter(
        (p) => p.status === 'Menunggu Verifikasi' || p.status === 'Perlu Perbaikan'
      );
      if (pendingPpdb.length > 0) {
        list.push({
          id: `adm-ppdb-${pendingPpdb.length}`,
          title: `${pendingPpdb.length} pendaftar PPDB menunggu tindak lanjut`,
          detail: 'Verifikasi berkas dan penempatan kelas calon peserta didik baru.',
          meta: 'Seleksi PPDB',
          tab: 'ppdb',
          tone: 'info',
        });
      }

      const pendingLetters = officialLetters.filter((l) => l.status === 'Menunggu Persetujuan');
      if (pendingLetters.length > 0) {
        list.push({
          id: `adm-letter-${pendingLetters.length}`,
          title: `${pendingLetters.length} pengajuan e-Surat menunggu pengesahan`,
          detail: `${pendingLetters[0].type} atas nama ${pendingLetters[0].studentName}.`,
          meta: 'Persuratan Digital',
          tab: 'letters',
          tone: 'warning',
        });
      }

      const unpaidBills = tuitionBills.filter((b) => b.status !== 'Lunas');
      if (unpaidBills.length > 0) {
        list.push({
          id: `adm-spp-${unpaidBills.length}`,
          title: `${unpaidBills.length} tagihan SPP belum lunas`,
          detail: 'Pantau status pembayaran dan cetak kuitansi pelunasan.',
          meta: 'Keuangan SPP',
          tab: 'finance',
          tone: 'warning',
        });
      }

      const activeUks = uksVisits.filter((v) => v.status !== 'Kembali ke Kelas');
      if (activeUks.length > 0) {
        list.push({
          id: `adm-uks-${activeUks.length}`,
          title: `${activeUks.length} siswa sedang dalam pemantauan UKS`,
          detail: `${activeUks[0].studentName} (${activeUks[0].classGroup}) — ${activeUks[0].complaint}`,
          meta: 'Layanan UKS',
          tab: 'extracurricular',
          tone: 'urgent',
        });
      }
    }

    if (activeRole === 'teacher') {
      const ungradedSubs = submissions.filter((s) => s.status === 'Terkumpul');
      if (ungradedSubs.length > 0) {
        list.push({
          id: `tch-sub-${ungradedSubs.length}`,
          title: `${ungradedSubs.length} pengumpulan tugas menunggu penilaian`,
          detail: 'Berikan skor dan umpan balik terintegrasi ke e-Rapor.',
          meta: 'Tugas & Pengumpulan',
          tab: 'assignments',
          tone: 'warning',
        });
      }

      const activeUks = uksVisits.filter((v) => v.status !== 'Kembali ke Kelas');
      if (activeUks.length > 0) {
        list.push({
          id: `tch-uks-${activeUks.length}`,
          title: `Pemantauan UKS: ${activeUks[0].studentName}`,
          detail: `${activeUks[0].classGroup} · ${activeUks[0].complaint}`,
          meta: 'Catatan UKS',
          tab: 'extracurricular',
          tone: 'urgent',
        });
      }

      const activeExams = cbtExams.filter((e) => e.status === 'Aktif');
      if (activeExams.length > 0) {
        list.push({
          id: `tch-cbt-${activeExams.length}`,
          title: `${activeExams.length} paket Ujian CBT sedang aktif`,
          detail: `Terbaru: ${activeExams[0].title} (${activeExams[0].classGroup})`,
          meta: 'Ujian Online CBT',
          tab: 'cbt',
          tone: 'info',
        });
      }
    }

    if (activeRole === 'student' || activeRole === 'parent') {
      const unpaidMine = tuitionBills.filter(
        (b) => b.studentId === 'stu-1' && b.status !== 'Lunas'
      );
      if (unpaidMine.length > 0) {
        list.push({
          id: `sp-spp-${unpaidMine[0].id}`,
          title: `Tagihan ${unpaidMine[0].periodLabel} menunggu pembayaran`,
          detail: `Jatuh tempo ${unpaidMine[0].dueDate} · Rp ${unpaidMine[0].amount.toLocaleString('id-ID')}`,
          meta: 'Keuangan SPP',
          tab: 'finance',
          tone: 'warning',
        });
      }

      const myUks = uksVisits.filter(
        (v) => v.studentId === 'stu-1' && v.status !== 'Kembali ke Kelas'
      );
      if (myUks.length > 0) {
        list.push({
          id: `sp-uks-${myUks[0].id}`,
          title: 'Catatan kunjungan UKS aktif untuk Ananda Aulia',
          detail: `${myUks[0].complaint} — ${myUks[0].actionTaken}`,
          meta: 'Layanan UKS',
          tab: 'extracurricular',
          tone: 'urgent',
        });
      }

      const unattemptedCbt = cbtExams.filter(
        (exam) =>
          exam.status === 'Aktif' &&
          exam.classGroup === 'XI MIPA 1' &&
          !cbtAttempts.some((a) => a.examId === exam.id && a.studentId === 'stu-1')
      );
      if (unattemptedCbt.length > 0) {
        list.push({
          id: `sp-cbt-${unattemptedCbt[0].id}`,
          title: `Ujian CBT tersedia: ${unattemptedCbt[0].subject}`,
          detail: `${unattemptedCbt[0].title} · Durasi ${unattemptedCbt[0].durationMinutes} menit`,
          meta: 'Ujian Online CBT',
          tab: 'cbt',
          tone: 'info',
        });
      }

      const approvedLetters = officialLetters.filter(
        (l) => l.studentId === 'stu-1' && l.status === 'Terbit'
      );
      if (approvedLetters.length > 0) {
        list.push({
          id: `sp-letter-${approvedLetters[0].id}`,
          title: `e-Surat telah terbit: ${approvedLetters[0].type}`,
          detail: `Nomor ${approvedLetters[0].letterNumber} siap dicetak.`,
          meta: 'Persuratan Digital',
          tab: 'letters',
          tone: 'info',
        });
      }
    }

    if (academicEvents.length > 0) {
      const nextEv = academicEvents[0];
      list.push({
        id: `cal-${nextEv.id}`,
        title: `Agenda Kalender: ${nextEv.title}`,
        detail: `${nextEv.dateLabel} · ${nextEv.category}`,
        meta: 'Kalender Akademik',
        tab: 'calendar',
        tone: 'info',
      });
    }

    return list;
  }, [
    activeRole,
    ppdbApplicants,
    officialLetters,
    tuitionBills,
    uksVisits,
    submissions,
    cbtExams,
    cbtAttempts,
    academicEvents,
  ]);

  const unreadIds = useMemo(
    () => notifications.map((n) => n.id).filter((id) => !readNotificationIds.includes(id)),
    [notifications, readNotificationIds]
  );

  const handleRoleSwitch = (role: UserRole) => {
    setActiveRole(role);
    setNotifOpen(false);
    const allowedTabs = NAV_GROUPS.flatMap((g) => g.items)
      .filter((item) => item.roles.includes(role))
      .map((item) => item.id);
    if (!allowedTabs.includes(activeTab)) {
      setActiveTab('dashboard');
    }
    pushToast(
      `Mode simulasi: ${ROLE_PERSONAS[role].shortLabel}`,
      `Masuk sebagai ${ROLE_PERSONAS[role].name} (${ROLE_PERSONAS[role].title}).`,
      'default'
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardAnalytics onOpenIdCard={openIdCard} />;
      case 'calendar':
        return <CalendarAuditView />;
      case 'ppdb':
        return <PpdbAdminView />;
      case 'students':
        return <DirectoryView mode="students" onOpenIdCard={openIdCard} />;
      case 'teachers':
        return <DirectoryView mode="teachers" />;
      case 'staff':
        return <DirectoryView mode="staff" />;
      case 'alumni':
        return <AlumniTracerView />;
      case 'attendance':
        return <AttendanceView />;
      case 'curriculum':
        return <CurriculumView />;
      case 'assignments':
        return <AssignmentsView />;
      case 'cbt':
        return <CbtExamView />;
      case 'grading':
        return <GradingView />;
      case 'schedule':
        return <AutoScheduleView />;
      case 'extracurricular':
        return <ExtracurricularUksView />;
      case 'letters':
        return <LettersView />;
      case 'facilities':
        return <FacilitiesView />;
      case 'finance':
        return <FinanceSppView />;
      case 'library':
        return <LibraryView />;
      case 'announcements':
        return <AnnouncementsCounselingView />;
      case 'cms':
        return <CmsArticlesView />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="text-left min-w-0 cursor-pointer flex items-center gap-2.5"
        >
          <span
            className="w-2.5 h-7 rounded-sm shrink-0"
            style={{ backgroundColor: schoolAccent }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <span className="block font-serif text-sm font-semibold text-slate-900 tracking-tight whitespace-nowrap truncate">
              {schoolName}
            </span>
            <span className="block text-[11px] text-slate-500 tabular-nums truncate">
              TA {academicCycle.academicYear} · {academicCycle.semester}
              {tenantSchool ? ` · ${tenantSchool.planTier}` : ''}
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu"
          className="lg:hidden p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Navigasi sistem manajemen sekolah"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(activeRole));
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label}>
              <p className="px-3 text-[11px] font-medium text-slate-400 mb-1.5">{group.label}</p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Authenticated Session & Persona Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-2.5 shrink-0">
        <div>
          <p className="text-xs font-semibold text-slate-900 truncate">
            {tenantSession ? tenantSession.adminName : persona.name}
          </p>
          <p className="text-[11px] text-slate-500 truncate mt-0.5">
            {tenantSession ? tenantSession.adminEmail : persona.title}
          </p>
          {tenantSchool && (
            <p className="font-mono text-[10px] text-slate-400 truncate mt-0.5">
              {tenantSchool.slug}.{BASE_DOMAIN}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setPortalMode('public')}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Portal Publik Sekolah</span>
        </button>

        {tenantSession && !isImpersonating && (
          <button
            type="button"
            onClick={() => {
              setPwError(null);
              setCurrentPw('');
              setNewPw('');
              setConfirmPw('');
              setPwModalOpen(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Ganti Kata Sandi</span>
          </button>
        )}

        {tenantSession && (
          <button
            type="button"
            onClick={() =>
              logoutTenantSession(isImpersonating ? 'superadmin' : 'gateway')
            }
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium border border-slate-200 bg-slate-100 hover:bg-slate-200/70 text-slate-700 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isImpersonating ? 'Akhiri Impersonasi' : 'Keluar Sesi'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden flex no-print"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="w-64 max-w-[82vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Unmistakable Superadmin Impersonation Strip */}
        {isImpersonating && (
          <div className="bg-amber-950 text-amber-50 px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs no-print">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-medium truncate">
                Mode Impersonasi Superadmin · Anda sedang mengakses ruang kerja{' '}
                <strong className="font-semibold text-white">{schoolName}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => logoutTenantSession('superadmin')}
              className="px-3 py-1 text-xs font-medium bg-amber-500 hover:bg-amber-400 text-amber-950 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kembali ke Superadmin Console
            </button>
          </div>
        )}

        {/* Concurrent Edit Conflict Guard Strip */}
        {workspaceConflict && (
          <div
            role="alert"
            className="bg-red-950 text-red-50 px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs no-print"
          >
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert className="w-4 h-4 text-red-300 shrink-0" />
              <span className="font-medium">{workspaceConflict}</span>
            </div>
            <button
              type="button"
              onClick={() => void reloadLatestWorkspace()}
              className="px-3 py-1 text-xs font-medium bg-white hover:bg-red-50 text-red-950 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Muat Data Terbaru
            </button>
          </div>
        )}

        {/* Contextual Workspace Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 hidden xl:inline whitespace-nowrap truncate max-w-[200px]">
                {schoolName}
              </span>
              <span className="text-slate-300 hidden xl:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Global Search / Command Palette Trigger (Ctrl+K / Cmd+K) */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setCommandOpen(true);
              }}
              aria-label="Pencarian cepat (Ctrl+K)"
              className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden md:inline text-xs">Cari cepat…</span>
              <kbd className="hidden lg:inline-block font-mono text-[10px] text-slate-400 border border-slate-200 bg-white px-1.5 py-0.5 rounded">
                Ctrl K
              </kbd>
            </button>

            {/* Centralized Notification Bell Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Pusat notifikasi"
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-9 h-9 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadIds.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#B91C1C] text-white font-mono text-[10px] font-semibold rounded-sm flex items-center justify-center tabular-nums">
                    {unreadIds.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Pusat Notifikasi · {persona.shortLabel}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {unreadIds.length} belum dibaca dari {notifications.length} item
                        </p>
                      </div>
                      {unreadIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => markNotificationsRead(unreadIds)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Tandai dibaca</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="py-8 px-4 text-center text-xs text-slate-500">
                          Tidak ada pemberitahuan terbaru untuk peran ini.
                        </div>
                      ) : (
                        notifications.map((item) => {
                          const isUnread = !readNotificationIds.includes(item.id);
                          const toneColor =
                            item.tone === 'urgent'
                              ? 'text-[#B91C1C]'
                              : item.tone === 'warning'
                              ? 'text-[#B45309]'
                              : 'text-[#1E3A8A]';
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                markNotificationsRead([item.id]);
                                setActiveTab(item.tab);
                                setNotifOpen(false);
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                                isUnread ? 'bg-[#1E3A8A]/[0.03]' : 'bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className={`font-medium ${toneColor}`}>{item.meta}</span>
                                {isUnread && (
                                  <span className="font-medium text-slate-900">Baru</span>
                                )}
                              </div>
                              <p className="text-xs font-semibold text-slate-900 mt-0.5 leading-snug">
                                {item.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                                {item.detail}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Role Switcher (Admin/Impersonation) or Scoped Role Indicator */}
            {canSwitchRoles ? (
              <div
                role="group"
                aria-label="Pratinjau peran pengguna"
                title="Pratinjau tampilan peran (Admin / Guru / Siswa / Orang Tua)"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md"
              >
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSwitch(r.id)}
                    style={activeRole === r.id ? { backgroundColor: schoolAccent } : undefined}
                    className={`px-2 sm:px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeRole === r.id
                        ? 'text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 rounded-md whitespace-nowrap shrink-0">
                Peran: {ROLE_PERSONAS[activeRole].shortLabel}
              </div>
            )}

            {canSwitchRoles && (
              <button
                type="button"
                onClick={resetSimulation}
                title="Kembalikan data simulasi ke kondisi awal"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {renderContent()}
        </main>
      </div>

      {/* Global Search & Quick Jump Command Palette */}
      <CommandPaletteModal
        open={commandOpen}
        navEntries={commandNavEntries}
        onClose={() => setCommandOpen(false)}
        onOpenIdCard={openIdCard}
      />

      {/* Printable Digital Student & Library ID Card (e-KTM) */}
      <StudentIdCardModal
        open={idCardOpen}
        initialStudentId={idCardStudentId}
        onClose={() => setIdCardOpen(false)}
      />

      {/* Self-Service School Admin Password Change Modal */}
      {pwModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 no-print"
          onClick={() => setPwModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-pw-title"
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">{tenantSession?.adminEmail}</p>
                <h2 id="change-pw-title" className="text-base font-semibold text-slate-900 mt-0.5">
                  Ganti Kata Sandi Admin Sekolah
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                aria-label="Tutup dialog"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePasswordChangeSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kata Sandi Saat Ini
                </label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kata Sandi Baru (min. 8 karakter, huruf & angka)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ulangi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              {pwError && (
                <p
                  role="alert"
                  className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2"
                >
                  {pwError}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pwBusy}
                  style={{ backgroundColor: schoolAccent }}
                  className="px-4 py-2 text-xs font-medium text-white rounded-md hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {pwBusy ? 'Menyimpan...' : 'Simpan Sandi Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
