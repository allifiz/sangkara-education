import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Download, FileText, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { LessonPlan, TeachingModule } from '../../types/school';
import { ConfirmDialog } from '../common/ConfirmDialog';

const SUBJECT_OPTIONS = [
  'Semua Mapel',
  'Matematika',
  'Fisika',
  'Biologi',
  'Kimia',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Sejarah',
  'Ekonomi',
];

export function CurriculumView() {
  const {
    activeRole,
    lessonPlans,
    modules,
    addLessonPlan,
    updateLessonPlan,
    deleteLessonPlan,
    toggleLessonPlanStatus,
    addTeachingModule,
    deleteTeachingModule,
    toggleModuleCompleted,
    pushToast,
  } = useSchool();

  const [subTab, setSubTab] = useState<'rpp' | 'modul'>(
    activeRole === 'student' || activeRole === 'parent' ? 'modul' : 'rpp'
  );
  const [subjectFilter, setSubjectFilter] = useState('Semua Mapel');
  const [previewRpp, setPreviewRpp] = useState<LessonPlan | null>(null);
  const [previewModule, setPreviewModule] = useState<TeachingModule | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRppId, setEditingRppId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'rpp' | 'modul';
    id: string;
    title: string;
  } | null>(null);

  // Create / Edit RPP form state
  const [rTitle, setRTitle] = useState('');
  const [rSubject, setRSubject] = useState('Fisika');
  const [rGrade, setRGrade] = useState<LessonPlan['gradeLevel']>('Kelas XI');
  const [rJp, setRJp] = useState(4);
  const [rComp, setRComp] = useState('');
  const [rObjectives, setRObjectives] = useState('');
  const [rActivities, setRActivities] = useState('');
  const [rAssess, setRAssess] = useState('');
  const [rStatus, setRStatus] = useState<LessonPlan['status']>('Terbit');

  // Create Module form state
  const [mTitle, setMTitle] = useState('');
  const [mSubject, setMSubject] = useState('Fisika');
  const [mGrade, setMGrade] = useState<TeachingModule['gradeLevel']>('Kelas XI');
  const [mFormat, setMFormat] = useState<TeachingModule['format']>('PDF Modul');
  const [mSummary, setMSummary] = useState('');
  const [mTopics, setMTopics] = useState('');

  const canAuthor = activeRole === 'admin' || activeRole === 'teacher';

  const filteredRpp = useMemo(() => {
    return lessonPlans.filter((p) => {
      if ((activeRole === 'student' || activeRole === 'parent') && p.status !== 'Terbit') {
        return false;
      }
      return subjectFilter === 'Semua Mapel' || p.subject === subjectFilter;
    });
  }, [lessonPlans, subjectFilter, activeRole]);

  const filteredModules = useMemo(() => {
    return modules.filter(
      (m) => subjectFilter === 'Semua Mapel' || m.subject === subjectFilter
    );
  }, [modules, subjectFilter]);

  const openNewModal = () => {
    setEditingRppId(null);
    setRTitle('');
    setRSubject('Fisika');
    setRGrade('Kelas XI');
    setRJp(4);
    setRComp('');
    setRObjectives('');
    setRActivities('');
    setRAssess('');
    setRStatus('Terbit');
    setMTitle('');
    setMSummary('');
    setMTopics('');
    setShowCreateModal(true);
  };

  const openEditRpp = (plan: LessonPlan) => {
    setSubTab('rpp');
    setEditingRppId(plan.id);
    setRTitle(plan.title);
    setRSubject(plan.subject);
    setRGrade(plan.gradeLevel);
    setRJp(plan.durationJp);
    setRComp(plan.competency);
    setRObjectives(plan.objectives.join('\n'));
    setRActivities(plan.activities);
    setRAssess(plan.assessmentMethod);
    setRStatus(plan.status);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const authorName =
      activeRole === 'teacher' ? ROLE_PERSONAS.teacher.name : ROLE_PERSONAS.admin.name;

    if (subTab === 'rpp') {
      if (!rTitle.trim() || !rComp.trim()) return;
      const objList = rObjectives
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const payload = {
        title: rTitle.trim(),
        subject: rSubject,
        gradeLevel: rGrade,
        teacherName: authorName,
        durationJp: Number(rJp) || 4,
        competency: rComp.trim(),
        objectives:
          objList.length > 0
            ? objList
            : ['Memahami konsep inti materi dan menyelesaikan latihan terstruktur.'],
        activities:
          rActivities.trim() ||
          'Pendahuluan kontekstual, diskusi kelompok inti, praktikum/latihan, dan refleksi penutup.',
        assessmentMethod: rAssess.trim() || 'Penilaian formatif, rubrik tugas, dan evaluasi bab.',
        status: rStatus,
      };
      if (editingRppId) {
        updateLessonPlan(editingRppId, payload);
      } else {
        addLessonPlan(payload);
      }
    } else {
      if (!mTitle.trim() || !mSummary.trim()) return;
      const topics = mTopics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      addTeachingModule({
        title: mTitle.trim(),
        subject: mSubject,
        gradeLevel: mGrade,
        teacherName: authorName,
        format: mFormat,
        fileSize: `${(1.8 + Math.random() * 3.1).toFixed(1)} MB`,
        summary: mSummary.trim(),
        keyTopics: topics.length > 0 ? topics : ['Konsep Dasar', 'Contoh Soal', 'Latihan Mandiri'],
      });
    }
    setShowCreateModal(false);
    setEditingRppId(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'rpp') deleteLessonPlan(deleteTarget.id);
    else deleteTeachingModule(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">Perangkat Kurikulum & Bahan Ajar Terpadu</p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            RPP & Modul Ajar Digital
          </h1>
        </div>

        {canAuthor && (
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{subTab === 'rpp' ? 'Buat RPP Baru' : 'Unggah Modul Ajar'}</span>
          </button>
        )}
      </div>

      {/* Sub-tab & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          <button
            type="button"
            onClick={() => setSubTab('rpp')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'rpp'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dokumen RPP ({filteredRpp.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('modul')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'modul'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Modul Ajar Digital ({modules.length})
          </button>
        </div>

        <select
          aria-label="Filter mata pelajaran"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none w-fit"
        >
          {SUBJECT_OPTIONS.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>
      </div>

      {/* RPP List */}
      {subTab === 'rpp' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Kode</th>
                  <th className="py-3 px-4 font-medium">Judul RPP & Topik</th>
                  <th className="py-3 px-4 font-medium">Mapel · Tingkat</th>
                  <th className="py-3 px-4 font-medium">Penyusun</th>
                  <th className="py-3 px-4 font-medium text-right">Alokasi</th>
                  <th className="py-3 px-4 font-medium text-right">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRpp.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      Belum ada dokumen RPP untuk mata pelajaran ini.
                    </td>
                  </tr>
                ) : (
                  filteredRpp.map((plan) => (
                    <tr key={plan.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {plan.code}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{plan.title}</p>
                        <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                          {plan.competency}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {plan.subject} · {plan.gradeLevel}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {plan.teacherName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {plan.durationJp} JP
                      </td>
                      <td className="py-3 px-4 text-xs text-right whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            plan.status === 'Terbit' ? 'text-[#15803D]' : 'text-[#B45309]'
                          }`}
                        >
                          {plan.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setPreviewRpp(plan)}
                            className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                          >
                            Lihat
                          </button>
                          {canAuthor && (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleLessonPlanStatus(plan.id)}
                                className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                              >
                                {plan.status === 'Terbit' ? 'Draft' : 'Terbitkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditRpp(plan)}
                                aria-label={`Edit ${plan.title}`}
                                className="p-1 text-slate-500 hover:text-[#1E3A8A] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: 'rpp',
                                    id: plan.id,
                                    title: plan.title,
                                  })
                                }
                                aria-label={`Hapus ${plan.title}`}
                                className="p-1 text-slate-500 hover:text-[#B91C1C] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Teaching Modules Grid */}
      {subTab === 'modul' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredModules.length === 0 ? (
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-lg py-12 text-center text-sm text-slate-500">
              Belum ada modul ajar untuk mata pelajaran ini.
            </div>
          ) : (
            filteredModules.map((mod) => (
              <div
                key={mod.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-2">
                    <span>
                      <span className="font-medium text-[#14532D]">{mod.subject}</span> ·{' '}
                      {mod.gradeLevel} · {mod.format}
                    </span>
                    <span className="font-mono tabular-nums">{mod.fileSize}</span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {mod.title}
                  </h3>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{mod.summary}</p>

                  <p className="text-xs text-slate-500 mt-3">
                    Topik: <span className="text-slate-700">{mod.keyTopics.join(' · ')}</span>
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {mod.teacherName} · {mod.uploadedAt}
                  </span>

                  <div className="flex items-center gap-3">
                    {activeRole === 'student' && (
                      <button
                        type="button"
                        onClick={() => toggleModuleCompleted(mod.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                          mod.completedByStudent
                            ? 'text-[#15803D]'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {mod.completedByStudent ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                        <span>{mod.completedByStudent ? 'Selesai Dipelajari' : 'Tandai Selesai'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreviewModule(mod)}
                      className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                    >
                      Buka Modul
                    </button>

                    {canAuthor && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'modul',
                            id: mod.id,
                            title: mod.title,
                          })
                        }
                        aria-label={`Hapus modul ${mod.title}`}
                        className="p-1 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Preview RPP Modal */}
      {previewRpp && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setPreviewRpp(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {previewRpp.code} · {previewRpp.subject} · {previewRpp.gradeLevel} ·{' '}
                  {previewRpp.durationJp} JP
                </p>
                <h2 className="text-lg font-semibold text-slate-900 mt-1">{previewRpp.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Disusun oleh {previewRpp.teacherName} · Diperbarui {previewRpp.updatedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRpp(null)}
                aria-label="Tutup pratinjau RPP"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">
                  Capaian Pembelajaran
                </h3>
                <p className="text-slate-800 leading-relaxed">{previewRpp.competency}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                  Tujuan Pembelajaran
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-slate-800">
                  {previewRpp.objectives.map((obj, i) => (
                    <li key={i}>{obj}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">
                  Skenario & Langkah Kegiatan
                </h3>
                <p className="text-slate-800 leading-relaxed">{previewRpp.activities}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">
                  Metode Asesmen & Rubrik
                </h3>
                <p className="text-slate-800 leading-relaxed">{previewRpp.assessmentMethod}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Module Modal */}
      {previewModule && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setPreviewModule(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">
                    {previewModule.subject} · {previewModule.gradeLevel} · {previewModule.format}
                  </p>
                  <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                    {previewModule.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModule(null)}
                aria-label="Tutup modul"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <p className="text-slate-700 leading-relaxed">{previewModule.summary}</p>
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500 mb-2">Cakupan Materi Utama</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-800 text-sm">
                  {previewModule.keyTopics.map((topic, idx) => (
                    <li key={idx}>{topic}</li>
                  ))}
                </ul>
              </div>
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 font-mono">
                  Ukuran berkas: {previewModule.fileSize}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    pushToast(
                      'Simulasi unduh modul',
                      `Berkas "${previewModule.title}" (${previewModule.fileSize}) siap dibuka.`
                    );
                    setPreviewModule(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Bahan Ajar (Simulasi)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit RPP or Module Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 max-h-[88vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1E3A8A]" />
                <h2 className="text-base font-semibold text-slate-900">
                  {subTab === 'rpp'
                    ? editingRppId
                      ? 'Edit Dokumen RPP'
                      : 'Susun Dokumen RPP Baru'
                    : 'Unggah Modul Ajar Baru'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Tutup form"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
              {subTab === 'rpp' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Judul / Topik Pembelajaran
                    </label>
                    <input
                      type="text"
                      required
                      value={rTitle}
                      onChange={(e) => setRTitle(e.target.value)}
                      placeholder="Contoh: Fluida Statis dan Penerapan Hukum Archimedes"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Mapel</label>
                      <select
                        value={rSubject}
                        onChange={(e) => setRSubject(e.target.value)}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                      >
                        {SUBJECT_OPTIONS.slice(1).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Tingkat
                      </label>
                      <select
                        value={rGrade}
                        onChange={(e) => setRGrade(e.target.value as LessonPlan['gradeLevel'])}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="Kelas X">Kelas X</option>
                        <option value="Kelas XI">Kelas XI</option>
                        <option value="Kelas XII">Kelas XII</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Alokasi JP
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={12}
                        value={rJp}
                        onChange={(e) => setRJp(Number(e.target.value))}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Capaian Pembelajaran (CP)
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={rComp}
                      onChange={(e) => setRComp(e.target.value)}
                      placeholder="Ringkasan kompetensi utama yang ingin dicapai..."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Tujuan Pembelajaran (satu per baris)
                    </label>
                    <textarea
                      rows={2}
                      value={rObjectives}
                      onChange={(e) => setRObjectives(e.target.value)}
                      placeholder="Siswa mampu menganalisis gaya apung..."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Status Publikasi
                    </label>
                    <select
                      value={rStatus}
                      onChange={(e) => setRStatus(e.target.value as LessonPlan['status'])}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    >
                      <option value="Terbit">Terbit (Tersedia untuk kurikulum & siswa)</option>
                      <option value="Draft">Draft (Simpan sebagai rancangan)</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Judul Modul Ajar
                    </label>
                    <input
                      type="text"
                      required
                      value={mTitle}
                      onChange={(e) => setMTitle(e.target.value)}
                      placeholder="Contoh: Diktat Gelombang Mekanik & Latihan Soal"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Mapel</label>
                      <select
                        value={mSubject}
                        onChange={(e) => setMSubject(e.target.value)}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                      >
                        {SUBJECT_OPTIONS.slice(1).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Tingkat
                      </label>
                      <select
                        value={mGrade}
                        onChange={(e) => setMGrade(e.target.value as TeachingModule['gradeLevel'])}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="Kelas X">Kelas X</option>
                        <option value="Kelas XI">Kelas XI</option>
                        <option value="Kelas XII">Kelas XII</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Format</label>
                      <select
                        value={mFormat}
                        onChange={(e) => setMFormat(e.target.value as TeachingModule['format'])}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="PDF Modul">PDF Modul</option>
                        <option value="Slide Presentasi">Slide Presentasi</option>
                        <option value="Lembar Praktikum">Lembar Praktikum</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Ringkasan Materi
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={mSummary}
                      onChange={(e) => setMSummary(e.target.value)}
                      placeholder="Jelaskan isi modul dan manfaatnya bagi siswa..."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Topik Utama (pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      value={mTopics}
                      onChange={(e) => setMTopics(e.target.value)}
                      placeholder="Cepat Rambat, Interferensi, Efek Doppler"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  {subTab === 'rpp'
                    ? editingRppId
                      ? 'Simpan Perubahan'
                      : 'Simpan RPP'
                    : 'Publikasikan Modul'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'rpp' ? 'Hapus Dokumen RPP' : 'Hapus Modul Ajar'}
        description={`Yakin ingin menghapus "${deleteTarget?.title ?? ''}" dari katalog kurikulum?`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
