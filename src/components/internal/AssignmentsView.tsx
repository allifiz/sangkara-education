import React, { useMemo, useState } from 'react';
import { CheckCircle2, Paperclip, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { Assignment, ClassGroup } from '../../types/school';
import { CLASS_GROUPS } from '../../utils/scheduleGenerator';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function AssignmentsView() {
  const {
    activeRole,
    assignments,
    submissions,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    submitAssignment,
    gradeSubmission,
  } = useSchool();

  const [classFilter, setClassFilter] = useState<'Semua' | ClassGroup>('Semua');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(
    assignments[0]?.id ?? null
  );
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);

  // Create / Edit Assignment form
  const [aTitle, setATitle] = useState('');
  const [aSubject, setASubject] = useState('Fisika');
  const [aClass, setAClass] = useState<ClassGroup>('XI MIPA 1');
  const [aDue, setADue] = useState('2 Desember 2026');
  const [aDesc, setADesc] = useState('');
  const [aAttach, setAAttach] = useState('Panduan_Tugas.pdf');

  // Student Submission form
  const [subFileName, setSubFileName] = useState('');
  const [subLink, setSubLink] = useState('');
  const [subNotes, setSubNotes] = useState('');

  // Inline grading state (Teacher/Admin)
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [gradeScore, setGradeScore] = useState('90');
  const [gradeFeedback, setGradeFeedback] = useState('');

  const canManage = activeRole === 'admin' || activeRole === 'teacher';
  const isStudentOrParent = activeRole === 'student' || activeRole === 'parent';

  const visibleAssignments = useMemo(() => {
    if (isStudentOrParent) {
      return assignments.filter((a) => a.classGroup === 'XI MIPA 1');
    }
    return classFilter === 'Semua'
      ? assignments
      : assignments.filter((a) => a.classGroup === classFilter);
  }, [assignments, isStudentOrParent, classFilter]);

  const activeAssignment: Assignment | null =
    visibleAssignments.find((a) => a.id === selectedAssignmentId) ??
    visibleAssignments[0] ??
    null;

  const activeSubmissions = useMemo(() => {
    if (!activeAssignment) return [];
    return submissions.filter((s) => s.assignmentId === activeAssignment.id);
  }, [submissions, activeAssignment]);

  const mySubmission = useMemo(() => {
    if (!activeAssignment) return null;
    return (
      submissions.find(
        (s) =>
          s.assignmentId === activeAssignment.id &&
          s.studentId === ROLE_PERSONAS.student.id
      ) ?? null
    );
  }, [submissions, activeAssignment]);

  const openCreateModal = () => {
    setEditingId(null);
    setATitle('');
    setASubject('Fisika');
    setAClass('XI MIPA 1');
    setADue('2 Desember 2026');
    setADesc('');
    setAAttach('Panduan_Tugas.pdf');
    setShowFormModal(true);
  };

  const openEditModal = (asg: Assignment) => {
    setEditingId(asg.id);
    setATitle(asg.title);
    setASubject(asg.subject);
    setAClass(asg.classGroup);
    setADue(asg.dueDate);
    setADesc(asg.description);
    setAAttach(asg.attachmentLabel);
    setShowFormModal(true);
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim() || !aDesc.trim()) return;
    const payload = {
      title: aTitle.trim(),
      subject: aSubject,
      classGroup: aClass,
      teacherName:
        activeRole === 'teacher' ? ROLE_PERSONAS.teacher.name : ROLE_PERSONAS.admin.name,
      dueDate: aDue.trim() || '5 Desember 2026',
      description: aDesc.trim(),
      maxScore: 100,
      attachmentLabel: aAttach.trim() || 'Instruksi_Tugas.pdf',
    };
    if (editingId) {
      updateAssignment(editingId, payload);
    } else {
      addAssignment(payload);
    }
    setShowFormModal(false);
    setEditingId(null);
  };

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment || !subFileName.trim()) return;
    submitAssignment({
      assignmentId: activeAssignment.id,
      fileName: subFileName.trim(),
      referenceLink: subLink.trim() || undefined,
      notes: subNotes.trim() || 'Tugas telah diselesaikan sesuai rubrik.',
    });
    setSubFileName('');
    setSubLink('');
    setSubNotes('');
  };

  const handleSaveGrade = (e: React.FormEvent, submissionId: string) => {
    e.preventDefault();
    gradeSubmission(submissionId, Number(gradeScore) || 0, gradeFeedback);
    setGradingId(null);
    setGradeFeedback('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            {activeRole === 'parent'
              ? `Pemantauan Progres Tugas Anak — ${ROLE_PERSONAS.parent.studentName} (XI MIPA 1)`
              : activeRole === 'student'
              ? 'Daftar Tugas & Formulir Pengumpulan — XI MIPA 1'
              : 'Manajemen Tugas Terintegrasi & Penilaian Pengumpulan Siswa'}
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Tugas & Pengumpulan Siswa
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {canManage && (
            <>
              <select
                aria-label="Filter kelas tugas"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value as 'Semua' | ClassGroup)}
                className="bg-white border border-slate-300 rounded-md px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value="Semua">Semua Kelas</option>
                {CLASS_GROUPS.map((cg) => (
                  <option key={cg} value={cg}>
                    {cg}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Tugas Baru</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Assignment List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 overflow-hidden">
          {visibleAssignments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada tugas pada filter kelas ini.
            </div>
          ) : (
            visibleAssignments.map((asg) => {
              const isSelected = activeAssignment?.id === asg.id;
              const subCount = submissions.filter((s) => s.assignmentId === asg.id).length;
              const studentSub = submissions.find(
                (s) => s.assignmentId === asg.id && s.studentId === ROLE_PERSONAS.student.id
              );

              return (
                <button
                  key={asg.id}
                  type="button"
                  onClick={() => setSelectedAssignmentId(asg.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#1E3A8A]/5' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                    <span>
                      <span className="font-medium text-[#1E3A8A]">{asg.subject}</span> ·{' '}
                      {asg.classGroup}
                    </span>
                    <span className="tabular-nums">Tenggat: {asg.dueDate}</span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {asg.title}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-slate-500">{asg.teacherName}</span>
                    {isStudentOrParent ? (
                      <span
                        className={`font-medium ${
                          studentSub?.status === 'Dinilai'
                            ? 'text-[#15803D]'
                            : studentSub
                            ? 'text-[#1E3A8A]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {studentSub?.status === 'Dinilai'
                          ? `Dinilai (${studentSub.score})`
                          : studentSub
                          ? 'Terkumpul'
                          : 'Belum Dikumpulkan'}
                      </span>
                    ) : (
                      <span className="font-mono text-slate-600 tabular-nums">
                        {subCount} terkumpul
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Assignment Detail & Interactive Action Pane */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          {!activeAssignment ? (
            <p className="text-sm text-slate-500">Pilih salah satu tugas di sebelah kiri.</p>
          ) : (
            <div className="space-y-6">
              {/* Assignment Brief */}
              <div className="pb-5 border-b border-slate-200">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {activeAssignment.subject} · {activeAssignment.classGroup} · Tenggat{' '}
                      <span className="font-medium text-slate-800">{activeAssignment.dueDate}</span>
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900 mt-1">
                      {activeAssignment.title}
                    </h2>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(activeAssignment)}
                        aria-label="Edit tugas"
                        className="p-1.5 text-slate-500 hover:text-[#1E3A8A] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(activeAssignment)}
                        aria-label="Hapus tugas"
                        className="p-1.5 text-slate-500 hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                  {activeAssignment.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                    <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                    {activeAssignment.attachmentLabel}
                  </span>
                  <span>·</span>
                  <span>Nilai Maksimal: {activeAssignment.maxScore}</span>
                </div>
              </div>

              {/* STUDENT / PARENT VIEW */}
              {isStudentOrParent ? (
                <div>
                  {mySubmission ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-md p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#15803D]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {mySubmission.status === 'Dinilai'
                              ? 'Tugas Telah Dinilai Guru'
                              : 'Tugas Sudah Dikumpulkan'}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {mySubmission.submittedAt}
                        </span>
                      </div>

                      <div className="text-xs text-slate-700 space-y-1.5 pt-2 border-t border-slate-200">
                        <p>
                          <span className="text-slate-500">Berkas terunggah: </span>
                          <span className="font-mono font-medium">{mySubmission.fileName}</span>
                        </p>
                        {mySubmission.referenceLink && (
                          <p>
                            <span className="text-slate-500">Tautan pendukung: </span>
                            <span className="text-[#1E3A8A]">{mySubmission.referenceLink}</span>
                          </p>
                        )}
                        <p>
                          <span className="text-slate-500">Catatan siswa: </span>
                          {mySubmission.notes}
                        </p>
                      </div>

                      {mySubmission.status === 'Dinilai' && (
                        <div className="pt-3 border-t border-slate-200 flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs font-medium text-slate-500">Umpan Balik Guru</p>
                            <p className="text-sm text-slate-900 mt-0.5">
                              {mySubmission.feedback || 'Kerja yang sangat baik.'}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs text-slate-500">Nilai</p>
                            <p className="font-mono text-xl font-semibold text-[#1E3A8A] tabular-nums">
                              {mySubmission.score}/100
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : activeRole === 'parent' ? (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-md p-5 text-sm text-slate-700">
                      <p className="font-semibold text-[#B45309]">Status: Belum Dikumpulkan</p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {ROLE_PERSONAS.parent.studentName} belum mengunggah berkas untuk tugas ini.
                        Tenggat pengumpulan adalah{' '}
                        <span className="font-medium text-slate-900">
                          {activeAssignment.dueDate}
                        </span>
                        .
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleStudentSubmit} className="space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Formulir Pengumpulan Tugas Siswa
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Pengumpulan akan langsung masuk ke daftar periksa Guru & Admin.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Pilih / Simulasi Nama Berkas (PDF, DOCX, XLSX)
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            required
                            value={subFileName}
                            onChange={(e) => setSubFileName(e.target.value)}
                            placeholder="Contoh: Laporan_Praktikum_Aisyah_XIMIPA1.pdf"
                            className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                          />
                          <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-md cursor-pointer whitespace-nowrap shrink-0">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Pilih File</span>
                            <input
                              type="file"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setSubFileName(file.name);
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Tautan Dokumen / Presentasi (Opsional)
                        </label>
                        <input
                          type="text"
                          value={subLink}
                          onChange={(e) => setSubLink(e.target.value)}
                          placeholder="https://docs.cendekia.sch.id/..."
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Catatan Pengerjaan untuk Guru
                        </label>
                        <textarea
                          rows={3}
                          value={subNotes}
                          onChange={(e) => setSubNotes(e.target.value)}
                          placeholder="Tuliskan ringkasan atau pertanyaan terkait tugas yang dikumpulkan..."
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-5 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                        >
                          Kumpulkan Tugas Sekarang
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                /* TEACHER / ADMIN ROLE */
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Daftar Pengumpulan Siswa ({activeSubmissions.length})
                    </h3>
                    <span className="text-xs text-slate-500">
                      Beralih ke peran Siswa untuk mencoba simulasi unggah tugas
                    </span>
                  </div>

                  {activeSubmissions.length === 0 ? (
                    <div className="py-8 text-center border border-dashed border-slate-200 rounded-md text-xs text-slate-500">
                      Belum ada siswa yang mengumpulkan berkas untuk tugas ini.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border-t border-slate-100">
                      {activeSubmissions.map((sub) => (
                        <div key={sub.id} className="py-4 space-y-2.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <span className="text-sm font-medium text-slate-900">
                                {sub.studentName}
                              </span>
                              <span className="mx-2 text-slate-300">·</span>
                              <span className="font-mono text-xs text-slate-600">
                                {sub.fileName}
                              </span>
                            </div>
                            <span className="font-mono text-xs text-slate-400 tabular-nums">
                              {sub.submittedAt}
                            </span>
                          </div>

                          <p className="text-xs text-slate-600">{sub.notes}</p>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            {sub.status === 'Dinilai' ? (
                              <div className="text-xs">
                                <span className="font-mono font-semibold text-[#15803D] tabular-nums">
                                  Nilai: {sub.score}/100
                                </span>
                                {sub.feedback && (
                                  <span className="text-slate-500 ml-2">
                                    — {sub.feedback}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-[#B45309]">
                                Status: Menunggu Penilaian
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                if (gradingId === sub.id) {
                                  setGradingId(null);
                                } else {
                                  setGradingId(sub.id);
                                  setGradeScore(String(sub.score ?? 90));
                                  setGradeFeedback(sub.feedback ?? '');
                                }
                              }}
                              className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                            >
                              {gradingId === sub.id
                                ? 'Batal'
                                : sub.status === 'Dinilai'
                                ? 'Ubah Nilai'
                                : 'Beri Nilai'}
                            </button>
                          </div>

                          {gradingId === sub.id && (
                            <form
                              onSubmit={(e) => handleSaveGrade(e, sub.id)}
                              className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col sm:flex-row gap-3 items-end"
                            >
                              <div className="w-full sm:w-24">
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                  Nilai (0–100)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  required
                                  value={gradeScore}
                                  onChange={(e) => setGradeScore(e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-mono focus:border-[#1E3A8A] focus:outline-none"
                                />
                              </div>
                              <div className="flex-1 w-full">
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                  Umpan Balik untuk Siswa
                                </label>
                                <input
                                  type="text"
                                  value={gradeFeedback}
                                  onChange={(e) => setGradeFeedback(e.target.value)}
                                  placeholder="Tulis catatan evaluasi singkat..."
                                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs focus:border-[#1E3A8A] focus:outline-none"
                                />
                              </div>
                              <button
                                type="submit"
                                className="px-3.5 py-1.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Simpan Nilai
                              </button>
                            </form>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Assignment Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setShowFormModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Rincian Tugas' : 'Buat Tugas Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Tutup modal tugas"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Judul Tugas
                </label>
                <input
                  type="text"
                  required
                  value={aTitle}
                  onChange={(e) => setATitle(e.target.value)}
                  placeholder="Contoh: Lembar Latihan Dinamika Fluida"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Mapel</label>
                  <select
                    value={aSubject}
                    onChange={(e) => setASubject(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {['Matematika', 'Fisika', 'Biologi', 'Kimia', 'Bahasa Indonesia', 'Ekonomi'].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kelas</label>
                  <select
                    value={aClass}
                    onChange={(e) => setAClass(e.target.value as ClassGroup)}
                    className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {CLASS_GROUPS.map((cg) => (
                      <option key={cg} value={cg}>
                        {cg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tenggat</label>
                  <input
                    type="text"
                    value={aDue}
                    onChange={(e) => setADue(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Instruksi & Kriteria Penilaian
                </label>
                <textarea
                  rows={3}
                  required
                  value={aDesc}
                  onChange={(e) => setADesc(e.target.value)}
                  placeholder="Jelaskan langkah pengerjaan dan format berkas yang dikumpulkan..."
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Lampiran Panduan
                </label>
                <input
                  type="text"
                  value={aAttach}
                  onChange={(e) => setAAttach(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  {editingId ? 'Simpan Perubahan' : 'Publikasikan Tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Tugas"
        description={`Yakin ingin menghapus tugas "${deleteTarget?.title ?? ''}" beserta seluruh catatan pengumpulannya?`}
        onConfirm={() => {
          if (deleteTarget) deleteAssignment(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
