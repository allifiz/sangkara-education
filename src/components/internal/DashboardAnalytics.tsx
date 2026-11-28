import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from 'recharts';
import { ArrowUpRight, Bell, CreditCard } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS, TODAY_ISO, WEEKLY_ATTENDANCE_TREND } from '../../data/mockSchoolData';
import { ClassGroup } from '../../types/school';
import { CLASS_GROUPS } from '../../utils/scheduleGenerator';
import { isAnnouncementVisibleForRole } from './AnnouncementsCounselingView';

interface DashboardAnalyticsProps {
  onOpenIdCard?: (studentId?: string) => void;
}

export function DashboardAnalytics({ onOpenIdCard }: DashboardAnalyticsProps) {
  const {
    activeRole,
    academicCycle,
    students,
    teachers,
    staff,
    attendance,
    grades,
    assignments,
    submissions,
    lessonPlans,
    modules,
    schedule,
    articles,
    ppdbApplicants,
    tuitionBills,
    bookLoans,
    announcements,
    counselingRecords,
    setActiveTab,
  } = useSchool();

  const [selectedClassFilter, setSelectedClassFilter] = useState<'Semua' | ClassGroup>('Semua');

  // Latest relevant announcement for banner
  const latestAnnouncement = useMemo(() => {
    return announcements.find((a) => isAnnouncementVisibleForRole(a.audience, activeRole)) ?? null;
  }, [announcements, activeRole]);

  // Live attendance metrics for today
  const todayStats = useMemo(() => {
    const todayRecords = attendance.filter((r) => r.date === TODAY_ISO);
    const total = students.length || 1;
    const hadir = todayRecords.filter((r) => r.status === 'Hadir').length;
    const izin = todayRecords.filter((r) => r.status === 'Izin').length;
    const sakit = todayRecords.filter((r) => r.status === 'Sakit').length;
    const alpa = todayRecords.filter((r) => r.status === 'Alpa').length;
    return {
      hadir,
      izin,
      sakit,
      alpa,
      total,
      rate: ((hadir / total) * 100).toFixed(1),
    };
  }, [attendance, students.length]);

  // Live academic performance by subject (recalculates when grades change!)
  const subjectPerformance = useMemo(() => {
    const filtered =
      selectedClassFilter === 'Semua'
        ? grades
        : grades.filter((g) => g.classGroup === selectedClassFilter);

    const map = new Map<string, { sum: number; count: number }>();
    filtered.forEach((g) => {
      const finalScore = g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4;
      const entry = map.get(g.subject) ?? { sum: 0, count: 0 };
      entry.sum += finalScore;
      entry.count += 1;
      map.set(g.subject, entry);
    });

    return Array.from(map.entries()).map(([subject, { sum, count }]) => ({
      subject: subject === 'Bahasa Indonesia' ? 'B. Indonesia' : subject,
      rataRata: Number((sum / count).toFixed(1)),
    }));
  }, [grades, selectedClassFilter]);

  const overallAverage = useMemo(() => {
    if (grades.length === 0) return '0.0';
    const total = grades.reduce(
      (acc, g) => acc + (g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4),
      0
    );
    return (total / grades.length).toFixed(1);
  }, [grades]);

  // Student & Parent stats linked to stu-1 (Aisyah Rahmadhani)
  const studentOverview = useMemo(() => {
    const stuId = ROLE_PERSONAS.student.id;
    const myClass: ClassGroup = 'XI MIPA 1';
    const myAssignments = assignments.filter((a) => a.classGroup === myClass);
    const mySubmissions = submissions.filter((s) => s.studentId === stuId);
    const pendingAssignments = myAssignments.filter(
      (a) => !mySubmissions.some((s) => s.assignmentId === a.id)
    );
    const myGrades = grades.filter((g) => g.studentId === stuId);
    const myAvg =
      myGrades.length > 0
        ? (
            myGrades.reduce(
              (acc, g) => acc + (g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4),
              0
            ) / myGrades.length
          ).toFixed(1)
        : '90.0';
    const completedModules = modules.filter((m) => m.completedByStudent).length;

    const todayRecord = attendance.find((r) => r.studentId === stuId && r.date === TODAY_ISO);
    const myBills = tuitionBills.filter((b) => b.studentId === stuId);
    const unpaidBills = myBills.filter((b) => b.status !== 'Lunas');
    const achievementPoints = counselingRecords
      .filter((r) => r.studentId === stuId)
      .reduce((acc, r) => acc + r.points, 0);

    return {
      myAssignments,
      pendingAssignments,
      mySubmissions,
      myAvg,
      completedModules,
      todayStatus: todayRecord?.status ?? 'Hadir',
      todayNote: todayRecord?.note ?? '',
      unpaidBillsCount: unpaidBills.length,
      paidBillsCount: myBills.length - unpaidBills.length,
      achievementPoints,
    };
  }, [assignments, submissions, grades, modules, attendance, tuitionBills, counselingRecords]);

  const pendingGradingCount = submissions.filter((s) => s.status === 'Terkumpul').length;
  const pendingPpdbCount = ppdbApplicants.filter((p) => p.status === 'Menunggu Verifikasi').length;
  const unpaidAllBillsCount = tuitionBills.filter((b) => b.status !== 'Lunas').length;
  const activeLoansCount = bookLoans.filter((l) => l.status !== 'Dikembalikan').length;

  const todayScheduleSample = useMemo(() => {
    const targetClass: ClassGroup = 'XI MIPA 1';
    return schedule.slots
      .filter((s) => s.day === 'Rabu' && s.classGroup === targetClass)
      .sort((a, b) => a.periodIndex - b.periodIndex);
  }, [schedule.slots]);

  return (
    <div className="space-y-6">
      {/* Latest Internal Announcement Banner */}
      {latestAnnouncement && (
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Bell className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs">
                <span
                  className={
                    latestAnnouncement.priority === 'Penting'
                      ? 'font-semibold text-[#B45309]'
                      : 'font-semibold text-[#1E3A8A]'
                  }
                >
                  {latestAnnouncement.priority}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-500">{latestAnnouncement.audience}</span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-500 tabular-nums">{latestAnnouncement.createdAt}</span>
              </div>
              <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                {latestAnnouncement.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('announcements')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <span>Lihat Semua Pengumuman</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Contextual Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Semester {academicCycle.semester} {academicCycle.academicYear} · Rabu, 25 November 2026
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            {activeRole === 'parent'
              ? `Ringkasan Perkembangan Anak — ${ROLE_PERSONAS.parent.studentName} (${ROLE_PERSONAS.parent.studentClass})`
              : activeRole === 'student'
              ? `Ringkasan Belajar, ${ROLE_PERSONAS.student.name}`
              : activeRole === 'teacher'
              ? `Dashboard Pengajaran — ${ROLE_PERSONAS.teacher.name}`
              : 'Dashboard Analitik Akademik & Operasional'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeRole === 'parent' ? (
            <>
              {onOpenIdCard && (
                <button
                  type="button"
                  onClick={() => onOpenIdCard(ROLE_PERSONAS.student.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Kartu Pelajar (e-KTM)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('grading')}
                className="px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cetak Rapor Anak
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('finance')}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Bayar / Cek SPP ({studentOverview.unpaidBillsCount})
              </button>
            </>
          ) : activeRole === 'student' ? (
            <>
              {onOpenIdCard && (
                <button
                  type="button"
                  onClick={() => onOpenIdCard(ROLE_PERSONAS.student.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Kartu Pelajar (e-KTM)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('assignments')}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Kumpulkan Tugas ({studentOverview.pendingAssignments.length})
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                className="px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Catat Absensi Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buka Jadwal Otomatis
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4-Column Tabular KPI Strip */}
      {activeRole === 'parent' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Kehadiran Anak Hari Ini</p>
            <p className="text-2xl font-semibold text-slate-900 mt-2">
              {studentOverview.todayStatus}
            </p>
            <p
              className={`text-xs mt-1 truncate ${
                studentOverview.todayStatus === 'Hadir' ? 'text-[#15803D]' : 'text-[#B45309]'
              }`}
            >
              {studentOverview.todayNote || 'Tercatat hadir di kelas XI MIPA 1'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Rata-Rata Nilai Sementara</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {studentOverview.myAvg}
            </p>
            <p className="text-xs text-[#15803D] mt-1">Predikat A · Siap cetak rapor resmi</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Status Tagihan SPP</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {studentOverview.unpaidBillsCount === 0
                ? 'Lunas'
                : `${studentOverview.unpaidBillsCount} Tagihan`}
            </p>
            <p
              className={`text-xs mt-1 tabular-nums ${
                studentOverview.unpaidBillsCount > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
              }`}
            >
              {studentOverview.paidBillsCount} lunas · {studentOverview.unpaidBillsCount} menunggu
              pembayaran
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Tugas & Poin Prestasi</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              +{studentOverview.achievementPoints}{' '}
              <span className="text-sm font-sans font-normal text-slate-500">poin</span>
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {studentOverview.pendingAssignments.length} tugas belum dikumpulkan
            </p>
          </div>
        </div>
      ) : activeRole === 'student' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Rata-Rata Nilai Sementara</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {studentOverview.myAvg}
            </p>
            <p className="text-xs text-[#15803D] mt-1">Predikat A · Kelas XI MIPA 1</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Tugas Belum Dikumpulkan</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {studentOverview.pendingAssignments.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Dari total {studentOverview.myAssignments.length} tugas aktif
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Progres Modul Ajar</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {studentOverview.completedModules}/{modules.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Modul ditandai selesai dipelajari</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Kehadiran Semester Ini</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              98,4%
            </p>
            <p className="text-xs text-[#15803D] mt-1">
              Status hari ini: {studentOverview.todayStatus}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Kehadiran Hari Ini (Real-Time)</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {todayStats.rate}%
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {todayStats.hadir} Hadir · {todayStats.izin} Izin · {todayStats.sakit} Sakit ·{' '}
              <span className={todayStats.alpa > 0 ? 'text-[#B91C1C] font-medium' : ''}>
                {todayStats.alpa} Alpa
              </span>
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Rata-Rata Nilai Akademik</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {overallAverage}
            </p>
            <p className="text-xs text-[#15803D] mt-1">
              Tersinkronisasi langsung dengan Buku Nilai
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Tugas & Pengumpulan</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {submissions.length}{' '}
              <span className="text-sm font-sans font-normal text-slate-500">berkas</span>
            </p>
            <p className="text-xs text-[#B45309] mt-1 tabular-nums">
              {pendingGradingCount} menunggu penilaian guru · {assignments.length} tugas aktif
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs text-slate-500">Total Civitas Terdaftar</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
              {students.length + teachers.length + staff.length}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {students.length} Siswa · {teachers.length} Guru · {staff.length} Staf
            </p>
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Academic Performance Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Performa Akademik per Mata Pelajaran
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Nilai akhir tertimbang (Tugas 30% · UTS 30% · UAS 40%)
              </p>
            </div>
            <select
              aria-label="Filter kelas performa akademik"
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value as 'Semua' | ClassGroup)}
              className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
            >
              <option value="Semua">Semua Kelas</option>
              {CLASS_GROUPS.map((cg) => (
                <option key={cg} value={cg}>
                  {cg}
                </option>
              ))}
            </select>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectPerformance}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="subject"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[60, 100]}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="rataRata"
                  name="Rata-Rata Nilai"
                  fill="#1E3A8A"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={44}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Attendance Trend Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
          <div className="mb-6">
            <h2 className="text-base font-semibold text-slate-900">
              Tren Kehadiran Mingguan (%)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Persentase kehadiran siswa seluruh tingkat (Senin–Jumat)
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={WEEKLY_ATTENDANCE_TREND}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="hadirFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14532D" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#14532D" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[90, 100]}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hadir"
                  name="Hadir (%)"
                  stroke="#14532D"
                  strokeWidth={2}
                  fill="url(#hadirFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Today's Schedule Snapshot + Quick Ecosystem Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Jadwal Pelajaran Hari Ini — XI MIPA 1
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hasil penjadwalan otomatis · {schedule.teacherConflicts} bentrok guru
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Kelola Jadwal</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Waktu</th>
                  <th className="py-2.5 pr-4 font-medium">Mata Pelajaran</th>
                  <th className="py-2.5 pr-4 font-medium">Pengajar</th>
                  <th className="py-2.5 text-right font-medium">Ruangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todayScheduleSample.map((slot) => (
                  <tr key={slot.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {slot.timeRange}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{slot.subject}</td>
                    <td className="py-2.5 pr-4 text-slate-600 text-xs">{slot.teacherName}</td>
                    <td className="py-2.5 text-right text-xs text-slate-600 whitespace-nowrap">
                      {slot.room}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Operational Modules Summary */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Status Layanan & Modul Ekosistem
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Akses cepat lintas modul akademik dan layanan sekolah
            </p>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {activeRole === 'admin' && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Seleksi PPDB Online</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {pendingPpdbCount} pendaftar menunggu verifikasi · {ppdbApplicants.length}{' '}
                      total
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ppdb')}
                    className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Verifikasi PPDB
                  </button>
                </div>
              )}

              {(activeRole === 'admin' || activeRole === 'parent' || activeRole === 'student') && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Pembayaran SPP & Kuitansi</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {activeRole === 'admin'
                        ? `${unpaidAllBillsCount} tagihan belum lunas · ${tuitionBills.length} total`
                        : `${studentOverview.unpaidBillsCount} tagihan menunggu pembayaran`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('finance')}
                    className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Buka SPP
                  </button>
                </div>
              )}

              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">Perpustakaan & Sirkulasi</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {activeLoansCount} peminjaman buku aktif berlangsung
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Katalog Buku
                </button>
              </div>

              {(activeRole === 'admin' || activeRole === 'teacher') && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Redaksi CMS & Komentar</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {articles.length} artikel tayang di Portal Publik
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('cms')}
                    className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Kelola Redaksi
                  </button>
                </div>
              )}

              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">Perangkat Ajar & RPP</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {lessonPlans.filter((r) => r.status === 'Terbit').length} RPP terbit ·{' '}
                    {modules.length} modul digital
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('curriculum')}
                  className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Buka Kurikulum
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
