import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Laptop, Play, Plus, Trash2, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { CbtExam, CbtQuestion, ClassGroup } from '../../types/school';
import { CLASS_GROUPS } from '../../utils/scheduleGenerator';
import { ConfirmDialog } from '../common/ConfirmDialog';

const SUBJECT_OPTIONS = [
  'Fisika',
  'Matematika',
  'Biologi',
  'Kimia',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Ekonomi',
  'Sejarah',
];

export function CbtExamView() {
  const {
    activeRole,
    cbtExams,
    cbtAttempts,
    addCbtExam,
    deleteCbtExam,
    submitCbtAttempt,
  } = useSchool();

  const canManage = activeRole === 'admin' || activeRole === 'teacher';
  const isStudent = activeRole === 'student';

  // Active CBT Runner state (for Student)
  const [runningExam, setRunningExam] = useState<CbtExam | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  // Create exam modal state (for Teacher / Admin)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CbtExam | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [examSubject, setExamSubject] = useState('Fisika');
  const [examClass, setExamClass] = useState<ClassGroup>('XI MIPA 1');
  const [examDuration, setExamDuration] = useState('15');
  const [examTargetComp, setExamTargetComp] = useState<'tugas' | 'uts' | 'uas'>('uts');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState(0);
  const [draftQuestions, setDraftQuestions] = useState<CbtQuestion[]>([]);

  // Live countdown timer when student is taking an exam
  useEffect(() => {
    if (!runningExam) return;
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [runningExam, secondsLeft]);

  const visibleExams = useMemo(() => {
    if (isStudent || activeRole === 'parent') {
      return cbtExams.filter((e) => e.classGroup === 'XI MIPA 1');
    }
    return cbtExams;
  }, [cbtExams, isStudent, activeRole]);

  const startExam = (exam: CbtExam) => {
    setRunningExam(exam);
    setAnswers(new Array(exam.questions.length).fill(-1));
    setSecondsLeft(exam.durationMinutes * 60);
  };

  const finishExam = () => {
    if (!runningExam) return;
    submitCbtAttempt(runningExam.id, answers);
    setRunningExam(null);
    setAnswers([]);
  };

  const addDraftQuestion = () => {
    if (!qPrompt.trim() || !qOptA.trim() || !qOptB.trim()) return;
    const nextQ: CbtQuestion = {
      id: `q-draft-${Date.now()}`,
      prompt: qPrompt.trim(),
      options: [
        qOptA.trim(),
        qOptB.trim(),
        qOptC.trim() || 'Pilihan C',
        qOptD.trim() || 'Pilihan D',
      ],
      correctIndex: qCorrect,
    };
    setDraftQuestions((prev) => [...prev, nextQ]);
    setQPrompt('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrect(0);
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    const finalQuestions = [...draftQuestions];
    if (qPrompt.trim() && qOptA.trim() && qOptB.trim()) {
      finalQuestions.push({
        id: `q-final-${Date.now()}`,
        prompt: qPrompt.trim(),
        options: [
          qOptA.trim(),
          qOptB.trim(),
          qOptC.trim() || 'Pilihan C',
          qOptD.trim() || 'Pilihan D',
        ],
        correctIndex: qCorrect,
      });
    }
    if (!examTitle.trim() || finalQuestions.length === 0) return;

    addCbtExam({
      title: examTitle.trim(),
      subject: examSubject,
      classGroup: examClass,
      teacherName: ROLE_PERSONAS[activeRole].name,
      durationMinutes: Number(examDuration) || 15,
      targetGradeComponent: examTargetComp,
      status: 'Aktif',
      questions: finalQuestions,
    });

    setExamTitle('');
    setDraftQuestions([]);
    setQPrompt('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setShowCreateModal(false);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // --- Full-Screen CBT Runner View when Student is taking an exam ---
  if (runningExam) {
    const answeredCount = answers.filter((a) => a >= 0).length;
    return (
      <div className="space-y-6">
        <div className="bg-slate-900 text-white rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-300">
              Ujian Berbasis Komputer (CBT) · {runningExam.subject} · {runningExam.classGroup}
            </p>
            <h1 className="text-lg font-semibold mt-0.5">{runningExam.title}</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 font-mono text-sm tabular-nums bg-slate-800 px-3.5 py-2 rounded-md border border-slate-700">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={finishExam}
              className="px-4 py-2 text-xs font-medium bg-[#15803D] hover:bg-[#166534] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Selesaikan & Nilai Otomatis ({answeredCount}/{runningExam.questions.length})
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {runningExam.questions.map((q, qIdx) => (
            <div key={q.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums pt-0.5">
                  {String(qIdx + 1).padStart(2, '0')}.
                </span>
                <p className="text-sm font-medium text-slate-900 leading-relaxed">{q.prompt}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-7">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[qIdx] === optIdx;
                  const letter = String.fromCharCode(65 + optIdx);
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => {
                        const next = [...answers];
                        next[qIdx] = optIdx;
                        setAnswers(next);
                      }}
                      className={`text-left px-3.5 py-2.5 rounded-md border text-xs transition-colors flex items-start gap-2.5 cursor-pointer ${
                        selected
                          ? 'bg-[#1E3A8A]/10 border-[#1E3A8A] text-[#1E3A8A] font-medium'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-mono font-semibold shrink-0">{letter}.</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => setRunningExam(null)}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Batalkan Ujian
          </button>
          <button
            type="button"
            onClick={finishExam}
            className="px-5 py-2.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
          >
            Kumpulkan Jawaban & Sinkronkan ke Buku Nilai
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Ujian Berbasis Komputer · Skor Koreksi Otomatis Langsung Masuk ke Buku Nilai
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Ujian Online (CBT) & Bank Soal
          </h1>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Paket Ujian CBT</span>
          </button>
        )}
      </div>

      {/* Exam Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleExams.map((exam) => {
          const studentAttempt = cbtAttempts.find(
            (a) => a.examId === exam.id && a.studentId === ROLE_PERSONAS.student.id
          );
          const examAttempts = cbtAttempts.filter((a) => a.examId === exam.id);

          return (
            <div
              key={exam.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1E3A8A]">{exam.subject}</span>
                  <span className="text-slate-500 font-mono tabular-nums">
                    {exam.classGroup} · {exam.durationMinutes} mnt
                  </span>
                </div>

                <h2 className="text-base font-semibold text-slate-900 leading-snug">
                  {exam.title}
                </h2>

                <p className="text-xs text-slate-500">
                  {exam.teacherName} · {exam.questions.length} butir soal · Komponen{' '}
                  <strong className="font-medium text-slate-700 uppercase">
                    {exam.targetGradeComponent}
                  </strong>
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                {isStudent ? (
                  studentAttempt ? (
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] font-mono tabular-nums">
                        <CheckCircle2 className="w-4 h-4" />
                        Skor: {studentAttempt.score} ({studentAttempt.correctCount}/
                        {studentAttempt.totalQuestions})
                      </span>
                      <button
                        type="button"
                        onClick={() => startExam(exam)}
                        className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        Ulangi Latihan
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startExam(exam)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Mulai Ujian CBT</span>
                    </button>
                  )
                ) : activeRole === 'parent' ? (
                  <p className="text-xs text-slate-600">
                    {studentAttempt ? (
                      <span className="font-semibold text-[#15803D] font-mono tabular-nums">
                        Selesai · Skor Anak: {studentAttempt.score}
                      </span>
                    ) : (
                      'Belum dikerjakan oleh Aisyah Rahmadhani'
                    )}
                  </p>
                ) : (
                  <>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {examAttempts.length} peserta selesai
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exam)}
                      aria-label={`Hapus ujian ${exam.title}`}
                      className="p-1 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent CBT Results Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-[#1E3A8A]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Riwayat Hasil Koreksi Otomatis CBT
            </h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{cbtAttempts.length} rekaman</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Nama Siswa</th>
                <th className="py-3 px-4 font-medium">Paket Ujian</th>
                <th className="py-3 px-4 font-medium">Kelas</th>
                <th className="py-3 px-4 font-medium text-right">Benar</th>
                <th className="py-3 px-4 font-medium text-right">Skor Akhir</th>
                <th className="py-3 px-4 font-medium text-right">Waktu Selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cbtAttempts
                .filter((a) =>
                  isStudent || activeRole === 'parent'
                    ? a.studentId === ROLE_PERSONAS.student.id
                    : true
                )
                .map((att) => {
                  const exam = cbtExams.find((e) => e.id === att.examId);
                  return (
                    <tr key={att.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">{att.studentName}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {exam ? `${exam.subject} — ${exam.title}` : att.examId}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {att.classGroup}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600">
                        {att.correctCount}/{att.totalQuestions}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-semibold tabular-nums text-[#15803D]">
                        {att.score}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                        {att.submittedAt}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create CBT Exam */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Buat Paket Ujian Online (CBT) Baru
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Tutup modal CBT"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateExam} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Paket Ujian
                </label>
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Contoh: Evaluasi Sumatif Gelombang & Optik"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mapel</label>
                  <select
                    value={examSubject}
                    onChange={(e) => setExamSubject(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
                  <select
                    value={examClass}
                    onChange={(e) => setExamClass(e.target.value as ClassGroup)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {CLASS_GROUPS.map((cg) => (
                      <option key={cg} value={cg}>
                        {cg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Durasi (Mnt)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={examDuration}
                    onChange={(e) => setExamDuration(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Sinkron Nilai
                  </label>
                  <select
                    value={examTargetComp}
                    onChange={(e) =>
                      setExamTargetComp(e.target.value as 'tugas' | 'uts' | 'uas')
                    }
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="tugas">Tugas (30%)</option>
                    <option value="uts">UTS (30%)</option>
                    <option value="uas">UAS (40%)</option>
                  </select>
                </div>
              </div>

              {/* Draft Questions Builder */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-800">
                    Input Butir Soal Pilihan Ganda ({draftQuestions.length} tersimpan di paket)
                  </p>
                  <button
                    type="button"
                    onClick={addDraftQuestion}
                    className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                  >
                    + Tambah Butir Soal Lagi
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Tuliskan pertanyaan soal di sini..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={qOptA}
                    onChange={(e) => setQOptA(e.target.value)}
                    placeholder="Pilihan A"
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={qOptB}
                    onChange={(e) => setQOptB(e.target.value)}
                    placeholder="Pilihan B"
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={qOptC}
                    onChange={(e) => setQOptC(e.target.value)}
                    placeholder="Pilihan C"
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={qOptD}
                    onChange={(e) => setQOptD(e.target.value)}
                    placeholder="Pilihan D"
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-600">Kunci Jawaban Benar:</span>
                  {['A', 'B', 'C', 'D'].map((lbl, idx) => (
                    <label key={lbl} className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="radio"
                        name="correctOpt"
                        checked={qCorrect === idx}
                        onChange={() => setQCorrect(idx)}
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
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
                  Publikasikan Paket CBT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Paket Ujian CBT?"
        description={
          deleteTarget
            ? `Paket "${deleteTarget.title}" beserta riwayat skor pesertanya akan dihapus.`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) deleteCbtExam(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
