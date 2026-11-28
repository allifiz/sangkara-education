import type { Request } from 'express';
import { getSchoolSeoBySlug } from '../db/repository.ts';

const GLOBAL_TITLE = 'Sangkara Edu – Platform SaaS Manajemen Sekolah Terpadu';
const GLOBAL_DESCRIPTION =
  'Kelola portal publik sekolah, PPDB online, absensi, CBT, e-Rapor P5, SPP, dan penjadwalan otomatis dalam satu platform SaaS bersama Sangkara Edu.';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function resolveSlugFromRequest(req: Request): string | null {
  const querySlug = typeof req.query.school === 'string' ? req.query.school.trim().toLowerCase() : '';
  if (querySlug && /^[a-z0-9-]+$/.test(querySlug)) {
    return querySlug;
  }

  const baseDomain = (process.env.BASE_DOMAIN || 'sangkarakarya.my.id').toLowerCase();
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '');

  if (rawHost && rawHost !== baseDomain && rawHost.endsWith(`.${baseDomain}`)) {
    const sub = rawHost.slice(0, -(baseDomain.length + 1));
    if (sub && !sub.includes('.') && !['www', 'app', 'admin', 'api'].includes(sub)) {
      return /^[a-z0-9-]+$/.test(sub) ? sub : null;
    }
  }
  return null;
}

function resolveOriginFromRequest(req: Request): string {
  if (process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'sangkarakarya.my.id')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

export async function injectDynamicSeoHtml(templateHtml: string, req: Request): Promise<string> {
  const origin = resolveOriginFromRequest(req);
  const slug = resolveSlugFromRequest(req);
  const school = slug ? await getSchoolSeoBySlug(slug) : null;
  const baseDomain = process.env.BASE_DOMAIN || 'sangkarakarya.my.id';

  let title = GLOBAL_TITLE;
  let description = GLOBAL_DESCRIPTION;
  let siteName = 'Sangkara Edu';
  let themeColor = '#1E3A8A';
  let canonicalUrl = `${origin}/`;
  let jsonLdObj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Sangkara Edu',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    inLanguage: 'id-ID',
    url: canonicalUrl,
    description: GLOBAL_DESCRIPTION,
  };

  if (school) {
    title = truncateText(`${school.name} – Portal Resmi & Sistem Sekolah`, 62);
    description = truncateText(
      `Portal resmi ${school.name} (${school.accreditation}), ${school.address}. Akses berita kampus, pendaftaran PPDB online, agenda akademik, dan sistem sekolah.`,
      158
    );
    siteName = school.name;
    themeColor = /^#[0-9A-Fa-f]{6}$/.test(school.accentColor) ? school.accentColor : '#1E3A8A';
    canonicalUrl = `${origin}/?school=${encodeURIComponent(school.slug)}`;
    jsonLdObj = {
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
        url: `https://${baseDomain}/`,
      },
    };
  }

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeSiteName = escapeHtml(siteName);
  const safeTheme = escapeHtml(themeColor);
  const safeUrl = escapeHtml(canonicalUrl);
  const safeJsonLd = JSON.stringify(jsonLdObj).replace(/</g, '\\u003c');

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="theme-color"[\s\S]*?\/>/i,
      `<meta name="theme-color" content="${safeTheme}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/i,
      `<link rel="canonical" href="${safeUrl}" />`
    )
    .replace(
      /<meta\s+property="og:site_name"[\s\S]*?\/>/i,
      `<meta property="og:site_name" content="${safeSiteName}" />`
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?\/>/i,
      `<meta property="og:url" content="${safeUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<script\s+id="sangkara-jsonld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script id="sangkara-jsonld" type="application/ld+json">${safeJsonLd}</script>`
    );
}
