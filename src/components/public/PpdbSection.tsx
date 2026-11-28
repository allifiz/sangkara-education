import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { PpdbApplicant, PpdbTrack } from '../../types/school';

const TRACKS: Array<{ name: PpdbTrack; quota: number; note: string }> = [
  {
    name: 'Prestasi Akademik',
    quota: 48,
    note: 'Rapor semester 1–5 atau piagam kejuaraan sains, literasi, dan seni.',
  },
  {
    name: 'Zonasi',
    quota: 72,
    note: 'Domisili sesuai kartu keluarga dalam radius wilayah layanan sekolah.',
  },
  {
    name: 'Afirmasi & Riset',
    quota: 24,
    note: 'Jalur beasiswa pemerataan serta rekomendasi minat karya ilmiah.',
  },
];

export function PpdbSection() {
  const { ppdbApplicants, submitPpdbApplication, setPortalMode, setActiveRole, setActiveTab } =
    useSchool();

  const [mode, setMode] = useState<'daftar' | 'status'>('daftar');
  const [fullName, setFullName] = useState('');
  const [nisn, setNisn] = useState('');
  const [gender, setGender] = useState<'L' | 'P'>('P');
  const [originSchool, setOriginSchool] = useState('');
  const [track, setTrack] = useState<PpdbTrack>('Prestasi Akademik');
  const [averageScore, setAverageScore] = useState('90.5');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [recentSubmitted, setRecentSubmitted] = useState<PpdbApplicant | null>(null);

  const [lookupQuery, setLookupQuery] = useState('');

  const matchedApplicants = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return ppdbApplicants.slice(0, 4);
    return ppdbApplicants.filter(
      (a) =>
        a.regNumber.toLowerCase().includes(q) ||
        a.fullName.toLowerCase().includes(q) ||
        a.nisn.toLowerCase().includes(q)
    );
  }, [ppdbApplicants, lookupQuery]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !nisn.trim() || !originSchool.trim()) return;
    const created = submitPpdbApplication({
      fullName: fullName.trim(),
      nisn: nisn.trim(),
      gender,
      originSchool: originSchool.trim(),
      track,
      averageScore: Math.max(60, Math.min(100, Number(averageScore) || 88)),
      parentName: parentName.trim() || 'Wali Calon Siswa',
      parentPhone: parentPhone.trim() || '0812-0000-0000',
    });
    setRecentSubmitted(created);
    setFullName('');
    setNisn('');
    setOriginSchool('');
    setParentName('');
    setParentPhone('');
  };

  const getStatusColor = (status: PpdbApplicant['status']) => {
    if (status === 'Diterima') return 'text-[#14532D] font-semibold';
    if (status === 'Perlu Perbaikan') return 'text-[#B91C1C] font-semibold';
    if (status === 'Cadangan') return 'text-[#B45309] font-semibold';
    return 'text-[#1E3A8A] font-medium';
  };

  return (
    <section
      id="ppdb-online"
      className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16 border-b border-[#E7E2D8]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Editorial Overview & Transparent Quotas */}
        <div className="lg:col-span-5 space-y-8">
          <div>
            <p className="text-xs font-medium text-[#14532D] mb-2">
              Penerimaan Peserta Didik Baru · Tahun Ajaran 2027/2028
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-snug">
              Pendaftaran Daring & Pemantauan Seleksi Transparan
            </h2>
            <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
              Calon siswa lulusan SMP/sederajat dapat mendaftar secara daring tanpa biaya
              formulir. Berkas yang dikirim langsung terhubung ke meja verifikasi Panitia PPDB di
              Portal Internal.
            </p>
          </div>

          <div className="divide-y divide-[#E7E2D8] border-y border-[#E7E2D8]">
            {TRACKS.map((t) => {
              const registeredCount = ppdbApplicants.filter((a) => a.track === t.name).length;
              return (
                <div key={t.name} className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-serif text-base font-semibold text-[#1C1917]">{t.name}</p>
                    <p className="font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap shrink-0">
                      Kuota {t.quota} · {registeredCount} pendaftar
                    </p>
                  </div>
                  <p className="text-xs text-[#57534E] mt-1 leading-relaxed">{t.note}</p>
                </div>
              );
            })}
          </div>

          <div className="text-xs text-[#57534E] space-y-1">
            <p className="font-medium text-[#1C1917]">Ingin menguji alur verifikasi panitia?</p>
            <p>
              Setelah mengisi formulir di samping, buka{' '}
              <button
                type="button"
                onClick={() => {
                  setActiveRole('admin');
                  setActiveTab('ppdb');
                  setPortalMode('internal');
                }}
                className="text-[#1E3A8A] font-medium hover:underline cursor-pointer"
              >
                Portal Internal → Seleksi PPDB
              </button>{' '}
              untuk memverifikasi dan mengonversi pendaftar menjadi siswa aktif.
            </p>
          </div>
        </div>

        {/* Right: Interactive Form / Status Lookup */}
        <div className="lg:col-span-7 bg-white border border-[#E7E2D8] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E7E2D8]">
            <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7]">
              <button
                type="button"
                onClick={() => setMode('daftar')}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'daftar'
                    ? 'bg-[#1C1917] text-[#FBF9F5]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Formulir Pendaftaran
              </button>
              <button
                type="button"
                onClick={() => setMode('status')}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'status'
                    ? 'bg-[#1C1917] text-[#FBF9F5]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Cek Status Seleksi ({ppdbApplicants.length})
              </button>
            </div>

            <span className="font-mono text-xs text-[#78716C] tabular-nums">
              Gelombang I · Aktif
            </span>
          </div>

          {mode === 'daftar' ? (
            <div className="mt-6">
              {recentSubmitted && (
                <div className="mb-6 p-4 bg-[#F3EFE7] border border-[#D6CEBE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-semibold text-[#1C1917]">
                        Pendaftaran tercatat — Nomor Registrasi:{' '}
                        <span className="font-mono text-[#1E3A8A]">
                          {recentSubmitted.regNumber}
                        </span>
                      </p>
                      <p className="text-[#57534E] mt-0.5">
                        Atas nama {recentSubmitted.fullName} ({recentSubmitted.track}). Simpan nomor
                        registrasi untuk memantau hasil verifikasi.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLookupQuery(recentSubmitted.regNumber);
                      setMode('status');
                    }}
                    className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cek Status
                  </button>
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Nama Lengkap Calon Siswa
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Mahesa Pratama"
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 text-sm text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      NISN (10 Digit)
                    </label>
                    <input
                      type="text"
                      required
                      value={nisn}
                      onChange={(e) => setNisn(e.target.value)}
                      placeholder="0104221999"
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 text-sm font-mono text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Asal Sekolah (SMP / MTs)
                    </label>
                    <input
                      type="text"
                      required
                      value={originSchool}
                      onChange={(e) => setOriginSchool(e.target.value)}
                      placeholder="Contoh: SMP Negeri 19 Jakarta"
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 text-sm text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'L' | 'P')}
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3 py-2 text-sm text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    >
                      <option value="P">Perempuan</option>
                      <option value="L">Laki-laki</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Jalur Pendaftaran
                    </label>
                    <select
                      value={track}
                      onChange={(e) => setTrack(e.target.value as PpdbTrack)}
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3 py-2 text-sm text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    >
                      {TRACKS.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Rata-Rata Nilai Rapor SMP (Sem 1–5)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={60}
                      max={100}
                      required
                      value={averageScore}
                      onChange={(e) => setAverageScore(e.target.value)}
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 text-sm font-mono text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Nama Orang Tua / Wali
                    </label>
                    <input
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="Contoh: Sri Wahyuni"
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 text-sm text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Nomor Telepon / WhatsApp Aktif
                    </label>
                    <input
                      type="text"
                      required
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 text-sm font-mono text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#78716C]">
                    Data simulasi tersimpan lokal dan langsung muncul di Portal Admin.
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Kirim Pendaftaran PPDB
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Masukkan nomor registrasi (mis. PPDB-2027-001) atau nama calon siswa..."
                  className="w-full bg-[#FBF9F5] border border-[#D6CEBE] pl-10 pr-3.5 py-2.5 text-sm text-[#1C1917] focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              {matchedApplicants.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#57534E]">
                  Nomor registrasi atau nama calon siswa tidak ditemukan.
                </p>
              ) : (
                <div className="divide-y divide-[#E7E2D8] border-t border-[#E7E2D8]">
                  {matchedApplicants.map((app) => (
                    <div key={app.id} className="py-4 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-mono text-xs text-[#57534E] tabular-nums">
                            {app.regNumber}
                          </span>
                          <span className="text-[#D6CEBE]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-medium text-sm text-[#1C1917]">
                            {app.fullName}
                          </span>
                        </div>
                        <span className={`text-xs ${getStatusColor(app.status)}`}>
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E]">
                        {app.originSchool} · Jalur {app.track} · Rapor{' '}
                        <span className="font-mono tabular-nums">{app.averageScore.toFixed(1)}</span>
                      </p>
                      <p className="text-xs text-[#78716C] italic">
                        Catatan panitia: {app.verifierNote}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
