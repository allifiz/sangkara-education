export type PlanTier = 'Starter' | 'Pro' | 'Enterprise';
export type SchoolStatus = 'Aktif' | 'Trial' | 'Suspended';
export type SchoolLevel = 'SMA' | 'SMK' | 'MA';
export type SchoolAccountRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface SchoolAdminSummary {
  id: number;
  schoolId: number;
  fullName: string;
  email: string;
  role: SchoolAccountRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface SchoolTenantProfile {
  id: number;
  slug: string;
  name: string;
  level: SchoolLevel;
  accreditation: string;
  address: string;
  phone: string;
  email: string;
  principalName: string;
  accentColor: string;
  planTier: PlanTier;
  studentQuota: number;
  status: SchoolStatus;
  studentCount: number;
  teacherCount: number;
  articleCount: number;
  createdAt: string;
  updatedAt: string;
  admins?: SchoolAdminSummary[];
}

export interface PlatformAuditLogItem {
  id: number;
  actorEmail: string;
  action: string;
  targetSchoolName: string;
  detail: string;
  createdAt: string;
}

export interface SuperadminUser {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  hasPassword?: boolean;
}

export interface SuperadminPasswordStatus {
  hasPasswordAccount: boolean;
  envPasswordConfigured: boolean;
  suggestedEmail: string;
}

export interface TenantSession {
  token: string;
  mode: 'school_admin' | 'impersonation';
  role: SchoolAccountRole;
  schoolId: number;
  schoolSlug: string;
  schoolName: string;
  adminName: string;
  adminEmail: string;
  impersonatedBy?: string;
}

export interface IssuedCredentialPayload {
  schoolName: string;
  schoolSlug: string;
  adminName: string;
  adminEmail: string;
  plainPassword: string;
  isReset: boolean;
}

export const BASE_DOMAIN: string =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_BASE_DOMAIN) ||
  'sangkarakarya.my.id';

export const PLAN_TIERS: Array<{
  tier: PlanTier;
  quota: number;
  monthlyPriceIdr: number;
  label: string;
  description: string;
}> = [
  {
    tier: 'Starter',
    quota: 150,
    monthlyPriceIdr: 350000,
    label: 'Starter · 150 Siswa',
    description: 'Cocok untuk sekolah rintisan atau jenjang perkelas kecil.',
  },
  {
    tier: 'Pro',
    quota: 500,
    monthlyPriceIdr: 750000,
    label: 'Pro · 500 Siswa',
    description: 'Standar SMA/SMK unggulan lengkap dengan 20 modul SIMS.',
  },
  {
    tier: 'Enterprise',
    quota: 2000,
    monthlyPriceIdr: 1500000,
    label: 'Enterprise · 2.000 Siswa',
    description: 'Kapasitas penuh untuk sekolah besar dan multi-jurusan.',
  },
];

export const SCHOOL_ACCENT_PRESETS: Array<{ label: string; hex: string }> = [
  { label: 'Navy Akademik', hex: '#1E3A8A' },
  { label: 'Zamrud Institusi', hex: '#14532D' },
  { label: 'Marun Klasik', hex: '#881337' },
  { label: 'Biru Samudra', hex: '#0F4C81' },
  { label: 'Arang Elegan', hex: '#1C1917' },
  { label: 'Perunggu Klasik', hex: '#78350F' },
];
