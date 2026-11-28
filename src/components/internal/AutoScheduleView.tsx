import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ClassGroup, ScheduleSlot } from '../../types/school';
import {
  CLASS_GROUPS,
  DAYS,
  PERIODS,
  validateAndSwapScheduleSlots,
} from '../../utils/scheduleGenerator';

export function AutoScheduleView() {
  const {
    activeRole,
    teachers,
    schedule,
    scheduleConstraints,
    updateScheduleConstraints,
    regenerateSchedule,
    swapScheduleSlots,
  } = useSchool();

  const [viewBy, setViewBy] = useState<'class' | 'teacher'>(
    activeRole === 'teacher' ? 'teacher' : 'class'
  );
  const [selectedClass, setSelectedClass] = useState<ClassGroup>('XI MIPA 1');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    teachers[1]?.id ?? teachers[0]?.id ?? ''
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<ScheduleSlot | null>(null);

  // Manual swap mode state
  const [swapMode, setSwapMode] = useState(false);
  const [swapSource, setSwapSource] = useState<ScheduleSlot | null>(null);
  const [conflictAlert, setConflictAlert] = useState<string | null>(null);

  const canManage = activeRole === 'admin' || activeRole === 'teacher';

  const slotLookup = useMemo(() => {
    const map = new Map<string, ScheduleSlot>();
    schedule.slots.forEach((slot) => {
      if (viewBy === 'class' && slot.classGroup === selectedClass) {
        map.set(`${slot.day}-${slot.periodIndex}`, slot);
      } else if (viewBy === 'teacher' && slot.teacherId === selectedTeacherId) {
        map.set(`${slot.day}-${slot.periodIndex}`, slot);
      }
    });
    return map;
  }, [schedule.slots, viewBy, selectedClass, selectedTeacherId]);

  // Pre-evaluate every slot in the active class against swapSource so valid slots turn green and conflicting slots turn red
  const swapCompatibility = useMemo(() => {
    const map = new Map<string, { ok: boolean; reason?: string }>();
    let validCount = 0;
    let conflictCount = 0;

    if (!swapMode || viewBy !== 'class' || !swapSource) {
      return { map, validCount, conflictCount };
    }

    schedule.slots.forEach((candidate) => {
      if (candidate.classGroup !== selectedClass || candidate.id === swapSource.id) return;
      const check = validateAndSwapScheduleSlots(schedule.slots, swapSource.id, candidate.id);
      map.set(candidate.id, { ok: check.ok, reason: check.reason });
      if (check.ok) {
        validCount++;
      } else {
        conflictCount++;
      }
    });

    return { map, validCount, conflictCount };
  }, [swapMode, viewBy, swapSource, schedule.slots, selectedClass]);

  const handleGenerate = () => {
    setIsGenerating(true);
    setSelectedSlot(null);
    setSwapSource(null);
    setConflictAlert(null);
    window.setTimeout(() => {
      regenerateSchedule(scheduleConstraints);
      setIsGenerating(false);
    }, 320);
  };

  const handleSlotClick = (slot: ScheduleSlot) => {
    if (!swapMode || viewBy !== 'class' || !canManage) {
      setConflictAlert(null);
      setSelectedSlot(slot);
      return;
    }

    if (!swapSource) {
      setConflictAlert(null);
      setSwapSource(slot);
      setSelectedSlot(slot);
      return;
    }

    if (swapSource.id === slot.id) {
      setConflictAlert(null);
      setSwapSource(null);
      return;
    }

    const compat = swapCompatibility.map.get(slot.id);
    if (compat && !compat.ok) {
      setConflictAlert(compat.reason ?? 'Terjadi bentrok jadwal pada sesi tujuan.');
      setSelectedSlot(slot);
      return;
    }

    const res = swapScheduleSlots(swapSource.id, slot.id);
    if (!res.ok) {
      setConflictAlert(res.reason ?? 'Terjadi bentrok jadwal pada sesi tujuan.');
      return;
    }
    setConflictAlert(null);
    setSwapSource(null);
    setSelectedSlot(slot);
  };

  const activeTeacher = teachers.find((t) => t.id === selectedTeacherId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Alokasi Otomatis Bebas Bentrok & Penukaran Slot Manual Tervalidasi
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Penjadwalan Kelas Otomatis
          </h1>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                const next = !swapMode;
                setSwapMode(next);
                setSwapSource(null);
                setConflictAlert(null);
                if (next) setViewBy('class');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                swapMode
                  ? 'bg-[#14532D] border-[#14532D] text-white'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{swapMode ? 'Selesai Tukar Manual' : 'Tukar Slot Manual'}</span>
            </button>

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Menyusun Jadwal...' : 'Susun Jadwal Otomatis'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Swap Mode Guidance & Live Compatibility Legend */}
      {swapMode && (
        <div className="bg-slate-900 text-white rounded-lg px-4 py-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ArrowLeftRight className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {swapSource
                  ? `Slot sumber: ${swapSource.subject} (${swapSource.day}, ${swapSource.timeRange}). Pilih blok hijau untuk langsung menukar, atau klik blok merah untuk melihat detail bentrok.`
                  : `Mode Tukar Manual aktif pada kelas ${selectedClass}: klik satu blok pelajaran terlebih dahulu agar sistem langsung menandai blok hijau (bisa ditukar) dan merah (bentrok).`}
              </span>
            </div>
            {swapSource && (
              <button
                type="button"
                onClick={() => {
                  setSwapSource(null);
                  setConflictAlert(null);
                }}
                className="text-slate-300 hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Batalkan pilihan
              </button>
            )}
          </div>

          {swapSource && (
            <div className="pt-2 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-[11px]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#3B82F6] border border-blue-300 shrink-0" />
                  <span>Dipilih (Sumber)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 border border-emerald-300 shrink-0" />
                  <span className="tabular-nums">
                    Bisa Ditukar ({swapCompatibility.validCount})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-red-300">
                  <span className="w-2.5 h-2.5 rounded-xs bg-red-500 border border-red-300 shrink-0" />
                  <span className="tabular-nums">
                    Bentrok / Tidak Bisa ({swapCompatibility.conflictCount})
                  </span>
                </span>
              </div>
              <span className="text-slate-400">
                Validasi real-time lintas guru & laboratorium
              </span>
            </div>
          )}
        </div>
      )}

      {conflictAlert && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-[#991B1B] rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Slot Merah Tidak Dapat Ditukar — Konflik Jadwal Terdeteksi</p>
            <p className="mt-0.5">{conflictAlert}</p>
          </div>
        </div>
      )}

      {/* Constraints & Conflict Audit Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-800">
            Parameter Optimasi Penjadwalan
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={scheduleConstraints.prioritizeExactMorning}
                onChange={(e) =>
                  updateScheduleConstraints({
                    ...scheduleConstraints,
                    prioritizeExactMorning: e.target.checked,
                  })
                }
                className="rounded border-slate-300 text-[#1E3A8A]"
              />
              <span>Prioritas Mapel Eksakta di Sesi Pagi</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={scheduleConstraints.avoidConsecutiveSameSubject}
                onChange={(e) =>
                  updateScheduleConstraints({
                    ...scheduleConstraints,
                    avoidConsecutiveSameSubject: e.target.checked,
                  })
                }
                className="rounded border-slate-300 text-[#1E3A8A]"
              />
              <span>Hindari Mapel Sama Berurutan</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={scheduleConstraints.balanceDailyLoad}
                onChange={(e) =>
                  updateScheduleConstraints({
                    ...scheduleConstraints,
                    balanceDailyLoad: e.target.checked,
                  })
                }
                className="rounded border-slate-300 text-[#1E3A8A]"
              />
              <span>Pemerataan Beban Harian</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-5 text-xs">
          <div className="flex items-center gap-1.5 text-[#15803D] font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span className="font-mono tabular-nums">
              {schedule.teacherConflicts} Bentrok Guru
            </span>
          </div>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-slate-700 tabular-nums">
            {schedule.roomConflicts} Bentrok Lab
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-slate-600 tabular-nums">
            Eksakta Pagi: {schedule.morningExactRate}%
          </span>
        </div>
      </div>

      {/* View Mode & Entity Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setViewBy('class')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                viewBy === 'class'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tampilan per Kelas
            </button>
            <button
              type="button"
              onClick={() => {
                setViewBy('teacher');
                setSwapMode(false);
                setSwapSource(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                viewBy === 'teacher'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tampilan per Guru
            </button>
          </div>

          {viewBy === 'class' ? (
            <select
              aria-label="Pilih kelas jadwal"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value as ClassGroup);
                setSwapSource(null);
                setConflictAlert(null);
              }}
              className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1E3A8A] focus:outline-none"
            >
              {CLASS_GROUPS.map((cg) => (
                <option key={cg} value={cg}>
                  Kelas {cg}
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label="Pilih guru jadwal"
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1E3A8A] focus:outline-none"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.subject})
                </option>
              ))}
            </select>
          )}
        </div>

        <p className="text-xs text-slate-500 font-mono tabular-nums">
          Terakhir disusun: {schedule.generatedAt} WIB
        </p>
      </div>

      {/* Mon–Fri Weekly Timetable Grid */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium w-36">Jam Pelajaran</th>
                {DAYS.map((day) => (
                  <th key={day} className="py-3 px-3 font-medium">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {PERIODS.map((period) => (
                <tr key={period.index} className="align-top">
                  <td className="py-3.5 px-4 bg-slate-50/40 border-r border-slate-100">
                    <p className="text-xs font-semibold text-slate-800">{period.label}</p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {period.timeRange}
                    </p>
                  </td>
                  {DAYS.map((day) => {
                    const slot = slotLookup.get(`${day}-${period.index}`);
                    const isSwapOrigin = swapSource?.id === slot?.id;
                    const isSelected = selectedSlot?.id === slot?.id;
                    const compat =
                      slot && swapMode && viewBy === 'class' && swapSource && !isSwapOrigin
                        ? swapCompatibility.map.get(slot.id)
                        : undefined;
                    const isValidTarget = Boolean(compat?.ok);
                    const isConflictTarget = Boolean(compat && !compat.ok);

                    return (
                      <td
                        key={day}
                        className="p-2 border-r last:border-r-0 border-slate-100"
                      >
                        {slot ? (
                          <button
                            type="button"
                            onClick={() => handleSlotClick(slot)}
                            title={
                              isConflictTarget
                                ? compat?.reason
                                : isValidTarget
                                ? `Klik untuk menukar dengan ${swapSource?.subject}`
                                : undefined
                            }
                            className={`w-full text-left p-2.5 rounded border transition-colors ${
                              isSwapOrigin
                                ? 'bg-[#1E3A8A]/10 border-[#1E3A8A] ring-2 ring-[#1E3A8A]/25 cursor-pointer'
                                : isValidTarget
                                ? 'bg-emerald-50 border-emerald-400 hover:bg-emerald-100/80 hover:border-emerald-600 cursor-pointer'
                                : isConflictTarget
                                ? 'bg-red-50 border-red-300 hover:bg-red-100/75 cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#1E3A8A]/8 border-[#1E3A8A] cursor-pointer'
                                : swapMode
                                ? 'bg-white border-dashed border-slate-300 hover:border-[#1E3A8A] hover:bg-slate-50 cursor-pointer'
                                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 cursor-pointer'
                            }`}
                          >
                            <p
                              className={`text-xs font-semibold leading-snug ${
                                isConflictTarget
                                  ? 'text-[#991B1B]'
                                  : isValidTarget
                                  ? 'text-[#14532D]'
                                  : 'text-slate-900'
                              }`}
                            >
                              {slot.subject}
                            </p>
                            <p
                              className={`text-[11px] mt-1 truncate ${
                                isConflictTarget
                                  ? 'text-red-800/80'
                                  : isValidTarget
                                  ? 'text-emerald-900/80'
                                  : 'text-slate-600'
                              }`}
                            >
                              {viewBy === 'class' ? slot.teacherName : `Kelas ${slot.classGroup}`}
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-1.5">
                              <p
                                className={`font-mono text-[11px] truncate ${
                                  isConflictTarget
                                    ? 'text-red-700/75'
                                    : isValidTarget
                                    ? 'text-emerald-800/75'
                                    : 'text-slate-400'
                                }`}
                              >
                                {slot.room}
                              </p>
                              {isSwapOrigin && (
                                <span className="text-[10px] font-semibold text-[#1E3A8A] whitespace-nowrap shrink-0">
                                  Dipilih
                                </span>
                              )}
                              {isValidTarget && (
                                <span className="text-[10px] font-semibold text-[#15803D] whitespace-nowrap shrink-0">
                                  Bisa ditukar
                                </span>
                              )}
                              {isConflictTarget && (
                                <span className="text-[10px] font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
                                  Bentrok
                                </span>
                              )}
                            </div>
                          </button>
                        ) : (
                          <div className="p-2.5 text-[11px] text-slate-400 italic">
                            {viewBy === 'teacher' ? 'Jam Kosong / Persiapan' : '—'}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Slot Detail Footer */}
      {selectedSlot && (
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <CalendarClock className="w-4 h-4 text-[#1E3A8A] shrink-0" />
            <div>
              <span className="font-semibold text-slate-900">{selectedSlot.subject}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span className="text-slate-700">
                {selectedSlot.day}, {selectedSlot.timeRange}
              </span>
              <span className="mx-2 text-slate-300">·</span>
              <span className="text-slate-700">Kelas {selectedSlot.classGroup}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span className="text-slate-600">{selectedSlot.teacherName}</span>
            </div>
          </div>
          <span className="font-mono text-slate-600">
            Lokasi: {selectedSlot.room}
            {viewBy === 'teacher' && activeTeacher ? ` · ${activeTeacher.weeklyHours} JP/mgg` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
