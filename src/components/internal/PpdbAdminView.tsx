import { useMemo, useState } from 'react';
import { CheckCircle2, Download, UserPlus, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ClassGroup, PpdbApplicant, PpdbStatus, PpdbTrack } from '../../types/school';
import { downloadCsv } from '../../utils/exportCsv';
import { CLASS_GROUPS } from '../../utils/scheduleGenerator';

const STATUS_LIST: Array<'Semua' | PpdbStatus> = [
  'Semua',
  'Menunggu Verifikasi',
  'Diterima',
  'Cadangan',
  'Perlu Perbaikan',
];

const TRACK_LIST: Array<'Semua' | PpdbTrack> = [
  'Semua',
  'Prestasi Akademik',
  'Zonasi',
  'Afirmasi & Riset',
];

export function PpdbAdminView() {
  const { ppdbApplicants, updatePpdbStatus, convertPpdbToStudent, pushToast } = useSchool();
  const [statusFilter, setStatusFilter] = useState<'Semua' | PpdbStatus>('Semua');
  const [trackFilter, setTrackFilter] = useState<'Semua' | PpdbTrack>('Semua');
  const [inspecting, setInspecting] = useState<PpdbApplicant | null>(null);
  const [draftStatus, setDraftStatus] = useState<PpdbStatus>('Diterima');
  const [draftNote, setDraftNote] = useState('');
  const [targetClass, setTargetClass] = useState<ClassGroup>('X MIPA 1');

  const filtered = useMemo(() => {
    return ppdbApplicants.filter((a) => {
      const matchStatus = statusFilter === 'Semua' || a.status === statusFilter;
      const matchTrack = trackFilter === 'Semua' || a.track === trackFilter;
      return matchStatus && matchTrack;
    });
  }, [ppdbApplicants, statusFilter, trackFilter]);

  const counts = useMemo(() => {
    return {
      total: ppdbApplicants.length,
      waiting: ppdbApplicants.filter((a) => a.status === 'Menunggu Verifikasi').length,
      accepted: ppdbApplicants.filter((a) => a.status === 'Diterima').length,
      converted: ppdbApplicants.filter((a) => a.convertedToStudent).length,
    };
  }, [ppdbApplicants]);

  const openInspector = (app: PpdbApplicant) => {
    setInspecting(app);
    setDraftStatus(app.status);
    setDraftNote(app.verifierNote);
    setTargetClass('X MIPA 1');
  };

  const handleExportCsv = () => {
    downloadCsv(
      'pendaftar-ppdb-2027.csv',
      ['No. Registrasi', 'Nama Calon Siswa', 'NISN', 'Asal SMP', 'Jalur', 'Rapor SMP', 'Status', 'Wali Murid', 'Telepon'],
      filtered.map((a) => [
        a.regNumber,
        a.fullName,
        a.nisn,
        a.originSchool,
        a.track,
        a.averageScore.toFixed(1),
        a.status,
        a.parentName,
        a.parentPhone,
      ])
    );
    pushToast('Data PPDB diekspor', 'Berkas CSV daftar pendaftar PPDB berhasil diunduh.');
  };

  const getStatusClass = (status: PpdbStatus) => {
    if (status === 'Diterima') return 'text-[#15803D] font-semibold';
    if (status === 'Perlu Perbaikan') return 'text-[#B91C1C] font-semibold';
    if (status === 'Cadangan') return 'text-[#B45309] font-medium';
    return 'text-[#1E3A8A] font-medium';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Tersinkronisasi langsung dengan Formulir PPDB 2027/2028 di Portal Publik
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Seleksi & Verifikasi PPDB Online
          </h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Pendaftar</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1.5">
            {counts.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Menunggu Verifikasi</p>
          <p className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums mt-1.5">
            {counts.waiting}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Dinyatakan Diterima</p>
          <p className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums mt-1.5">
            {counts.accepted}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Masuk Direktori Siswa</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1.5">
            {counts.converted}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
          {STATUS_LIST.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter jalur PPDB"
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value as 'Semua' | PpdbTrack)}
          className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
        >
          {TRACK_LIST.map((tr) => (
            <option key={tr} value={tr}>
              {tr === 'Semua' ? 'Semua Jalur' : tr}
            </option>
          ))}
        </select>
      </div>

      {/* Applicants Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">No. Registrasi</th>
                <th className="py-3 px-4 font-medium">Calon Siswa</th>
                <th className="py-3 px-4 font-medium">Asal Sekolah</th>
                <th className="py-3 px-4 font-medium">Jalur</th>
                <th className="py-3 px-4 font-medium text-right">Rapor SMP</th>
                <th className="py-3 px-4 font-medium text-right">Status Seleksi</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    Tidak ada pendaftar pada filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {app.regNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{app.fullName}</p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                        NISN {app.nisn} · {app.submittedAt}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{app.originSchool}</td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {app.track}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-right font-semibold tabular-nums text-slate-900">
                      {app.averageScore.toFixed(1)}
                    </td>
                    <td className={`py-3 px-4 text-xs text-right whitespace-nowrap ${getStatusClass(app.status)}`}>
                      {app.convertedToStudent ? 'Siswa Aktif' : app.status}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openInspector(app)}
                        className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        Verifikasi
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification & Conversion Modal */}
      {inspecting && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setInspecting(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {inspecting.regNumber} · {inspecting.track}
                </p>
                <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {inspecting.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label="Tutup modal verifikasi"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 py-4 border-b border-slate-100 text-xs">
              <div>
                <dt className="text-slate-500">Asal Sekolah</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{inspecting.originSchool}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Rata-Rata Rapor SMP</dt>
                <dd className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {inspecting.averageScore.toFixed(1)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Orang Tua / Wali</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{inspecting.parentName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Kontak Wali</dt>
                <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">
                  {inspecting.parentPhone}
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Keputusan Verifikasi Panitia
                </label>
                <select
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as PpdbStatus)}
                  disabled={Boolean(inspecting.convertedToStudent)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                  <option value="Diterima">Diterima</option>
                  <option value="Cadangan">Cadangan</option>
                  <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Catatan Verifikator (Tampil pada Cek Status Publik)
                </label>
                <textarea
                  rows={2}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    updatePpdbStatus(inspecting.id, draftStatus, draftNote);
                    setInspecting({ ...inspecting, status: draftStatus, verifierNote: draftNote });
                  }}
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  Simpan Keputusan Verifikasi
                </button>
              </div>

              {/* Convert Accepted Applicant to Active Student */}
              <div className="pt-4 border-t border-slate-200">
                {inspecting.convertedToStudent ? (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Calon siswa ini sudah dikonversi ke Direktori Data Siswa Aktif.</span>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-600 whitespace-nowrap">
                        Penempatan Kelas:
                      </label>
                      <select
                        value={targetClass}
                        onChange={(e) => setTargetClass(e.target.value as ClassGroup)}
                        className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs focus:border-[#1E3A8A] focus:outline-none"
                      >
                        {CLASS_GROUPS.map((cg) => (
                          <option key={cg} value={cg}>
                            {cg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        convertPpdbToStudent(inspecting.id, targetClass);
                        setInspecting(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#14532D] hover:bg-[#0F3F22] text-white rounded-md cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Konversi ke Siswa Aktif</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
