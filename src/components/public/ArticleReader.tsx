import React, { useEffect, useState } from 'react';
import { ArrowLeft, MessageSquare, ThumbsUp, CornerDownRight } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Article } from '../../types/school';
import { EditorialImage } from '../common/EditorialImage';

interface ArticleReaderProps {
  article: Article;
  onBack: () => void;
  onSelectArticle: (id: string) => void;
}

const ROLE_OPTIONS = [
  'Orang Tua Siswa',
  'Siswa',
  'Alumni',
  'Guru / Staf',
  'Masyarakat Umum',
];

export function ArticleReader({
  article,
  onBack,
  onSelectArticle,
}: ArticleReaderProps) {
  const { articles, addArticleComment, toggleCommentLike, addCommentReply } = useSchool();
  const [scrollProgress, setScrollProgress] = useState(0);

  // Main comment form state
  const [authorName, setAuthorName] = useState('');
  const [roleLabel, setRoleLabel] = useState(ROLE_OPTIONS[0]);
  const [commentBody, setCommentBody] = useState('');
  const [formError, setFormError] = useState('');

  // Inline reply state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState('');
  const [replyRole, setReplyRole] = useState('Orang Tua Siswa');
  const [replyBody, setReplyBody] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [article.id]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
      } else {
        setScrollProgress(Math.min(100, Math.round((scrollTop / docHeight) * 100)));
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const relatedArticles = articles
    .filter((a) => a.id !== article.id)
    .slice(0, 3);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !commentBody.trim()) {
      setFormError('Mohon lengkapi nama dan isi komentar sebelum mengirim.');
      return;
    }
    if (commentBody.trim().length < 6) {
      setFormError('Komentar terlalu singkat. Tuliskan minimal beberapa kata tanggapan.');
      return;
    }
    setFormError('');
    addArticleComment(article.id, authorName, roleLabel, commentBody);
    setAuthorName('');
    setCommentBody('');
  };

  const handleReplySubmit = (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!replyAuthor.trim() || !replyBody.trim()) return;
    addCommentReply(article.id, commentId, replyAuthor, replyRole, replyBody);
    setReplyAuthor('');
    setReplyBody('');
    setReplyingToId(null);
  };

  return (
    <div className="bg-[#FBF9F5] min-h-screen">
      {/* Subtle 2px reading progress bar */}
      <div className="fixed top-0 left-0 right-0 h-0.5 bg-[#E7E2D8] z-40">
        <div
          className="h-full bg-[#1E3A8A] transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <article className="max-w-[1160px] mx-auto px-6 lg:px-10 pt-10 pb-24">
        {/* Top back navigation */}
        <div className="pb-8 border-b border-[#E7E2D8] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Warta Sekolah</span>
          </button>

          <a
            href="#diskusi-artikel"
            className="inline-flex items-center gap-2 text-xs text-[#57534E] hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="tabular-nums">{article.comments.length} Komentar</span>
          </a>
        </div>

        {/* Editorial Headline Block */}
        <header className="max-w-3xl pt-10 pb-10">
          <div className="flex flex-wrap items-center gap-2 text-xs tracking-wide text-[#57534E] mb-4">
            <span className="font-semibold text-[#14532D]">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>{article.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTime}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#1C1917] leading-[1.18] tracking-tight">
            {article.title}
          </h1>

          <p className="mt-5 text-lg text-[#57534E] leading-relaxed font-normal">
            {article.subtitle}
          </p>

          <div className="mt-7 pt-5 border-t border-[#E7E2D8] flex flex-wrap items-center justify-between gap-4 text-sm">
            <div>
              <span className="font-medium text-[#1C1917]">{article.author}</span>
              <span className="mx-2 text-[#A8A29E]" aria-hidden="true">
                /
              </span>
              <span className="text-[#57534E]">{article.authorRole}</span>
            </div>
          </div>
        </header>

        {/* Hero Photograph + Figure Caption */}
        <figure className="mb-14">
          <EditorialImage
            src={article.imageUrl}
            alt={article.title}
            aspectClass="aspect-[16/9]"
            className="border border-[#E7E2D8]"
          />
          <figcaption className="mt-3 text-xs font-serif italic text-[#57534E] max-w-2xl">
            {article.imageCaption}
          </figcaption>
        </figure>

        {/* Asymmetric 70/30 Reading Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Main Essay Column */}
          <div className="lg:col-span-8">
            <div className="max-w-[68ch] space-y-6 text-[16px] leading-[1.85] text-[#292524]">
              {article.body.map((paragraph, idx) => (
                <div key={idx}>
                  <p className={idx === 0 ? 'editorial-dropcap' : ''}>{paragraph}</p>

                  {/* Pull quote after second paragraph */}
                  {idx === 1 && (
                    <blockquote className="my-10 py-7 border-y border-[#D6CEBE]">
                      <p className="font-serif italic text-xl sm:text-2xl text-[#1C1917] leading-snug">
                        “{article.pullQuote}”
                      </p>
                    </blockquote>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive Discussion & Comment Section */}
            <section
              id="diskusi-artikel"
              className="mt-16 pt-12 border-t border-[#D6CEBE] max-w-[68ch]"
            >
              <div className="flex items-baseline justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                    Diskusi & Tanggapan Pembaca
                  </h2>
                  <p className="text-sm text-[#57534E] mt-1">
                    Ruang dialog terbuka bagi orang tua, siswa, alumni, dan masyarakat.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap shrink-0">
                  {article.comments.length} tanggapan
                </span>
              </div>

              {/* Comment Input Form */}
              <form
                onSubmit={handleCommentSubmit}
                className="bg-[#F3EFE7]/75 border border-[#E7E2D8] p-6 mb-10"
              >
                <p className="text-sm font-semibold text-[#1C1917] mb-4">
                  Tuliskan Komentar Anda
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label
                      htmlFor="comment-author"
                      className="block text-xs font-medium text-[#57534E] mb-1.5"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="comment-author"
                      type="text"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full bg-white border border-[#D6CEBE] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="comment-role"
                      className="block text-xs font-medium text-[#57534E] mb-1.5"
                    >
                      Status / Peran
                    </label>
                    <select
                      id="comment-role"
                      value={roleLabel}
                      onChange={(e) => setRoleLabel(e.target.value)}
                      className="w-full bg-white border border-[#D6CEBE] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="comment-body"
                    className="block text-xs font-medium text-[#57534E] mb-1.5"
                  >
                    Isi Komentar
                  </label>
                  <textarea
                    id="comment-body"
                    rows={3}
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Bagikan pandangan, pertanyaan, atau masukan Anda terkait berita ini..."
                    className="w-full bg-white border border-[#D6CEBE] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none resize-y"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-[#B91C1C] mb-3" role="alert">
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#57534E]">
                    Simulasi publikasi instan (tersimpan lokal di browser).
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Kirim Komentar
                  </button>
                </div>
              </form>

              {/* Comments Feed */}
              {article.comments.length === 0 ? (
                <div className="py-10 border-t border-[#E7E2D8] text-center">
                  <p className="font-serif text-base text-[#1C1917]">
                    Belum ada tanggapan pada artikel ini.
                  </p>
                  <p className="text-sm text-[#57534E] mt-1">
                    Jadilah pembaca pertama yang memulai diskusi melalui formulir di atas.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E7E2D8] border-t border-[#E7E2D8]">
                  {article.comments.map((comment) => (
                    <div key={comment.id} className="py-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-2 text-sm">
                          <span className="font-semibold text-[#1C1917]">
                            {comment.author}
                          </span>
                          <span className="text-[#A8A29E]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-[#57534E]">
                            {comment.roleLabel}
                          </span>
                        </div>
                        <span className="text-xs text-[#78716C] tabular-nums">
                          {comment.createdAt}
                        </span>
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-[#292524]">
                        {comment.content}
                      </p>

                      <div className="mt-3.5 flex items-center gap-5">
                        <button
                          type="button"
                          onClick={() => toggleCommentLike(article.id, comment.id)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            comment.likedByMe
                              ? 'text-[#1E3A8A]'
                              : 'text-[#57534E] hover:text-[#1C1917]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="tabular-nums">
                            Apresiasi ({comment.likes})
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setReplyingToId(
                              replyingToId === comment.id ? null : comment.id
                            )
                          }
                          className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
                        >
                          {replyingToId === comment.id ? 'Batal balas' : 'Balas'}
                        </button>
                      </div>

                      {/* Inline Reply Form */}
                      {replyingToId === comment.id && (
                        <form
                          onSubmit={(e) => handleReplySubmit(e, comment.id)}
                          className="mt-4 ml-5 pl-5 border-l border-[#D6CEBE] space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={replyAuthor}
                              onChange={(e) => setReplyAuthor(e.target.value)}
                              placeholder="Nama Anda"
                              required
                              className="bg-white border border-[#D6CEBE] px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                            />
                            <select
                              value={replyRole}
                              onChange={(e) => setReplyRole(e.target.value)}
                              className="bg-white border border-[#D6CEBE] px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                            >
                              {ROLE_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            rows={2}
                            value={replyBody}
                            onChange={(e) => setReplyBody(e.target.value)}
                            placeholder={`Tulis balasan untuk ${comment.author}...`}
                            required
                            className="w-full bg-white border border-[#D6CEBE] px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                          />
                          <div className="flex justify-end">
                            <button
                              type="submit"
                              className="px-4 py-1.5 bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-medium transition-colors cursor-pointer"
                            >
                              Kirim Balasan
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Existing Replies */}
                      {comment.replies.length > 0 && (
                        <div className="mt-4 ml-5 pl-5 border-l border-[#E7E2D8] space-y-4">
                          {comment.replies.map((rep) => (
                            <div key={rep.id} className="pt-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-xs">
                                  <CornerDownRight className="w-3 h-3 text-[#78716C]" />
                                  <span className="font-semibold text-[#1C1917]">
                                    {rep.author}
                                  </span>
                                  <span className="text-[#A8A29E]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-[#57534E]">{rep.roleLabel}</span>
                                </div>
                                <span className="text-[11px] text-[#78716C] tabular-nums">
                                  {rep.createdAt}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-[#44403C] pl-4">
                                {rep.content}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Margin Column (30%) */}
          <aside className="lg:col-span-4 space-y-10 lg:sticky lg:top-24">
            {/* Editorial Margin Note */}
            <div className="pt-4 border-t border-[#1C1917]">
              <p className="text-xs font-semibold text-[#14532D] tracking-wide mb-2">
                {article.marginNote.label}
              </p>
              <p className="text-sm leading-relaxed text-[#44403C]">
                {article.marginNote.text}
              </p>
            </div>

            {/* Metadata Definition List */}
            <dl className="divide-y divide-[#E7E2D8] border-y border-[#E7E2D8] text-xs">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#78716C]">Rubrik</dt>
                <dd className="font-medium text-[#1C1917] text-right">{article.category}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#78716C]">Tanggal Terbit</dt>
                <dd className="font-medium text-[#1C1917] text-right">{article.publishedAt}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#78716C]">Estimasi Baca</dt>
                <dd className="font-medium text-[#1C1917] text-right">{article.readTime}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#78716C]">Partisipasi</dt>
                <dd className="font-mono font-medium text-[#1C1917] tabular-nums text-right">
                  {article.comments.length} komentar
                </dd>
              </div>
            </dl>

            {/* Related Stories */}
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] mb-4">
                Bacaan Terkait
              </h3>
              <div className="divide-y divide-[#E7E2D8] border-t border-[#E7E2D8]">
                {relatedArticles.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectArticle(rel.id)}
                    className="w-full text-left py-4 group cursor-pointer"
                  >
                    <p className="text-xs text-[#57534E] mb-1">
                      {rel.category} · {rel.publishedAt}
                    </p>
                    <p className="font-serif text-base font-medium text-[#1C1917] group-hover:text-[#1E3A8A] transition-colors leading-snug">
                      {rel.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </article>
    </div>
  );
}
