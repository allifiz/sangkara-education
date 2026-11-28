import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ARTICLES,
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_BOOK_LOANS,
  INITIAL_COUNSELING_RECORDS,
  INITIAL_GRADES,
  INITIAL_LESSON_PLANS,
  INITIAL_LIBRARY_BOOKS,
  INITIAL_MODULES,
  INITIAL_PPDB_APPLICANTS,
  INITIAL_STAFF,
  INITIAL_STUDENTS,
  INITIAL_SUBMISSIONS,
  INITIAL_TEACHERS,
  INITIAL_TUITION_BILLS,
} from '../data/mockSchoolData.ts';
import {
  INITIAL_ACADEMIC_CYCLE,
  INITIAL_ACADEMIC_EVENTS,
  INITIAL_ALUMNI_RECORDS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CBT_ATTEMPTS,
  INITIAL_CBT_EXAMS,
  INITIAL_EXTRACURRICULAR_CLUBS,
  INITIAL_EXTRACURRICULAR_MEMBERS,
  INITIAL_FACILITY_ASSETS,
  INITIAL_OFFICIAL_LETTERS,
  INITIAL_P5_ASSESSMENTS,
  INITIAL_ROOM_RESERVATIONS,
  INITIAL_TEACHING_JOURNALS,
  INITIAL_UKS_VISITS,
} from '../data/simsMockData.ts';
import type { ScheduleConstraints } from '../types/school.ts';
import { generateConflictFreeSchedule } from '../utils/scheduleGenerator.ts';

const DEFAULT_CONSTRAINTS: ScheduleConstraints = {
  prioritizeExactMorning: true,
  avoidConsecutiveSameSubject: true,
  balanceDailyLoad: true,
};

export interface WorkspaceSchoolMeta {
  name: string;
  slug: string;
  principalName: string;
  address: string;
  email: string;
}

function replaceTextDeep<T>(value: T, replacements: Array<[string, string]>): T {
  if (typeof value === 'string') {
    let result: string = value;
    for (const [from, to] of replacements) {
      if (from !== to) {
        result = result.split(from).join(to);
      }
    }
    return result as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => replaceTextDeep(item, replacements)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = replaceTextDeep(v, replacements);
    }
    return out as T;
  }
  return value;
}

export function buildPersonalizedSchoolWorkspace(meta: WorkspaceSchoolMeta) {
  const seedHash = meta.slug.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 20261125);

  const baseState = {
    academicCycle: INITIAL_ACADEMIC_CYCLE,
    articles: INITIAL_ARTICLES,
    students: INITIAL_STUDENTS,
    teachers: INITIAL_TEACHERS,
    staff: INITIAL_STAFF,
    attendance: INITIAL_ATTENDANCE,
    lessonPlans: INITIAL_LESSON_PLANS,
    modules: INITIAL_MODULES,
    assignments: INITIAL_ASSIGNMENTS,
    submissions: INITIAL_SUBMISSIONS,
    grades: INITIAL_GRADES,
    p5Assessments: INITIAL_P5_ASSESSMENTS,
    scheduleConstraints: DEFAULT_CONSTRAINTS,
    schedule: generateConflictFreeSchedule(INITIAL_TEACHERS, DEFAULT_CONSTRAINTS, seedHash),
    ppdbApplicants: INITIAL_PPDB_APPLICANTS,
    tuitionBills: INITIAL_TUITION_BILLS,
    libraryBooks: INITIAL_LIBRARY_BOOKS,
    bookLoans: INITIAL_BOOK_LOANS,
    announcements: INITIAL_ANNOUNCEMENTS,
    counselingRecords: INITIAL_COUNSELING_RECORDS,
    teachingJournals: INITIAL_TEACHING_JOURNALS,
    academicEvents: INITIAL_ACADEMIC_EVENTS,
    auditLogs: INITIAL_AUDIT_LOGS,
    cbtExams: INITIAL_CBT_EXAMS,
    cbtAttempts: INITIAL_CBT_ATTEMPTS,
    extracurricularClubs: INITIAL_EXTRACURRICULAR_CLUBS,
    extracurricularMembers: INITIAL_EXTRACURRICULAR_MEMBERS,
    uksVisits: INITIAL_UKS_VISITS,
    officialLetters: INITIAL_OFFICIAL_LETTERS,
    facilityAssets: INITIAL_FACILITY_ASSETS,
    roomReservations: INITIAL_ROOM_RESERVATIONS,
    alumniRecords: INITIAL_ALUMNI_RECORDS,
  };

  const baseDomain = process.env.BASE_DOMAIN || 'sangkarakarya.my.id';
  const domainReplacement = `${meta.slug}.${baseDomain}`;

  const personalized = replaceTextDeep(baseState, [
    ['SMA Cendekia Nusantara', meta.name],
    ['cendekia.sch.id', domainReplacement],
    ['Dr. Ratna Wulandari, M.Pd.', meta.principalName],
    ['Dr. H. Rahmat Hidayat, M.Pd.', meta.principalName],
  ]);

  // Prepend an onboarding audit entry for newly provisioned tenants
  if (meta.slug !== 'sma-cendekia') {
    personalized.auditLogs = [
      {
        id: `aud-init-${Date.now()}`,
        timestamp: 'Baru saja',
        actorName: 'Platform Sangkara Edu',
        actorRole: 'Sistem Provisioning',
        module: 'Tenant SaaS',
        action: 'Inisialisasi Portal Sekolah',
        detail: `Ruang kerja ${meta.name} (${domainReplacement}) berhasil disiapkan dengan paket sampel siap demo.`,
      },
      ...personalized.auditLogs,
    ];
  }

  return personalized;
}
