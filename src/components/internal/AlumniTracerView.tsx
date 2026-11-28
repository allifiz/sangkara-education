import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { AlumniPathway, AlumniRecord } from '../../types/school';
import { downloadCsv } from '../../utils/exportCsv';
import { ConfirmDialog } from '../common/ConfirmDialog';

const PATHWAYS: AlumniPathway[] = [
  'SNBP',
  'SNBT',
  'Universitas Luar Negeri',
  'Kedinasan / Swasta Unggulan',
];

export function AlumniTracerView() {
  const { activeRole, alumniRecords, addAlumniRecord, deleteAlumniRecord, pushToast } = useSchool();

  const canManage = activeRole === 'admin' || activeRole === 'teacher';
  const [search, setSearch] = useState('');
  const [pathwayFilter, setPathwayFilter] = useState<'Semua' | AlumniPathway>('Semua');
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AlumniRecord | null>(null);

  // Add alumni form
  const [name, setName] = useState('');
  const [year, setYear] = useState('2026');
  const [stream, setStream] = useState<'MIPA' | 'IPS'>('MIPA');
  const [pathway, setPathway] = useState<AlumniPathway>('SNBP');
  const [institution, setInstitution] = useState('');
  const [program, setProgram] = useState('');
  const [city, setCity] = useState('Jakarta');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alumniRecords.filter((a) => {
      const matchPath = pathwayFilter === 'Semua' || a.pathway === pathwayFilter;
      const matchQ =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.institution.toLowerCase().includes(q) ||
        a.studyProgram.toLowerCase().includes(q);
      return matchPath && matchQ;
    });
  }, [alumniRecords, search, pathwayFilter]);

  const stats = useMemo(() => {
    const total = alumniRecords.length || 1;
    const ptn = alumniRecords.filter((a) => a.pathway === 'SNBP' || a.pathway === 'SNBT').length;
    const abroad = alumniRecords.filter((a) => a.pathway === 'Universitas Luar Negeri').length;
    const snbp = alumniRecords.filter((a) => a.pathway === 'SNBP').length;
    return {
      total: alumniRecords.length,
      ptnRate: Math.round(((ptn + abroad) / total) * 100),
      snbp,
      abroad,
    };
  }, [alumniRecords]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !institution.trim() || !program.trim()) return;
    addAlumniRecord({
      graduationYear: Number(year) || 2026,
      name: name.trim(),
      majorStream: stream,
      pathway,
      institution: institution.trim(),
      studyProgram: program.trim(),
      city: city.trim() || 'Indonesia',
    });
    setName('');
    setInstitution('');
    setProgram('');
    setShowModal(false);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'tracer-study-alumni-sma-cendekia.csv',
      ['Angkatan', 'Nama Alumni', 'Peminatan', 'Jalur Masuk', 'Perguruan Tinggi', 'Program Studi', 'Kota'],
      filtered.map((a) => [
        a.graduationYear,
        a.name,
        a.majorStream,
        a.pathway,
        a.institution,
        a.studyProgram,
        a.city,
      ])
    );
    pushToast('Data Tracer Study diunduh', 'Rekap sebaran PTN alumni siap dibuka di Excel.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Sebaran Penerimaan Perguruan Tinggi · Tersinkronisasi ke Profil Institusi Portal Publik
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Portal Alumni & Tracer Study PTN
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
          {canManage && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Data Alumni</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Total Lulusan Terdata</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {stats.total}
          </p>
          <p className="text-xs text-slate-500 mt-1">Sampel Tracer Study 2025–2027</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Serapan PTN & Kampus Dunia</p>
          <p className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums mt-2">
            {stats.ptnRate}%
          </p>
          <p className="text-xs text-slate-500 mt-1">SNBP, SNBT & Universitas Luar Negeri</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Jalur Prestasi (SNBP)</p>
          <p className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums mt-2">
            {stats.snbp}
          </p>
          <p className="text-xs text-slate-500 mt-1">Diterima tanpa tes tulis nasional</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Universitas Luar Negeri</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {stats.abroad}
          </p>
          <p className="text-xs text-slate-500 mt-1">Singapura, Australia & destinasi global</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama alumni, kampus (ITB, UI, NUS), atau prodi..."
            className="w-full bg-white border border-slate-300 rounded-md pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter jalur penerimaan alumni"
          value={pathwayFilter}
          onChange={(e) => setPathwayFilter(e.target.value as 'Semua' | AlumniPathway)}
          className="bg-white border border-slate-300 rounded-md px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="Semua">Semua Jalur Penerimaan</option>
          {PATHWAYS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Alumni Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Lulus</th>
                <th className="py-3 px-4 font-medium">Nama Alumni</th>
                <th className="py-3 px-4 font-medium">Jalur</th>
                <th className="py-3 px-4 font-medium">Perguruan Tinggi</th>
                <th className="py-3 px-4 font-medium">Program Studi</th>
                {canManage && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {a.graduationYear} · {a.majorStream}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {a.name}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-[#1E3A8A] whitespace-nowrap">
                    {a.pathway}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-slate-800">{a.institution}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {a.studyProgram} ({a.city})
                  </td>
                  {canManage && (
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(a)}
                        aria-label={`Hapus data alumni ${a.name}`}
                        className="p-1 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add Alumni Record */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Catat Data Alumni & PTN</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup modal alumni"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap Alumni
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Prameswari Kinanti"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tahun Lulus</label>
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Peminatan</label>
                  <select
                    value={stream}
                    onChange={(e) => setStream(e.target.value as 'MIPA' | 'IPS')}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  >
                    <option value="MIPA">MIPA</option>
                    <option value="IPS">IPS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jalur</label>
                  <select
                    value={pathway}
                    onChange={(e) => setPathway(e.target.value as AlumniPathway)}
                    className="w-full px-2 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {PATHWAYS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Perguruan Tinggi
                </label>
                <input
                  type="text"
                  required
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Contoh: Institut Teknologi Bandung (ITB)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Program Studi
                  </label>
                  <input
                    type="text"
                    required
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    placeholder="Contoh: Teknik Informatika"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kota / Negara</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  Simpan Data Alumni
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Tracer Alumni?"
        description={
          deleteTarget
            ? `Data ${deleteTarget.name} (${deleteTarget.institution}) akan dihapus dari direktori alumni.`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) deleteAlumniRecord(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
