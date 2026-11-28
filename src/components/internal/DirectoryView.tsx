import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Download,
  GraduationCap,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ClassGroup, StaffMember, Student, Teacher } from '../../types/school';
import { downloadCsv } from '../../utils/exportCsv';
import { CLASS_GROUPS } from '../../utils/scheduleGenerator';
import { ConfirmDialog } from '../common/ConfirmDialog';

type DirectoryMode = 'students' | 'teachers' | 'staff';

interface DirectoryViewProps {
  mode: DirectoryMode;
  onOpenIdCard?: (studentId?: string) => void;
}

const DIVISIONS: StaffMember['division'][] = [
  'Tata Usaha',
  'Perpustakaan',
  'Laboratorium',
  'Bimbingan Konseling',
  'Sarana Prasarana',
  'Keuangan',
];

const SUBJECTS = [
  'Matematika',
  'Fisika',
  'Biologi',
  'Kimia',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Sejarah',
  'Ekonomi',
];

export function DirectoryView({ mode, onOpenIdCard }: DirectoryViewProps) {
  const {
    tenantSchool,
    activeRole,
    academicCycle,
    students,
    teachers,
    staff,
    addStudent,
    updateStudent,
    deleteStudent,
    advanceAcademicSemester,
    promoteClassesMass,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    addStaff,
    updateStaff,
    deleteStaff,
    pushToast,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [filterKey, setFilterKey] = useState('Semua');
  const [showFormModal, setShowFormModal] = useState(false);
  const [showCycleModal, setShowCycleModal] = useState(false);
  const [confirmPromoteOpen, setConfirmPromoteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<Student | Teacher | StaffMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Student form state
  const [sNisn, setSNisn] = useState('');
  const [sName, setSName] = useState('');
  const [sClass, setSClass] = useState<ClassGroup>('XI MIPA 1');
  const [sGender, setSGender] = useState<'L' | 'P'>('P');
  const [sParent, setSParent] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sStatus, setSStatus] = useState<Student['status']>('Aktif');

  // Teacher form state
  const [tNip, setTNip] = useState('');
  const [tName, setTName] = useState('');
  const [tSubject, setTSubject] = useState(SUBJECTS[0]);
  const [tEdu, setTEdu] = useState('S2 Pendidikan');
  const [tPhone, setTPhone] = useState('');
  const [tHours, setTHours] = useState(20);
  const [tStatus, setTStatus] = useState<'Tetap' | 'Honorer'>('Tetap');

  // Staff form state
  const [stId, setStId] = useState('');
  const [stName, setStName] = useState('');
  const [stDivision, setStDivision] = useState<StaffMember['division']>('Tata Usaha');
  const [stPosition, setStPosition] = useState('');
  const [stPhone, setStPhone] = useState('');
  const [stShift, setStShift] = useState<StaffMember['shift']>('Pagi (07.00–15.00)');
  const [stStatus, setStStatus] = useState<StaffMember['status']>('Aktif');

  const canManage = activeRole === 'admin' || (activeRole === 'teacher' && mode === 'students');

  const meta = {
    students: {
      title: 'Direktori Data Siswa',
      subtitle: 'Daftar induk siswa aktif, rombongan belajar, wali murid, dan ringkasan performa.',
      addLabel: 'Tambah Siswa',
      count: students.length,
    },
    teachers: {
      title: 'Direktori Data Guru',
      subtitle: 'Tenaga pendidik pengampu mata pelajaran, wali kelas, dan beban jam mengajar mingguan.',
      addLabel: 'Tambah Guru',
      count: teachers.length,
    },
    staff: {
      title: 'Direktori Staf & Kependidikan',
      subtitle: 'Personel Tata Usaha, Perpustakaan, Laboratorium, Bimbingan Konseling, dan operasional.',
      addLabel: 'Tambah Staf',
      count: staff.length,
    },
  }[mode];

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchFilter = filterKey === 'Semua' || s.classGroup === filterKey;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [students, search, filterKey]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      const matchFilter = filterKey === 'Semua' || t.subject === filterKey;
      const matchQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [teachers, search, filterKey]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((st) => {
      const matchFilter = filterKey === 'Semua' || st.division === filterKey;
      const matchQuery =
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.employeeId.toLowerCase().includes(q) ||
        st.position.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [staff, search, filterKey]);

  const openAddModal = () => {
    setEditingId(null);
    setSNisn('');
    setSName('');
    setSClass('XI MIPA 1');
    setSGender('P');
    setSParent('');
    setSPhone('');
    setSStatus('Aktif');

    setTNip('');
    setTName('');
    setTSubject(SUBJECTS[0]);
    setTEdu('S2 Pendidikan');
    setTPhone('');
    setTHours(20);
    setTStatus('Tetap');

    setStId('');
    setStName('');
    setStDivision('Tata Usaha');
    setStPosition('');
    setStPhone('');
    setStShift('Pagi (07.00–15.00)');
    setStStatus('Aktif');

    setShowFormModal(true);
  };

  const openEditStudent = (s: Student, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(s.id);
    setSNisn(s.nisn);
    setSName(s.name);
    setSClass(s.classGroup);
    setSGender(s.gender);
    setSParent(s.parentName);
    setSPhone(s.parentPhone);
    setSStatus(s.status);
    setShowFormModal(true);
  };

  const openEditTeacher = (t: Teacher, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(t.id);
    setTNip(t.nip);
    setTName(t.name);
    setTSubject(t.subject);
    setTEdu(t.education);
    setTPhone(t.phone);
    setTHours(t.weeklyHours);
    setTStatus(t.status);
    setShowFormModal(true);
  };

  const openEditStaff = (st: StaffMember, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(st.id);
    setStId(st.employeeId);
    setStName(st.name);
    setStDivision(st.division);
    setStPosition(st.position);
    setStPhone(st.phone);
    setStShift(st.shift);
    setStStatus(st.status);
    setShowFormModal(true);
  };

  const handleExportCsv = () => {
    if (mode === 'students') {
      downloadCsv(
        'direktori-siswa-sma-cendekia.csv',
        ['NISN', 'Nama Lengkap', 'Kelas', 'Gender', 'Wali Murid', 'Telepon Wali', 'Kehadiran (%)', 'Rata-Rata', 'Status'],
        filteredStudents.map((s) => [
          s.nisn,
          s.name,
          s.classGroup,
          s.gender,
          s.parentName,
          s.parentPhone,
          s.attendanceRate.toFixed(1),
          s.gpa.toFixed(1),
          s.status,
        ])
      );
    } else if (mode === 'teachers') {
      downloadCsv(
        'direktori-guru-sma-cendekia.csv',
        ['NIP', 'Nama Guru', 'Mata Pelajaran', 'Wali Kelas', 'Pendidikan', 'Beban JP', 'Status', 'Telepon'],
        filteredTeachers.map((t) => [
          t.nip,
          t.name,
          t.subject,
          t.homeroomClass ?? '-',
          t.education,
          t.weeklyHours,
          t.status,
          t.phone,
        ])
      );
    } else {
      downloadCsv(
        'direktori-staf-sma-cendekia.csv',
        ['ID Pegawai', 'Nama Staf', 'Unit Kerja', 'Jabatan', 'Jam Kerja', 'Status', 'Telepon'],
        filteredStaff.map((st) => [
          st.employeeId,
          st.name,
          st.division,
          st.position,
          st.shift,
          st.status,
          st.phone,
        ])
      );
    }
    pushToast('Berkas CSV diunduh', `Data ${meta.title} siap dibuka di Microsoft Excel / Sheets.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'students') {
      if (!sName.trim() || !sNisn.trim()) return;
      const payload = {
        nisn: sNisn.trim(),
        name: sName.trim(),
        classGroup: sClass,
        gender: sGender,
        parentName: sParent.trim() || 'Wali Murid',
        parentPhone: sPhone.trim() || '0812-0000-0000',
        email: `${sName.trim().toLowerCase().replace(/[^a-z]+/g, '.')}@cendekia.sch.id`,
        status: sStatus,
      };
      if (editingId) {
        updateStudent(editingId, payload);
      } else {
        addStudent(payload);
      }
    } else if (mode === 'teachers') {
      if (!tName.trim() || !tNip.trim()) return;
      const payload = {
        nip: tNip.trim(),
        name: tName.trim(),
        subject: tSubject,
        education: tEdu.trim() || 'S1 Pendidikan',
        email: `${tName.trim().toLowerCase().replace(/[^a-z]+/g, '.')}@cendekia.sch.id`,
        phone: tPhone.trim() || '0812-0000-0000',
        weeklyHours: Number(tHours) || 18,
        status: tStatus,
      };
      if (editingId) {
        updateTeacher(editingId, payload);
      } else {
        addTeacher(payload);
      }
    } else {
      if (!stName.trim() || !stPosition.trim()) return;
      const payload = {
        employeeId: stId.trim() || `STF-2026-0${staff.length + 1}`,
        name: stName.trim(),
        division: stDivision,
        position: stPosition.trim(),
        email: `${stName.trim().toLowerCase().replace(/[^a-z]+/g, '.')}@cendekia.sch.id`,
        phone: stPhone.trim() || '0812-0000-0000',
        shift: stShift,
        status: stStatus,
      };
      if (editingId) {
        updateStaff(editingId, payload);
      } else {
        addStaff(payload);
      }
    }
    setShowFormModal(false);
    setSelectedItem(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (mode === 'students') deleteStudent(deleteTarget.id);
    else if (mode === 'teachers') deleteTeacher(deleteTarget.id);
    else deleteStaff(deleteTarget.id);
    setDeleteTarget(null);
    setSelectedItem(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500 tabular-nums">
            Total tercatat: {meta.count} data aktif
            {mode === 'students' && tenantSchool && (
              <>
                {' '}
                · Kuota Paket {tenantSchool.planTier}: {students.length}/{tenantSchool.studentQuota}{' '}
                siswa
              </>
            )}
            {mode === 'students' && (
              <>
                {' '}
                · TA {academicCycle.academicYear} ({academicCycle.semester})
              </>
            )}
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            {meta.title}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'students' && activeRole === 'admin' && (
            <button
              type="button"
              onClick={() => setShowCycleModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#1E3A8A]/30 bg-[#1E3A8A]/5 hover:bg-[#1E3A8A]/10 text-[#1E3A8A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Siklus & Kenaikan Kelas</span>
            </button>
          )}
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
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{meta.addLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              mode === 'students'
                ? 'Cari nama siswa, NISN, atau wali murid...'
                : mode === 'teachers'
                ? 'Cari nama guru, NIP, atau mata pelajaran...'
                : 'Cari nama staf, ID pegawai, atau jabatan...'
            }
            className="w-full bg-white border border-slate-300 rounded-md pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="dir-filter" className="text-xs text-slate-500 whitespace-nowrap">
            Filter:
          </label>
          <select
            id="dir-filter"
            value={filterKey}
            onChange={(e) => setFilterKey(e.target.value)}
            className="bg-white border border-slate-300 rounded-md px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="Semua">Semua</option>
            {mode === 'students' &&
              CLASS_GROUPS.map((cg) => (
                <option key={cg} value={cg}>
                  {cg}
                </option>
              ))}
            {mode === 'teachers' &&
              SUBJECTS.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            {mode === 'staff' &&
              DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* High-Density Data Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          {mode === 'students' && (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">NISN</th>
                  <th className="py-3 px-4 font-medium">Nama Lengkap</th>
                  <th className="py-3 px-4 font-medium">Kelas</th>
                  <th className="py-3 px-4 font-medium">Wali Murid</th>
                  <th className="py-3 px-4 font-medium text-right">Kehadiran</th>
                  <th className="py-3 px-4 font-medium text-right">Rata-Rata</th>
                  <th className="py-3 px-4 font-medium text-right">Status</th>
                  {canManage && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 8 : 7} className="py-10 text-center text-sm text-slate-500">
                      Tidak ada data siswa yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedItem(s)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {s.nisn}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">{s.classGroup}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{s.parentName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                        {s.attendanceRate.toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-right tabular-nums font-medium text-slate-900">
                        {s.gpa.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-xs text-right font-medium text-[#15803D]">
                        {s.status}
                      </td>
                      {canManage && (
                        <td
                          className="py-3 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => openEditStudent(s, e)}
                            aria-label={`Edit ${s.name}`}
                            className="p-1 text-slate-500 hover:text-[#1E3A8A] cursor-pointer mr-1.5"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: s.id, name: s.name })}
                            aria-label={`Hapus ${s.name}`}
                            className="p-1 text-slate-500 hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {mode === 'teachers' && (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">NIP</th>
                  <th className="py-3 px-4 font-medium">Nama Guru</th>
                  <th className="py-3 px-4 font-medium">Mata Pelajaran</th>
                  <th className="py-3 px-4 font-medium">Wali Kelas</th>
                  <th className="py-3 px-4 font-medium text-right">Beban JP/Mgg</th>
                  <th className="py-3 px-4 font-medium text-right">Kepegawaian</th>
                  {canManage && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 7 : 6} className="py-10 text-center text-sm text-slate-500">
                      Tidak ada data guru yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredTeachers.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedItem(t)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {t.nip}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{t.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">{t.subject}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {t.homeroomClass ?? '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-800">
                        {t.weeklyHours} JP
                      </td>
                      <td className="py-3 px-4 text-xs text-right font-medium text-slate-700">
                        {t.status}
                      </td>
                      {canManage && (
                        <td
                          className="py-3 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => openEditTeacher(t, e)}
                            aria-label={`Edit ${t.name}`}
                            className="p-1 text-slate-500 hover:text-[#1E3A8A] cursor-pointer mr-1.5"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: t.id, name: t.name })}
                            aria-label={`Hapus ${t.name}`}
                            className="p-1 text-slate-500 hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {mode === 'staff' && (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">ID Pegawai</th>
                  <th className="py-3 px-4 font-medium">Nama Staf</th>
                  <th className="py-3 px-4 font-medium">Unit Kerja</th>
                  <th className="py-3 px-4 font-medium">Jabatan</th>
                  <th className="py-3 px-4 font-medium">Jam Kerja</th>
                  <th className="py-3 px-4 font-medium text-right">Status</th>
                  {canManage && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 7 : 6} className="py-10 text-center text-sm text-slate-500">
                      Tidak ada data staf yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((st) => (
                    <tr
                      key={st.id}
                      onClick={() => setSelectedItem(st)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {st.employeeId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{st.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">{st.division}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{st.position}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {st.shift}
                      </td>
                      <td className="py-3 px-4 text-xs text-right font-medium text-[#15803D]">
                        {st.status}
                      </td>
                      {canManage && (
                        <td
                          className="py-3 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => openEditStaff(st, e)}
                            aria-label={`Edit ${st.name}`}
                            className="p-1 text-slate-500 hover:text-[#1E3A8A] cursor-pointer mr-1.5"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: st.id, name: st.name })}
                            aria-label={`Hapus ${st.name}`}
                            className="p-1 text-slate-500 hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detail Slide-over Drawer */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/35 flex justify-end"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full border-l border-slate-200 p-6 overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">
                  {'nisn' in selectedItem
                    ? `Profil Siswa · ${selectedItem.classGroup}`
                    : 'nip' in selectedItem
                    ? `Profil Guru · ${selectedItem.subject}`
                    : `Profil Staf · ${selectedItem.division}`}
                </p>
                <h2 className="text-lg font-semibold text-slate-900 mt-1">
                  {selectedItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Tutup panel detail"
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="divide-y divide-slate-100 text-sm mt-4">
              {'nisn' in selectedItem && (
                <>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">NISN</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">{selectedItem.nisn}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Jenis Kelamin</dt>
                    <dd className="text-slate-900">
                      {selectedItem.gender === 'P' ? 'Perempuan' : 'Laki-laki'}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Wali Murid</dt>
                    <dd className="text-slate-900">{selectedItem.parentName}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Kontak Wali</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">{selectedItem.parentPhone}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Email Sekolah</dt>
                    <dd className="text-slate-900">{selectedItem.email}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Tingkat Kehadiran</dt>
                    <dd className="font-mono font-medium text-[#15803D] tabular-nums">
                      {selectedItem.attendanceRate.toFixed(1)}%
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Rata-Rata Nilai</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      {selectedItem.gpa.toFixed(1)}
                    </dd>
                  </div>
                </>
              )}

              {'nip' in selectedItem && (
                <>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">NIP</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">{selectedItem.nip}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Pendidikan Terakhir</dt>
                    <dd className="text-slate-900">{selectedItem.education}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Wali Kelas</dt>
                    <dd className="text-slate-900">{selectedItem.homeroomClass ?? 'Bukan Wali Kelas'}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Beban Mengajar</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">
                      {selectedItem.weeklyHours} JP / minggu
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Telepon</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">{selectedItem.phone}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="text-slate-900">{selectedItem.email}</dd>
                  </div>
                </>
              )}

              {'employeeId' in selectedItem && (
                <>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">ID Pegawai</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">{selectedItem.employeeId}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Jabatan</dt>
                    <dd className="text-slate-900 text-right">{selectedItem.position}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Jam Layanan</dt>
                    <dd className="text-slate-900">{selectedItem.shift}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Telepon</dt>
                    <dd className="font-mono text-slate-900 tabular-nums">{selectedItem.phone}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="text-slate-900">{selectedItem.email}</dd>
                  </div>
                </>
              )}
            </dl>

            {'nisn' in selectedItem && onOpenIdCard && (
              <div className="mt-5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => onOpenIdCard(selectedItem.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Pratinjau & Cetak Kartu Pelajar (e-KTM)</span>
                </button>
              </div>
            )}

            {canManage && (
              <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if ('nisn' in selectedItem) openEditStudent(selectedItem);
                    else if ('nip' in selectedItem) openEditTeacher(selectedItem);
                    else openEditStaff(selectedItem);
                  }}
                  className="px-4 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md cursor-pointer"
                >
                  Edit Profil
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({ id: selectedItem.id, name: selectedItem.name })
                  }
                  className="px-4 py-2 text-xs font-medium text-[#B91C1C] hover:bg-red-50 rounded-md cursor-pointer"
                >
                  Hapus Data
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Entry Modal */}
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
                {editingId ? `Edit ${meta.title.replace('Direktori ', '')}` : `${meta.addLabel} Baru`}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Tutup modal"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'students' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        NISN
                      </label>
                      <input
                        type="text"
                        required
                        value={sNisn}
                        onChange={(e) => setSNisn(e.target.value)}
                        placeholder="0095104499"
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Kelas
                      </label>
                      <select
                        value={sClass}
                        onChange={(e) => setSClass(e.target.value as ClassGroup)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        {CLASS_GROUPS.map((cg) => (
                          <option key={cg} value={cg}>
                            {cg}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nama Lengkap Siswa
                    </label>
                    <input
                      type="text"
                      required
                      value={sName}
                      onChange={(e) => setSName(e.target.value)}
                      placeholder="Contoh: Kirana Larasati"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Gender
                      </label>
                      <select
                        value={sGender}
                        onChange={(e) => setSGender(e.target.value as 'L' | 'P')}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="P">Perempuan</option>
                        <option value="L">Laki-laki</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Status
                      </label>
                      <select
                        value={sStatus}
                        onChange={(e) => setSStatus(e.target.value as Student['status'])}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Cuti">Cuti</option>
                        <option value="Alumni">Alumni</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Telepon Wali
                      </label>
                      <input
                        type="text"
                        value={sPhone}
                        onChange={(e) => setSPhone(e.target.value)}
                        placeholder="0812-xxxx"
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nama Wali Murid
                    </label>
                    <input
                      type="text"
                      value={sParent}
                      onChange={(e) => setSParent(e.target.value)}
                      placeholder="Contoh: Adi Gunawan"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {mode === 'teachers' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        NIP
                      </label>
                      <input
                        type="text"
                        required
                        value={tNip}
                        onChange={(e) => setTNip(e.target.value)}
                        placeholder="19920415 201801 1 006"
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Mata Pelajaran
                      </label>
                      <select
                        value={tSubject}
                        onChange={(e) => setTSubject(e.target.value)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        {SUBJECTS.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nama Lengkap & Gelar
                    </label>
                    <input
                      type="text"
                      required
                      value={tName}
                      onChange={(e) => setTName(e.target.value)}
                      placeholder="Contoh: Reza Pahlevi, M.Pd."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Beban JP/Mgg
                      </label>
                      <input
                        type="number"
                        min={4}
                        max={36}
                        value={tHours}
                        onChange={(e) => setTHours(Number(e.target.value))}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Status
                      </label>
                      <select
                        value={tStatus}
                        onChange={(e) => setTStatus(e.target.value as 'Tetap' | 'Honorer')}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="Tetap">Tetap</option>
                        <option value="Honorer">Honorer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Pendidikan
                      </label>
                      <input
                        type="text"
                        value={tEdu}
                        onChange={(e) => setTEdu(e.target.value)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Telepon
                    </label>
                    <input
                      type="text"
                      value={tPhone}
                      onChange={(e) => setTPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {mode === 'staff' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        ID Pegawai
                      </label>
                      <input
                        type="text"
                        value={stId}
                        onChange={(e) => setStId(e.target.value)}
                        placeholder={`STF-2026-0${staff.length + 1}`}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Unit Kerja
                      </label>
                      <select
                        value={stDivision}
                        onChange={(e) => setStDivision(e.target.value as StaffMember['division'])}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        {DIVISIONS.map((div) => (
                          <option key={div} value={div}>
                            {div}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nama Lengkap Staf
                    </label>
                    <input
                      type="text"
                      required
                      value={stName}
                      onChange={(e) => setStName(e.target.value)}
                      placeholder="Contoh: Agus Setiawan, S.Kom."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Jabatan
                      </label>
                      <input
                        type="text"
                        required
                        value={stPosition}
                        onChange={(e) => setStPosition(e.target.value)}
                        placeholder="Contoh: Staf Administrasi Akademik"
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Jam Kerja
                      </label>
                      <select
                        value={stShift}
                        onChange={(e) => setStShift(e.target.value as StaffMember['shift'])}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="Pagi (07.00–15.00)">Pagi (07.00–15.00)</option>
                        <option value="Siang (09.00–17.00)">Siang (09.00–17.00)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Telepon
                      </label>
                      <input
                        type="text"
                        value={stPhone}
                        onChange={(e) => setStPhone(e.target.value)}
                        placeholder="0813-xxxx-xxxx"
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Status
                      </label>
                      <select
                        value={stStatus}
                        onChange={(e) => setStStatus(e.target.value as StaffMember['status'])}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Cuti">Cuti</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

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
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Academic Cycle & Mass Promotion Modal */}
      {showCycleModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setShowCycleModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Manajemen Siklus Akademik</p>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                  Tahun Ajaran & Kenaikan Kelas Massal
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCycleModal(false)}
                aria-label="Tutup modal siklus"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active Cycle Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Periode Aktif Saat Ini</p>
                <p className="text-base font-semibold text-slate-900 mt-0.5 tabular-nums">
                  TA {academicCycle.academicYear} · Semester {academicCycle.semester}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Tersinkronisasi ke e-Rapor, jadwal pelajaran, dan Portal Publik.
                </p>
              </div>
              <button
                type="button"
                onClick={advanceAcademicSemester}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  Ganti ke {academicCycle.semester === 'Ganjil' ? 'Semester Genap' : 'TA Baru (Ganjil)'}
                </span>
              </button>
            </div>

            {/* Class Distribution Preview */}
            <div>
              <p className="text-xs font-medium text-slate-700 mb-2">
                Distribusi Siswa Aktif per Tingkat Saat Ini
              </p>
              <div className="grid grid-cols-3 gap-3 text-center">
                {(['X ', 'XI ', 'XII '] as const).map((prefix, idx) => {
                  const label = ['Kelas X', 'Kelas XI', 'Kelas XII'][idx];
                  const nextStep = ['Naik ke XI', 'Naik ke XII', 'Lulus → Alumni'][idx];
                  const count = students.filter(
                    (s) => s.status === 'Aktif' && s.classGroup.startsWith(prefix)
                  ).length;
                  return (
                    <div
                      key={prefix}
                      className="border border-slate-200 rounded-md p-3 bg-white"
                    >
                      <p className="text-xs text-slate-500">{label}</p>
                      <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
                        {count}
                      </p>
                      <p className="text-[11px] text-[#1E3A8A] mt-1">{nextStep}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mass Promotion Section */}
            <div className="border-t border-slate-200 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Kenaikan kelas otomatis memindahkan rombel X → XI → XII serta mencatat lulusan XII
                ke Direktori Alumni & Tracer Study.
              </p>
              <button
                type="button"
                onClick={() => setConfirmPromoteOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Jalankan Kenaikan Kelas</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmPromoteOpen}
        title="Konfirmasi Kenaikan Kelas & Kelulusan Massal"
        description="Simulasi ini akan menaikkan seluruh siswa aktif tingkat X ke XI, tingkat XI ke XII, dan meluluskan tingkat XII ke portal Alumni sekaligus memperbarui Tahun Ajaran. Lanjutkan?"
        confirmLabel="Proses Kenaikan Kelas"
        onConfirm={() => {
          promoteClassesMass();
          setConfirmPromoteOpen(false);
          setShowCycleModal(false);
        }}
        onCancel={() => setConfirmPromoteOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Data"
        description={`Anda yakin ingin menghapus "${deleteTarget?.name ?? ''}" dari direktori sekolah? Tindakan ini dapat dikembalikan melalui tombol Reset Simulasi.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
