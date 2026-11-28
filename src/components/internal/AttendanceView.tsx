import React, { useMemo, useState } from 'react';
import { BookOpenCheck, CheckCheck, Download, Plus, Send, Trash2, UserCheck, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS, TODAY_ISO } from '../../data/mockSchoolData';
import { AttendanceStatus, ClassGroup, TeachingJournal } from '../../types/school';
import { downloadCsv } from '../../utils/exportCsv';
import { CLASS_GROUPS, PERIODS } from '../../utils/scheduleGenerator';

const STATUS_OPTIONS: AttendanceStatus[] = ['Hadir', 'Izin', 'Sakit', 'Alpa'];

function getStatusButtonClass(status: AttendanceStatus, active: boolean) {
  if (!active) {
    return 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900';
  }
  switch (status) {
    case 'Hadir':
      return 'bg-[#15803D] border-[#15803D] text-white';
    case 'Izin':
      return 'bg-[#1E3A8A] border-[#1E3A8A] text-white';
    case 'Sakit':
      return 'bg-[#B45309] border-[#B45309] text-white';
    case 'Alpa':
      return 'bg-[#B91C1C] border-[#B91C1C] text-white';
  }
}

export function AttendanceView() {
  const {
    activeRole,
    students,
    teachers,
    attendance,
    teachingJournals,
    updateAttendanceStatus,
    markClassAllPresent,
    submitStudentLeaveRequest,
    addTeachingJournal,
    deleteTeachingJournal,
    pushToast,
  } = useSchool();

  const [subTab, setSubTab] = useState<'students' | 'journal'>('students');
  const [selectedClass, setSelectedClass] = useState<ClassGroup>('XI MIPA 1');
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);

  // Student / Parent leave request state
  const [leaveDate, setLeaveDate] = useState<string>(TODAY_ISO);
  const [leaveType, setLeaveType] = useState<'Izin' | 'Sakit'>('Izin');
  const [leaveReason, setLeaveReason] = useState('');

  // Teaching journal modal state
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [jClass, setJClass] = useState<ClassGroup>('XI MIPA 1');
  const [jTeacherId, setJTeacherId] = useState(teachers[1]?.id ?? teachers[0]?.id ?? '');
  const [jPeriod, setJPeriod] = useState(`${PERIODS[0].label} (${PERIODS[0].timeRange})`);
  const [jTopic, setJTopic] = useState('');
  const [jStatus, setJStatus] = useState<TeachingJournal['teacherStatus']>('Hadir Mengajar');
  const [jNotes, setJNotes] = useState('');

  const classStudents = useMemo(
    () => students.filter((s) => s.classGroup === selectedClass && s.status === 'Aktif'),
    [students, selectedClass]
  );

  const recordsByStudent = useMemo(() => {
    const map = new Map<string, { status: AttendanceStatus; note: string; updatedAt: string }>();
    attendance
      .filter((r) => r.date === selectedDate)
      .forEach((r) => {
        map.set(r.studentId, {
          status: r.status,
          note: r.note ?? '',
          updatedAt: r.updatedAt,
        });
      });
    return map;
  }, [attendance, selectedDate]);

  const summary = useMemo(() => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alpa = 0;
    classStudents.forEach((s) => {
      const st = recordsByStudent.get(s.id)?.status ?? 'Hadir';
      if (st === 'Hadir') hadir++;
      else if (st === 'Izin') izin++;
      else if (st === 'Sakit') sakit++;
      else alpa++;
    });
    return { hadir, izin, sakit, alpa, total: classStudents.length };
  }, [classStudents, recordsByStudent]);

  const handleReportSubmit = () => {
    pushToast(
      'Laporan absensi real-time terkirim',
      `Rekap ${selectedClass} (${selectedDate}): ${summary.hadir} Hadir, ${summary.izin} Izin, ${summary.sakit} Sakit, ${summary.alpa} Alpa.`
    );
  };

  const handleExportCsv = () => {
    downloadCsv(
      `absensi-${selectedClass.replace(/\s+/g, '-')}-${selectedDate}.csv`,
      ['Tanggal', 'Kelas', 'NISN', 'Nama Siswa', 'Status', 'Keterangan', 'Pembaruan'],
      classStudents.map((s) => {
        const rec = recordsByStudent.get(s.id);
        return [
          selectedDate,
          selectedClass,
          s.nisn,
          s.name,
          rec?.status ?? 'Hadir',
          rec?.note ?? '',
          rec?.updatedAt ?? 'Belum dicatat',
        ];
      })
    );
    pushToast(
      'Rekap absensi CSV diunduh',
      `Lembar presensi ${selectedClass} (${selectedDate}) berhasil diekspor.`
    );
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    submitStudentLeaveRequest(leaveDate, leaveType, leaveReason.trim(), activeRole === 'parent');
    setLeaveReason('');
  };

  const handleCreateJournal = (e: React.FormEvent) => {
    e.preventDefault();
    const tch = teachers.find((t) => t.id === jTeacherId) ?? teachers[0];
    if (!tch || !jTopic.trim()) return;
    addTeachingJournal({
      date: TODAY_ISO,
      day: 'Rabu',
      periodLabel: jPeriod,
      classGroup: jClass,
      subject: tch.subject,
      teacherId: tch.id,
      teacherName: tch.name,
      topic: jTopic.trim(),
      attendancePresentCount: students.filter((s) => s.classGroup === jClass && s.status === 'Aktif').length,
      teacherStatus: jStatus,
      notes: jNotes.trim() || 'Pembelajaran berjalan tertib sesuai alokasi RPP.',
    });
    setJTopic('');
    setJNotes('');
    setShowJournalModal(false);
  };

  // Student & Parent personal attendance + leave request view
  if (activeRole === 'student' || activeRole === 'parent') {
    const isParent = activeRole === 'parent';
    const myRecord = attendance.find(
      (r) => r.studentId === ROLE_PERSONAS.student.id && r.date === TODAY_ISO
    );
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-slate-200">
          <p className="text-xs text-slate-500">
            {isParent
              ? `Pemantauan Wali Murid · ${ROLE_PERSONAS.parent.studentName} (${ROLE_PERSONAS.parent.studentClass})`
              : `Presensi Pribadi · ${ROLE_PERSONAS.student.title}`}
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            {isParent
              ? 'Kehadiran Anak & Surat Izin Wali Murid'
              : 'Catatan Kehadiran & Pengajuan Izin'}
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Status Hari Ini ({TODAY_ISO})
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Terhubung real-time ke presensi kelas XI MIPA 1
            </p>
            <div className="py-5 border-y border-slate-100 flex items-center justify-between">
              <span className="text-sm text-slate-600">Status Tercatat</span>
              <span
                className={`text-sm font-semibold ${
                  myRecord?.status === 'Alpa'
                    ? 'text-[#B91C1C]'
                    : myRecord?.status === 'Sakit'
                    ? 'text-[#B45309]'
                    : myRecord?.status === 'Izin'
                    ? 'text-[#1E3A8A]'
                    : 'text-[#15803D]'
                }`}
              >
                {myRecord?.status ?? 'Hadir'}
              </span>
            </div>
            {myRecord?.note && (
              <p className="text-xs text-slate-600 mt-4">
                Keterangan: <span className="font-medium text-slate-900">{myRecord.note}</span>
              </p>
            )}
            <p className="text-xs text-slate-400 mt-4 tabular-nums">
              Pembaruan terakhir: {myRecord?.updatedAt ?? '07.30 WIB'}
            </p>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              {isParent
                ? 'Kirim Surat Izin / Keterangan Sakit Orang Tua'
                : 'Simulasi Pengajuan Izin / Sakit'}
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Pengajuan langsung memperbarui lembar absensi Wali Kelas dan Admin untuk tanggal yang
              dipilih.
            </p>

            <form onSubmit={handleLeaveSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={leaveDate}
                    onChange={(e) => setLeaveDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Jenis Keterangan
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as 'Izin' | 'Sakit')}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  >
                    <option value="Izin">Izin</option>
                    <option value="Sakit">Sakit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Alasan & Keterangan Pendukung
                </label>
                <textarea
                  rows={3}
                  required
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Contoh: Mengikuti seleksi olimpiade sains tingkat kota / keterangan istirahat dokter..."
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                >
                  {isParent ? 'Kirim Surat Izin Resmi' : 'Kirim Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Admin & Teacher: Student Real-Time Attendance + Teacher Daily Teaching Journal
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Pelaporan Kehadiran Siswa & Jurnal Mengajar Harian Guru
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Absensi Real-Time & Jurnal Guru
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {subTab === 'students' ? (
            <>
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
                onClick={() => markClassAllPresent(selectedClass, selectedDate)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Tandai Semua Hadir</span>
              </button>
              <button
                type="button"
                onClick={handleReportSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Simpan & Laporkan</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowJournalModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Isi Jurnal Mengajar</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('students')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'students'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Absensi Harian Siswa</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('journal')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'journal'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Jurnal Mengajar & Kehadiran Guru ({teachingJournals.length})</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Student Roll-Call */}
      {subTab === 'students' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                {CLASS_GROUPS.map((cg) => (
                  <button
                    key={cg}
                    type="button"
                    onClick={() => setSelectedClass(cg)}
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

              <input
                type="date"
                aria-label="Tanggal absensi"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div className="lg:col-span-6 flex flex-wrap items-center lg:justify-end gap-5 text-xs">
              <div>
                <span className="text-slate-500">Hadir: </span>
                <span className="font-mono font-semibold text-[#15803D] tabular-nums">
                  {summary.hadir}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Izin: </span>
                <span className="font-mono font-semibold text-[#1E3A8A] tabular-nums">
                  {summary.izin}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Sakit: </span>
                <span className="font-mono font-semibold text-[#B45309] tabular-nums">
                  {summary.sakit}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Alpa: </span>
                <span className="font-mono font-semibold text-[#B91C1C] tabular-nums">
                  {summary.alpa}
                </span>
              </div>
              <div className="pl-3 border-l border-slate-200">
                <span className="text-slate-500">Total: </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {summary.total}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">NISN</th>
                    <th className="py-3 px-4 font-medium">Nama Siswa</th>
                    <th className="py-3 px-4 font-medium">Status Kehadiran</th>
                    <th className="py-3 px-4 font-medium">Catatan / Keterangan</th>
                    <th className="py-3 px-4 font-medium text-right">Pembaruan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.map((student) => {
                    const record = recordsByStudent.get(student.id);
                    const currentStatus: AttendanceStatus = record?.status ?? 'Hadir';
                    const currentNote = record?.note ?? '';
                    const updatedAt = record?.updatedAt ?? 'Belum dicatat';

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {student.nisn}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {student.name}
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-1.5">
                            {STATUS_OPTIONS.map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() =>
                                  updateAttendanceStatus(
                                    student.id,
                                    selectedClass,
                                    selectedDate,
                                    st
                                  )
                                }
                                className={`px-2.5 py-1 text-xs font-medium border rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${getStatusButtonClass(
                                  st,
                                  currentStatus === st
                                )}`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4 min-w-[220px]">
                          <input
                            type="text"
                            value={currentNote}
                            onChange={(e) =>
                              updateAttendanceStatus(
                                student.id,
                                selectedClass,
                                selectedDate,
                                currentStatus,
                                e.target.value
                              )
                            }
                            placeholder="Tambahkan catatan bila izin/sakit..."
                            className="w-full bg-transparent border-b border-transparent hover:border-slate-200 focus:border-[#1E3A8A] py-1 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none"
                          />
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                          {updatedAt}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Sub-tab 2: Teaching Journals & Teacher Attendance */}
      {subTab === 'journal' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Jurnal Kelas Tercatat Hari Ini</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
                {teachingJournals.length}
              </p>
              <p className="text-xs text-[#15803D] mt-1">
                {teachingJournals.filter((j) => j.teacherStatus === 'Hadir Mengajar').length} sesi
                hadir mengajar langsung
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Total Beban Mengajar Tim Guru</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
                {teachers.reduce((acc, t) => acc + t.weeklyHours, 0)} JP
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Rata-rata{' '}
                {Math.round(
                  teachers.reduce((acc, t) => acc + t.weeklyHours, 0) / (teachers.length || 1)
                )}{' '}
                JP/minggu per guru
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Kehadiran Pengajar Hari Ini</p>
              <p className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums mt-2">
                100%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Seluruh {teachers.length} guru aktif terverifikasi
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {teachingJournals.map((j) => (
              <div
                key={j.id}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-semibold text-[#1E3A8A]">{j.subject}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-medium text-slate-800">{j.classGroup}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-slate-500 tabular-nums">{j.periodLabel}</span>
                    <span className="text-slate-300">·</span>
                    <span
                      className={`font-semibold ${
                        j.teacherStatus === 'Hadir Mengajar'
                          ? 'text-[#15803D]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {j.teacherStatus}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900">{j.topic}</h2>
                  <p className="text-xs text-slate-600">{j.notes}</p>
                  <p className="text-[11px] text-slate-500">
                    Pengajar: {j.teacherName} · Siswa hadir: {j.attendancePresentCount} siswa
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => deleteTeachingJournal(j.id)}
                  aria-label={`Hapus jurnal ${j.topic}`}
                  className="p-1 text-slate-400 hover:text-[#B91C1C] shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Log Teaching Journal */}
      {showJournalModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowJournalModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Isi Jurnal Mengajar Harian Guru
              </h2>
              <button
                type="button"
                onClick={() => setShowJournalModal(false)}
                aria-label="Tutup form jurnal"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateJournal} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pengajar</label>
                  <select
                    value={jTeacherId}
                    onChange={(e) => setJTeacherId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.subject})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
                  <select
                    value={jClass}
                    onChange={(e) => setJClass(e.target.value as ClassGroup)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {CLASS_GROUPS.map((cg) => (
                      <option key={cg} value={cg}>
                        {cg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jam Pelajaran
                  </label>
                  <select
                    value={jPeriod}
                    onChange={(e) => setJPeriod(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {PERIODS.map((p) => (
                      <option key={p.index} value={`${p.label} (${p.timeRange})`}>
                        {p.label} ({p.timeRange})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status Kehadiran Guru
                  </label>
                  <select
                    value={jStatus}
                    onChange={(e) =>
                      setJStatus(e.target.value as TeachingJournal['teacherStatus'])
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="Hadir Mengajar">Hadir Mengajar</option>
                    <option value="Digantikan">Digantikan Guru Piket</option>
                    <option value="Tugas Mandiri">Tugas Mandiri Terpantau</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pokok Bahasan / Materi Diajarkan
                </label>
                <input
                  type="text"
                  required
                  value={jTopic}
                  onChange={(e) => setJTopic(e.target.value)}
                  placeholder="Contoh: Praktikum Interferensi Gelombang & Pembahasan Latihan"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Ketercapaian Kelas
                </label>
                <textarea
                  rows={2}
                  value={jNotes}
                  onChange={(e) => setJNotes(e.target.value)}
                  placeholder="Catatan aktivitas siswa atau kendala di kelas..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowJournalModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  Simpan Jurnal Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
