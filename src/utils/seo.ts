import { BASE_DOMAIN, SchoolTenantProfile } from '../types/saas';

export interface DynamicSeoInput {
  mode: 'gateway' | 'superadmin' | 'tenant';
  school?: SchoolTenantProfile | null;
}

const GLOBAL_TITLE = 'Sangkara Edu – Platform SaaS Manajemen Sekolah Terpadu';
const GLOBAL_DESCRIPTION =
  'Kelola portal publik sekolah, PPDB online, absensi, CBT, e-Rapor P5, SPP, dan penjadwalan otomatis dalam satu platform SaaS bersama Sangkara Edu.';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(payload: Record<string, unknown>) {
  let el = document.getElementById('sangkara-jsonld') as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = 'sangkara-jsonld';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(payload);
}

function truncateSeoText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function applyDynamicSeo({ mode, school }: DynamicSeoInput) {
  const origin = window.location.origin;
  const pathname = window.location.pathname;

  if (mode === 'tenant' && school) {
    const title = truncateSeoText(`${school.name} – Portal Resmi & Sistem Sekolah`, 62);
    const description = truncateSeoText(
      `Portal resmi ${school.name} (${school.accreditation}), ${school.address}. Akses berita kampus, pendaftaran PPDB online, agenda akademik, dan sistem sekolah.`,
      158
    );
    const canonicalUrl = `${origin}${pathname}?school=${encodeURIComponent(school.slug)}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', 'index, follow');
    upsertMeta('name', 'theme-color', school.accentColor || '#1E3A8A');
    upsertCanonical(canonicalUrl);

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:locale', 'id_ID');
    upsertMeta('property', 'og:site_name', school.name);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    upsertJsonLd({
      '@context': 'https://schema.org',
      '@type': 'School',
      name: school.name,
      url: canonicalUrl,
      email: school.email,
      telephone: school.phone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: school.address,
        addressCountry: 'ID',
      },
      description,
      provider: {
        '@type': 'Organization',
        name: 'Sangkara Edu',
        url: `https://${BASE_DOMAIN}/`,
      },
    });
    return;
  }

  if (mode === 'superadmin') {
    const title = 'Superadmin Console – Sangkara Edu';
    const description =
      'Konsol manajemen multi-tenant Sangkara Edu untuk pengelolaan sekolah mitra, paket langganan, kuota siswa, dan kredensial admin.';
    const canonicalUrl = `${origin}${pathname}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('name', 'theme-color', '#1E3A8A');
    upsertCanonical(canonicalUrl);

    upsertMeta('property', 'og:site_name', 'Sangkara Edu');
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);

    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    return;
  }

  // Global Sangkara Edu Gateway
  const canonicalUrl = `${origin}${pathname}`;
  document.title = GLOBAL_TITLE;
  upsertMeta('name', 'description', GLOBAL_DESCRIPTION);
  upsertMeta('name', 'robots', 'index, follow');
  upsertMeta('name', 'theme-color', '#1E3A8A');
  upsertCanonical(canonicalUrl);

  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:locale', 'id_ID');
  upsertMeta('property', 'og:site_name', 'Sangkara Edu');
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:title', GLOBAL_TITLE);
  upsertMeta('property', 'og:description', GLOBAL_DESCRIPTION);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', GLOBAL_TITLE);
  upsertMeta('name', 'twitter:description', GLOBAL_DESCRIPTION);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Sangkara Edu',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    inLanguage: 'id-ID',
    url: canonicalUrl,
    description: GLOBAL_DESCRIPTION,
  });
}
