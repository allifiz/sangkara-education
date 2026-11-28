import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  CreditCard,
  GraduationCap,
  MonitorCheck,
  Newspaper,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { InternalTab, UserRole } from '../../types/school';

export interface CommandNavEntry {
  id: InternalTab;
  label: string;
  group: string;
  roles: UserRole[];
}

interface CommandPaletteModalProps {
  open: boolean;
  navEntries: CommandNavEntry[];
  onClose: () => void;
  onOpenIdCard: (studentId?: string) => void;
}

interface SearchResultItem {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

export function CommandPaletteModal({
  open,
  navEntries,
  onClose,
  onOpenIdCard,
}: CommandPaletteModalProps) {
  const {
    activeRole,
    setActiveTab,
    setPortalMode,
    students,
    teachers,
    libraryBooks,
    cbtExams,
    articles,
    pushToast,
  } = useSchool();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResultItem[] = [];

    // Quick Action: Digital Student ID Card (e-KTM)
    if (
      !q ||
      'kartu pelajar e-ktm identitas perpustakaan qr cetak'.includes(q)
    ) {
      list.push({
        id: 'quick-ektm',
        category: 'Aksi Cepat',
        title: 'Buka Kartu Pelajar & Perpustakaan Digital (e-KTM)',
        subtitle:
          activeRole === 'admin' || activeRole === 'teacher'
            ? 'Pratinjau & cetak e-KTM seluruh siswa dengan kode QR'
            : 'Lihat & cetak e-KTM atas nama Aisyah Rahmadhani (XI MIPA 1)',
        icon: CreditCard,
        action: () => {
          onClose();
          onOpenIdCard();
        },
      });
    }

    // 1. Role-permitted modules
    const permittedModules = navEntries.filter((entry) => entry.roles.includes(activeRole));
    permittedModules
      .filter(
        (m) =>
          !q ||
          m.label.toLowerCase().includes(q) ||
          m.group.toLowerCase().includes(q)
      )
      .slice(0, q ? 8 : 6)
      .forEach((m) => {
        list.push({
          id: `mod-${m.id}`,
          category: 'Modul Internal',
          title: m.label,
          subtitle: m.group,
          icon: ArrowRight,
          action: () => {
            setActiveTab(m.id);
            onClose();
          },
        });
      });

    // 2. Students (Admin & Teacher only)
    if ((activeRole === 'admin' || activeRole === 'teacher') && q.length >= 1) {
      students
        .filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.nisn.toLowerCase().includes(q) ||
            s.classGroup.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .forEach((s) => {
          list.push({
            id: `stu-${s.id}`,
            category: 'Siswa · Cetak e-KTM',
            title: s.name,
            subtitle: `${s.classGroup} · NISN ${s.nisn} · Klik untuk buka e-KTM`,
            icon: GraduationCap,
            action: () => {
              onClose();
              onOpenIdCard(s.id);
            },
          });
        });
    }

    // 3. Teachers (all roles)
    if (q.length >= 1) {
      teachers
        .filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.subject.toLowerCase().includes(q) ||
            (t.homeroomClass && t.homeroomClass.toLowerCase().includes(q))
        )
        .slice(0, 4)
        .forEach((t) => {
          list.push({
            id: `tch-${t.id}`,
            category: 'Guru Pengampu',
            title: t.name,
            subtitle: `${t.subject}${t.homeroomClass ? ` · Wali Kelas ${t.homeroomClass}` : ''}`,
            icon: Users,
            action: () => {
              setActiveTab('teachers');
              pushToast('Membuka Direktori Guru', `Menuju profil ${t.name} (${t.subject}).`);
              onClose();
            },
          });
        });
    }

    // 4. Library Books (all roles)
    if (q.length >= 1) {
      libraryBooks
        .filter(
          (b) =>
            b.title.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q) ||
            b.catalogCode.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((b) => {
          list.push({
            id: `book-${b.id}`,
            category: 'Katalog Perpustakaan',
            title: b.title,
            subtitle: `${b.author} · ${b.catalogCode} · Tersedia ${b.availableCopies}/${b.totalCopies}`,
            icon: BookMarked,
            action: () => {
              setActiveTab('library');
              onClose();
            },
          });
        });
    }

    // 5. Active CBT Exams
    if (q.length >= 1) {
      cbtExams
        .filter(
          (e) =>
            e.title.toLowerCase().includes(q) ||
            e.subject.toLowerCase().includes(q) ||
            e.classGroup.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .forEach((e) => {
          list.push({
            id: `cbt-${e.id}`,
            category: 'Ujian Online (CBT)',
            title: e.title,
            subtitle: `${e.subject} · ${e.classGroup} · ${e.durationMinutes} menit`,
            icon: MonitorCheck,
            action: () => {
              setActiveTab('cbt');
              onClose();
            },
          });
        });
    }

    // 6. Articles
    if (q.length >= 1) {
      articles
        .filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.category.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .forEach((a) => {
          list.push({
            id: `art-${a.id}`,
            category: 'Artikel Warta Sekolah',
            title: a.title,
            subtitle: `${a.category} · ${a.publishedAt}`,
            icon: Newspaper,
            action: () => {
              if (activeRole === 'admin' || activeRole === 'teacher') {
                setActiveTab('cms');
              } else {
                setPortalMode('public');
              }
              onClose();
            },
          });
        });
    }

    return list;
  }, [
    query,
    navEntries,
    activeRole,
    students,
    teachers,
    libraryBooks,
    cbtExams,
    articles,
    onClose,
    onOpenIdCard,
    setActiveTab,
    setPortalMode,
    pushToast,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
      );
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      results[selectedIndex].action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/45 flex items-start justify-center pt-[12vh] px-4 no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pencarian global dan lompat cepat"
        className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari modul, nama siswa, guru, buku, ujian CBT, atau ketik e-KTM..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
          {results.length === 0 ? (
            <div className="py-10 px-6 text-center text-sm text-slate-500">
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;. Coba kata kunci lain seperti
              &ldquo;Rapor&rdquo;, &ldquo;SPP&rdquo;, &ldquo;CBT&rdquo;, atau nama siswa/guru.
            </div>
          ) : (
            results.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={item.action}
                  className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#1E3A8A]/[0.07]' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-[#1E3A8A]' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0">
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Subtle Keyboard Legend Footer */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>Gunakan ↑ ↓ untuk memilih · Enter untuk membuka</span>
          <span className="font-mono">ESC tutup</span>
        </div>
      </div>
    </div>
  );
}
