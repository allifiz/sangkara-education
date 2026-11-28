import { useEffect } from 'react';
import { ArrowLeft, ShieldOff } from 'lucide-react';
import { SaasProvider, useSaas } from './context/SaasContext';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { BASE_DOMAIN } from './types/saas';
import { applyDynamicSeo } from './utils/seo';
import { ToastContainer } from './components/common/ToastContainer';
import { InternalLayout } from './components/internal/InternalLayout';
import { PublicPortal } from './components/public/PublicPortal';
import { SaasGatewayView } from './components/saas/SaasGatewayView';
import { SchoolAdminLoginModal } from './components/saas/SchoolAdminLoginModal';
import { SuperadminConsole } from './components/saas/SuperadminConsole';

function SchoolTenantShell() {
  const { portalMode } = useSchool();
  return (
    <>
      {portalMode === 'public' ? <PublicPortal /> : <InternalLayout />}
      <SchoolAdminLoginModal />
      <ToastContainer />
    </>
  );
}

function SangkaraRouter() {
  const {
    saasView,
    superadminUser,
    tenantSession,
    activeTenantSchool,
    activeTenantWorkspace,
    activeTenantInitialPortal,
    loadingTenant,
    tenantError,
    tenantSuspended,
    workspaceReloadNonce,
    returnToGateway,
    setLoginModalOpen,
    persistTenantWorkspace,
    persistPublicComment,
    persistPublicPpdb,
    resetActiveTenantWorkspace,
  } = useSaas();

  useEffect(() => {
    if (saasView === 'tenant' && activeTenantSchool && !tenantSuspended) {
      applyDynamicSeo({ mode: 'tenant', school: activeTenantSchool });
    } else if (saasView === 'superadmin' && superadminUser) {
      applyDynamicSeo({ mode: 'superadmin' });
    } else {
      applyDynamicSeo({ mode: 'gateway' });
    }
  }, [saasView, activeTenantSchool, tenantSuspended, superadminUser]);

  if (saasView === 'superadmin') {
    if (!superadminUser) {
      return <SaasGatewayView />;
    }
    return <SuperadminConsole />;
  }

  if (saasView === 'tenant') {
    if (loadingTenant) {
      return (
        <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center p-6">
          <div className="text-center space-y-2">
            <p className="font-serif text-xl font-semibold text-[#1C1917]">Sangkara Edu</p>
            <p className="text-sm text-[#57534E]">Memuat portal dan ruang kerja sekolah...</p>
          </div>
        </div>
      );
    }

    if (tenantSuspended && activeTenantSchool) {
      return (
        <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E7E2D8] p-8 text-center space-y-4">
            <div className="w-11 h-11 mx-auto rounded-md bg-red-50 text-[#B91C1C] flex items-center justify-center">
              <ShieldOff className="w-5 h-5" />
            </div>
            <h1 className="font-serif text-xl font-semibold text-[#1C1917]">
              Layanan Portal {activeTenantSchool.name} Sedang Ditangguhkan
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Akses sementara untuk{' '}
              <span className="font-mono text-xs text-[#1C1917]">
                {activeTenantSchool.slug}.{BASE_DOMAIN}
              </span>{' '}
              dinonaktifkan oleh pengelola platform Sangkara Edu. Hubungi administrator platform
              untuk mengaktifkan kembali layanan sekolah.
            </p>
            <button
              type="button"
              onClick={returnToGateway}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1C1917] hover:bg-[#292524] text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Gerbang Sangkara Edu</span>
            </button>
          </div>
        </div>
      );
    }

    if (tenantError || !activeTenantSchool) {
      return (
        <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E7E2D8] p-8 text-center space-y-4">
            <h1 className="font-serif text-xl font-semibold text-[#1C1917]">
              Portal Sekolah Tidak Tersedia
            </h1>
            <p className="text-sm text-[#57534E]">
              {tenantError || 'Alamat sekolah yang diminta tidak ditemukan pada direktori Sangkara Edu.'}
            </p>
            <button
              type="button"
              onClick={returnToGateway}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Direktori Sangkara Edu</span>
            </button>
          </div>
        </div>
      );
    }

    const isAuthenticatedForActiveTenant = Boolean(
      tenantSession && tenantSession.schoolId === activeTenantSchool.id
    );

    return (
      <SchoolProvider
        key={`${activeTenantSchool.id}-${activeTenantInitialPortal}-${tenantSession?.mode ?? 'public'}-${tenantSession?.role ?? 'admin'}-${workspaceReloadNonce}`}
        tenantSchool={activeTenantSchool}
        initialWorkspace={activeTenantWorkspace}
        initialPortalMode={
          isAuthenticatedForActiveTenant ? activeTenantInitialPortal : 'public'
        }
        initialRole={tenantSession?.role ?? 'admin'}
        isAuthenticatedTenant={isAuthenticatedForActiveTenant}
        onRequireTenantAuth={() => setLoginModalOpen(true)}
        onWorkspaceChange={persistTenantWorkspace}
        onPublicComment={persistPublicComment}
        onPublicPpdb={persistPublicPpdb}
        onResetWorkspace={resetActiveTenantWorkspace}
      >
        <SchoolTenantShell />
      </SchoolProvider>
    );
  }

  return <SaasGatewayView />;
}

export default function App() {
  return (
    <SaasProvider>
      <SangkaraRouter />
    </SaasProvider>
  );
}
