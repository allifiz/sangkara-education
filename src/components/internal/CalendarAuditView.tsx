import React, { useMemo, useState } from 'react';
import { Calendar, Download, History, Plus, Trash2, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { AcademicEvent, AcademicEventCategory } from '../../types/school';
import { downloadCsv } from '../../utils/exportCsv';
import { ConfirmDialog } from '../common/ConfirmDialog';

const EVENT_CATEGORIES: AcademicEventCategory[] = [
  'Ujian & Evaluasi',
  'Akademik',
  'Rapor & Libur',
  'Kesiswaan',
];

function getCategoryTextColor(cat: AcademicEventCategory): string {
  switch (cat) {
    case 'Ujian & Evaluasi':
      return 'text-[#B91C1C]';
    case 'Rapor & Libur':
      return 'text-[#15803D]';
    case 'Kesiswaan':
      return 'text-[#B45309]';
    default:
      return 'text-[#1E3A8A]';
  }
}

export function CalendarAuditView() {
  const {
    activeRole,
    academicCycle,
    academicEvents,
    auditLogs,
    addAcademicEvent,
    deleteAcademicEvent,
    pushToast,
  } = useSchool();

  const canManage = activeRole === 'admin' || activeRole === 'teacher';
  const canViewAudit = activeRole === 'admin' || activeRole === 'teacher';

  const [subTab, setSubTab] = useState<'calendar' | 'audit'>('calendar');
  const [catFilter, setCatFilter] = useState<'Semua' | AcademicEventCategory>('Semua');
  const [moduleFilter, setModuleFilter] = useState<string>('Semua');

  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AcademicEvent | null>(null);

  // New event form state
  const [dateIso, setDateIso] = useState('2026-12-10');
  const [dateLabel, setDateLabel] = useState('10 Des 2026');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AcademicEventCategory>('Akademik');
  const [target, setTarget] = useState('Seluruh Civitas Akademika');
  const [description, setDescription] = useState('');

  const filteredEvents = useMemo(() => {
    if (catFilter === 'Semua') return academicEvents;
    return academicEvents.filter((e) => e.category === catFilter);
  }, [academicEvents, catFilter]);

  const auditModules = useMemo(() => {
    const set = new Set(auditLogs.map((l) => l.module));
    return ['Semua', ...Array.from(set)];
  }, [auditLogs]);

  const filteredLogs = useMemo(() => {
    if (moduleFilter === 'Semua') return auditLogs;
    return auditLogs.filter((l) => l.module === moduleFilter);
  }, [auditLogs, moduleFilter]);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addAcademicEvent({
      dateIso,
      dateLabel: dateLabel.trim() || dateIso,
      title: title.trim(),
      category,
      target: target.trim() || 'Seluruh Civitas',
      description: description.trim() || 'Agenda resmi kalender akademik SMA Cendekia Nusantara.',
    });
    setTitle('');
    setDescription('');
    setShowModal(false);
  };

  const handleExportAuditCsv = () => {
    downloadCsv(
      'audit-log-sims-sma-cendekia.csv',
      ['Waktu', 'Aktor', 'Peran', 'Modul', 'Aksi', 'Detail Aktivitas'],
      filteredLogs.map((l) => [
        l.timestamp,
        l.actorName,
        l.actorRole,
        l.module,
        l.action,
        l.detail,
      ])
    );
    pushToast('Audit log CSV diunduh', 'Riwayat aktivitas sistem siap diarsipkan.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Tahun Ajaran {academicCycle.academicYear} · Semester {academicCycle.semester}
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Kalender Akademik & Audit Log
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {subTab === 'calendar' && canManage && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Agenda</span>
            </button>
          )}
          {subTab === 'audit' && canViewAudit && (
            <button
              type="button"
              onClick={handleExportAuditCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor Audit CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('calendar')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'calendar'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Kalender Akademik ({academicEvents.length})</span>
          </button>
          {canViewAudit && (
            <button
              type="button"
              onClick={() => setSubTab('audit')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'audit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Audit Log Aktivitas ({auditLogs.length})</span>
            </button>
          )}
        </div>

        {subTab === 'calendar' ? (
          <select
            aria-label="Filter kategori kalender"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'Semua' | AcademicEventCategory)}
            className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="Semua">Semua Kategori</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        ) : (
          <select
            aria-label="Filter modul audit"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
          >
            {auditModules.map((m) => (
              <option key={m} value={m}>
                {m === 'Semua' ? 'Semua Modul' : m}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Sub-tab 1: Academic Calendar Timeline */}
      {subTab === 'calendar' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {filteredEvents.map((ev) => (
            <div
              key={ev.id}
              className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start hover:bg-slate-50/50 transition-colors"
            >
              <div className="md:col-span-3">
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {ev.dateLabel}
                </p>
                <p className={`text-xs font-medium mt-1 ${getCategoryTextColor(ev.category)}`}>
                  {ev.category}
                </p>
              </div>
              <div className="md:col-span-8 space-y-1">
                <h2 className="text-base font-semibold text-slate-900">{ev.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{ev.description}</p>
                <p className="text-xs text-slate-500 pt-1">Sasaran: {ev.target}</p>
              </div>
              <div className="md:col-span-1 flex md:justify-end">
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ev)}
                    aria-label={`Hapus agenda ${ev.title}`}
                    className="p-1.5 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-tab 2: Audit Log */}
      {subTab === 'audit' && canViewAudit && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Waktu</th>
                  <th className="py-3 px-4 font-medium">Aktor & Peran</th>
                  <th className="py-3 px-4 font-medium">Modul</th>
                  <th className="py-3 px-4 font-medium">Aksi</th>
                  <th className="py-3 px-4 font-medium">Rincian Perubahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="text-xs font-medium text-slate-900">{log.actorName}</p>
                      <p className="text-[11px] text-slate-500">{log.actorRole}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#1E3A8A] whitespace-nowrap">
                      {log.module}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add Academic Event */}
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
              <h2 className="text-base font-semibold text-slate-900">
                Tambah Agenda Kalender Akademik
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup modal agenda"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={dateIso}
                    onChange={(e) => {
                      setDateIso(e.target.value);
                      setDateLabel(e.target.value);
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Label Tanggal Tampil
                  </label>
                  <input
                    type="text"
                    required
                    value={dateLabel}
                    onChange={(e) => setDateLabel(e.target.value)}
                    placeholder="Contoh: 10–12 Des 2026"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Agenda
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Rapat Pleno Penetapan Kenaikan Kelas"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AcademicEventCategory)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Sasaran</label>
                  <input
                    type="text"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keterangan Agenda
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detail pelaksanaan dan persiapan peserta..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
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
                  Simpan Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Agenda Kalender?"
        description={
          deleteTarget
            ? `Agenda "${deleteTarget.title}" (${deleteTarget.dateLabel}) akan dihapus dari kalender akademik.`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) deleteAcademicEvent(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
