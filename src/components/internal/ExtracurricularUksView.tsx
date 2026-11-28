import React, { useMemo, useState } from 'react';
import { HeartPulse, Plus, Trophy, UserPlus, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { ExtracurricularMember, UksVisit } from '../../types/school';

export function ExtracurricularUksView() {
  const {
    activeRole,
    students,
    extracurricularClubs,
    extracurricularMembers,
    uksVisits,
    joinExtracurricular,
    updateExtracurricularMember,
    addUksVisit,
    updateUksStatus,
  } = useSchool();

  const [subTab, setSubTab] = useState<'ekskul' | 'uks'>('ekskul');
  const [selectedClubId, setSelectedClubId] = useState<string>(
    extracurricularClubs[0]?.id ?? ''
  );

  // UKS form modal
  const [showUksModal, setShowUksModal] = useState(false);
  const [uksStudentId, setUksStudentId] = useState(students[0]?.id ?? 'stu-1');
  const [uksComplaint, setUksComplaint] = useState('');
  const [uksAllergy, setUksAllergy] = useState('Tidak ada riwayat alergi');
  const [uksAction, setUksAction] = useState('');
  const [uksStatus, setUksStatus] = useState<UksVisit['status']>('Istirahat di UKS');

  const canManage = activeRole === 'admin' || activeRole === 'teacher';
  const isStudentOrParent = activeRole === 'student' || activeRole === 'parent';

  const visibleMembers = useMemo(() => {
    if (isStudentOrParent) {
      return extracurricularMembers.filter((m) => m.studentId === ROLE_PERSONAS.student.id);
    }
    if (!selectedClubId) return extracurricularMembers;
    return extracurricularMembers.filter((m) => m.clubId === selectedClubId);
  }, [extracurricularMembers, isStudentOrParent, selectedClubId]);

  const visibleUksVisits = useMemo(() => {
    if (isStudentOrParent) {
      return uksVisits.filter((v) => v.studentId === ROLE_PERSONAS.student.id);
    }
    return uksVisits;
  }, [uksVisits, isStudentOrParent]);

  const handleAddUks = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === uksStudentId);
    if (!stu || !uksComplaint.trim() || !uksAction.trim()) return;
    addUksVisit({
      studentId: stu.id,
      studentName: stu.name,
      classGroup: stu.classGroup,
      complaint: uksComplaint.trim(),
      allergyNote: uksAllergy.trim() || 'Tidak ada riwayat alergi',
      actionTaken: uksAction.trim(),
      status: uksStatus,
      recordedBy: `${ROLE_PERSONAS[activeRole].name} (UKS)`,
    });
    setUksComplaint('');
    setUksAction('');
    setShowUksModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Predikat Ekstrakurikuler Terhubung ke e-Rapor · Pemantauan Kesehatan UKS Real-Time
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Ekstrakurikuler & Catatan UKS
          </h1>
        </div>

        {canManage && subTab === 'uks' && (
          <button
            type="button"
            onClick={() => setShowUksModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catat Kunjungan UKS</span>
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('ekskul')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'ekskul'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Ekstrakurikuler ({extracurricularClubs.length} Klub)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('uks')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'uks'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5" />
            <span>Catatan UKS & Kesehatan ({visibleUksVisits.length})</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Extracurricular Clubs & Members */}
      {subTab === 'ekskul' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {extracurricularClubs.map((club) => {
              const memberCount = extracurricularMembers.filter((m) => m.clubId === club.id).length;
              const isJoined = extracurricularMembers.some(
                (m) => m.clubId === club.id && m.studentId === ROLE_PERSONAS.student.id
              );
              const isSelected = selectedClubId === club.id && !isStudentOrParent;

              return (
                <div
                  key={club.id}
                  onClick={() => {
                    if (!isStudentOrParent) setSelectedClubId(club.id);
                  }}
                  className={`bg-white border rounded-lg p-5 flex flex-col justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-[#1E3A8A] ring-1 ring-[#1E3A8A]/25'
                      : 'border-slate-200 hover:border-slate-300'
                  } ${!isStudentOrParent ? 'cursor-pointer' : ''}`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#14532D]">{club.category}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {memberCount}/{club.quota} anggota
                      </span>
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900 mt-1.5">{club.name}</h2>
                    <p className="text-xs text-slate-600 mt-1">Pembina: {club.coach}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {club.scheduleLabel} · {club.room}
                    </p>
                  </div>

                  {activeRole === 'student' && (
                    <div className="pt-3 border-t border-slate-100">
                      {isJoined ? (
                        <span className="text-xs font-semibold text-[#15803D]">
                          Terdaftar Aktif · Masuk e-Rapor
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => joinExtracurricular(club.id, ROLE_PERSONAS.student.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Daftar Ekskul Ini</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Membership & Predicate Grading Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {isStudentOrParent
                    ? 'Keikutsertaan & Predikat Ekstrakurikuler (Tampil di e-Rapor)'
                    : `Daftar Anggota & Penilaian — ${
                        extracurricularClubs.find((c) => c.id === selectedClubId)?.name ?? 'Semua'
                      }`}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perubahan predikat oleh pembina langsung muncul pada dokumen cetak e-Rapor siswa.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">Nama Siswa</th>
                    <th className="py-3 px-4 font-medium">Ekstrakurikuler</th>
                    <th className="py-3 px-4 font-medium text-right">Hadir</th>
                    <th className="py-3 px-4 font-medium">Predikat Rapor</th>
                    <th className="py-3 px-4 font-medium">Catatan Pembina</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleMembers.map((m) => {
                    const clubName =
                      extracurricularClubs.find((c) => c.id === m.clubId)?.name ?? m.clubId;
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{m.studentName}</p>
                          <p className="text-xs text-slate-500">{m.classGroup}</p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">{clubName}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                          {canManage ? (
                            <input
                              type="number"
                              min={0}
                              max={30}
                              aria-label={`Kehadiran ekskul ${m.studentName}`}
                              value={m.attendanceCount}
                              onChange={(e) =>
                                updateExtracurricularMember(m.id, {
                                  attendanceCount: Number(e.target.value),
                                })
                              }
                              className="w-14 text-right border border-slate-200 rounded px-1.5 py-1 text-xs"
                            />
                          ) : (
                            `${m.attendanceCount} pertemuan`
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {canManage ? (
                            <select
                              aria-label={`Predikat ekskul ${m.studentName}`}
                              value={m.predicate}
                              onChange={(e) =>
                                updateExtracurricularMember(m.id, {
                                  predicate: e.target.value as ExtracurricularMember['predicate'],
                                })
                              }
                              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-800"
                            >
                              <option value="Sangat Baik">Sangat Baik</option>
                              <option value="Baik">Baik</option>
                              <option value="Cukup">Cukup</option>
                            </select>
                          ) : (
                            <span className="text-xs font-semibold text-[#15803D]">
                              {m.predicate}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-md">{m.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: UKS Medical Records */}
      {subTab === 'uks' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {visibleUksVisits.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada catatan kunjungan UKS.
            </div>
          ) : (
            visibleUksVisits.map((visit) => (
              <div key={visit.id} className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-semibold text-slate-900">{visit.studentName}</span>
                    <span className="text-slate-500">({visit.classGroup})</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {visit.date}, {visit.timeLabel}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span
                      className={`font-semibold ${
                        visit.status === 'Istirahat di UKS'
                          ? 'text-[#B45309]'
                          : visit.status === 'Dirujuk / Dijemput Orang Tua'
                          ? 'text-[#B91C1C]'
                          : 'text-[#15803D]'
                      }`}
                    >
                      {visit.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 font-medium">Keluhan: {visit.complaint}</p>
                  <p className="text-xs text-slate-600">
                    Tindakan UKS: {visit.actionTaken} · Riwayat Alergi:{' '}
                    <span className="font-medium text-slate-800">{visit.allergyNote}</span>
                  </p>
                  <p className="text-[11px] text-slate-500">Petugas: {visit.recordedBy}</p>
                </div>

                {canManage && (
                  <div className="shrink-0">
                    <select
                      aria-label={`Ubah status UKS ${visit.studentName}`}
                      value={visit.status}
                      onChange={(e) =>
                        updateUksStatus(visit.id, e.target.value as UksVisit['status'])
                      }
                      className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-700"
                    >
                      <option value="Istirahat di UKS">Istirahat di UKS</option>
                      <option value="Kembali ke Kelas">Kembali ke Kelas</option>
                      <option value="Dirujuk / Dijemput Orang Tua">
                        Dirujuk / Dijemput Orang Tua
                      </option>
                    </select>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal: Record UKS Visit */}
      {showUksModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowUksModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Catat Kunjungan UKS Siswa</h2>
              <button
                type="button"
                onClick={() => setShowUksModal(false)}
                aria-label="Tutup form UKS"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddUks} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Siswa</label>
                  <select
                    value={uksStudentId}
                    onChange={(e) => setUksStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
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
                    Status Penanganan
                  </label>
                  <select
                    value={uksStatus}
                    onChange={(e) => setUksStatus(e.target.value as UksVisit['status'])}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  >
                    <option value="Istirahat di UKS">Istirahat di UKS</option>
                    <option value="Kembali ke Kelas">Kembali ke Kelas</option>
                    <option value="Dirujuk / Dijemput Orang Tua">
                      Dirujuk / Dijemput Orang Tua
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keluhan Utama
                </label>
                <input
                  type="text"
                  required
                  value={uksComplaint}
                  onChange={(e) => setUksComplaint(e.target.value)}
                  placeholder="Contoh: Demam ringan (37.8°C) dan pusing"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Alergi / Medis
                </label>
                <input
                  type="text"
                  value={uksAllergy}
                  onChange={(e) => setUksAllergy(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tindakan & Observasi Petugas
                </label>
                <textarea
                  required
                  rows={3}
                  value={uksAction}
                  onChange={(e) => setUksAction(e.target.value)}
                  placeholder="Contoh: Kompres hangat, istirahat 30 menit, dan hubungi orang tua..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowUksModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  Simpan & Kirim Notifikasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
