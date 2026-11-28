import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, MessageSquare, Search } from 'lucide-react';
import { useSaas } from '../../context/SaasContext';
import { useSchool } from '../../context/SchoolContext';
import { ArticleCategory } from '../../types/school';
import { EditorialImage } from '../common/EditorialImage';
import { ArticleReader } from './ArticleReader';
import { PpdbSection } from './PpdbSection';

const CATEGORIES: Array<'Semua' | ArticleCategory> = [
  'Semua',
  'Lingkungan Sekolah',
  'Akademik & Riset',
  'Prestasi',
  'Kegiatan Siswa',
];

function splitEventDate(dateLabel: string): { dayPart: string; monthPart: string } {
  const parts = dateLabel.trim().split(/\s+/);
  if (parts.length >= 2) {
    return { dayPart: parts[0], monthPart: parts.slice(1).join(' ') };
  }
  return { dayPart: dateLabel, monthPart: '' };
}

export function PublicPortal() {
  const { returnToGateway } = useSaas();
  const {
    tenantSchool,
    articles,
    students,
    teachers,
    alumniRecords,
    academicCycle,
    academicEvents,
    facilityAssets,
    setPortalMode,
  } = useSchool();
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<'Semua' | ArticleCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [showcaseTab, setShowcaseTab] = useState<'faculty' | 'facilities'>('faculty');

  const schoolName = tenantSchool?.name ?? 'SMA Cendekia Nusantara';
  const schoolAccreditation = tenantSchool?.accreditation ?? 'Akreditasi A (Unggul)';
  const schoolAddress =
    tenantSchool?.address ?? 'Jl. Cendekia No. 18, Kebayoran Baru, Jakarta Selatan';
  const schoolPhone = tenantSchool?.phone ?? '(021) 720-4812';
  const schoolEmail = tenantSchool?.email ?? 'humas@cendekia.sch.id';
  const schoolAccent = tenantSchool?.accentColor ?? '#1E3A8A';

  const tracerStats = useMemo(() => {
    const total = alumniRecords.length;
    const ptnAndGlobal = alumniRecords.filter((a) =>
      ['SNBP', 'SNBT', 'Universitas Luar Negeri'].includes(a.pathway)
    );
    const rate = total > 0 ? Math.round((ptnAndGlobal.length / total) * 100) : 0;
    const topCampuses = Array.from(
      new Set(
        ptnAndGlobal.map((a) => {
          const match = a.institution.match(/\(([^)]+)\)/);
          return match ? match[1] : a.institution.split(' ').slice(0, 2).join(' ');
        })
      )
    ).slice(0, 4);
    return { total, ptnCount: ptnAndGlobal.length, rate, topCampuses };
  }, [alumniRecords]);

  const sortedAcademicEvents = useMemo(
    () => [...academicEvents].sort((a, b) => a.dateIso.localeCompare(b.dateIso)),
    [academicEvents]
  );

  const selectedArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) ?? null,
    [articles, selectedArticleId]
  );

  const leadArticle = articles[0];
  const secondaryArticles = articles.slice(1, 4);

  const filteredArchive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((art) => {
      const matchCat = activeCategory === 'Semua' || art.category === activeCategory;
      const matchQuery =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.subtitle.toLowerCase().includes(q) ||
        art.author.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [articles, activeCategory, searchQuery]);

  const scrollToSection = (sectionId: string) => {
    setSelectedArticleId(null);
    window.setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 30);
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E7E2D8]">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setSelectedArticleId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {schoolName}
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Navigasi publik"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('beranda')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('warta-artikel')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Warta
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('ppdb-online')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              PPDB
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('profil-akademik')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Akademik
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('agenda-sekolah')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Agenda
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setPortalMode('internal')}
              style={{ backgroundColor: schoolAccent }}
              className="px-4 py-2 text-xs sm:text-sm font-medium hover:opacity-90 text-white transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Portal Internal
            </button>
          </div>
        </div>
      </header>

      {/* Operational Utility Ribbon */}
      <div className="border-b border-[#E7E2D8] bg-[#F3EFE7]/70">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-y-1 gap-x-6 text-xs text-[#57534E]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <button
              type="button"
              onClick={returnToGateway}
              className="inline-flex items-center gap-1 font-medium text-[#1E3A8A] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Sangkara Edu</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#1C1917]">{schoolAccreditation}</span>
            <span aria-hidden="true">·</span>
            <span>
              Tahun Ajaran {academicCycle.academicYear} ({academicCycle.semester})
            </span>
          </div>
          <span className="truncate max-w-md">{schoolAddress}</span>
        </div>
      </div>

      {/* Main View: Article Reader or Front Page */}
      {selectedArticle ? (
        <ArticleReader
          article={selectedArticle}
          onBack={() => setSelectedArticleId(null)}
          onSelectArticle={(id) => setSelectedArticleId(id)}
        />
      ) : (
        <main id="beranda" className="flex-1">
          {/* TIER 1: Lead Editorial Story */}
          <section className="max-w-[1200px] mx-auto px-6 lg:px-10 pt-12 pb-16 border-b border-[#E7E2D8]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between py-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] mb-4">
                    <span className="font-semibold text-[#14532D]">Laporan Utama</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.publishedAt}</span>
                  </div>

                  <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-[#1C1917] leading-[1.16] tracking-tight">
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId(leadArticle.id)}
                      className="text-left hover:text-[#1E3A8A] transition-colors cursor-pointer"
                    >
                      {leadArticle.title}
                    </button>
                  </h1>

                  <p className="mt-5 text-base text-[#57534E] leading-relaxed">
                    {leadArticle.subtitle}
                  </p>
                </div>

                <div className="mt-8 pt-6 border-t border-[#E7E2D8]">
                  <p className="text-xs text-[#57534E]">
                    Ditulis oleh{' '}
                    <span className="font-medium text-[#1C1917]">{leadArticle.author}</span>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    <span>{leadArticle.readTime}</span>
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId(leadArticle.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C1917] hover:bg-[#292524] text-[#FBF9F5] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Baca Artikel Lengkap</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedArticleId(leadArticle.id)}
                      className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1E3A8A] transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span className="tabular-nums">
                        {leadArticle.comments.length} Komentar
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <button
                  type="button"
                  onClick={() => setSelectedArticleId(leadArticle.id)}
                  className="block w-full h-full text-left group cursor-pointer"
                >
                  <EditorialImage
                    src={leadArticle.imageUrl}
                    alt={leadArticle.title}
                    aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
                    className="border border-[#E7E2D8] group-hover:[&_img]:scale-[1.02]"
                  />
                </button>
              </div>
            </div>
          </section>

          {/* TIER 2: Secondary Editorial Features */}
          <section className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16 border-b border-[#E7E2D8]">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-medium text-[#57534E] mb-1">
                  Pilihan Redaksi
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                  Sorotan Kehidupan & Riset Kampus
                </h2>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('warta-artikel')}
                className="text-sm font-medium text-[#1E3A8A] hover:underline underline-offset-4 cursor-pointer"
              >
                Lihat seluruh arsip
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-9">
              {secondaryArticles.map((art) => (
                <article
                  key={art.id}
                  className="flex flex-col group"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedArticleId(art.id)}
                    className="block w-full text-left cursor-pointer"
                  >
                    <EditorialImage
                      src={art.imageUrl}
                      alt={art.title}
                      aspectClass="aspect-[4/3]"
                      className="border border-[#E7E2D8] mb-5 group-hover:[&_img]:scale-[1.02]"
                    />
                  </button>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] mb-2.5">
                    <span className="font-medium text-[#14532D]">{art.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{art.publishedAt}</span>
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#1C1917] leading-snug group-hover:text-[#1E3A8A] transition-colors">
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId(art.id)}
                      className="text-left cursor-pointer"
                    >
                      {art.title}
                    </button>
                  </h3>

                  <p className="mt-3 text-sm text-[#57534E] leading-relaxed line-clamp-3">
                    {art.subtitle}
                  </p>

                  <div className="mt-auto pt-4 flex items-center justify-between text-xs text-[#78716C]">
                    <span>{art.author}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId(art.id)}
                      className="inline-flex items-center gap-1 hover:text-[#1E3A8A] transition-colors cursor-pointer tabular-nums"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{art.comments.length}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* TIER 3: Full Article Archive with Filter & Live Search */}
          <section
            id="warta-artikel"
            className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16 border-b border-[#E7E2D8]"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-medium text-[#57534E] mb-1">
                  Arsip Warta & Artikel Sekolah
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                  Telusuri Rubrik & Diskusi Publik
                </h2>
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau penulis..."
                  aria-label="Cari artikel sekolah"
                  className="w-full bg-white border border-[#D6CEBE] pl-10 pr-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
            </div>

            {/* Interactive Category Filter Buttons */}
            <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-[#E7E2D8]">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'bg-[#F3EFE7] text-[#57534E] hover:text-[#1C1917] hover:bg-[#EBE6DF]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {filteredArchive.length === 0 ? (
              <div className="py-16 text-center">
                <p className="font-serif text-lg text-[#1C1917]">
                  Tidak ada artikel yang sesuai dengan kata kunci tersebut.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('Semua');
                    setSearchQuery('');
                  }}
                  className="mt-4 px-4 py-2 text-xs font-medium border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-white transition-colors cursor-pointer"
                >
                  Tampilkan Semua Artikel
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E7E2D8]">
                {filteredArchive.map((art, index) => (
                  <div
                    key={art.id}
                    className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline group"
                  >
                    <div className="md:col-span-3 flex items-baseline gap-3 text-xs text-[#57534E]">
                      <span className="font-mono text-[#A8A29E] tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <p className="font-medium text-[#14532D]">{art.category}</p>
                        <p className="mt-0.5 text-[#78716C]">{art.publishedAt}</p>
                      </div>
                    </div>

                    <div className="md:col-span-7">
                      <button
                        type="button"
                        onClick={() => setSelectedArticleId(art.id)}
                        className="text-left cursor-pointer"
                      >
                        <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1C1917] group-hover:text-[#1E3A8A] transition-colors leading-snug">
                          {art.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-[#57534E] line-clamp-2">
                          {art.subtitle}
                        </p>
                      </button>
                    </div>

                    <div className="md:col-span-2 flex md:flex-col md:items-end justify-between gap-2 text-xs text-[#57534E]">
                      <span>{art.readTime}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedArticleId(art.id)}
                        className="inline-flex items-center gap-1.5 text-[#1E3A8A] font-medium hover:underline cursor-pointer tabular-nums"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{art.comments.length} komentar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* PPDB Online 2027/2028 */}
          <PpdbSection />

          {/* Academic Standing & Institutional Proof + Upcoming Agenda */}
          <section
            id="profil-akademik"
            className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16"
          >
            {/* Quantitative Institutional Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 border-b border-[#E7E2D8]">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-[#57534E] mb-2">
                  Profil Singkat Institusi
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-snug">
                  Tradisi Akademik Terukur & Lingkungan Belajar Berkelanjutan
                </h2>
              </div>
              <div className="lg:col-span-7">
                <p className="text-base text-[#44403C] leading-relaxed">
                  {schoolName} memadukan kedalaman literasi sains, humaniora, dan riset lapangan di
                  lingkungan kampus hijau. Seluruh proses belajar—dari penyusunan RPP, absensi
                  harian, hingga umpan balik tugas siswa—dikelola secara transparan melalui sistem
                  manajemen internal terpadu.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setPortalMode('internal')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:underline underline-offset-4 cursor-pointer"
                  >
                    <span>Jelajahi Preview Sistem Manajemen Sekolah</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* 4-column Key Institutional Facts */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 py-12 border-b border-[#E7E2D8]">
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
                  {students.length}{' '}
                  <span className="text-sm font-sans font-normal text-[#78716C]">sampel aktif</span>
                </p>
                <p className="mt-1 text-xs text-[#57534E]">
                  Civitas siswa terdaftar pada simulasi kelas MIPA & IPS
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
                  {teachers.length}{' '}
                  <span className="text-sm font-sans font-normal text-[#78716C]">pengajar</span>
                </p>
                <p className="mt-1 text-xs text-[#57534E]">
                  Guru pengampu bersertifikasi dan pembina riset siswa
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#14532D] tabular-nums">
                  {tracerStats.rate}%{' '}
                  <span className="text-sm font-sans font-normal text-[#78716C]">
                    ({tracerStats.ptnCount}/{tracerStats.total} alumni)
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#57534E]">
                  Serapan PTN & Kampus Dunia:{' '}
                  {tracerStats.topCampuses.length > 0
                    ? tracerStats.topCampuses.join(' · ')
                    : 'ITB · UI · UGM'}
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
                  96,4%
                </p>
                <p className="mt-1 text-xs text-[#57534E]">
                  Rata-rata kehadiran harian semester {academicCycle.semester.toLowerCase()}{' '}
                  {academicCycle.academicYear}
                </p>
              </div>
            </div>

            {/* Live Institutional Showcase: Tim Pengajar & Fasilitas Kampus */}
            <div className="py-14 border-b border-[#E7E2D8]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-xs font-medium text-[#57534E] mb-1">
                    Ekosistem Akademik & Sarana Belajar
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                    {showcaseTab === 'faculty'
                      ? 'Tim Pengajar & Pembina Riset'
                      : 'Fasilitas Laboratorium & Ruang Belajar'}
                  </h2>
                </div>

                {/* Clean 2-tab interactive segmented switcher */}
                <div
                  role="tablist"
                  aria-label="Etalase akademik publik"
                  className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E7E2D8] self-start sm:self-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={showcaseTab === 'faculty'}
                    onClick={() => setShowcaseTab('faculty')}
                    className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      showcaseTab === 'faculty'
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Tim Pengajar ({teachers.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={showcaseTab === 'facilities'}
                    onClick={() => setShowcaseTab('facilities')}
                    className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      showcaseTab === 'facilities'
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Fasilitas Kampus ({facilityAssets.length})
                  </button>
                </div>
              </div>

              {showcaseTab === 'faculty' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
                  {teachers.map((t) => (
                    <div key={t.id} className="pt-4 border-t border-[#D6CEBE]">
                      <p className="text-xs font-medium text-[#14532D]">{t.subject}</p>
                      <h3 className="font-serif text-base font-semibold text-[#1C1917] mt-1 leading-snug">
                        {t.name}
                      </h3>
                      <p className="text-xs text-[#57534E] mt-1.5">{t.education}</p>
                      <p className="text-xs text-[#78716C] mt-1">
                        {t.homeroomClass ? `Wali Kelas ${t.homeroomClass}` : 'Guru Pengampu'} ·{' '}
                        {t.status}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-[#E7E2D8] border-y border-[#E7E2D8]">
                  {facilityAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline"
                    >
                      <div className="sm:col-span-3 text-xs text-[#14532D] font-medium">
                        {asset.category}
                      </div>
                      <div className="sm:col-span-5">
                        <p className="font-medium text-sm text-[#1C1917]">{asset.name}</p>
                        <p className="text-xs text-[#57534E] mt-0.5">{asset.location}</p>
                      </div>
                      <div className="sm:col-span-2 font-mono text-xs text-[#57534E] sm:text-right tabular-nums">
                        {asset.quantity} unit
                      </div>
                      <div
                        className={`sm:col-span-2 text-xs font-medium sm:text-right ${
                          asset.condition === 'Baik' ? 'text-[#14532D]' : 'text-[#9A3412]'
                        }`}
                      >
                        Kondisi {asset.condition}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Agenda Sekolah — Live synced from Internal Academic Calendar */}
            <div id="agenda-sekolah" className="pt-14">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
                <div>
                  <p className="text-xs font-medium text-[#57534E] mb-1">
                    Kalender Terbuka · Tersinkronisasi Langsung
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                    Agenda Sekolah Mendatang
                  </h2>
                </div>
                <span className="text-xs text-[#57534E]">
                  Semester {academicCycle.semester} {academicCycle.academicYear}
                </span>
              </div>

              {sortedAcademicEvents.length === 0 ? (
                <p className="py-8 text-sm text-[#57534E] border-y border-[#E7E2D8]">
                  Belum ada agenda kalender akademik yang dipublikasikan.
                </p>
              ) : (
                <div className="divide-y divide-[#E7E2D8] border-y border-[#E7E2D8]">
                  {sortedAcademicEvents.map((ev) => {
                    const { dayPart, monthPart } = splitEventDate(ev.dateLabel);
                    return (
                      <div
                        key={ev.id}
                        className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline"
                      >
                        <div className="sm:col-span-3 flex items-baseline gap-2">
                          <span className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1917] tabular-nums">
                            {dayPart}
                          </span>
                          <span className="text-xs text-[#57534E]">{monthPart}</span>
                        </div>
                        <div className="sm:col-span-6">
                          <p className="font-medium text-base text-[#1C1917]">{ev.title}</p>
                          <p className="text-xs text-[#57534E] mt-0.5">
                            {ev.target} · {ev.description}
                          </p>
                        </div>
                        <div className="sm:col-span-3 sm:text-right text-xs text-[#14532D] font-medium">
                          {ev.category}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </main>
      )}

      {/* Clean Institutional Footer */}
      <footer className="border-t border-[#E7E2D8] bg-[#F3EFE7]/60 mt-auto">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-lg font-semibold text-[#1C1917]">{schoolName}</p>
            <p className="text-xs text-[#57534E] mt-1">
              {schoolAddress} · {schoolPhone} · {schoolEmail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#57534E]">
            <button
              type="button"
              onClick={() => setPortalMode('internal')}
              className="text-[#1E3A8A] hover:underline underline-offset-4 cursor-pointer"
            >
              Masuk Portal Internal Sekolah
            </button>
            <span className="text-[#A8A29E]" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={returnToGateway}
              className="text-[#57534E] hover:text-[#1C1917] hover:underline underline-offset-4 cursor-pointer"
            >
              Didukung Sangkara Edu
            </button>
            <span className="text-[#A8A29E]" aria-hidden="true">
              ·
            </span>
            <span>© 2026 {schoolName}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
