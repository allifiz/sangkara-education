import { useEffect, useMemo, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';

interface StudentIdCardModalProps {
  open: boolean;
  initialStudentId?: string | null;
  onClose: () => void;
}

/**
 * Generates a deterministic, crisp 21x21 QR-like vector matrix seeded by the student's NISN.
 * Includes standard three-corner finder patterns so the ID card looks authentic in preview & print.
 */
function buildQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      // Timing lines
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 28) % 2 === 0;
    }
  }

  return grid;
}

function buildBarcodeWidths(seed: string): number[] {
  const bars: number[] = [];
  for (let i = 0; i < 36; i += 1) {
    const code = seed.charCodeAt(i % seed.length) + i * 7;
    bars.push((code % 3) + 1);
  }
  return bars;
}

export function StudentIdCardModal({
  open,
  initialStudentId,
  onClose,
}: StudentIdCardModalProps) {
  const { tenantSchool, activeRole, students, academicCycle, pushToast } = useSchool();

  const schoolName = tenantSchool?.name ?? 'SMA Cendekia Nusantara';
  const schoolAddress =
    tenantSchool?.address ?? 'Jl. Cendekia No. 18, Kebayoran Baru, Jakarta Selatan';
  const schoolPhone = tenantSchool?.phone ?? '(021) 720-4812';
  const schoolAccreditation = tenantSchool?.accreditation ?? 'Akreditasi A';
  const principalName = tenantSchool?.principalName ?? 'Dr. H. Rahmat Hidayat, M.Pd.';
  const schoolAccent = tenantSchool?.accentColor ?? '#1E3A8A';

  const canSwitchStudent = activeRole === 'admin' || activeRole === 'teacher';
  const defaultId =
    initialStudentId && students.some((s) => s.id === initialStudentId)
      ? initialStudentId
      : ROLE_PERSONAS.student.id;

  const [selectedId, setSelectedId] = useState<string>(defaultId);

  useEffect(() => {
    if (open) {
      if (canSwitchStudent && initialStudentId && students.some((s) => s.id === initialStudentId)) {
        setSelectedId(initialStudentId);
      } else if (!canSwitchStudent) {
        setSelectedId(ROLE_PERSONAS.student.id);
      } else if (!students.some((s) => s.id === selectedId) && students[0]) {
        setSelectedId(students[0].id);
      }
    }
  }, [open, initialStudentId, canSwitchStudent, students, selectedId]);

  const student = useMemo(() => {
    return students.find((s) => s.id === selectedId) ?? students[0] ?? null;
  }, [students, selectedId]);

  const qrMatrix = useMemo(
    () => buildQrMatrix(student ? `CENDEKIA-${student.nisn}` : 'CENDEKIA-0000'),
    [student]
  );

  const barcodeWidths = useMemo(
    () => buildBarcodeWidths(student ? `LIB${student.nisn}` : 'LIB000000'),
    [student]
  );

  if (!open || !student) return null;

  const initials = student.name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const libraryCode = `LIB-${student.nisn.slice(-6)}`;
  const validUntilYear = Number(academicCycle.academicYear.split('/')[1] || '2027') + 1;

  const handlePrint = () => {
    pushToast('Menyiapkan cetak e-KTM', `Kartu identitas ${student.name} siap dicetak.`);
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ektm-modal-title"
        className="bg-white border border-slate-200 rounded-lg max-w-3xl w-full shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Action Header (hidden on print) */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 no-print">
          <div>
            <p className="text-xs text-slate-500">Identitas Digital Resmi · e-KTM & Perpustakaan</p>
            <h2 id="ektm-modal-title" className="text-base font-semibold text-slate-900 mt-0.5">
              Kartu Pelajar Digital — {student.name}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canSwitchStudent && (
              <select
                aria-label="Pilih siswa untuk e-KTM"
                value={student.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1E3A8A] focus:outline-none"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.classGroup})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak e-KTM</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup kartu pelajar"
              className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Front & Back e-KTM Cards */}
        <div className="p-6 sm:p-8 bg-slate-100/70 printable-document">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* FRONT SIDE: Kartu Pelajar */}
            <div className="bg-white border border-slate-300 rounded-lg overflow-hidden flex flex-col justify-between shadow-sm">
              {/* Institutional Header Band */}
              <div
                className="text-white px-5 py-4 border-b border-black/15"
                style={{ backgroundColor: schoolAccent }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] tracking-widest uppercase text-white/75">
                      Kartu Tanda Pelajar
                    </p>
                    <h3 className="font-serif text-base font-semibold tracking-tight mt-0.5">
                      {schoolName}
                    </h3>
                    <p className="text-[10px] text-white/85 mt-0.5">{schoolAddress}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-[10px] text-white/90 tabular-nums">
                      TA {academicCycle.academicYear}
                    </p>
                    <p className="text-[10px] text-white/80 mt-0.5">{schoolAccreditation}</p>
                  </div>
                </div>
              </div>

              {/* Student Identity Body */}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-4">
                  {/* Monogram Portrait Frame */}
                  <div className="w-20 h-24 rounded border border-slate-200 bg-[#FBF9F5] flex flex-col items-center justify-center shrink-0">
                    <span className="font-serif text-2xl font-semibold text-[#1E3A8A]">
                      {initials}
                    </span>
                    <span className="text-[9px] text-slate-500 mt-1">FOTO 3×4</span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="text-[10px] text-slate-500">Nama Peserta Didik</p>
                      <p className="text-sm font-semibold text-slate-900 leading-snug">
                        {student.name}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-[10px] text-slate-500">NISN</p>
                        <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {student.nisn}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Kelas</p>
                        <p className="text-xs font-semibold text-[#1E3A8A]">{student.classGroup}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-[10px] text-slate-500">Status</p>
                        <p className="text-xs font-medium text-[#15803D]">{student.status}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Berlaku s.d.</p>
                        <p className="font-mono text-xs text-slate-800 tabular-nums">
                          Juni {validUntilYear}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom QR & Verification Row */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500">Email Institusi</p>
                    <p className="text-[11px] font-medium text-slate-800 truncate">
                      {student.email}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Wali: {student.parentName} · {student.parentPhone}
                    </p>
                  </div>

                  {/* Deterministic Vector QR Code */}
                  <div
                    className="p-1.5 bg-white border border-slate-200 rounded shrink-0"
                    title={`QR Verifikasi NISN ${student.nisn}`}
                  >
                    <svg
                      viewBox="0 0 21 21"
                      className="w-14 h-14 text-slate-900"
                      role="img"
                      aria-label={`Kode QR verifikasi siswa ${student.nisn}`}
                    >
                      <rect width="21" height="21" fill="#FFFFFF" />
                      {qrMatrix.map((row, r) =>
                        row.map((filled, c) =>
                          filled ? (
                            <rect
                              key={`${r}-${c}`}
                              x={c}
                              y={r}
                              width={1}
                              height={1}
                              fill="#0F172A"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* BACK SIDE: Kartu Anggota Perpustakaan & Ketentuan */}
            <div className="bg-white border border-slate-300 rounded-lg overflow-hidden flex flex-col justify-between shadow-sm">
              <div className="bg-[#14532D] text-white px-5 py-3.5 border-b border-[#0F3F22] flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] tracking-widest uppercase text-emerald-200">
                    Sisi Belakang · Akses Perpustakaan
                  </p>
                  <p className="font-serif text-sm font-semibold mt-0.5">
                    Kartu Anggota Perpustakaan Utama
                  </p>
                </div>
                <span className="font-mono text-xs text-emerald-100 tabular-nums">
                  {libraryCode}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold text-slate-900 mb-2">
                    Ketentuan Penggunaan Kartu Pelajar & Perpustakaan
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                    <li>
                      Kartu ini berlaku sebagai identitas resmi peserta didik selama tercatat aktif
                      di {schoolName}.
                    </li>
                    <li>
                      Digunakan untuk presensi gerbang, akses ujian CBT, peminjaman buku
                      perpustakaan, dan layanan UKS.
                    </li>
                    <li>
                      Batas peminjaman koleksi perpustakaan maksimal 3 judul buku selama 14 hari
                      kalender.
                    </li>
                    <li>
                      Apabila menemukan kartu ini, mohon mengembalikan ke Tata Usaha {schoolName}{' '}
                      atau hubungi {schoolPhone}.
                    </li>
                  </ol>
                </div>

                {/* Barcode Strip + Principal Signoff */}
                <div className="pt-3 border-t border-slate-200 flex items-end justify-between gap-4">
                  <div>
                    <svg
                      viewBox="0 0 110 26"
                      className="h-7 w-32"
                      role="img"
                      aria-label={`Barcode anggota perpustakaan ${libraryCode}`}
                    >
                      {(() => {
                        let cursor = 0;
                        return barcodeWidths.map((w, idx) => {
                          const x = cursor;
                          cursor += w + 1;
                          if (x > 106) return null;
                          return (
                            <rect
                              key={idx}
                              x={x}
                              y={0}
                              width={w}
                              height={24}
                              fill={idx % 2 === 0 ? '#0F172A' : '#334155'}
                            />
                          );
                        });
                      })()}
                    </svg>
                    <p className="font-mono text-[10px] text-slate-600 tabular-nums mt-0.5">
                      {libraryCode} · {student.nisn}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] text-slate-500">Kepala Sekolah,</p>
                    <p className="font-serif italic text-xs font-semibold text-slate-900 mt-3">
                      {principalName}
                    </p>
                    <p className="font-mono text-[9px] text-slate-500 tabular-nums">
                      NIP 19710814 199802 1 002
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-4 text-center no-print">
            Gunakan tombol Cetak e-KTM untuk mencetak atau menyimpan kartu ini sebagai PDF resmi.
          </p>
        </div>
      </div>
    </div>
  );
}
