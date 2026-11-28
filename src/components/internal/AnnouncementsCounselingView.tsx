import React, { useMemo, useState } from 'react';
import { Award, Bell, Plus, Trash2, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import {
  AnnouncementAudience,
  CounselingRecord,
  CounselingType,
  SchoolAnnouncement,
  UserRole,
} from '../../types/school';
import { CLASS_GROUPS } from '../../utils/scheduleGenerator';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function isAnnouncementVisibleForRole(
  audience: AnnouncementAudience,
  role: UserRole
): boolean {
  if (role === 'admin') return true;
  if (audience === 'Seluruh Civitas') return true;
  if (role === 'teacher') {
    return audience === 'Khusus Guru & Staf' || CLASS_GROUPS.includes(audience as (typeof CLASS_GROUPS)[number]);
  }
  // student & parent (linked to XI MIPA 1)
  return audience === 'Siswa & Orang Tua' || audience === 'XI MIPA 1';
}

const AUDIENCE_OPTIONS: AnnouncementAudience[] = [
  'Seluruh Civitas',
  'Khusus Guru & Staf',
  'Siswa & Orang Tua',
  'X MIPA 1',
  'XI MIPA 1',
  'XI IPS 1',
  'XII MIPA 1',
];

const COUNSELING_TYPES: CounselingType[] = ['Prestasi', 'Konseling Akademik', 'Kedisiplinan'];

export function AnnouncementsCounselingView() {
  const {
    activeRole,
    students,
    announcements,
    counselingRecords,
    addAnnouncement,
    deleteAnnouncement,
    addCounselingRecord,
    deleteCounselingRecord,
  } = useSchool();

  const [subTab, setSubTab] = useState<'announcements' | 'counseling'>('announcements');
  const [typeFilter, setTypeFilter] = useState<'Semua' | CounselingType>('Semua');

  // Create modals
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [showRecModal, setShowRecModal] = useState(false);

  // Confirm delete state
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'announcement'; item: SchoolAnnouncement }
    | { kind: 'counseling'; item: CounselingRecord }
    | null
  >(null);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annAudience, setAnnAudience] = useState<AnnouncementAudience>('Seluruh Civitas');
  const [annPriority, setAnnPriority] = useState<'Informasi' | 'Penting'>('Informasi');
  const [annContent, setAnnContent] = useState('');

  // Counseling form state
  const [recStudentId, setRecStudentId] = useState(students[0]?.id ?? 'stu-1');
  const [recType, setRecType] = useState<CounselingType>('Prestasi');
  const [recTitle, setRecTitle] = useState('');
  const [recSummary, setRecSummary] = useState('');
  const [recFollowUp, setRecFollowUp] = useState('');
  const [recPoints, setRecPoints] = useState('10');

  const canManage = activeRole === 'admin' || activeRole === 'teacher';
  const persona = ROLE_PERSONAS[activeRole];

  const visibleAnnouncements = useMemo(
    () => announcements.filter((a) => isAnnouncementVisibleForRole(a.audience, activeRole)),
    [announcements, activeRole]
  );

  const visibleCounseling = useMemo(() => {
    const base =
      activeRole === 'student' || activeRole === 'parent'
        ? counselingRecords.filter((r) => r.studentId === ROLE_PERSONAS.student.id)
        : counselingRecords;

    if (typeFilter === 'Semua') return base;
    return base.filter((r) => r.type === typeFilter);
  }, [counselingRecords, activeRole, typeFilter]);

  const totalAchievementPoints = useMemo(() => {
    const targetRecords =
      activeRole === 'student' || activeRole === 'parent'
        ? counselingRecords.filter((r) => r.studentId === ROLE_PERSONAS.student.id)
        : counselingRecords;
    return targetRecords.reduce((acc, r) => acc + r.points, 0);
  }, [counselingRecords, activeRole]);

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;
    addAnnouncement({
      title: annTitle.trim(),
      content: annContent.trim(),
      audience: annAudience,
      priority: annPriority,
      author: `${persona.name} (${persona.shortLabel})`,
    });
    setAnnTitle('');
    setAnnContent('');
    setAnnAudience('Seluruh Civitas');
    setAnnPriority('Informasi');
    setShowAnnModal(false);
  };

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === recStudentId);
    if (!stu || !recTitle.trim() || !recSummary.trim()) return;
    const parsedPoints = Number(recPoints);
    addCounselingRecord({
      studentId: stu.id,
      studentName: stu.name,
      classGroup: stu.classGroup,
      type: recType,
      title: recTitle.trim(),
      summary: recSummary.trim(),
      followUp: recFollowUp.trim() || 'Monitoring berkala bersama wali kelas.',
      points: Number.isFinite(parsedPoints) ? parsedPoints : 0,
      recordedBy: `${persona.name} (${persona.shortLabel})`,
    });
    setRecTitle('');
    setRecSummary('');
    setRecFollowUp('');
    setRecPoints(recType === 'Prestasi' ? '10' : '0');
    setShowRecModal(false);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'announcement') {
      deleteAnnouncement(pendingDelete.item.id);
    } else {
      deleteCounselingRecord(pendingDelete.item.id);
    }
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Layanan Informasi Internal & Pembinaan Karakter Siswa
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Pengumuman Internal & Catatan BK
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManage && subTab === 'announcements' && (
            <button
              type="button"
              onClick={() => setShowAnnModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Terbitkan Pengumuman</span>
            </button>
          )}
          {canManage && subTab === 'counseling' && (
            <button
              type="button"
              onClick={() => {
                if (students.length > 0 && !students.some((s) => s.id === recStudentId)) {
                  setRecStudentId(students[0].id);
                }
                setShowRecModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Catatan BK / Prestasi</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Pengumuman Relevan Aktif</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {visibleAnnouncements.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {visibleAnnouncements.filter((a) => a.priority === 'Penting').length} berstatus Penting
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">
            {activeRole === 'student' || activeRole === 'parent'
              ? 'Catatan BK & Prestasi (Aisyah Rahmadhani)'
              : 'Total Catatan BK & Prestasi'}
          </p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {visibleCounseling.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Terintegrasi antara Guru BK, Wali Kelas, dan Orang Tua
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">
            {activeRole === 'student' || activeRole === 'parent'
              ? 'Total Poin Apresiasi Prestasi'
              : 'Akumulasi Poin Apresiasi Tercatat'}
          </p>
          <p className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums mt-2">
            +{totalAchievementPoints}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Portofolio akademik dan non-akademik semester ganjil
          </p>
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('announcements')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'announcements'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Papan Pengumuman Internal ({visibleAnnouncements.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('counseling')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'counseling'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Catatan BK & Prestasi ({visibleCounseling.length})</span>
          </button>
        </div>

        {subTab === 'counseling' && (
          <div className="flex items-center gap-2">
            <label htmlFor="bk-type-filter" className="text-xs text-slate-500">
              Kategori:
            </label>
            <select
              id="bk-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'Semua' | CounselingType)}
              className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
            >
              <option value="Semua">Semua Kategori</option>
              {COUNSELING_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Sub-tab 1: Announcements Board */}
      {subTab === 'announcements' && (
        <div className="space-y-4">
          {visibleAnnouncements.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="text-sm text-slate-500">
                Belum ada pengumuman internal untuk peran Anda saat ini.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {visibleAnnouncements.map((ann) => (
                <article key={ann.id} className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span
                          className={
                            ann.priority === 'Penting'
                              ? 'font-semibold text-[#B45309]'
                              : 'font-medium text-[#1E3A8A]'
                          }
                        >
                          {ann.priority}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600">Target: {ann.audience}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums">{ann.createdAt}</span>
                      </div>

                      <h2 className="text-base font-semibold text-slate-900">{ann.title}</h2>
                      <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                        {ann.content}
                      </p>
                      <p className="text-xs text-slate-500 pt-1">Diterbitkan oleh {ann.author}</p>
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ kind: 'announcement', item: ann })}
                        aria-label={`Hapus pengumuman ${ann.title}`}
                        className="p-1.5 text-slate-400 hover:text-[#B91C1C] rounded transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 2: Counseling & Achievements */}
      {subTab === 'counseling' && (
        <div className="space-y-4">
          {visibleCounseling.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="text-sm text-slate-500">
                Belum ada catatan BK atau prestasi pada kategori ini.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {visibleCounseling.map((rec) => (
                <article key={rec.id} className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span
                          className={
                            rec.type === 'Prestasi'
                              ? 'font-semibold text-[#15803D]'
                              : rec.type === 'Kedisiplinan'
                              ? 'font-semibold text-[#B45309]'
                              : 'font-semibold text-[#1E3A8A]'
                          }
                        >
                          {rec.type}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-slate-800">{rec.studentName}</span>
                        <span className="text-slate-500">({rec.classGroup})</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums">{rec.date}</span>
                        {rec.points > 0 && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono font-medium text-[#15803D] tabular-nums">
                              +{rec.points} Poin Apresiasi
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="text-base font-semibold text-slate-900">{rec.title}</h2>
                      <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                        {rec.summary}
                      </p>

                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-100">
                        <span>
                          <strong className="font-medium text-slate-700">Tindak lanjut:</strong>{' '}
                          {rec.followUp}
                        </span>
                        <span className="whitespace-nowrap">Dicatat oleh {rec.recordedBy}</span>
                      </div>
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ kind: 'counseling', item: rec })}
                        aria-label={`Hapus catatan ${rec.title}`}
                        className="p-1.5 text-slate-400 hover:text-[#B91C1C] rounded transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Announcement */}
      {showAnnModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowAnnModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-ann-title"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 id="new-ann-title" className="text-base font-semibold text-slate-900">
                Terbitkan Pengumuman Internal
              </h2>
              <button
                type="button"
                onClick={() => setShowAnnModal(false)}
                aria-label="Tutup form pengumuman"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Pengumuman
                </label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Contoh: Jadwal Pengambilan Rapor Semester Ganjil"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Audiens
                  </label>
                  <select
                    value={annAudience}
                    onChange={(e) => setAnnAudience(e.target.value as AnnouncementAudience)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {AUDIENCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Prioritas
                  </label>
                  <select
                    value={annPriority}
                    onChange={(e) => setAnnPriority(e.target.value as 'Informasi' | 'Penting')}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  >
                    <option value="Informasi">Informasi</option>
                    <option value="Penting">Penting</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Isi Pengumuman
                </label>
                <textarea
                  required
                  rows={4}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Tuliskan detail waktu, tempat, dan instruksi yang perlu diketahui penerima..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAnnModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                >
                  Publikasikan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create Counseling / Achievement Record */}
      {showRecModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowRecModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-bk-title"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 id="new-bk-title" className="text-base font-semibold text-slate-900">
                Tambah Catatan BK / Prestasi Siswa
              </h2>
              <button
                type="button"
                onClick={() => setShowRecModal(false)}
                aria-label="Tutup form catatan BK"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Siswa
                  </label>
                  <select
                    value={recStudentId}
                    onChange={(e) => setRecStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.classGroup})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori Catatan
                  </label>
                  <select
                    value={recType}
                    onChange={(e) => {
                      const next = e.target.value as CounselingType;
                      setRecType(next);
                      setRecPoints(next === 'Prestasi' ? '10' : '0');
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {COUNSELING_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Judul Catatan / Penghargaan
                  </label>
                  <input
                    type="text"
                    required
                    value={recTitle}
                    onChange={(e) => setRecTitle(e.target.value)}
                    placeholder="Contoh: Finalis Olimpiade Matematika Provinsi"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Poin Apresiasi
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={recPoints}
                    onChange={(e) => setRecPoints(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ringkasan / Uraian
                </label>
                <textarea
                  required
                  rows={3}
                  value={recSummary}
                  onChange={(e) => setRecSummary(e.target.value)}
                  placeholder="Tuliskan konteks pencapaian, hasil konsultasi, atau catatan pembinaan..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rencana Tindak Lanjut
                </label>
                <input
                  type="text"
                  value={recFollowUp}
                  onChange={(e) => setRecFollowUp(e.target.value)}
                  placeholder="Contoh: Koordinasi lanjutan dengan orang tua pada pekan depan"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowRecModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                >
                  Simpan Catatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.kind === 'announcement'
            ? 'Hapus Pengumuman Internal?'
            : 'Hapus Catatan BK / Prestasi?'
        }
        description={
          pendingDelete
            ? `"${pendingDelete.item.title}" akan dihapus dari daftar aktif dan tidak lagi tampil pada portal peran terkait.`
            : ''
        }
        confirmLabel="Hapus Permanen"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
