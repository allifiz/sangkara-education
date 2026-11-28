import { useMemo, useState } from 'react';
import { Award, ClipboardCheck, Download, Printer, Save } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { ClassGroup, P5Predicate, Student } from '../../types/school';
import { downloadCsv } from '../../utils/exportCsv';
import { CLASS_GROUPS } from '../../utils/scheduleGenerator';
import { ReportCardModal } from './ReportCardModal';

const SUBJECTS_BY_CLASS: Record<ClassGroup, string[]> = {
  'X MIPA 1': ['Matematika', 'Fisika', 'Biologi', 'Bahasa Indonesia'],
  'XI MIPA 1': ['Fisika', 'Matematika', 'Biologi', 'Bahasa Indonesia'],
  'XI IPS 1': ['Ekonomi', 'Sejarah', 'Bahasa Indonesia', 'Matematika'],
  'XII MIPA 1': ['Matematika', 'Fisika', 'Kimia', 'Biologi'],
};

const P5_THEMES = [
  {
    theme: 'Gaya Hidup Berkelanjutan',
    projectTitle: 'Sistem Biofilter Air Hujan & Konservasi Taman Kampus',
    dimension: 'Bernalar Kritis & Bergotong Royong',
  },
  {
    theme: 'Rekayasa dan Teknologi',
    projectTitle: 'Sensor Kelembapan Otomatis Kebun Hidroponik Sekolah',
    dimension: 'Kreatif & Mandiri',
  },
];

function computePredicate(score: number): { letter: string; label: string; color: string } {
  if (score >= 90) return { letter: 'A', label: 'Sangat Baik', color: 'text-[#15803D]' };
  if (score >= 82) return { letter: 'B', label: 'Baik', color: 'text-[#1E3A8A]' };
  if (score >= 75) return { letter: 'C', label: 'Cukup', color: 'text-[#B45309]' };
  return { letter: 'D', label: 'Perlu Bimbingan', color: 'text-[#B91C1C]' };
}

export function GradingView() {
  const {
    activeRole,
    academicCycle,
    students,
    grades,
    p5Assessments,
    updateGradeEntry,
    upsertP5Assessment,
    pushToast,
  } = useSchool();

  const [subTab, setSubTab] = useState<'sumatif' | 'p5'>('sumatif');
  const [selectedClass, setSelectedClass] = useState<ClassGroup>('XI MIPA 1');
  const [selectedSubject, setSelectedSubject] = useState<string>('Fisika');
  const [selectedThemeIdx, setSelectedThemeIdx] = useState<number>(0);
  const [reportStudent, setReportStudent] = useState<Student | null>(null);

  const availableSubjects = SUBJECTS_BY_CLASS[selectedClass];

  const handleClassChange = (nextClass: ClassGroup) => {
    setSelectedClass(nextClass);
    const nextSubs = SUBJECTS_BY_CLASS[nextClass];
    if (!nextSubs.includes(selectedSubject)) {
      setSelectedSubject(nextSubs[0]);
    }
  };

  // Student & Parent transcript + P5 + Printable e-Rapor view
  if (activeRole === 'student' || activeRole === 'parent') {
    const targetStudent = students.find((s) => s.id === ROLE_PERSONAS.student.id) ?? students[0];
    const myGrades = grades.filter((g) => g.studentId === ROLE_PERSONAS.student.id);
    const myP5 = p5Assessments.filter((p) => p.studentId === ROLE_PERSONAS.student.id);
    const avg =
      myGrades.length > 0
        ? myGrades.reduce((sum, g) => sum + (g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4), 0) /
          myGrades.length
        : 0;
    const pred = computePredicate(avg);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              {activeRole === 'parent'
                ? `e-Rapor Kurikulum Merdeka · ${ROLE_PERSONAS.parent.studentName} (${ROLE_PERSONAS.parent.studentClass})`
                : `e-Rapor Semester ${academicCycle.semester} ${academicCycle.academicYear} · ${ROLE_PERSONAS.student.title}`}
            </p>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
              Penilaian Sumatif, P5 & e-Rapor Resmi
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">Rata-Rata Kumulatif</p>
              <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {avg.toFixed(1)}{' '}
                <span className={`text-xs font-sans font-medium ${pred.color}`}>
                  ({pred.letter})
                </span>
              </p>
            </div>
            {targetStudent && (
              <button
                type="button"
                onClick={() => setReportStudent(targetStudent)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak e-Rapor Resmi</span>
              </button>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Mata Pelajaran</th>
                  <th className="py-3 px-4 font-medium text-right">Sumatif Materi (30%)</th>
                  <th className="py-3 px-4 font-medium text-right">UTS (30%)</th>
                  <th className="py-3 px-4 font-medium text-right">PSAS (40%)</th>
                  <th className="py-3 px-4 font-medium text-right">Nilai Akhir</th>
                  <th className="py-3 px-4 font-medium text-right">Predikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myGrades.map((g) => {
                  const finalScore = g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4;
                  const p = computePredicate(finalScore);
                  return (
                    <tr key={g.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 font-medium text-slate-900">{g.subject}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {g.tugas}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {g.uts}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {g.uas}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {finalScore.toFixed(1)}
                      </td>
                      <td className={`py-3.5 px-4 text-right text-xs font-medium ${p.color}`}>
                        {p.letter} · {p.label}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Student/Parent P5 Summary */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Capaian Projek Penguatan Profil Pelajar Pancasila (P5)
          </h2>
          <div className="divide-y divide-slate-100">
            {myP5.map((p) => (
              <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {p.theme} — {p.projectTitle}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{p.note}</p>
                </div>
                <span className="text-xs font-semibold text-[#15803D] whitespace-nowrap shrink-0">
                  {p.predicate}
                </span>
              </div>
            ))}
          </div>
        </div>

        <ReportCardModal student={reportStudent} onClose={() => setReportStudent(null)} />
      </div>
    );
  }

  // Admin & Teacher editable gradebook matrix + P5 evaluator
  const classStudents = useMemo(
    () => students.filter((s) => s.classGroup === selectedClass && s.status === 'Aktif'),
    [students, selectedClass]
  );

  const rows = useMemo(() => {
    return classStudents.map((stu) => {
      const entry = grades.find(
        (g) => g.studentId === stu.id && g.subject === selectedSubject
      );
      const tugas = entry?.tugas ?? 85;
      const uts = entry?.uts ?? 85;
      const uas = entry?.uas ?? 86;
      const finalScore = tugas * 0.3 + uts * 0.3 + uas * 0.4;
      return {
        student: stu,
        tugas,
        uts,
        uas,
        finalScore,
        predicate: computePredicate(finalScore),
      };
    });
  }, [classStudents, grades, selectedSubject]);

  const classAverage = useMemo(() => {
    if (rows.length === 0) return 0;
    return rows.reduce((acc, r) => acc + r.finalScore, 0) / rows.length;
  }, [rows]);

  const activeTheme = P5_THEMES[selectedThemeIdx];

  const handleExportCsv = () => {
    downloadCsv(
      `nilai-${selectedClass.replace(/\s+/g, '-')}-${selectedSubject.replace(/\s+/g, '-')}.csv`,
      ['NISN', 'Nama Siswa', 'Kelas', 'Mata Pelajaran', 'Sumatif Materi (30%)', 'UTS (30%)', 'PSAS (40%)', 'Nilai Akhir', 'Predikat'],
      rows.map((r) => [
        r.student.nisn,
        r.student.name,
        selectedClass,
        selectedSubject,
        r.tugas,
        r.uts,
        r.uas,
        r.finalScore.toFixed(1),
        `${r.predicate.letter} (${r.predicate.label})`,
      ])
    );
    pushToast('Buku nilai CSV diunduh', `Rekap ${selectedSubject} (${selectedClass}) siap dibuka di Excel.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Standar Kurikulum Merdeka ({academicCycle.academicYear} · {academicCycle.semester}) · Terhubung ke CBT & e-Rapor P5
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Modul Penilaian & e-Rapor P5
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              pushToast(
                'Rekap nilai tersimpan',
                `Buku nilai ${selectedSubject} (${selectedClass}) dengan rata-rata ${classAverage.toFixed(
                  1
                )} telah disinkronkan.`
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Rekap</span>
          </button>
        </div>
      </div>

      {/* Sub-tabs: Sumatif vs P5 */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('sumatif')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'sumatif'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Nilai Sumatif Mata Pelajaran</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('p5')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'p5'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Penilaian Projek P5</span>
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          {CLASS_GROUPS.map((cg) => (
            <button
              key={cg}
              type="button"
              onClick={() => handleClassChange(cg)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedClass === cg
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cg}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-tab 1: Editable Gradebook Matrix */}
      {subTab === 'sumatif' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <select
              aria-label="Pilih mata pelajaran penilaian"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
            >
              {availableSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            <div className="text-xs text-slate-600">
              Rata-rata kelas ({selectedSubject}):{' '}
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {classAverage.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">NISN</th>
                    <th className="py-3 px-4 font-medium">Nama Siswa</th>
                    <th className="py-3 px-4 font-medium text-right">Sumatif Materi (30%)</th>
                    <th className="py-3 px-4 font-medium text-right">UTS (30%)</th>
                    <th className="py-3 px-4 font-medium text-right">PSAS (40%)</th>
                    <th className="py-3 px-4 font-medium text-right">Nilai Akhir</th>
                    <th className="py-3 px-4 font-medium text-right">Predikat</th>
                    <th className="py-3 px-4 font-medium text-right">e-Rapor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {row.student.nisn}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {row.student.name}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Nilai sumatif ${row.student.name}`}
                          value={row.tugas}
                          onChange={(e) =>
                            updateGradeEntry(
                              row.student.id,
                              selectedClass,
                              selectedSubject,
                              'tugas',
                              Number(e.target.value)
                            )
                          }
                          className="w-16 text-right font-mono text-xs tabular-nums border border-slate-200 rounded px-2 py-1 focus:border-[#1E3A8A] focus:outline-none bg-white"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Nilai UTS ${row.student.name}`}
                          value={row.uts}
                          onChange={(e) =>
                            updateGradeEntry(
                              row.student.id,
                              selectedClass,
                              selectedSubject,
                              'uts',
                              Number(e.target.value)
                            )
                          }
                          className="w-16 text-right font-mono text-xs tabular-nums border border-slate-200 rounded px-2 py-1 focus:border-[#1E3A8A] focus:outline-none bg-white"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Nilai PSAS ${row.student.name}`}
                          value={row.uas}
                          onChange={(e) =>
                            updateGradeEntry(
                              row.student.id,
                              selectedClass,
                              selectedSubject,
                              'uas',
                              Number(e.target.value)
                            )
                          }
                          className="w-16 text-right font-mono text-xs tabular-nums border border-slate-200 rounded px-2 py-1 focus:border-[#1E3A8A] focus:outline-none bg-white"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {row.finalScore.toFixed(1)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right text-xs font-medium whitespace-nowrap ${row.predicate.color}`}
                      >
                        {row.predicate.letter} · {row.predicate.label}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setReportStudent(row.student)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Sub-tab 2: P5 Evaluation */}
      {subTab === 'p5' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Tema Projek P5 Aktif</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {activeTheme.theme} — {activeTheme.projectTitle}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Dimensi: {activeTheme.dimension}</p>
            </div>
            <select
              aria-label="Pilih tema P5"
              value={selectedThemeIdx}
              onChange={(e) => setSelectedThemeIdx(Number(e.target.value))}
              className="text-xs bg-white border border-slate-300 rounded-md px-3 py-1.5 font-medium text-slate-700"
            >
              {P5_THEMES.map((t, idx) => (
                <option key={t.theme} value={idx}>
                  {t.theme}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">Nama Siswa</th>
                    <th className="py-3 px-4 font-medium">Predikat Capaian P5</th>
                    <th className="py-3 px-4 font-medium">Catatan Fasilitator</th>
                    <th className="py-3 px-4 font-medium text-right">e-Rapor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.map((stu) => {
                    const existing = p5Assessments.find(
                      (p) => p.studentId === stu.id && p.theme === activeTheme.theme
                    );
                    const currentPredicate: P5Predicate =
                      existing?.predicate ?? 'Berkembang Sesuai Harapan';
                    const currentNote =
                      existing?.note ??
                      'Menunjukkan kolaborasi yang baik dan tanggung jawab dalam penyelesaian projek.';

                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {stu.name}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Predikat P5 ${stu.name}`}
                            value={currentPredicate}
                            onChange={(e) =>
                              upsertP5Assessment({
                                studentId: stu.id,
                                theme: activeTheme.theme,
                                projectTitle: activeTheme.projectTitle,
                                dimension: activeTheme.dimension,
                                predicate: e.target.value as P5Predicate,
                                note: currentNote,
                              })
                            }
                            className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800"
                          >
                            <option value="Sangat Berkembang">Sangat Berkembang</option>
                            <option value="Berkembang Sesuai Harapan">
                              Berkembang Sesuai Harapan
                            </option>
                            <option value="Sedang Berkembang">Sedang Berkembang</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{currentNote}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setReportStudent(stu)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Pratinjau</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ReportCardModal student={reportStudent} onClose={() => setReportStudent(null)} />
    </div>
  );
}
