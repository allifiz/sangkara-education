import { Printer, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Student } from '../../types/school';

interface ReportCardModalProps {
  student: Student | null;
  onClose: () => void;
}

function getPredicate(score: number) {
  if (score >= 90) return { letter: 'A', label: 'Sangat Baik' };
  if (score >= 82) return { letter: 'B', label: 'Baik' };
  if (score >= 75) return { letter: 'C', label: 'Cukup' };
  return { letter: 'D', label: 'Perlu Bimbingan' };
}

function buildCompetencyDescription(subject: string, score: number): string {
  if (score >= 90) {
    return `Menunjukkan penguasaan sangat baik dalam menganalisis konsep, pemecahan masalah terapan, dan kolaborasi pada mata pelajaran ${subject}.`;
  }
  if (score >= 82) {
    return `Menunjukkan penguasaan baik pada capaian kompetensi inti ${subject}; perlu penguatan pada soal penalaran tingkat lanjut.`;
  }
  if (score >= 75) {
    return `Telah mencapai ketuntasan minimum pada materi dasar ${subject}; disarankan mengikuti klinik pendalaman materi.`;
  }
  return `Memerlukan pendampingan terstruktur bersama guru pengampu untuk memperkuat pemahaman konsep dasar ${subject}.`;
}

export function ReportCardModal({ student, onClose }: ReportCardModalProps) {
  const {
    tenantSchool,
    academicCycle,
    grades,
    teachers,
    counselingRecords,
    p5Assessments,
    extracurricularMembers,
    extracurricularClubs,
  } = useSchool();

  if (!student) return null;

  const schoolName = tenantSchool?.name ?? 'SMA Cendekia Nusantara';
  const schoolAddress =
    tenantSchool?.address ?? 'Jl. Cendekia No. 18, Kebayoran Baru, Jakarta Selatan';
  const schoolAccreditation = tenantSchool?.accreditation ?? 'Akreditasi A (Unggul)';
  const principalName = tenantSchool?.principalName ?? 'Dr. Ratna Wulandari, M.Pd.';

  const studentGrades = grades.filter((g) => g.studentId === student.id);
  const homeroomTeacher =
    teachers.find((t) => t.homeroomClass === student.classGroup)?.name ??
    'Ir. Bambang Sutrisno, M.Si.';
  const achievements = counselingRecords.filter(
    (r) => r.studentId === student.id && r.type === 'Prestasi'
  );
  const studentP5 = p5Assessments.filter((p) => p.studentId === student.id);
  const studentEkskul = extracurricularMembers
    .filter((m) => m.studentId === student.id)
    .map((m) => ({
      ...m,
      clubName: extracurricularClubs.find((c) => c.id === m.clubId)?.name ?? m.clubId,
    }));

  const avg =
    studentGrades.length > 0
      ? studentGrades.reduce(
          (sum, g) => sum + (g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4),
          0
        ) / studentGrades.length
      : student.gpa;

  const overallPred = getPredicate(avg);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="printable-document bg-white border border-slate-300 rounded-lg max-w-4xl w-full p-8 sm:p-10 shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Action Bar (hidden when printing) */}
        <div className="no-print flex items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              e-Rapor Kurikulum Merdeka · Siap Cetak / Simpan PDF
            </p>
            <p className="text-sm font-semibold text-slate-900">
              Laporan Hasil Belajar & P5 — {student.name}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau rapor"
              className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Official School Letterhead */}
        <div className="text-center pb-5 border-b-2 border-[#1C1917]">
          <p className="text-[11px] uppercase tracking-[0.2em] text-slate-600">
            Laporan Capaian Hasil Belajar & Profil Pelajar Pancasila (Kurikulum Merdeka)
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            {schoolName}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {schoolAddress} · {schoolAccreditation}
          </p>
        </div>

        {/* Student Identity Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 py-5 border-b border-slate-200 text-xs">
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Nama Peserta Didik</span>
            <span className="font-semibold text-slate-900">{student.name}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Kelas / Fase</span>
            <span className="font-semibold text-slate-900">
              {student.classGroup} · {student.classGroup.startsWith('X ') ? 'Fase E' : 'Fase F'}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">NISN</span>
            <span className="font-mono text-slate-900 tabular-nums">{student.nisn}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Tahun Ajaran / Semester</span>
            <span className="text-slate-900">
              {academicCycle.academicYear} · {academicCycle.semester}
            </span>
          </div>
        </div>

        {/* A. Academic Grades & Competency Description Table */}
        <div className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">
            A. Capaian Sumatif Mata Pelajaran & Deskripsi Kompetensi
          </h2>
          <table className="w-full text-left border-collapse text-xs border border-slate-300">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-300 text-slate-600">
                <th className="py-2 px-2.5 border-r border-slate-200 font-semibold">No</th>
                <th className="py-2 px-2.5 border-r border-slate-200 font-semibold">
                  Mata Pelajaran
                </th>
                <th className="py-2 px-2.5 border-r border-slate-200 text-right font-semibold">
                  Sumatif
                </th>
                <th className="py-2 px-2.5 border-r border-slate-200 text-right font-semibold">
                  UTS
                </th>
                <th className="py-2 px-2.5 border-r border-slate-200 text-right font-semibold">
                  PSAS
                </th>
                <th className="py-2 px-2.5 border-r border-slate-200 text-right font-semibold">
                  Akhir
                </th>
                <th className="py-2 px-2.5 font-semibold">Capaian Kompetensi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {studentGrades.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    Nilai mata pelajaran sedang dalam proses finalisasi (Rata-rata sementara:{' '}
                    {student.gpa.toFixed(1)}).
                  </td>
                </tr>
              ) : (
                studentGrades.map((g, idx) => {
                  const finalScore = g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4;
                  const pred = getPredicate(finalScore);
                  return (
                    <tr key={g.id} className="align-top">
                      <td className="py-2.5 px-2.5 border-r border-slate-200 font-mono tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-200 font-medium text-slate-900 whitespace-nowrap">
                        {g.subject}
                        <p className="text-[11px] font-normal text-slate-500">
                          Predikat {pred.letter} ({pred.label})
                        </p>
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                        {g.tugas}
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                        {g.uts}
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                        {g.uas}
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-200 text-right font-mono font-semibold tabular-nums">
                        {finalScore.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2.5 text-[11px] text-slate-700 leading-relaxed">
                        {buildCompetencyDescription(g.subject, finalScore)}
                      </td>
                    </tr>
                  );
                })
              )}
              <tr className="bg-slate-50 font-semibold border-t border-slate-300">
                <td colSpan={5} className="py-2.5 px-2.5 border-r border-slate-200 text-right">
                  Rata-Rata Kumulatif Semester
                </td>
                <td className="py-2.5 px-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                  {avg.toFixed(1)}
                </td>
                <td className="py-2.5 px-2.5">
                  Predikat {overallPred.letter} ({overallPred.label})
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* B. P5 (Projek Penguatan Profil Pelajar Pancasila) */}
        <div className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">
            B. Projek Penguatan Profil Pelajar Pancasila (P5)
          </h2>
          {studentP5.length === 0 ? (
            <div className="border border-slate-300 p-3.5 text-xs text-slate-600">
              Peserta didik berpartisipasi aktif dalam projek tematik semester {academicCycle.semester} dengan capaian <strong>Berkembang Sesuai Harapan</strong>.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-300 text-slate-600">
                  <th className="py-2 px-3 border-r border-slate-200 font-semibold">Tema & Projek</th>
                  <th className="py-2 px-3 border-r border-slate-200 font-semibold">Dimensi</th>
                  <th className="py-2 px-3 border-r border-slate-200 font-semibold">Capaian</th>
                  <th className="py-2 px-3 font-semibold">Catatan Fasilitator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {studentP5.map((p) => (
                  <tr key={p.id} className="align-top">
                    <td className="py-2 px-3 border-r border-slate-200">
                      <p className="font-semibold text-slate-900">{p.theme}</p>
                      <p className="text-[11px] text-slate-600">{p.projectTitle}</p>
                    </td>
                    <td className="py-2 px-3 border-r border-slate-200 text-slate-700">
                      {p.dimension}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-200 font-semibold text-[#15803D] whitespace-nowrap">
                      {p.predicate}
                    </td>
                    <td className="py-2 px-3 text-[11px] text-slate-700 leading-relaxed">
                      {p.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* C. Extracurricular Activities */}
        <div className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">
            C. Kegiatan Ekstrakurikuler
          </h2>
          {studentEkskul.length === 0 ? (
            <div className="border border-slate-300 p-3.5 text-xs text-slate-600">
              Belum ada kegiatan ekstrakurikuler yang tercatat pada semester ini.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-300 text-slate-600">
                  <th className="py-2 px-3 border-r border-slate-200 font-semibold">
                    Nama Kegiatan
                  </th>
                  <th className="py-2 px-3 border-r border-slate-200 font-semibold">Predikat</th>
                  <th className="py-2 px-3 font-semibold">Keterangan Pembina</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {studentEkskul.map((ek) => (
                  <tr key={ek.id}>
                    <td className="py-2 px-3 border-r border-slate-200 font-medium text-slate-900">
                      {ek.clubName}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-200 font-semibold text-[#15803D] whitespace-nowrap">
                      {ek.predicate}
                    </td>
                    <td className="py-2 px-3 text-[11px] text-slate-700">{ek.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* D & E: Attendance & Achievements Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
          <div className="border border-slate-300 p-4 text-xs">
            <h3 className="font-semibold uppercase tracking-wider text-slate-700 mb-2">
              D. Ringkasan Kehadiran
            </h3>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-600">Persentase Kehadiran</span>
                <span className="font-mono font-semibold tabular-nums">
                  {student.attendanceRate.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Status Kedisiplinan</span>
                <span className="font-medium text-slate-900">Sangat Baik</span>
              </div>
            </div>
          </div>

          <div className="border border-slate-300 p-4 text-xs">
            <h3 className="font-semibold uppercase tracking-wider text-slate-700 mb-2">
              E. Catatan Prestasi & Apresiasi
            </h3>
            {achievements.length === 0 ? (
              <p className="text-slate-600">
                Menunjukkan partisipasi belajar yang konsisten dan kolaboratif di lingkungan kelas.
              </p>
            ) : (
              <ul className="space-y-1 text-slate-800 list-disc pl-4">
                {achievements.map((a) => (
                  <li key={a.id}>{a.title}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Signature Block */}
        <div className="grid grid-cols-3 gap-6 mt-10 pt-4 text-center text-xs text-slate-700">
          <div>
            <p>Mengetahui,</p>
            <p className="font-medium">Orang Tua / Wali Murid</p>
            <div className="h-14" />
            <p className="font-semibold text-slate-900 border-t border-slate-400 pt-1 inline-block px-4">
              {student.parentName}
            </p>
          </div>
          <div>
            <p>Jakarta, 25 November 2026</p>
            <p className="font-medium">Wali Kelas {student.classGroup}</p>
            <div className="h-14" />
            <p className="font-semibold text-slate-900 border-t border-slate-400 pt-1 inline-block px-4">
              {homeroomTeacher}
            </p>
          </div>
          <div>
            <p>Mengesahkan,</p>
            <p className="font-medium">Kepala Sekolah</p>
            <div className="h-14" />
            <p className="font-semibold text-slate-900 border-t border-slate-400 pt-1 inline-block px-4">
              {principalName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
