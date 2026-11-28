import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, X } from 'lucide-react';
import { useSaas } from '../../context/SaasContext';
import { BASE_DOMAIN } from '../../types/saas';

export function SchoolAdminLoginModal() {
  const {
    loginModalOpen,
    setLoginModalOpen,
    activeTenantSchool,
    loginAsSchoolAdmin,
    returnToGateway,
  } = useSaas();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loginModalOpen && activeTenantSchool) {
      setEmail(`admin@${activeTenantSchool.slug}.${BASE_DOMAIN}`);
      setPassword('');
      setError(null);
    }
  }, [loginModalOpen, activeTenantSchool]);

  if (!loginModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setBusy(true);
    setError(null);
    const res = await loginAsSchoolAdmin(email.trim(), password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Email atau kata sandi Admin Sekolah tidak sesuai.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      onClick={() => setLoginModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="school-login-modal-title"
        className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              Sangkara Edu · {activeTenantSchool?.slug}.{BASE_DOMAIN}
            </p>
            <h2
              id="school-login-modal-title"
              className="font-serif text-lg font-semibold text-slate-900 mt-0.5"
            >
              Masuk Portal Internal {activeTenantSchool?.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setLoginModalOpen(false)}
            aria-label="Tutup login"
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Gunakan email dan kata sandi akun sekolah (Admin, Guru, Siswa, atau Orang Tua) yang
            diterbitkan untuk sekolah ini.
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email Akun Sekolah
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Kata Sandi</label>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white rounded-md transition-colors cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: activeTenantSchool?.accentColor || '#1E3A8A' }}
          >
            <KeyRound className="w-4 h-4" />
            <span>{busy ? 'Memverifikasi...' : 'Masuk Portal Internal'}</span>
          </button>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setLoginModalOpen(false);
                returnToGateway();
              }}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ke Gerbang Sangkara Edu</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
