import React, { useMemo, useState } from 'react';
import { Check, FileText, Plus, Printer, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { OfficialLetter, OfficialLetterType } from '../../types/school';

const LETTER_TYPES: OfficialLetterType[] = [
  'Surat Keterangan Siswa Aktif',
  'Surat Pengantar Lomba',
  'Surat Izin Orang Tua',
  'Surat Keterangan Lulus (SKL)',
];

export function LettersView() {
  const {
    activeRole,
    academicCycle,
    students,
    officialLetters,
    requestOfficialLetter,
    approveOfficialLetter,
    rejectOfficialLetter,
  } = useSchool();

  const isAdmin = activeRole === 'admin';
  const isStudentOrParent = activeRole === 'student' || activeRole === 'parent';

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [previewLetter, setPreviewLetter] = useState<OfficialLetter | null>(null);

  const [letterType, setLetterType] = useState<OfficialLetterType>('Surat Keterangan Siswa Aktif');
  const [studentId, setStudentId] = useState(
    isStudentOrParent ? ROLE_PERSONAS.student.id : students[0]?.id ?? 'stu-1'
  );
  const [purpose, setPurpose] = useState('');

  const visibleLetters = useMemo(() => {
    if (isStudentOrParent) {
      return officialLetters.filter((l) => l.studentId === ROLE_PERSONAS.student.id);
    }
    return officialLetters;
  }, [officialLetters, isStudentOrParent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purpose.trim()) return;
    requestOfficialLetter({
      type: letterType,
      studentId: isStudentOrParent ? ROLE_PERSONAS.student.id : studentId,
      purpose: purpose.trim(),
    });
    setPurpose('');
    setShowRequestModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Layanan Tata Usaha Digital · Penomoran Otomatis & Pratinjau Cetak Resmi
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Persuratan Digital (e-Surat)
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowRequestModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isAdmin ? 'Terbitkan Surat Baru' : 'Ajukan Permohonan Surat'}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Total Surat Tercatat</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {visibleLetters.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Arsip layanan administrasi Tata Usaha</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Menunggu Verifikasi TU</p>
          <p className="font-mono text-2xl font-semibold text-[#B45309] tabular-nums mt-2">
            {visibleLetters.filter((l) => l.status === 'Menunggu Persetujuan').length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Antrean penomoran & tanda tangan Kepala Sekolah</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Surat Resmi Terbit</p>
          <p className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums mt-2">
            {visibleLetters.filter((l) => l.status === 'Terbit').length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Siap diunduh atau dicetak langsung</p>
        </div>
      </div>

      {/* Letters Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Nomor Surat</th>
                <th className="py-3 px-4 font-medium">Jenis Surat & Keperluan</th>
                <th className="py-3 px-4 font-medium">Atas Nama Siswa</th>
                <th className="py-3 px-4 font-medium">Pemohon</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleLetters.map((ltr) => (
                <tr key={ltr.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {ltr.letterNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-slate-900">{ltr.type}</p>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{ltr.purpose}</p>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <p className="text-xs font-medium text-slate-900">{ltr.studentName}</p>
                    <p className="text-[11px] text-slate-500">{ltr.classGroup}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {ltr.requestedBy}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                    <span
                      className={
                        ltr.status === 'Terbit'
                          ? 'text-[#15803D]'
                          : ltr.status === 'Ditolak'
                          ? 'text-[#B91C1C]'
                          : 'text-[#B45309]'
                      }
                    >
                      {ltr.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {isAdmin && ltr.status === 'Menunggu Persetujuan' && (
                        <>
                          <button
                            type="button"
                            onClick={() => approveOfficialLetter(ltr.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#15803D] hover:bg-[#166534] text-white rounded cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>Terbitkan</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectOfficialLetter(ltr.id)}
                            className="px-2.5 py-1 text-xs font-medium text-[#B91C1C] border border-slate-200 hover:bg-red-50 rounded cursor-pointer"
                          >
                            Tolak
                          </button>
                        </>
                      )}
                      {ltr.status === 'Terbit' && (
                        <button
                          type="button"
                          onClick={() => setPreviewLetter(ltr)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak Surat</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Request / Issue Letter */}
      {showRequestModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowRequestModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1E3A8A]" />
                <h2 className="text-base font-semibold text-slate-900">
                  {isAdmin ? 'Terbitkan Surat Resmi Sekolah' : 'Ajukan Permohonan e-Surat'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                aria-label="Tutup form e-Surat"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Surat</label>
                <select
                  value={letterType}
                  onChange={(e) => setLetterType(e.target.value as OfficialLetterType)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  {LETTER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {!isStudentOrParent && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Atas Nama Siswa
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.classGroup})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keperluan / Tujuan Penggunaan Surat
                </label>
                <textarea
                  required
                  rows={3}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Contoh: Syarat administrasi pendaftaran beasiswa atau delegasi lomba..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  {isAdmin ? 'Terbitkan & Beri Nomor' : 'Kirim Permohonan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Official Letter Preview Modal */}
      {previewLetter && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setPreviewLetter(null)}
        >
          <div
            className="printable-document bg-white border border-slate-300 rounded-lg max-w-2xl w-full p-8 sm:p-10 shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print flex items-center justify-between pb-4 mb-6 border-b border-slate-200">
              <p className="text-xs font-semibold text-slate-800">Pratinjau Dokumen e-Surat Resmi</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLetter(null)}
                  aria-label="Tutup pratinjau surat"
                  className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Official Letterhead */}
            <div className="text-center pb-4 border-b-2 border-[#1C1917]">
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-600">
                Yayasan Pendidikan Cendekia Nusantara
              </p>
              <h1 className="font-serif text-2xl font-semibold text-[#1C1917] mt-1">
                SMA Cendekia Nusantara
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Jl. Cendekia No. 18, Kebayoran Baru, Jakarta Selatan · Telp. (021) 720-4812
              </p>
            </div>

            <div className="text-center mt-6">
              <h2 className="text-sm font-semibold uppercase underline underline-offset-4 text-slate-900">
                {previewLetter.type}
              </h2>
              <p className="font-mono text-xs text-slate-600 mt-1">
                Nomor: {previewLetter.letterNumber}
              </p>
            </div>

            <div className="mt-6 space-y-4 text-xs sm:text-sm text-slate-800 leading-relaxed">
              <p>
                Yang bertanda tangan di bawah ini, Kepala Sekolah SMA Cendekia Nusantara Jakarta
                Selatan, menerangkan dengan sesungguhnya bahwa:
              </p>

              <div className="pl-4 space-y-1.5">
                <p>
                  <span className="inline-block w-36 text-slate-500">Nama Peserta Didik</span>:{' '}
                  <strong className="font-semibold text-slate-900">
                    {previewLetter.studentName}
                  </strong>
                </p>
                <p>
                  <span className="inline-block w-36 text-slate-500">Kelas / Rombel</span>:{' '}
                  <span>{previewLetter.classGroup}</span>
                </p>
                <p>
                  <span className="inline-block w-36 text-slate-500">Tahun Ajaran</span>:{' '}
                  <span>
                    {academicCycle.academicYear} (Semester {academicCycle.semester})
                  </span>
                </p>
              </div>

              <p>
                Adalah benar peserta didik yang terdaftar secara resmi pada SMA Cendekia Nusantara.
                Surat keterangan ini diterbitkan untuk keperluan:{' '}
                <strong className="font-medium text-slate-900">{previewLetter.purpose}</strong>
              </p>

              <p>
                Demikian surat ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana
                mestinya.
              </p>
            </div>

            <div className="mt-10 flex justify-end">
              <div className="text-center text-xs text-slate-700 w-56">
                <p>Jakarta, {previewLetter.issuedAt ?? '25 November 2026'}</p>
                <p className="font-medium">Kepala Sekolah</p>
                <div className="h-14" />
                <p className="font-semibold text-slate-900 border-t border-slate-400 pt-1">
                  {previewLetter.signedBy}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
