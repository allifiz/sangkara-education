import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useSaas } from '../../context/SaasContext';
import { BASE_DOMAIN } from '../../types/saas';

export function SaasGatewayView() {
  const {
    publicSchools,
    loadingPublicSchools,
    publicError,
    superadminUser,
    superadminPasswordStatus,
    authBusy,
    authError,
    setupSuperadminPassword,
    loginSuperadminWithPassword,
    loginSuperadminWithGoogle,
    openSuperadminConsole,
    loginAsSchoolAdmin,
    openSchoolPublicPortal,
  } = useSaas();

  const [authTab, setAuthTab] = useState<'school_admin' | 'superadmin'>('school_admin');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Superadmin Email + Password state
  const [saEmail, setSaEmail] = useState('');
  const [saDisplayName, setSaDisplayName] = useState('Superadmin Sangkara Edu');
  const [saPassword, setSaPassword] = useState('');
  const [saConfirmPassword, setSaConfirmPassword] = useState('');
  const [saLocalError, setSaLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (superadminPasswordStatus?.suggestedEmail && !saEmail) {
      setSaEmail(superadminPasswordStatus.suggestedEmail);
    }
  }, [superadminPasswordStatus, saEmail]);

  const needsSuperadminSetup = Boolean(
    superadminPasswordStatus &&
      !superadminPasswordStatus.hasPasswordAccount &&
      !superadminPasswordStatus.envPasswordConfigured
  );

  const handleSchoolAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail.trim() || !adminPassword.trim()) return;
    setLoginBusy(true);
    setLoginError(null);
    const res = await loginAsSchoolAdmin(adminEmail.trim(), adminPassword);
    if (!res.ok) {
      setLoginError(res.error || 'Email atau kata sandi tidak sesuai.');
    }
    setLoginBusy(false);
  };

  const handleSuperadminPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaLocalError(null);
    if (!saEmail.trim() || !saPassword.trim()) return;

    if (needsSuperadminSetup) {
      if (saPassword !== saConfirmPassword) {
        setSaLocalError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
      const res = await setupSuperadminPassword(saEmail.trim(), saDisplayName.trim(), saPassword);
      if (res.ok) {
        setSaPassword('');
        setSaConfirmPassword('');
      }
      return;
    }

    const res = await loginSuperadminWithPassword(saEmail.trim(), saPassword);
    if (res.ok) {
      setSaPassword('');
    }
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const totalStudents = publicSchools.reduce((sum, s) => sum + s.studentCount, 0);
  const totalTeachers = publicSchools.reduce((sum, s) => sum + s.teacherCount, 0);

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E7E2D8]">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sangkara Edu
          </button>

          <nav
            aria-label="Navigasi platform Sangkara Edu"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            <button
              type="button"
              onClick={() => scrollTo('hero-gateway')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => scrollTo('sekolah-mitra')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sekolah Mitra
            </button>
            <button
              type="button"
              onClick={() => scrollTo('kapabilitas-saas')}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kapabilitas
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('school_admin');
                scrollTo('panel-masuk');
              }}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk Portal
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            {superadminUser ? (
              <button
                type="button"
                onClick={openSuperadminConsole}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Superadmin Console</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthTab('superadmin');
                  scrollTo('panel-masuk');
                }}
                className="px-4 py-2 text-xs sm:text-sm font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Masuk Konsol
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split + Dual Authentication Portal */}
        <section
          id="hero-gateway"
          className="max-w-[1200px] mx-auto px-6 lg:px-10 pt-14 pb-16 border-b border-[#E7E2D8]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Proposition */}
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-medium text-[#14532D]">
                Platform Multi-Tenant Manajemen Sekolah & Portal Publik Institusi
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold text-[#1C1917] leading-[1.14] tracking-tight text-balance">
                Satu Infrastruktur SaaS untuk Mengelola Seluruh Ekosistem Sekolah.
              </h1>
              <p className="text-base text-[#57534E] leading-relaxed max-w-2xl">
                Sangkara Edu menyediakan portal publik editorial dan 20 modul Sistem Informasi
                Manajemen Sekolah (SIMS/SIAKAD) terisolasi untuk setiap institusi. Superadmin
                cukup mendaftarkan sekolah baru, mengatur paket serta kuota siswa, lalu menyerahkan
                kredensial login kepada staf admin sekolah terkait.
              </p>

              {/* Quantified Live Platform Strip */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#E7E2D8] max-w-xl">
                <div>
                  <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                    {loadingPublicSchools ? '—' : publicSchools.length}
                  </p>
                  <p className="text-xs text-[#57534E] mt-0.5">Sekolah Aktif</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                    {loadingPublicSchools ? '—' : totalStudents}
                  </p>
                  <p className="text-xs text-[#57534E] mt-0.5">Siswa Terkelola</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                    {loadingPublicSchools ? '—' : totalTeachers}
                  </p>
                  <p className="text-xs text-[#57534E] mt-0.5">Guru Pengampu</p>
                </div>
              </div>
            </div>

            {/* Right Dual Authentication Panel */}
            <div
              id="panel-masuk"
              className="lg:col-span-5 bg-white border border-[#D6CEBE] rounded-lg p-6 sm:p-7"
            >
              <div className="mb-5">
                <p className="text-xs text-[#57534E]">Gerbang Akses Terpadu</p>
                <h2 className="font-serif text-xl font-semibold text-[#1C1917] mt-0.5">
                  Masuk ke Sangkara Edu
                </h2>
              </div>

              {/* Clean Segmented Role Tab */}
              <div
                role="tablist"
                aria-label="Pilih jenis akun masuk"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'school_admin'}
                  onClick={() => {
                    setAuthTab('school_admin');
                    setLoginError(null);
                  }}
                  className={`py-2 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    authTab === 'school_admin'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Admin Sekolah
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'superadmin'}
                  onClick={() => setAuthTab('superadmin')}
                  className={`py-2 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    authTab === 'superadmin'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Superadmin SaaS
                </button>
              </div>

              {authTab === 'school_admin' ? (
                <form onSubmit={handleSchoolAdminLogin} className="space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Masuk menggunakan email dan kata sandi akun sekolah (Admin, Guru, Siswa, atau
                    Orang Tua) yang diterbitkan untuk sekolah Anda.
                  </p>

                  <div>
                    <label
                      htmlFor="gateway-admin-email"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Email Akun Sekolah
                    </label>
                    <input
                      id="gateway-admin-email"
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder={`admin@sma-harapan.${BASE_DOMAIN}`}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gateway-admin-pass"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Kata Sandi
                    </label>
                    <input
                      id="gateway-admin-pass"
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>

                  {loginError && (
                    <p
                      role="alert"
                      className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2"
                    >
                      {loginError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loginBusy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{loginBusy ? 'Memverifikasi Kredensial...' : 'Masuk Portal Sekolah'}</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {needsSuperadminSetup
                      ? 'Aktifkan kredensial Email & Kata Sandi Superadmin Anda (pengaturan awal satu kali) untuk mengelola seluruh tenant sekolah.'
                      : 'Masuk sebagai pengelola platform Sangkara Edu menggunakan email & kata sandi Superadmin atau akun Google terdaftar.'}
                  </p>

                  {superadminUser ? (
                    <div className="border border-slate-200 bg-slate-50 rounded-md p-4 space-y-3">
                      <div>
                        <p className="text-xs text-slate-500">Masuk sebagai Superadmin</p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">
                          {superadminUser.displayName}
                        </p>
                        <p className="text-xs text-slate-600">{superadminUser.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={openSuperadminConsole}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md transition-colors cursor-pointer"
                      >
                        <span>Buka Superadmin Console</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <form onSubmit={handleSuperadminPasswordSubmit} className="space-y-3.5">
                        {needsSuperadminSetup && (
                          <div>
                            <label
                              htmlFor="sa-display-name"
                              className="block text-xs font-medium text-slate-700 mb-1"
                            >
                              Nama Superadmin
                            </label>
                            <input
                              id="sa-display-name"
                              type="text"
                              required
                              value={saDisplayName}
                              onChange={(e) => setSaDisplayName(e.target.value)}
                              placeholder="Nama pengelola platform"
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
                            />
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="sa-email"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Email Superadmin
                          </label>
                          <input
                            id="sa-email"
                            type="email"
                            required
                            value={saEmail}
                            onChange={(e) => setSaEmail(e.target.value)}
                            placeholder="superadmin@sangkarakarya.my.id"
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="sa-password"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            {needsSuperadminSetup ? 'Buat Kata Sandi Superadmin' : 'Kata Sandi'}
                          </label>
                          <input
                            id="sa-password"
                            type="password"
                            required
                            minLength={needsSuperadminSetup ? 8 : 1}
                            value={saPassword}
                            onChange={(e) => setSaPassword(e.target.value)}
                            placeholder={
                              needsSuperadminSetup
                                ? 'Min. 8 karakter (huruf & angka)'
                                : 'Masukkan kata sandi Superadmin'
                            }
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
                          />
                        </div>

                        {needsSuperadminSetup && (
                          <div>
                            <label
                              htmlFor="sa-confirm-password"
                              className="block text-xs font-medium text-slate-700 mb-1"
                            >
                              Konfirmasi Kata Sandi
                            </label>
                            <input
                              id="sa-confirm-password"
                              type="password"
                              required
                              minLength={8}
                              value={saConfirmPassword}
                              onChange={(e) => setSaConfirmPassword(e.target.value)}
                              placeholder="Ulangi kata sandi baru"
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none"
                            />
                          </div>
                        )}

                        {(saLocalError || authError) && (
                          <p
                            role="alert"
                            className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-md px-3 py-2"
                          >
                            {saLocalError || authError}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={authBusy}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 text-white rounded-md transition-colors cursor-pointer"
                        >
                          <KeyRound className="w-4 h-4" />
                          <span>
                            {authBusy
                              ? 'Memproses...'
                              : needsSuperadminSetup
                              ? 'Aktifkan & Masuk Superadmin'
                              : 'Masuk Superadmin'}
                          </span>
                        </button>
                      </form>

                      <div className="relative py-1">
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                          <div className="w-full border-t border-slate-200" />
                        </div>
                        <div className="relative flex justify-center text-[11px]">
                          <span className="bg-white px-2 text-slate-400">atau</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={loginSuperadminWithGoogle}
                        className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 rounded-md transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#1E3A8A]" />
                        <span>Masuk dengan Akun Google</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Active Schools Directory */}
        <section
          id="sekolah-mitra"
          className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16 border-b border-[#E7E2D8]"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#57534E] mb-1">Direktori Tenant Aktif</p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Sekolah yang Berjalan di Sangkara Edu
              </h2>
            </div>
            <p className="text-xs text-[#57534E]">
              Klik sekolah untuk meninjau Portal Publik terisolasi masing-masing institusi.
            </p>
          </div>

          {publicError ? (
            <div className="border border-red-200 bg-red-50 rounded-md p-6 text-sm text-[#B91C1C]">
              {publicError}
            </div>
          ) : loadingPublicSchools ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#E7E2D8] rounded-lg p-6 h-48 animate-pulse"
                />
              ))}
            </div>
          ) : publicSchools.length === 0 ? (
            <div className="bg-white border border-[#E7E2D8] rounded-lg p-10 text-center">
              <p className="font-serif text-lg text-[#1C1917]">
                Belum ada sekolah aktif yang dipublikasikan.
              </p>
              <p className="text-sm text-[#57534E] mt-1">
                Masuk sebagai Superadmin untuk menambahkan tenant sekolah pertama Anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {publicSchools.map((school) => (
                <article
                  key={school.id}
                  className="bg-white border border-[#E7E2D8] rounded-lg p-6 flex flex-col justify-between hover:border-[#1C1917]/40 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-[#57534E]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: school.accentColor }}
                          aria-hidden="true"
                        />
                        <span className="font-mono truncate">
                          {school.slug}.{BASE_DOMAIN}
                        </span>
                      </div>
                      <span className="shrink-0 font-medium text-[#14532D]">{school.level}</span>
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#1C1917] mt-3 leading-snug">
                      {school.name}
                    </h3>
                    <p className="text-xs text-[#57534E] mt-1.5 line-clamp-2">{school.address}</p>

                    <div className="mt-4 pt-4 border-t border-[#F3EFE7] flex items-center gap-4 text-xs text-[#57534E] tabular-nums">
                      <span>{school.studentCount} siswa</span>
                      <span aria-hidden="true">·</span>
                      <span>{school.teacherCount} guru</span>
                      <span aria-hidden="true">·</span>
                      <span>{school.articleCount} warta</span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-[#E7E2D8]">
                    <button
                      type="button"
                      onClick={() => openSchoolPublicPortal(school.slug)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      style={{ color: school.accentColor }}
                    >
                      <span>Buka Portal Publik</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('school_admin');
                        setAdminEmail(`admin@${school.slug}.${BASE_DOMAIN}`);
                        scrollTo('panel-masuk');
                      }}
                      className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
                    >
                      Login Admin
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Core Capabilities List (Clean Numbered Editorial Architecture) */}
        <section id="kapabilitas-saas" className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-[#57534E] mb-1">Arsitektur Multi-Tenant</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              Dirancang untuk Pengelolaan Banyak Sekolah dalam Satu Kendali
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-5 border-t border-[#D6CEBE]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#78716C] mb-2">
                <Building2 className="w-3.5 h-3.5 text-[#1E3A8A]" />
                <span>01. Provisioning Instan</span>
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                Ruang Kerja 20 Modul Siap Demo
              </h3>
              <p className="text-sm text-[#57534E] mt-2 leading-relaxed">
                Setiap sekolah baru langsung mendapatkan halaman publik beridentitas kustom, jadwal
                otomatis bebas bentrok, e-Rapor P5, CBT, SPP, e-Surat, e-KTM, serta PPDB Online.
              </p>
            </div>

            <div className="pt-5 border-t border-[#D6CEBE]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#78716C] mb-2">
                <KeyRound className="w-3.5 h-3.5 text-[#14532D]" />
                <span>02. Serah Terima Kredensial</span>
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                Akun Admin Sekolah Terisolasi
              </h3>
              <p className="text-sm text-[#57534E] mt-2 leading-relaxed">
                Superadmin menerbitkan email dan sandi acak yang di-hash aman di server untuk admin
                sekolah, lengkap dengan fitur reset sandi satu-klik dan sesi impersonasi dukungan.
              </p>
            </div>

            <div className="pt-5 border-t border-[#D6CEBE]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#78716C] mb-2">
                <Lock className="w-3.5 h-3.5 text-[#78350F]" />
                <span>03. Tata Kelola Paket & Kuota</span>
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                Kontrol Kapasitas & Status Layanan
              </h3>
              <p className="text-sm text-[#57534E] mt-2 leading-relaxed">
                Atur batas kuota siswa (Starter, Pro, Enterprise), kustomisasi warna tema dan
                subdomain, serta aktifkan atau tangguhkan akses sekolah kapan saja dari satu layar.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E7E2D8] bg-[#F3EFE7]/60">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534E]">
          <p className="font-serif text-base font-semibold text-[#1C1917]">Sangkara Edu</p>
          <p>© 2026 Sangkara Edu · Platform Multi-Tenant Sistem Manajemen Sekolah</p>
        </div>
      </footer>
    </div>
  );
}
