import React, { useMemo, useState } from 'react';
import { AlertCircle, Building2, CalendarCheck, Plus, Trash2, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { DayOfWeek, FacilityAsset } from '../../types/school';
import { DAYS, PERIODS } from '../../utils/scheduleGenerator';

const BOOKABLE_ROOMS = [
  'Lab Fisika',
  'Lab Kimia',
  'Lab Biologi',
  'Lab Bahasa',
  'Auditorium Kayu',
  'Perpustakaan Utama',
];

const ASSET_CATEGORIES: FacilityAsset['category'][] = [
  'Laboratorium',
  'Ruang Pertemuan',
  'Perangkat AV & TI',
  'Sarana Olahraga',
];

export function FacilitiesView() {
  const {
    activeRole,
    schedule,
    facilityAssets,
    roomReservations,
    addFacilityAsset,
    updateFacilityCondition,
    createRoomReservation,
    deleteRoomReservation,
  } = useSchool();

  const canManage = activeRole === 'admin' || activeRole === 'teacher';
  const [subTab, setSubTab] = useState<'reservations' | 'inventory'>('reservations');

  // Room reservation state
  const [selectedRoom, setSelectedRoom] = useState<string>(BOOKABLE_ROOMS[0]);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Rabu');
  const [selectedPeriod, setSelectedPeriod] = useState<number>(4);
  const [purpose, setPurpose] = useState('');
  const [resError, setResError] = useState<string | null>(null);

  // Add asset modal state
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [assetCode, setAssetCode] = useState('');
  const [assetName, setAssetName] = useState('');
  const [assetCat, setAssetCat] = useState<FacilityAsset['category']>('Laboratorium');
  const [assetLoc, setAssetLoc] = useState('Lab Fisika (Lt. 2)');
  const [assetQty, setAssetQty] = useState('5');

  // Live availability matrix for selectedRoom across Mon-Fri x 5 periods
  const roomStatusGrid = useMemo(() => {
    const map = new Map<
      string,
      { status: 'free' | 'class' | 'reserved'; label: string }
    >();

    for (const day of DAYS) {
      for (const period of PERIODS) {
        const key = `${day}-${period.index}`;
        const classSlot = schedule.slots.find(
          (s) => s.day === day && s.periodIndex === period.index && s.room === selectedRoom
        );
        if (classSlot) {
          map.set(key, {
            status: 'class',
            label: `${classSlot.classGroup} · ${classSlot.subject}`,
          });
          continue;
        }
        const booked = roomReservations.find(
          (r) => r.day === day && r.periodIndex === period.index && r.roomName === selectedRoom
        );
        if (booked) {
          map.set(key, {
            status: 'reserved',
            label: `Dipesan · ${booked.requesterName}`,
          });
          continue;
        }
        map.set(key, { status: 'free', label: 'Tersedia' });
      }
    }
    return map;
  }, [schedule.slots, roomReservations, selectedRoom]);

  const handleBookRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purpose.trim()) return;
    const res = createRoomReservation({
      roomName: selectedRoom,
      day: selectedDay,
      periodIndex: selectedPeriod,
      purpose: purpose.trim(),
    });
    if (!res.ok) {
      setResError(res.reason ?? 'Ruangan sedang digunakan pada sesi tersebut.');
      return;
    }
    setResError(null);
    setPurpose('');
  };

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) return;
    addFacilityAsset({
      assetCode: assetCode.trim() || `INV-2026-0${facilityAssets.length + 1}`,
      name: assetName.trim(),
      category: assetCat,
      location: assetLoc.trim() || 'Gedung Utama',
      quantity: Number(assetQty) || 1,
      condition: 'Baik',
    });
    setAssetCode('');
    setAssetName('');
    setShowAssetModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Inventaris Aset Sekolah & Peminjaman Ruang Bebas Bentrok Jadwal Pelajaran
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Sarana Prasarana & Reservasi Lab
          </h1>
        </div>

        {activeRole === 'admin' && subTab === 'inventory' && (
          <button
            type="button"
            onClick={() => setShowAssetModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Aset Sarpras</span>
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('reservations')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'reservations'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>Reservasi Ruang & Lab ({roomReservations.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('inventory')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'inventory'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Inventaris Aset ({facilityAssets.length})</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Conflict-Free Room Reservations */}
      {subTab === 'reservations' && (
        <div className="space-y-6">
          {/* Room Picker + Live Booking Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Ketersediaan Real-Time — {selectedRoom}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Hijau berarti tersedia untuk dipesan; merah berarti sedang terpakai jadwal kelas atau reservasi lain.
                  </p>
                </div>
                <select
                  aria-label="Pilih ruangan"
                  value={selectedRoom}
                  onChange={(e) => {
                    setSelectedRoom(e.target.value);
                    setResError(null);
                  }}
                  className="text-xs bg-white border border-slate-300 rounded-md px-3 py-1.5 font-medium text-slate-800"
                >
                  {BOOKABLE_ROOMS.map((room) => (
                    <option key={room} value={room}>
                      {room}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[540px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500">
                      <th className="py-2 px-2.5 font-medium w-28">Sesi</th>
                      {DAYS.map((d) => (
                        <th key={d} className="py-2 px-2 font-medium">
                          {d}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {PERIODS.map((p) => (
                      <tr key={p.index}>
                        <td className="py-2 px-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {p.label}
                        </td>
                        {DAYS.map((d) => {
                          const cell = roomStatusGrid.get(`${d}-${p.index}`);
                          const isSelected = selectedDay === d && selectedPeriod === p.index;
                          return (
                            <td key={d} className="p-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDay(d);
                                  setSelectedPeriod(p.index);
                                  setResError(null);
                                }}
                                className={`w-full text-left px-2 py-1.5 rounded border text-[11px] transition-colors cursor-pointer ${
                                  cell?.status === 'free'
                                    ? isSelected
                                      ? 'bg-[#1E3A8A]/10 border-[#1E3A8A] text-[#1E3A8A] font-semibold'
                                      : 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100/80'
                                    : 'bg-red-50 border-red-200 text-[#991B1B]'
                                }`}
                              >
                                <span className="line-clamp-1">{cell?.label}</span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Booking Form */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5">
              <h2 className="text-sm font-semibold text-slate-900">Ajukan Peminjaman Ruang</h2>
              <p className="text-xs text-slate-500 mt-1">
                Klik slot hijau pada matriks atau pilih sesi secara manual.
              </p>

              {resError && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-xs text-[#991B1B] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{resError}</span>
                </div>
              )}

              <form onSubmit={handleBookRoom} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ruangan</label>
                  <input
                    type="text"
                    readOnly
                    value={selectedRoom}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Hari</label>
                    <select
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value as DayOfWeek)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Sesi</label>
                    <select
                      value={selectedPeriod}
                      onChange={(e) => setSelectedPeriod(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {PERIODS.map((p) => (
                        <option key={p.index} value={p.index}>
                          {p.label} ({p.timeRange})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kegiatan / Keperluan
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Contoh: Uji coba praktikum ekstrakurikuler KIR / Rapat OSIS..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                >
                  Pesan Ruangan (Cek Bentrok Otomatis)
                </button>
              </form>
            </div>
          </div>

          {/* Active Reservations Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">Daftar Reservasi Aktif</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">Ruangan</th>
                    <th className="py-3 px-4 font-medium">Hari & Waktu</th>
                    <th className="py-3 px-4 font-medium">Kegiatan</th>
                    <th className="py-3 px-4 font-medium">Pemohon</th>
                    <th className="py-3 px-4 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roomReservations.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {r.roomName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {r.day} · {r.timeRange}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{r.purpose}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {r.requesterName}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => deleteRoomReservation(r.id)}
                            aria-label={`Batalkan reservasi ${r.roomName}`}
                            className="p-1 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Facility Asset Inventory */}
      {subTab === 'inventory' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Kode Aset</th>
                  <th className="py-3 px-4 font-medium">Nama Perangkat / Fasilitas</th>
                  <th className="py-3 px-4 font-medium">Kategori</th>
                  <th className="py-3 px-4 font-medium">Lokasi</th>
                  <th className="py-3 px-4 font-medium text-right">Jumlah</th>
                  <th className="py-3 px-4 font-medium text-right">Kondisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facilityAssets.map((ast) => (
                  <tr key={ast.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {ast.assetCode}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{ast.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {ast.category}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {ast.location}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800">
                      {ast.quantity} unit
                    </td>
                    <td className="py-3 px-4 text-right">
                      {activeRole === 'admin' ? (
                        <select
                          aria-label={`Kondisi ${ast.name}`}
                          value={ast.condition}
                          onChange={(e) =>
                            updateFacilityCondition(
                              ast.id,
                              e.target.value as FacilityAsset['condition']
                            )
                          }
                          className="text-xs bg-white border border-slate-300 rounded px-2 py-1"
                        >
                          <option value="Baik">Baik</option>
                          <option value="Perlu Perawatan">Perlu Perawatan</option>
                          <option value="Rusak Ringan">Rusak Ringan</option>
                        </select>
                      ) : (
                        <span
                          className={`text-xs font-semibold ${
                            ast.condition === 'Baik'
                              ? 'text-[#15803D]'
                              : ast.condition === 'Perlu Perawatan'
                              ? 'text-[#B45309]'
                              : 'text-[#B91C1C]'
                          }`}
                        >
                          {ast.condition}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add Facility Asset */}
      {showAssetModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setShowAssetModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Tambah Inventaris Sarpras</h2>
              <button
                type="button"
                onClick={() => setShowAssetModal(false)}
                aria-label="Tutup form aset"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddAsset} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kode Aset</label>
                  <input
                    type="text"
                    value={assetCode}
                    onChange={(e) => setAssetCode(e.target.value)}
                    placeholder="INV-LAB-012"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                  <select
                    value={assetCat}
                    onChange={(e) => setAssetCat(e.target.value as FacilityAsset['category'])}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  >
                    {ASSET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Perangkat / Aset
                </label>
                <input
                  type="text"
                  required
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Contoh: Osiloskop Digital 2-Kanal"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Lokasi</label>
                  <input
                    type="text"
                    value={assetLoc}
                    onChange={(e) => setAssetLoc(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jumlah Unit</label>
                  <input
                    type="number"
                    min={1}
                    value={assetQty}
                    onChange={(e) => setAssetQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAssetModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  Simpan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
