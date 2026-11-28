import React, { useMemo, useState } from 'react';
import { BookMarked, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS } from '../../data/mockSchoolData';
import { LibraryBook } from '../../types/school';

const BOOK_CATEGORIES: Array<'Semua' | LibraryBook['category']> = [
  'Semua',
  'Sains & Matematika',
  'Sastra & Bahasa',
  'Sejarah & Sosial',
  'Referensi & Riset',
];

export function LibraryView() {
  const {
    activeRole,
    libraryBooks,
    bookLoans,
    addLibraryBook,
    borrowLibraryBook,
    returnLibraryBook,
  } = useSchool();

  const [subTab, setSubTab] = useState<'catalog' | 'loans'>('catalog');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'Semua' | LibraryBook['category']>('Semua');
  const [showAddBookModal, setShowAddBookModal] = useState(false);

  // Add Book form
  const [bCode, setBCode] = useState('');
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('');
  const [bCategory, setBCategory] = useState<LibraryBook['category']>('Sains & Matematika');
  const [bYear, setBYear] = useState('2024');
  const [bShelf, setBShelf] = useState('Rak A-04 · Sayap Timur');
  const [bCopies, setBCopies] = useState('4');

  const isStaffManager = activeRole === 'admin';
  const canBorrow = activeRole === 'student' || activeRole === 'teacher' || activeRole === 'admin';

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return libraryBooks.filter((b) => {
      const matchCat = catFilter === 'Semua' || b.category === catFilter;
      const matchQ =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.catalogCode.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [libraryBooks, search, catFilter]);

  const visibleLoans = useMemo(() => {
    if (activeRole === 'student' || activeRole === 'parent') {
      return bookLoans.filter((l) => l.borrowerName === ROLE_PERSONAS.student.name);
    }
    return bookLoans;
  }, [bookLoans, activeRole]);

  const activeLoansCount = visibleLoans.filter((l) => l.status !== 'Dikembalikan').length;

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim() || !bAuthor.trim()) return;
    addLibraryBook({
      catalogCode: bCode.trim() || `NEW-${Date.now().toString().slice(-4)}`,
      title: bTitle.trim(),
      author: bAuthor.trim(),
      category: bCategory,
      year: Number(bYear) || 2024,
      shelfLocation: bShelf.trim() || 'Rak Utama',
      totalCopies: Math.max(1, Number(bCopies) || 3),
    });
    setBCode('');
    setBTitle('');
    setBAuthor('');
    setShowAddBookModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Perpustakaan Utama SMA Cendekia Nusantara · Katalog & Sirkulasi Peminjaman
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Perpustakaan Digital & Sirkulasi Buku
          </h1>
        </div>

        {isStaffManager && (
          <button
            type="button"
            onClick={() => setShowAddBookModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Koleksi Buku</span>
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          <button
            type="button"
            onClick={() => setSubTab('catalog')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
              subTab === 'catalog'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Katalog Koleksi ({libraryBooks.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('loans')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
              subTab === 'loans'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sirkulasi Peminjaman ({activeLoansCount} aktif)
          </button>
        </div>

        {subTab === 'catalog' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul atau pengarang..."
                className="bg-white border border-slate-300 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none w-56"
              />
            </div>

            <select
              aria-label="Filter kategori buku"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'Semua' | LibraryBook['category'])}
              className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none"
            >
              {BOOK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Catalog Grid */}
      {subTab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBooks.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 bg-white border border-slate-200 rounded-lg py-12 text-center text-sm text-slate-500">
              Tidak ada koleksi buku yang sesuai pencarian.
            </div>
          ) : (
            filteredBooks.map((book) => (
              <div
                key={book.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span className="font-mono">{book.catalogCode}</span>
                    <span>{book.category}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {book.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    {book.author} · {book.year}
                  </p>
                  <p className="text-xs text-slate-400 mt-2">{book.shelfLocation}</p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span
                    className={`font-mono text-xs tabular-nums font-medium ${
                      book.availableCopies > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    Tersedia {book.availableCopies}/{book.totalCopies} eks.
                  </span>

                  {canBorrow && (
                    <button
                      type="button"
                      disabled={book.availableCopies === 0}
                      onClick={() => borrowLibraryBook(book.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:bg-slate-200 disabled:text-slate-500 text-white rounded cursor-pointer"
                    >
                      <BookMarked className="w-3.5 h-3.5" />
                      <span>{book.availableCopies > 0 ? 'Pinjam Buku' : 'Habis'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Circulation / Loans Table */}
      {subTab === 'loans' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Judul Buku</th>
                  <th className="py-3 px-4 font-medium">Peminjam</th>
                  <th className="py-3 px-4 font-medium">Tanggal Pinjam</th>
                  <th className="py-3 px-4 font-medium">Jatuh Tempo</th>
                  <th className="py-3 px-4 font-medium text-right">Status</th>
                  {isStaffManager && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleLoans.length === 0 ? (
                  <tr>
                    <td colSpan={isStaffManager ? 6 : 5} className="py-10 text-center text-sm text-slate-500">
                      Belum ada riwayat peminjaman buku.
                    </td>
                  </tr>
                ) : (
                  visibleLoans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">{loan.bookTitle}</td>
                      <td className="py-3 px-4">
                        <p className="text-xs font-medium text-slate-900">{loan.borrowerName}</p>
                        <p className="text-[11px] text-slate-500">{loan.borrowerRole}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {loan.borrowedAt}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {loan.dueDate}
                      </td>
                      <td className="py-3 px-4 text-xs text-right whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            loan.status === 'Dikembalikan'
                              ? 'text-[#15803D]'
                              : loan.status === 'Terlambat'
                              ? 'text-[#B91C1C]'
                              : 'text-[#1E3A8A]'
                          }`}
                        >
                          {loan.status}
                          {loan.returnedAt ? ` (${loan.returnedAt})` : ''}
                        </span>
                      </td>
                      {isStaffManager && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {loan.status !== 'Dikembalikan' ? (
                            <button
                              type="button"
                              onClick={() => returnLibraryBook(loan.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Tandai Kembali</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Selesai</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Book Modal */}
      {showAddBookModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          onClick={() => setShowAddBookModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Tambah Koleksi Buku Baru</h2>
              <button
                type="button"
                onClick={() => setShowAddBookModal(false)}
                aria-label="Tutup modal buku"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBook} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Kode Katalog
                  </label>
                  <input
                    type="text"
                    value={bCode}
                    onChange={(e) => setBCode(e.target.value)}
                    placeholder="SCI-540-CHA"
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                  <select
                    value={bCategory}
                    onChange={(e) => setBCategory(e.target.value as LibraryBook['category'])}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {BOOK_CATEGORIES.slice(1).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Judul Buku</label>
                <input
                  type="text"
                  required
                  value={bTitle}
                  onChange={(e) => setBTitle(e.target.value)}
                  placeholder="Contoh: Kimia Dasar: Konsep-Konsep Inti"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Pengarang</label>
                <input
                  type="text"
                  required
                  value={bAuthor}
                  onChange={(e) => setBAuthor(e.target.value)}
                  placeholder="Contoh: Raymond Chang"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tahun</label>
                  <input
                    type="number"
                    value={bYear}
                    onChange={(e) => setBYear(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Eksemplar</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={bCopies}
                    onChange={(e) => setBCopies(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Lokasi Rak</label>
                  <input
                    type="text"
                    value={bShelf}
                    onChange={(e) => setBShelf(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer"
                >
                  Simpan Koleksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
