import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  MessageSquare,
  Newspaper,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ROLE_PERSONAS, SCHOOL_IMAGES } from '../../data/mockSchoolData';
import { Article, ArticleCategory } from '../../types/school';
import { ConfirmDialog } from '../common/ConfirmDialog';

const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'Lingkungan Sekolah',
  'Akademik & Riset',
  'Prestasi',
  'Kegiatan Siswa',
];

const CAMPUS_PHOTO_OPTIONS = [
  { key: 'heroCourtyard', label: 'Pelataran Utama & Koridor', url: SCHOOL_IMAGES.heroCourtyard },
  { key: 'scienceLab', label: 'Laboratorium Sains & Biologi', url: SCHOOL_IMAGES.scienceLab },
  { key: 'greenGarden', label: 'Taman Hidroponik & Kebun', url: SCHOOL_IMAGES.greenGarden },
  { key: 'schoolLibrary', label: 'Perpustakaan & Ruang Baca', url: SCHOOL_IMAGES.schoolLibrary },
  { key: 'artsPerformance', label: 'Panggung Seni & Auditorium', url: SCHOOL_IMAGES.artsPerformance },
] as const;

interface ArticleFormState {
  title: string;
  subtitle: string;
  category: ArticleCategory;
  imageUrl: string;
  imageCaption: string;
  pullQuote: string;
  marginNoteLabel: string;
  marginNoteText: string;
  readTime: string;
  bodyText: string;
}

const EMPTY_FORM: ArticleFormState = {
  title: '',
  subtitle: '',
  category: 'Lingkungan Sekolah',
  imageUrl: SCHOOL_IMAGES.heroCourtyard,
  imageCaption: 'Dokumentasi kegiatan SMA Cendekia Nusantara.',
  pullQuote: '',
  marginNoteLabel: 'Catatan Redaksi',
  marginNoteText: 'Disusun oleh tim redaksi internal SMA Cendekia Nusantara.',
  readTime: '4 menit baca',
  bodyText: '',
};

export function CmsArticlesView() {
  const {
    activeRole,
    articles,
    createArticle,
    updateArticle,
    deleteArticle,
    addCommentReply,
    deleteArticleComment,
    setPortalMode,
  } = useSchool();

  const [subTab, setSubTab] = useState<'articles' | 'comments'>('articles');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [form, setForm] = useState<ArticleFormState>(EMPTY_FORM);

  // Reply box state keyed by `${articleId}:${commentId}`
  const [replyingKey, setReplyingKey] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  // Confirm delete state
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'article'; article: Article }
    | { kind: 'comment'; articleId: string; commentId: string; author: string }
    | null
  >(null);

  const persona = ROLE_PERSONAS[activeRole];

  const flattenedComments = useMemo(() => {
    return articles.flatMap((art) =>
      art.comments.map((comment) => ({
        articleId: art.id,
        articleTitle: art.title,
        articleCategory: art.category,
        comment,
      }))
    );
  }, [articles]);

  const totalReplies = useMemo(
    () => flattenedComments.reduce((acc, item) => acc + item.comment.replies.length, 0),
    [flattenedComments]
  );

  const openCreateModal = () => {
    setEditingArticle(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (article: Article) => {
    setEditingArticle(article);
    setForm({
      title: article.title,
      subtitle: article.subtitle,
      category: article.category,
      imageUrl: article.imageUrl,
      imageCaption: article.imageCaption,
      pullQuote: article.pullQuote,
      marginNoteLabel: article.marginNote.label,
      marginNoteText: article.marginNote.text,
      readTime: article.readTime,
      bodyText: article.body.join('\n\n'),
    });
    setModalOpen(true);
  };

  const handleSaveArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.subtitle.trim() || !form.bodyText.trim()) return;

    const paragraphs = form.bodyText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      category: form.category,
      author: editingArticle ? editingArticle.author : persona.name,
      authorRole: editingArticle ? editingArticle.authorRole : persona.title,
      readTime: form.readTime.trim() || '4 menit baca',
      imageUrl: form.imageUrl,
      imageCaption: form.imageCaption.trim() || 'Dokumentasi SMA Cendekia Nusantara.',
      pullQuote:
        form.pullQuote.trim() ||
        'Setiap pembaruan di lingkungan sekolah berpijak pada kualitas belajar dan keterlibatan seluruh civitas.',
      marginNote: {
        label: form.marginNoteLabel.trim() || 'Catatan Redaksi',
        text: form.marginNoteText.trim() || 'Arsip publikasi resmi SMA Cendekia Nusantara.',
      },
      body: paragraphs.length > 0 ? paragraphs : [form.bodyText.trim()],
    };

    if (editingArticle) {
      updateArticle(editingArticle.id, payload);
    } else {
      createArticle(payload);
    }

    setModalOpen(false);
    setEditingArticle(null);
  };

  const handleSendOfficialReply = (articleId: string, commentId: string) => {
    if (!replyDraft.trim()) return;
    addCommentReply(
      articleId,
      commentId,
      'Redaksi SMA Cendekia',
      'Redaksi Sekolah',
      replyDraft.trim()
    );
    setReplyDraft('');
    setReplyingKey(null);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'article') {
      deleteArticle(pendingDelete.article.id);
    } else {
      deleteArticleComment(pendingDelete.articleId, pendingDelete.commentId);
    }
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Sinkronisasi Langsung dengan Portal Editorial Publik
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Redaksi Artikel & Moderasi Komentar
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPortalMode('public')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Lihat di Portal Publik</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tulis Artikel Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Artikel Tayang di Portal Publik</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {articles.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Perubahan langsung tampil di halaman depan publik
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Total Komentar Pembaca</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {flattenedComments.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {totalReplies} balasan utas aktif di seluruh artikel
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Hak Akses Redaksi</p>
          <p className="text-lg font-semibold text-slate-900 mt-2 truncate">{persona.name}</p>
          <p className="text-xs text-[#15803D] mt-1">
            Dapat menerbitkan artikel & memoderasi komentar
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('articles')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'articles'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>Daftar Artikel Publik ({articles.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('comments')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'comments'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Moderasi Komentar ({flattenedComments.length})</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Published Articles Table */}
      {subTab === 'articles' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Artikel</th>
                  <th className="py-3 px-4 font-medium">Rubrik</th>
                  <th className="py-3 px-4 font-medium">Penulis</th>
                  <th className="py-3 px-4 font-medium">Terbit</th>
                  <th className="py-3 px-4 font-medium text-right">Komentar</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {articles.map((art) => (
                  <tr key={art.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-[260px]">
                        <img
                          src={art.imageUrl}
                          alt={art.title}
                          className="w-14 h-10 object-cover rounded border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 line-clamp-1">{art.title}</p>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                            {art.subtitle}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {art.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {art.author}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {art.publishedAt}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {art.comments.length}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(art)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-[#1E3A8A] border border-slate-200 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete({ kind: 'article', article: art })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#B91C1C] border border-slate-200 rounded hover:bg-red-50/70 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Comment Moderation */}
      {subTab === 'comments' && (
        <div className="space-y-4">
          {flattenedComments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="text-sm text-slate-500">
                Belum ada komentar pembaca pada artikel publik.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {flattenedComments.map(({ articleId, articleTitle, articleCategory, comment }) => {
                const rowKey = `${articleId}:${comment.id}`;
                const isReplying = replyingKey === rowKey;
                return (
                  <div key={rowKey} className="p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-slate-500">
                          <span className="font-medium text-[#1E3A8A]">{articleCategory}</span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className="text-slate-700 font-medium">{articleTitle}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">{comment.author}</span>
                          <span>({comment.roleLabel})</span>
                          <span className="text-slate-300">·</span>
                          <span className="tabular-nums">{comment.createdAt}</span>
                          <span className="text-slate-300">·</span>
                          <span className="tabular-nums">{comment.replies.length} balasan</span>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed pt-1">
                          {comment.content}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingKey(isReplying ? null : rowKey);
                            setReplyDraft('');
                          }}
                          className="px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Balas Redaksi
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              kind: 'comment',
                              articleId,
                              commentId: comment.id,
                              author: comment.author,
                            })
                          }
                          className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-slate-200 hover:bg-red-50/70 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>

                    {/* Existing Replies Preview */}
                    {comment.replies.length > 0 && (
                      <div className="pl-4 border-l border-slate-200 space-y-2">
                        {comment.replies.map((rep) => (
                          <div key={rep.id} className="text-xs text-slate-600">
                            <span className="font-semibold text-slate-900">{rep.author}</span>{' '}
                            <span className="text-slate-400">({rep.roleLabel})</span>:{' '}
                            <span>{rep.content}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Official Reply Form */}
                    {isReplying && (
                      <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          placeholder="Tulis balasan resmi atas nama Redaksi SMA Cendekia..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendOfficialReply(articleId, comment.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Kirim Balasan</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Create / Edit Article */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cms-modal-title"
            className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 id="cms-modal-title" className="text-base font-semibold text-slate-900">
                {editingArticle ? 'Edit Artikel Publik' : 'Tulis Artikel Baru untuk Portal Publik'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup editor artikel"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Artikel
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Judul editorial yang jelas dan informatif..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Subjudul / Ringkasan Pengantar
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="Satu hingga dua kalimat pengantar berita..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rubrik</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ArticleCategory })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  >
                    {ARTICLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Estimasi Waktu Baca
                  </label>
                  <input
                    type="text"
                    value={form.readTime}
                    onChange={(e) => setForm({ ...form, readTime: e.target.value })}
                    placeholder="4 menit baca"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Campus Cover Photo Picker (local verified assets only) */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Pilih Foto Sampul Arsip Kampus
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {CAMPUS_PHOTO_OPTIONS.map((photo) => {
                    const selected = form.imageUrl === photo.url;
                    return (
                      <button
                        key={photo.key}
                        type="button"
                        onClick={() => setForm({ ...form, imageUrl: photo.url })}
                        className={`text-left rounded-md overflow-hidden border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/25'
                            : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.label}
                          className="w-full h-14 object-cover"
                        />
                        <p className="px-1.5 py-1 text-[10px] text-slate-700 truncate">
                          {photo.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keterangan Foto (Caption)
                </label>
                <input
                  type="text"
                  value={form.imageCaption}
                  onChange={(e) => setForm({ ...form, imageCaption: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kutipan Sorotan (Pull Quote)
                </label>
                <input
                  type="text"
                  value={form.pullQuote}
                  onChange={(e) => setForm({ ...form, pullQuote: e.target.value })}
                  placeholder="Kalimat kutipan penting dari narasumber..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Label Catatan Tepi
                  </label>
                  <input
                    type="text"
                    value={form.marginNoteLabel}
                    onChange={(e) => setForm({ ...form, marginNoteLabel: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Isi Catatan Tepi
                  </label>
                  <input
                    type="text"
                    value={form.marginNoteText}
                    onChange={(e) => setForm({ ...form, marginNoteText: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Isi Artikel (Pisahkan antar paragraf dengan baris baru)
                </label>
                <textarea
                  required
                  rows={6}
                  value={form.bodyText}
                  onChange={(e) => setForm({ ...form, bodyText: e.target.value })}
                  placeholder="Tulis paragraf pertama di sini...&#10;&#10;Tulis paragraf kedua di sini..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                >
                  {editingArticle ? 'Simpan Perubahan' : 'Terbitkan ke Portal Publik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.kind === 'article'
            ? 'Tarik & Hapus Artikel Publik?'
            : 'Hapus Komentar Pembaca?'
        }
        description={
          pendingDelete?.kind === 'article'
            ? `Artikel "${pendingDelete.article.title}" beserta seluruh komentarnya akan dihapus dari Portal Publik.`
            : pendingDelete
            ? `Komentar dari ${pendingDelete.author} akan dihapus secara permanen dari kolom diskusi publik.`
            : ''
        }
        confirmLabel="Hapus"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
