import React, { useMemo, useState } from 'react';
import { CreditCard, Download, Plus, Printer, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { PaymentStatus, TuitionBill } from '../../types/school';
import { downloadCsv } from '../../utils/exportCsv';

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function FinanceSppView() {
  const { activeRole, students, tuitionBills, payTuitionBill, addTuitionBill, pushToast } =
    useSchool();

  const [statusFilter, setStatusFilter] = useState<'Semua' | PaymentStatus>('Semua');
  const [payingBill, setPayingBill] = useState<TuitionBill | null>(null);
  const [paymentMethod, setPaymentMethod] =
    useState<NonNullable<TuitionBill['paymentMethod']>>('Virtual Account');
  const [receiptBill, setReceiptBill] = useState<TuitionBill | null>(null);
  const [showAddBillModal, setShowAddBillModal] = useState(false);

  // Add bill form state (Admin)
  const [bStudentId, setBStudentId] = useState(students[0]?.id ?? '');
  const [bPeriod, setBPeriod] = useState('Desember 2026');
  const [bAmount, setBAmount] = useState('850000');
  const [bDue, setBDue] = useState('15 Desember 2026');

  const isFamilyView = activeRole === 'parent' || activeRole === 'student';

  const visibleBills = useMemo(() => {
    const base = isFamilyView
      ? tuitionBills.filter((b) => b.studentId === ROLE_PERSONAS.student.id)
      : tuitionBills;
    return statusFilter === 'Semua' ? base : base.filter((b) => b.status === statusFilter);
  }, [tuitionBills, isFamilyView, statusFilter]);

  const metrics = useMemo(() => {
    const scope = isFamilyView
      ? tuitionBills.filter((b) => b.studentId === ROLE_PERSONAS.student.id)
      : tuitionBills;
    const paidSum = scope
      .filter((b) => b.status === 'Lunas')
      .reduce((acc, b) => acc + b.amount, 0);
    const unpaidSum = scope
      .filter((b) => b.status !== 'Lunas')
      .reduce((acc, b) => acc + b.amount, 0);
    const paidCount = scope.filter((b) => b.status === 'Lunas').length;
    const overdueCount = scope.filter((b) => b.status === 'Jatuh Tempo').length;
    return {
      paidSum,
      unpaidSum,
      paidCount,
      totalCount: scope.length,
      overdueCount,
      rate: scope.length > 0 ? Math.round((paidCount / scope.length) * 100) : 100,
    };
  }, [tuitionBills, isFamilyView]);

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingBill) return;
    payTuitionBill(payingBill.id, paymentMethod);
    const updated: TuitionBill = {
      ...payingBill,
      status: 'Lunas',
      paymentMethod,
      paidAt: `25 Nov 2026 · ${new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
    };
    setPayingBill(null);
    setReceiptBill(updated);
  };

  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bStudentId || !bPeriod.trim()) return;
    addTuitionBill({
      studentId: bStudentId,
      periodLabel: bPeriod.trim(),
      amount: Math.max(100000, Number(bAmount) || 850000),
      dueDate: bDue.trim() || '15 Desember 2026',
    });
    setShowAddBillModal(false);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'rekap-spp-sma-cendekia.csv',
      ['No. Kuitansi', 'Siswa', 'Kelas', 'Periode', 'Nominal (IDR)', 'Jatuh Tempo', 'Status', 'Metode', 'Tanggal Bayar'],
      visibleBills.map((b) => [
        b.receiptNumber,
        b.studentName,
        b.classGroup,
        b.periodLabel,
        b.amount,
        b.dueDate,
        b.status,
        b.paymentMethod ?? '-',
        b.paidAt ?? '-',
      ])
    );
    pushToast('Rekap SPP CSV diunduh', 'Laporan pembayaran SPP berhasil diekspor ke CSV.');
  };

  const getStatusClass = (status: PaymentStatus) => {
    if (status === 'Lunas') return 'text-[#15803D] font-semibold';
    if (status === 'Jatuh Tempo') return 'text-[#B91C1C] font-semibold';
    return 'text-[#B45309] font-medium';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            {isFamilyView
              ? `Tagihan & Kuitansi Digital · ${ROLE_PERSONAS.parent.studentName} (${ROLE_PERSONAS.parent.studentClass})`
              : 'Administrasi SPP Siswa, Pelunasan & Kuitansi Resmi'}
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Keuangan & Pembayaran SPP
          </h1>
        </div>

        {!isFamilyView && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddBillModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Terbitkan Tagihan</span>
            </button>
          </div>
        )}
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">
            {isFamilyView ? 'Total Terbayar' : 'Total Penerimaan SPP (Tercatat)'}
          </p>
          <p className="font-mono text-xl font-semibold text-[#15803D] tabular-nums mt-1.5">
            {formatRupiah(metrics.paidSum)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.paidCount} dari {metrics.totalCount} tagihan lunas ({metrics.rate}%)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">
            {isFamilyView ? 'Tagihan Berjalan' : 'Total Tagihan Belum Lunas'}
          </p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1.5">
            {formatRupiah(metrics.unpaidSum)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.unpaidSum === 0 ? 'Seluruh kewajiban telah terpenuhi' : 'Dapat dibayar via simulasi VA/QRIS'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Melewati Jatuh Tempo</p>
          <p className="font-mono text-xl font-semibold text-[#B91C1C] tabular-nums mt-1.5">
            {metrics.overdueCount}{' '}
            <span className="text-xs font-sans font-normal text-slate-500">tagihan</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Pengingat otomatis dikirim ke Portal Orang Tua
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
        {(['Semua', 'Belum Lunas', 'Lunas', 'Jatuh Tempo'] as const).map((st) => (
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

      {/* Bills Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">No. Kuitansi</th>
                <th className="py-3 px-4 font-medium">Siswa & Kelas</th>
                <th className="py-3 px-4 font-medium">Periode</th>
                <th className="py-3 px-4 font-medium text-right">Nominal</th>
                <th className="py-3 px-4 font-medium">Jatuh Tempo</th>
                <th className="py-3 px-4 font-medium text-right">Status</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleBills.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    Tidak ada tagihan pada filter ini.
                  </td>
                </tr>
              ) : (
                visibleBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {bill.receiptNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{bill.studentName}</p>
                      <p className="text-xs text-slate-500">{bill.classGroup}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-800 whitespace-nowrap">
                      SPP {bill.periodLabel}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatRupiah(bill.amount)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {bill.dueDate}
                    </td>
                    <td className={`py-3 px-4 text-xs text-right whitespace-nowrap ${getStatusClass(bill.status)}`}>
                      {bill.status}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {bill.status === 'Lunas' ? (
                        <button
                          type="button"
                          onClick={() => setReceiptBill(bill)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Kuitansi</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPayingBill(bill);
                            setPaymentMethod(isFamilyView ? 'Virtual Account' : 'Tunai TU');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>{isFamilyView ? 'Bayar Sekarang' : 'Catat Lunas'}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Simulation Modal */}
      {payingBill && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setPayingBill(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                {isFamilyView ? 'Simulasi Pembayaran SPP' : 'Konfirmasi Pelunasan SPP'}
              </h2>
              <button
                type="button"
                onClick={() => setPayingBill(null)}
                aria-label="Tutup modal bayar"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="mt-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Siswa</span>
                  <span className="font-semibold text-slate-900">{payingBill.studentName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Periode</span>
                  <span className="text-slate-900">SPP {payingBill.periodLabel}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200">
                  <span className="text-slate-600 font-medium">Total Tagihan</span>
                  <span className="font-mono text-sm font-semibold text-[#1E3A8A] tabular-nums">
                    {formatRupiah(payingBill.amount)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Metode Pembayaran
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as NonNullable<TuitionBill['paymentMethod']>)
                  }
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="Virtual Account">Virtual Account Sekolah (Verifikasi Otomatis)</option>
                  <option value="QRIS Sekolah">QRIS Resmi SMA Cendekia Nusantara</option>
                  <option value="Transfer Bank">Transfer Bank (Rekening Operasional)</option>
                  <option value="Tunai TU">Pembayaran Tunai di Loket Tata Usaha</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPayingBill(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#15803D] hover:bg-[#166534] text-white rounded-md cursor-pointer"
                >
                  Konfirmasi Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Digital Receipt Modal */}
      {receiptBill && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setReceiptBill(null)}
        >
          <div
            className="printable-document bg-white border border-slate-300 rounded-lg max-w-lg w-full p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <span className="text-xs font-medium text-slate-500">Kuitansi Digital Resmi</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Kuitansi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptBill(null)}
                  aria-label="Tutup kuitansi"
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-center pb-4 border-b-2 border-[#1C1917]">
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                SMA Cendekia Nusantara
              </h2>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Bukti Pembayaran Resmi Sumbangan Pembinaan Pendidikan (SPP)
              </p>
            </div>

            <dl className="divide-y divide-slate-200 text-xs mt-4">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Nomor Kuitansi</dt>
                <dd className="font-mono font-semibold text-slate-900">{receiptBill.receiptNumber}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Nama Peserta Didik</dt>
                <dd className="font-semibold text-slate-900">{receiptBill.studentName}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Kelas</dt>
                <dd className="text-slate-900">{receiptBill.classGroup}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Keterangan</dt>
                <dd className="text-slate-900">Iuran SPP Bulan {receiptBill.periodLabel}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500">Metode & Waktu Bayar</dt>
                <dd className="text-slate-900">
                  {receiptBill.paymentMethod} · {receiptBill.paidAt}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4 bg-slate-50 px-2 mt-2">
                <dt className="font-semibold text-slate-900">Jumlah Diterima</dt>
                <dd className="font-mono text-sm font-semibold text-[#15803D] tabular-nums">
                  {formatRupiah(receiptBill.amount)} (LUNAS)
                </dd>
              </div>
            </dl>

            <div className="mt-8 pt-4 border-t border-slate-200 flex items-end justify-between text-[11px] text-slate-600">
              <p>Dokumen ini sah dan dicatat otomatis pada sistem keuangan sekolah.</p>
              <div className="text-right shrink-0">
                <p>Bendahara Sekolah</p>
                <p className="font-semibold text-slate-900 mt-6">Melati Kusuma, S.Ak.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Bill Modal (Admin) */}
      {showAddBillModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setShowAddBillModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Terbitkan Tagihan SPP Baru</h2>
              <button
                type="button"
                onClick={() => setShowAddBillModal(false)}
                aria-label="Tutup modal tagihan"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBill} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Siswa</label>
                <select
                  value={bStudentId}
                  onChange={(e) => setBStudentId(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.classGroup})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Periode</label>
                  <input
                    type="text"
                    required
                    value={bPeriod}
                    onChange={(e) => setBPeriod(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    step={50000}
                    value={bAmount}
                    onChange={(e) => setBAmount(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Batas Jatuh Tempo
                </label>
                <input
                  type="text"
                  required
                  value={bDue}
                  onChange={(e) => setBDue(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddBillModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  Terbitkan Tagihan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
