import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BASE_DOMAIN, SchoolTenantProfile } from '../types/saas';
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
  ROLE_PERSONAS,
  TODAY_ISO,
} from '../data/mockSchoolData';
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
} from '../data/simsMockData';
import {
  AcademicCycle,
  AcademicEvent,
  AlumniRecord,
  Article,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  BookLoan,
  CbtAttempt,
  CbtExam,
  ClassGroup,
  CounselingRecord,
  DayOfWeek,
  ExtracurricularClub,
  ExtracurricularMember,
  FacilityAsset,
  GradeEntry,
  InternalTab,
  LessonPlan,
  LibraryBook,
  OfficialLetter,
  OfficialLetterType,
  P5Assessment,
  P5Predicate,
  PortalMode,
  PpdbApplicant,
  PpdbStatus,
  RoomReservation,
  ScheduleConstraints,
  SchoolAnnouncement,
  StaffMember,
  Student,
  Teacher,
  TeachingJournal,
  TeachingModule,
  ToastItem,
  TuitionBill,
  UksVisit,
  UserRole,
} from '../types/school';
import {
  generateConflictFreeSchedule,
  PERIODS,
  ScheduleGenerationResult,
  validateAndSwapScheduleSlots,
} from '../utils/scheduleGenerator';

const STORAGE_KEY = 'sma_cendekia_preview_state_v3';

interface PersistedState {
  academicCycle: AcademicCycle;
  articles: Article[];
  students: Student[];
  teachers: Teacher[];
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  lessonPlans: LessonPlan[];
  modules: TeachingModule[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  grades: GradeEntry[];
  p5Assessments: P5Assessment[];
  schedule: ScheduleGenerationResult;
  scheduleConstraints: ScheduleConstraints;
  ppdbApplicants: PpdbApplicant[];
  tuitionBills: TuitionBill[];
  libraryBooks: LibraryBook[];
  bookLoans: BookLoan[];
  announcements: SchoolAnnouncement[];
  counselingRecords: CounselingRecord[];
  // SIMS / SIAKAD Standard Modules
  teachingJournals: TeachingJournal[];
  academicEvents: AcademicEvent[];
  auditLogs: AuditLogEntry[];
  cbtExams: CbtExam[];
  cbtAttempts: CbtAttempt[];
  extracurricularClubs: ExtracurricularClub[];
  extracurricularMembers: ExtracurricularMember[];
  uksVisits: UksVisit[];
  officialLetters: OfficialLetter[];
  facilityAssets: FacilityAsset[];
  roomReservations: RoomReservation[];
  alumniRecords: AlumniRecord[];
}

const DEFAULT_CONSTRAINTS: ScheduleConstraints = {
  prioritizeExactMorning: true,
  avoidConsecutiveSameSubject: true,
  balanceDailyLoad: true,
};

function nowStamp(): string {
  const t = new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `25 Nov 2026 · ${t}`;
}

function buildInitialState(): PersistedState {
  return {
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
    schedule: generateConflictFreeSchedule(INITIAL_TEACHERS, DEFAULT_CONSTRAINTS, 20261125),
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
}

function mergeWithFallback(parsed?: Partial<PersistedState> | null): PersistedState {
  const fallback = buildInitialState();
  if (!parsed || typeof parsed !== 'object') return fallback;
  return {
    academicCycle: parsed.academicCycle ?? fallback.academicCycle,
    articles: parsed.articles ?? fallback.articles,
    students: parsed.students ?? fallback.students,
    teachers: parsed.teachers ?? fallback.teachers,
    staff: parsed.staff ?? fallback.staff,
    attendance: parsed.attendance ?? fallback.attendance,
    lessonPlans: parsed.lessonPlans ?? fallback.lessonPlans,
    modules: parsed.modules ?? fallback.modules,
    assignments: parsed.assignments ?? fallback.assignments,
    submissions: parsed.submissions ?? fallback.submissions,
    grades: parsed.grades ?? fallback.grades,
    p5Assessments: parsed.p5Assessments ?? fallback.p5Assessments,
    scheduleConstraints: parsed.scheduleConstraints ?? fallback.scheduleConstraints,
    schedule: parsed.schedule ?? fallback.schedule,
    ppdbApplicants: parsed.ppdbApplicants ?? fallback.ppdbApplicants,
    tuitionBills: parsed.tuitionBills ?? fallback.tuitionBills,
    libraryBooks: parsed.libraryBooks ?? fallback.libraryBooks,
    bookLoans: parsed.bookLoans ?? fallback.bookLoans,
    announcements: parsed.announcements ?? fallback.announcements,
    counselingRecords: parsed.counselingRecords ?? fallback.counselingRecords,
    teachingJournals: parsed.teachingJournals ?? fallback.teachingJournals,
    academicEvents: parsed.academicEvents ?? fallback.academicEvents,
    auditLogs: parsed.auditLogs ?? fallback.auditLogs,
    cbtExams: parsed.cbtExams ?? fallback.cbtExams,
    cbtAttempts: parsed.cbtAttempts ?? fallback.cbtAttempts,
    extracurricularClubs: parsed.extracurricularClubs ?? fallback.extracurricularClubs,
    extracurricularMembers: parsed.extracurricularMembers ?? fallback.extracurricularMembers,
    uksVisits: parsed.uksVisits ?? fallback.uksVisits,
    officialLetters: parsed.officialLetters ?? fallback.officialLetters,
    facilityAssets: parsed.facilityAssets ?? fallback.facilityAssets,
    roomReservations: parsed.roomReservations ?? fallback.roomReservations,
    alumniRecords: parsed.alumniRecords ?? fallback.alumniRecords,
  };
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return mergeWithFallback(parsed);
  } catch {
    return buildInitialState();
  }
}

export interface SchoolProviderProps {
  children: React.ReactNode;
  tenantSchool?: SchoolTenantProfile | null;
  initialWorkspace?: Record<string, unknown> | null;
  initialPortalMode?: PortalMode;
  initialRole?: UserRole;
  isAuthenticatedTenant?: boolean;
  onRequireTenantAuth?: () => void;
  onWorkspaceChange?: (next: Record<string, unknown>) => void;
  onPublicComment?: (articleId: string, author: string, roleLabel: string, content: string) => void;
  onPublicPpdb?: (
    payload: Omit<PpdbApplicant, 'id' | 'regNumber' | 'submittedAt' | 'status' | 'verifierNote'>
  ) => void;
  onResetWorkspace?: () => Promise<Record<string, unknown> | null>;
}

interface SchoolContextValue extends PersistedState {
  tenantSchool: SchoolTenantProfile | null;
  portalMode: PortalMode;
  setPortalMode: (mode: PortalMode) => void;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  activeTab: InternalTab;
  setActiveTab: (tab: InternalTab) => void;
  toasts: ToastItem[];
  pushToast: (title: string, description?: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  readNotificationIds: string[];
  markNotificationsRead: (ids: string[]) => void;

  // Public & CMS Articles + Comments
  addArticleComment: (articleId: string, author: string, roleLabel: string, content: string) => void;
  toggleCommentLike: (articleId: string, commentId: string) => void;
  addCommentReply: (
    articleId: string,
    commentId: string,
    author: string,
    roleLabel: string,
    content: string
  ) => void;
  createArticle: (article: Omit<Article, 'id' | 'slug' | 'publishedAt' | 'comments'>) => void;
  updateArticle: (id: string, updates: Partial<Omit<Article, 'id' | 'comments'>>) => void;
  deleteArticle: (id: string) => void;
  deleteArticleComment: (articleId: string, commentId: string) => void;

  // Directory Full CRUD + Academic Cycle Promotion & Mutation
  addStudent: (student: Omit<Student, 'id' | 'attendanceRate' | 'gpa'>) => void;
  updateStudent: (id: string, updates: Partial<Omit<Student, 'id'>>) => void;
  deleteStudent: (id: string) => void;
  advanceAcademicSemester: () => void;
  promoteClassesMass: () => void;
  addTeacher: (teacher: Omit<Teacher, 'id'>) => void;
  updateTeacher: (id: string, updates: Partial<Omit<Teacher, 'id'>>) => void;
  deleteTeacher: (id: string) => void;
  addStaff: (staff: Omit<StaffMember, 'id'>) => void;
  updateStaff: (id: string, updates: Partial<Omit<StaffMember, 'id'>>) => void;
  deleteStaff: (id: string) => void;

  // Attendance & Teaching Journals
  updateAttendanceStatus: (
    studentId: string,
    classGroup: ClassGroup,
    date: string,
    status: AttendanceStatus,
    note?: string
  ) => void;
  markClassAllPresent: (classGroup: ClassGroup, date: string) => void;
  submitStudentLeaveRequest: (
    date: string,
    status: 'Izin' | 'Sakit',
    note: string,
    submittedByParent?: boolean
  ) => void;
  addTeachingJournal: (journal: Omit<TeachingJournal, 'id'>) => void;
  deleteTeachingJournal: (id: string) => void;

  // Curriculum Full CRUD
  addLessonPlan: (plan: Omit<LessonPlan, 'id' | 'code' | 'updatedAt'>) => void;
  updateLessonPlan: (id: string, updates: Partial<Omit<LessonPlan, 'id' | 'code'>>) => void;
  deleteLessonPlan: (id: string) => void;
  toggleLessonPlanStatus: (planId: string) => void;
  addTeachingModule: (mod: Omit<TeachingModule, 'id' | 'uploadedAt'>) => void;
  deleteTeachingModule: (id: string) => void;
  toggleModuleCompleted: (moduleId: string) => void;

  // Assignments Full CRUD + Submissions
  addAssignment: (asg: Omit<Assignment, 'id' | 'createdAt'>) => void;
  updateAssignment: (id: string, updates: Partial<Omit<Assignment, 'id'>>) => void;
  deleteAssignment: (id: string) => void;
  submitAssignment: (payload: {
    assignmentId: string;
    fileName: string;
    referenceLink?: string;
    notes: string;
  }) => void;
  gradeSubmission: (submissionId: string, score: number, feedback: string) => void;

  // Grading + P5
  updateGradeEntry: (
    studentId: string,
    classGroup: ClassGroup,
    subject: string,
    field: 'tugas' | 'uts' | 'uas',
    value: number
  ) => void;
  upsertP5Assessment: (payload: {
    studentId: string;
    theme: string;
    projectTitle: string;
    dimension: string;
    predicate: P5Predicate;
    note: string;
  }) => void;

  // Schedule Auto + Manual Swap
  updateScheduleConstraints: (next: ScheduleConstraints) => void;
  regenerateSchedule: (customConstraints?: ScheduleConstraints) => void;
  swapScheduleSlots: (slotAId: string, slotBId: string) => { ok: boolean; reason?: string };

  // PPDB Online Flow
  submitPpdbApplication: (
    payload: Omit<PpdbApplicant, 'id' | 'regNumber' | 'submittedAt' | 'status' | 'verifierNote'>
  ) => PpdbApplicant;
  updatePpdbStatus: (id: string, status: PpdbStatus, verifierNote: string) => void;
  convertPpdbToStudent: (applicantId: string, targetClass: ClassGroup) => void;

  // Finance / SPP
  payTuitionBill: (billId: string, method: NonNullable<TuitionBill['paymentMethod']>) => void;
  addTuitionBill: (payload: {
    studentId: string;
    periodLabel: string;
    amount: number;
    dueDate: string;
  }) => void;

  // Library Circulation
  addLibraryBook: (book: Omit<LibraryBook, 'id' | 'availableCopies'>) => void;
  borrowLibraryBook: (bookId: string) => void;
  returnLibraryBook: (loanId: string) => void;

  // Announcements & Counseling
  addAnnouncement: (ann: Omit<SchoolAnnouncement, 'id' | 'createdAt'>) => void;
  deleteAnnouncement: (id: string) => void;
  addCounselingRecord: (rec: Omit<CounselingRecord, 'id' | 'date'>) => void;
  deleteCounselingRecord: (id: string) => void;

  // Academic Calendar
  addAcademicEvent: (ev: Omit<AcademicEvent, 'id'>) => void;
  deleteAcademicEvent: (id: string) => void;

  // CBT Online Exams
  addCbtExam: (exam: Omit<CbtExam, 'id'>) => void;
  deleteCbtExam: (id: string) => void;
  submitCbtAttempt: (examId: string, selectedIndices: number[]) => CbtAttempt | null;

  // Extracurricular & UKS
  joinExtracurricular: (clubId: string, studentId: string) => void;
  updateExtracurricularMember: (
    memberId: string,
    updates: Partial<Pick<ExtracurricularMember, 'attendanceCount' | 'predicate' | 'note'>>
  ) => void;
  addUksVisit: (visit: Omit<UksVisit, 'id' | 'date' | 'timeLabel'>) => void;
  updateUksStatus: (visitId: string, status: UksVisit['status']) => void;

  // Official Digital Letters (e-Surat)
  requestOfficialLetter: (payload: {
    type: OfficialLetterType;
    studentId: string;
    purpose: string;
  }) => void;
  approveOfficialLetter: (letterId: string) => void;
  rejectOfficialLetter: (letterId: string) => void;

  // Facilities & Conflict-Free Room Reservations
  addFacilityAsset: (asset: Omit<FacilityAsset, 'id'>) => void;
  updateFacilityCondition: (assetId: string, condition: FacilityAsset['condition']) => void;
  createRoomReservation: (payload: {
    roomName: string;
    day: DayOfWeek;
    periodIndex: number;
    purpose: string;
  }) => { ok: boolean; reason?: string };
  deleteRoomReservation: (id: string) => void;

  // Alumni & Tracer Study
  addAlumniRecord: (record: Omit<AlumniRecord, 'id'>) => void;
  deleteAlumniRecord: (id: string) => void;

  // Reset
  resetSimulation: () => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

export function SchoolProvider({
  children,
  tenantSchool = null,
  initialWorkspace = null,
  initialPortalMode = 'public',
  initialRole = 'admin',
  isAuthenticatedTenant = false,
  onRequireTenantAuth,
  onWorkspaceChange,
  onPublicComment,
  onPublicPpdb,
  onResetWorkspace,
}: SchoolProviderProps) {
  const [state, setState] = useState<PersistedState>(() =>
    tenantSchool
      ? mergeWithFallback(initialWorkspace as Partial<PersistedState> | null)
      : loadPersistedState()
  );
  const [portalMode, setPortalModeRaw] = useState<PortalMode>(initialPortalMode);
  const [activeRole, setActiveRole] = useState<UserRole>(initialRole);
  const [activeTab, setActiveTab] = useState<InternalTab>('dashboard');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const hasMountedRef = useRef(false);

  const setPortalMode = (mode: PortalMode) => {
    if (mode === 'internal' && tenantSchool && !isAuthenticatedTenant) {
      onRequireTenantAuth?.();
      return;
    }
    setPortalModeRaw(mode);
  };

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (tenantSchool) {
      if (isAuthenticatedTenant && onWorkspaceChange) {
        onWorkspaceChange(state as unknown as Record<string, unknown>);
      }
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state, tenantSchool, isAuthenticatedTenant, onWorkspaceChange]);

  const makeAuditEntry = (module: string, action: string, detail: string): AuditLogEntry => {
    const persona = ROLE_PERSONAS[activeRole];
    return {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: nowStamp(),
      actorName: persona.name,
      actorRole: persona.shortLabel,
      module,
      action,
      detail,
    };
  };

  const pushToast = (title: string, description?: string, tone: ToastItem['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const markNotificationsRead = (ids: string[]) => {
    setReadNotificationIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  // --- Articles & Comments ---
  const addArticleComment = (
    articleId: string,
    author: string,
    roleLabel: string,
    content: string
  ) => {
    const now = new Date();
    const timestamp = `25 November 2026 · ${now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    setState((prev) => ({
      ...prev,
      articles: prev.articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              comments: [
                {
                  id: `cmt-${Date.now()}`,
                  author: author.trim(),
                  roleLabel,
                  content: content.trim(),
                  createdAt: timestamp,
                  likes: 0,
                  replies: [],
                },
                ...art.comments,
              ],
            }
          : art
      ),
    }));
    if (tenantSchool && !isAuthenticatedTenant && onPublicComment) {
      onPublicComment(articleId, author.trim(), roleLabel, content.trim());
    }
    pushToast('Komentar dipublikasikan', 'Tanggapan Anda langsung tampil pada kolom diskusi artikel.');
  };

  const toggleCommentLike = (articleId: string, commentId: string) => {
    setState((prev) => ({
      ...prev,
      articles: prev.articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              comments: art.comments.map((c) =>
                c.id === commentId
                  ? {
                      ...c,
                      likedByMe: !c.likedByMe,
                      likes: c.likedByMe ? Math.max(0, c.likes - 1) : c.likes + 1,
                    }
                  : c
              ),
            }
          : art
      ),
    }));
  };

  const addCommentReply = (
    articleId: string,
    commentId: string,
    author: string,
    roleLabel: string,
    content: string
  ) => {
    const now = new Date();
    const timestamp = `25 November 2026 · ${now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    setState((prev) => ({
      ...prev,
      articles: prev.articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              comments: art.comments.map((c) =>
                c.id === commentId
                  ? {
                      ...c,
                      replies: [
                        ...c.replies,
                        {
                          id: `rep-${Date.now()}`,
                          author: author.trim(),
                          roleLabel,
                          content: content.trim(),
                          createdAt: timestamp,
                        },
                      ],
                    }
                  : c
              ),
            }
          : art
      ),
    }));
    pushToast('Balasan terkirim', 'Balasan ditambahkan pada utas komentar.');
  };

  const createArticle = (article: Omit<Article, 'id' | 'slug' | 'publishedAt' | 'comments'>) => {
    const slug = article.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 64);
    const created: Article = {
      ...article,
      id: `art-${Date.now()}`,
      slug: slug || `artikel-${Date.now()}`,
      publishedAt: '25 November 2026',
      comments: [],
    };
    setState((prev) => ({
      ...prev,
      articles: [created, ...prev.articles],
      auditLogs: [
        makeAuditEntry('Redaksi CMS', 'Terbitkan Artikel', `Menerbitkan "${created.title}" ke Portal Publik.`),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Artikel diterbitkan ke Portal Publik', `"${created.title}" kini tayang di halaman depan.`);
  };

  const updateArticle = (id: string, updates: Partial<Omit<Article, 'id' | 'comments'>>) => {
    setState((prev) => ({
      ...prev,
      articles: prev.articles.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));
    pushToast('Artikel diperbarui', 'Perubahan langsung tersinkronisasi ke Portal Publik.');
  };

  const deleteArticle = (id: string) => {
    setState((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== id),
    }));
    pushToast('Artikel dihapus', 'Artikel telah ditarik dari Portal Publik.', 'default');
  };

  const deleteArticleComment = (articleId: string, commentId: string) => {
    setState((prev) => ({
      ...prev,
      articles: prev.articles.map((art) =>
        art.id === articleId
          ? { ...art, comments: art.comments.filter((c) => c.id !== commentId) }
          : art
      ),
    }));
    pushToast('Komentar dimoderasi', 'Komentar telah dihapus dari halaman artikel publik.', 'default');
  };

  // --- Directory Full CRUD + Academic Cycle ---
  const addStudent = (student: Omit<Student, 'id' | 'attendanceRate' | 'gpa'>) => {
    if (tenantSchool && state.students.length >= tenantSchool.studentQuota) {
      pushToast(
        'Kuota siswa paket tercapai',
        `Paket ${tenantSchool.planTier} membatasi maksimal ${tenantSchool.studentQuota} siswa. Hubungi Superadmin Sangkara Edu untuk peningkatan paket.`,
        'warning'
      );
      return;
    }
    const newId = `stu-${Date.now()}`;
    const created: Student = {
      ...student,
      id: newId,
      attendanceRate: 100,
      gpa: 88.0,
    };
    setState((prev) => ({
      ...prev,
      students: [created, ...prev.students],
      attendance: [
        ...prev.attendance,
        {
          id: `att-${TODAY_ISO}-${newId}`,
          date: TODAY_ISO,
          studentId: newId,
          classGroup: created.classGroup,
          status: 'Hadir',
          note: '',
          updatedAt: 'Baru ditambahkan',
        },
      ],
      auditLogs: [
        makeAuditEntry('Data Siswa', 'Tambah Siswa', `Mendaftarkan ${created.name} (${created.classGroup}).`),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Data siswa tersimpan', `${created.name} (${created.classGroup}) masuk ke direktori aktif.`);
  };

  const updateStudent = (id: string, updates: Partial<Omit<Student, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    pushToast('Profil siswa diperbarui', 'Perubahan data siswa telah disimpan.');
  };

  const deleteStudent = (id: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
    }));
    pushToast('Data siswa dihapus', 'Data telah dikeluarkan dari direktori aktif.', 'default');
  };

  const advanceAcademicSemester = () => {
    setState((prev) => {
      const next: AcademicCycle =
        prev.academicCycle.semester === 'Ganjil'
          ? { academicYear: prev.academicCycle.academicYear, semester: 'Genap' }
          : {
              academicYear: `${Number(prev.academicCycle.academicYear.split('/')[0]) + 1}/${
                Number(prev.academicCycle.academicYear.split('/')[1]) + 1
              }`,
              semester: 'Ganjil',
            };
      return {
        ...prev,
        academicCycle: next,
        auditLogs: [
          makeAuditEntry(
            'Siklus Akademik',
            'Ganti Semester',
            `Mengubah periode aktif menjadi Semester ${next.semester} ${next.academicYear}.`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    pushToast('Periode semester diperbarui', 'Siklus tahun ajaran & semester aktif telah berganti.');
  };

  const promoteClassesMass = () => {
    setState((prev) => {
      const graduated: AlumniRecord[] = [];
      let promotedCount = 0;

      const nextStudents = prev.students.map((s) => {
        if (s.status !== 'Aktif') return s;
        if (s.classGroup === 'XII MIPA 1') {
          graduated.push({
            id: `alm-prom-${Date.now()}-${s.id}`,
            graduationYear: Number(prev.academicCycle.academicYear.split('/')[1]) || 2027,
            name: s.name,
            majorStream: 'MIPA',
            pathway: 'SNBP',
            institution: 'Universitas Indonesia (UI)',
            studyProgram: 'Sains & Teknologi (Lulusan Promosi)',
            city: 'Depok',
          });
          return { ...s, status: 'Alumni' as const };
        }
        promotedCount++;
        const nextClass: ClassGroup =
          s.classGroup === 'X MIPA 1'
            ? 'XI MIPA 1'
            : s.classGroup === 'XI MIPA 1'
            ? 'XII MIPA 1'
            : 'XII MIPA 1';
        return { ...s, classGroup: nextClass };
      });

      const nextYearStart = (Number(prev.academicCycle.academicYear.split('/')[0]) || 2026) + 1;
      const nextCycle: AcademicCycle = {
        academicYear: `${nextYearStart}/${nextYearStart + 1}`,
        semester: 'Ganjil',
      };

      return {
        ...prev,
        academicCycle: nextCycle,
        students: nextStudents,
        alumniRecords: [...graduated, ...prev.alumniRecords],
        auditLogs: [
          makeAuditEntry(
            'Siklus Akademik',
            'Kenaikan Kelas Massal',
            `${promotedCount} siswa naik tingkat dan ${graduated.length} siswa kelas XII resmi masuk Direktori Alumni (${nextCycle.academicYear}).`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    pushToast(
      'Kenaikan kelas massal berhasil',
      'Siswa kelas X–XI naik tingkat dan siswa kelas XII otomatis tercatat pada Direktori Alumni.'
    );
  };

  const addTeacher = (teacher: Omit<Teacher, 'id'>) => {
    const created: Teacher = { ...teacher, id: `tch-${Date.now()}` };
    setState((prev) => ({ ...prev, teachers: [created, ...prev.teachers] }));
    pushToast('Data guru tersimpan', `${created.name} (${created.subject}) berhasil ditambahkan.`);
  };

  const updateTeacher = (id: string, updates: Partial<Omit<Teacher, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
    pushToast('Data guru diperbarui', 'Perubahan data tenaga pendidik telah disimpan.');
  };

  const deleteTeacher = (id: string) => {
    setState((prev) => ({ ...prev, teachers: prev.teachers.filter((t) => t.id !== id) }));
    pushToast('Data guru dihapus', 'Data pengajar dihapus dari direktori.', 'default');
  };

  const addStaff = (member: Omit<StaffMember, 'id'>) => {
    const created: StaffMember = { ...member, id: `stf-${Date.now()}` };
    setState((prev) => ({ ...prev, staff: [created, ...prev.staff] }));
    pushToast('Data staf tersimpan', `${created.name} (${created.division}) berhasil ditambahkan.`);
  };

  const updateStaff = (id: string, updates: Partial<Omit<StaffMember, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => (st.id === id ? { ...st, ...updates } : st)),
    }));
    pushToast('Data staf diperbarui', 'Perubahan data staf kependidikan telah disimpan.');
  };

  const deleteStaff = (id: string) => {
    setState((prev) => ({ ...prev, staff: prev.staff.filter((st) => st.id !== id) }));
    pushToast('Data staf dihapus', 'Data staf dihapus dari direktori.', 'default');
  };

  // --- Attendance & Teaching Journals ---
  const updateAttendanceStatus = (
    studentId: string,
    classGroup: ClassGroup,
    date: string,
    status: AttendanceStatus,
    note?: string
  ) => {
    const nowLabel = `${new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })} WIB`;
    setState((prev) => {
      const idx = prev.attendance.findIndex((r) => r.studentId === studentId && r.date === date);
      if (idx >= 0) {
        const updated = [...prev.attendance];
        updated[idx] = {
          ...updated[idx],
          status,
          note: note !== undefined ? note : updated[idx].note,
          updatedAt: nowLabel,
        };
        return { ...prev, attendance: updated };
      }
      return {
        ...prev,
        attendance: [
          ...prev.attendance,
          {
            id: `att-${date}-${studentId}`,
            date,
            studentId,
            classGroup,
            status,
            note: note ?? '',
            updatedAt: nowLabel,
          },
        ],
      };
    });
  };

  const markClassAllPresent = (classGroup: ClassGroup, date: string) => {
    const nowLabel = `${new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })} WIB`;
    setState((prev) => {
      const classStudents = prev.students.filter((s) => s.classGroup === classGroup);
      const otherRecords = prev.attendance.filter(
        (r) => !(r.classGroup === classGroup && r.date === date)
      );
      const nextRecords: AttendanceRecord[] = classStudents.map((s) => ({
        id: `att-${date}-${s.id}`,
        date,
        studentId: s.id,
        classGroup,
        status: 'Hadir',
        note: '',
        updatedAt: nowLabel,
      }));
      return { ...prev, attendance: [...otherRecords, ...nextRecords] };
    });
    pushToast('Absensi diperbarui', `Seluruh siswa ${classGroup} ditandai Hadir.`);
  };

  const submitStudentLeaveRequest = (
    date: string,
    status: 'Izin' | 'Sakit',
    note: string,
    submittedByParent = false
  ) => {
    const studentId = ROLE_PERSONAS.student.id;
    const formattedNote = submittedByParent ? `[Surat Wali Murid] ${note}` : note;
    updateAttendanceStatus(studentId, 'XI MIPA 1', date, status, formattedNote);
    pushToast(
      `Pengajuan ${status} tercatat`,
      `Status absensi ${ROLE_PERSONAS.student.name} pada ${date} diperbarui menjadi ${status}.`
    );
  };

  const addTeachingJournal = (journal: Omit<TeachingJournal, 'id'>) => {
    const created: TeachingJournal = { ...journal, id: `jrn-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      teachingJournals: [created, ...prev.teachingJournals],
      auditLogs: [
        makeAuditEntry(
          'Jurnal Mengajar',
          'Catat Jurnal Kelas',
          `${created.teacherName} mengisi jurnal ${created.subject} (${created.classGroup}) — ${created.teacherStatus}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Jurnal mengajar tersimpan', `${created.subject} (${created.classGroup}) tercatat pada rekap harian.`);
  };

  const deleteTeachingJournal = (id: string) => {
    setState((prev) => ({
      ...prev,
      teachingJournals: prev.teachingJournals.filter((j) => j.id !== id),
    }));
    pushToast('Jurnal dihapus', 'Entri jurnal kelas telah dihapus.', 'default');
  };

  // --- Curriculum Full CRUD ---
  const addLessonPlan = (plan: Omit<LessonPlan, 'id' | 'code' | 'updatedAt'>) => {
    const prefix = plan.subject.slice(0, 3).toUpperCase();
    const lvl = plan.gradeLevel.replace('Kelas ', '');
    const code = `RPP-${prefix}-${lvl}-0${state.lessonPlans.length + 1}`;
    const created: LessonPlan = {
      ...plan,
      id: `rpp-${Date.now()}`,
      code,
      updatedAt: '25 Nov 2026',
    };
    setState((prev) => ({ ...prev, lessonPlans: [created, ...prev.lessonPlans] }));
    pushToast('RPP berhasil dibuat', `${code} — ${created.title} tersimpan di katalog kurikulum.`);
  };

  const updateLessonPlan = (id: string, updates: Partial<Omit<LessonPlan, 'id' | 'code'>>) => {
    setState((prev) => ({
      ...prev,
      lessonPlans: prev.lessonPlans.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: '25 Nov 2026' } : p
      ),
    }));
    pushToast('RPP diperbarui', 'Perubahan dokumen RPP telah disimpan.');
  };

  const deleteLessonPlan = (id: string) => {
    setState((prev) => ({ ...prev, lessonPlans: prev.lessonPlans.filter((p) => p.id !== id) }));
    pushToast('RPP dihapus', 'Dokumen RPP telah dihapus dari katalog.', 'default');
  };

  const toggleLessonPlanStatus = (planId: string) => {
    setState((prev) => ({
      ...prev,
      lessonPlans: prev.lessonPlans.map((p) =>
        p.id === planId
          ? { ...p, status: p.status === 'Terbit' ? 'Draft' : 'Terbit', updatedAt: '25 Nov 2026' }
          : p
      ),
    }));
    pushToast('Status RPP diperbarui', 'Perubahan publikasi RPP langsung berlaku.');
  };

  const addTeachingModule = (mod: Omit<TeachingModule, 'id' | 'uploadedAt'>) => {
    const created: TeachingModule = {
      ...mod,
      id: `mod-${Date.now()}`,
      uploadedAt: '25 Nov 2026',
      completedByStudent: false,
    };
    setState((prev) => ({ ...prev, modules: [created, ...prev.modules] }));
    pushToast('Modul ajar diunggah', `${created.title} kini tersedia bagi siswa.`);
  };

  const deleteTeachingModule = (id: string) => {
    setState((prev) => ({ ...prev, modules: prev.modules.filter((m) => m.id !== id) }));
    pushToast('Modul ajar dihapus', 'Modul telah dihapus dari pustaka ajar.', 'default');
  };

  const toggleModuleCompleted = (moduleId: string) => {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m) =>
        m.id === moduleId ? { ...m, completedByStudent: !m.completedByStudent } : m
      ),
    }));
  };

  // --- Assignments Full CRUD ---
  const addAssignment = (asg: Omit<Assignment, 'id' | 'createdAt'>) => {
    const created: Assignment = { ...asg, id: `asg-${Date.now()}`, createdAt: '25 Nov 2026' };
    setState((prev) => ({ ...prev, assignments: [created, ...prev.assignments] }));
    pushToast('Tugas dipublikasikan', `${created.title} telah dikirim ke kelas ${created.classGroup}.`);
  };

  const updateAssignment = (id: string, updates: Partial<Omit<Assignment, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));
    pushToast('Tugas diperbarui', 'Instruksi dan rincian tugas berhasil diperbarui.');
  };

  const deleteAssignment = (id: string) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
      submissions: prev.submissions.filter((s) => s.assignmentId !== id),
    }));
    pushToast('Tugas dihapus', 'Tugas telah dihapus dari daftar aktif.', 'default');
  };

  const submitAssignment = (payload: {
    assignmentId: string;
    fileName: string;
    referenceLink?: string;
    notes: string;
  }) => {
    const student = ROLE_PERSONAS.student;
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newSub: AssignmentSubmission = {
      id: `sub-${Date.now()}`,
      assignmentId: payload.assignmentId,
      studentId: student.id,
      studentName: student.name,
      classGroup: 'XI MIPA 1',
      submittedAt: `25 Nov 2026 · ${nowTime}`,
      fileName: payload.fileName,
      referenceLink: payload.referenceLink,
      notes: payload.notes,
      status: 'Terkumpul',
    };

    setState((prev) => {
      const filtered = prev.submissions.filter(
        (s) => !(s.assignmentId === payload.assignmentId && s.studentId === student.id)
      );
      return { ...prev, submissions: [newSub, ...filtered] };
    });
    pushToast('Tugas berhasil dikumpulkan', `Berkas "${payload.fileName}" masuk ke antrean penilaian guru.`);
  };

  const gradeSubmission = (submissionId: string, score: number, feedback: string) => {
    const clamped = Math.max(0, Math.min(100, Math.round(score)));
    setState((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === submissionId
          ? { ...s, score: clamped, feedback: feedback.trim(), status: 'Dinilai' }
          : s
      ),
    }));
    pushToast('Nilai tugas disimpan', `Nilai ${clamped} dan catatan umpan balik kini terlihat oleh siswa & orang tua.`);
  };

  // --- Grading & P5 ---
  const updateGradeEntry = (
    studentId: string,
    classGroup: ClassGroup,
    subject: string,
    field: 'tugas' | 'uts' | 'uas',
    value: number
  ) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    setState((prev) => {
      const idx = prev.grades.findIndex(
        (g) => g.studentId === studentId && g.subject === subject
      );
      let nextGrades: GradeEntry[];
      if (idx >= 0) {
        nextGrades = [...prev.grades];
        nextGrades[idx] = { ...nextGrades[idx], [field]: clamped };
      } else {
        nextGrades = [
          ...prev.grades,
          {
            id: `grd-${Date.now()}`,
            studentId,
            classGroup,
            subject,
            tugas: field === 'tugas' ? clamped : 85,
            uts: field === 'uts' ? clamped : 85,
            uas: field === 'uas' ? clamped : 85,
          },
        ];
      }

      const stuGrades = nextGrades.filter((g) => g.studentId === studentId);
      const avg =
        stuGrades.length > 0
          ? stuGrades.reduce(
              (acc, g) => acc + (g.tugas * 0.3 + g.uts * 0.3 + g.uas * 0.4),
              0
            ) / stuGrades.length
          : 88;

      const nextStudents = prev.students.map((s) =>
        s.id === studentId ? { ...s, gpa: Number(avg.toFixed(1)) } : s
      );

      return { ...prev, grades: nextGrades, students: nextStudents };
    });
  };

  const upsertP5Assessment = (payload: {
    studentId: string;
    theme: string;
    projectTitle: string;
    dimension: string;
    predicate: P5Predicate;
    note: string;
  }) => {
    setState((prev) => {
      const existingIdx = prev.p5Assessments.findIndex(
        (p) => p.studentId === payload.studentId && p.theme === payload.theme
      );
      let nextP5: P5Assessment[];
      if (existingIdx >= 0) {
        nextP5 = [...prev.p5Assessments];
        nextP5[existingIdx] = { ...nextP5[existingIdx], ...payload };
      } else {
        nextP5 = [{ id: `p5-${Date.now()}`, ...payload }, ...prev.p5Assessments];
      }
      const stuName = prev.students.find((s) => s.id === payload.studentId)?.name ?? 'Siswa';
      return {
        ...prev,
        p5Assessments: nextP5,
        auditLogs: [
          makeAuditEntry(
            'e-Rapor P5',
            'Simpan Capaian P5',
            `Menetapkan predikat ${payload.predicate} (${payload.theme}) untuk ${stuName}.`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    pushToast('Penilaian P5 tersimpan', 'Capaian Projek P5 langsung tampil pada pratinjau e-Rapor.');
  };

  // --- Schedule Auto + Manual Swap ---
  const updateScheduleConstraints = (next: ScheduleConstraints) => {
    setState((prev) => ({ ...prev, scheduleConstraints: next }));
  };

  const regenerateSchedule = (customConstraints?: ScheduleConstraints) => {
    const constraintsToUse = customConstraints ?? state.scheduleConstraints;
    const result = generateConflictFreeSchedule(state.teachers, constraintsToUse, Date.now());
    setState((prev) => ({
      ...prev,
      scheduleConstraints: constraintsToUse,
      schedule: result,
      auditLogs: [
        makeAuditEntry(
          'Penjadwalan',
          'Susun Jadwal Otomatis',
          `${result.slots.length} slot pelajaran disusun dengan 0 bentrok guru dan 0 bentrok ruang.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast(
      'Jadwal otomatis diperbarui',
      `${result.slots.length} slot pelajaran tersusun dengan 0 bentrok guru dan 0 bentrok laboratorium.`
    );
  };

  const swapScheduleSlots = (slotAId: string, slotBId: string) => {
    const validation = validateAndSwapScheduleSlots(state.schedule.slots, slotAId, slotBId);
    if (!validation.ok || !validation.result) {
      pushToast('Penukaran ditolak (Bentrok Terdeteksi)', validation.reason, 'warning');
      return { ok: false, reason: validation.reason };
    }
    setState((prev) => ({
      ...prev,
      schedule: validation.result!,
      auditLogs: [
        makeAuditEntry('Penjadwalan', 'Tukar Slot Manual', `Menukar slot ${slotAId} dengan ${slotBId} tanpa konflik.`),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Slot jadwal berhasil ditukar', 'Validasi selesai: 0 bentrok guru & 0 bentrok ruang.');
    return { ok: true };
  };

  // --- PPDB Online Flow ---
  const submitPpdbApplication = (
    payload: Omit<PpdbApplicant, 'id' | 'regNumber' | 'submittedAt' | 'status' | 'verifierNote'>
  ): PpdbApplicant => {
    const seq = String(state.ppdbApplicants.length + 1).padStart(3, '0');
    const created: PpdbApplicant = {
      ...payload,
      id: `ppdb-${Date.now()}`,
      regNumber: `PPDB-2027-${seq}`,
      submittedAt: '25 Nov 2026',
      status: 'Menunggu Verifikasi',
      verifierNote: 'Berkas pendaftaran online diterima, menunggu tinjauan panitia PPDB.',
    };
    setState((prev) => ({
      ...prev,
      ppdbApplicants: [created, ...prev.ppdbApplicants],
      auditLogs: [
        makeAuditEntry('PPDB Online', 'Pendaftaran Baru', `${created.fullName} mendaftar jalur ${created.track} (${created.regNumber}).`),
        ...prev.auditLogs,
      ],
    }));
    if (tenantSchool && !isAuthenticatedTenant && onPublicPpdb) {
      onPublicPpdb(payload);
    }
    pushToast(
      'Pendaftaran PPDB terkirim',
      `Nomor registrasi ${created.regNumber} langsung masuk ke antrean verifikasi Admin.`
    );
    return created;
  };

  const updatePpdbStatus = (id: string, status: PpdbStatus, verifierNote: string) => {
    const target = state.ppdbApplicants.find((a) => a.id === id);
    setState((prev) => ({
      ...prev,
      ppdbApplicants: prev.ppdbApplicants.map((app) =>
        app.id === id ? { ...app, status, verifierNote } : app
      ),
      auditLogs: [
        makeAuditEntry(
          'PPDB Online',
          'Verifikasi Status',
          `Status ${target?.fullName ?? id} diubah menjadi ${status}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Status PPDB diperbarui', `Keputusan verifikasi (${status}) langsung terlihat pada fitur Cek Status publik.`);
  };

  const convertPpdbToStudent = (applicantId: string, targetClass: ClassGroup) => {
    const applicant = state.ppdbApplicants.find((a) => a.id === applicantId);
    if (!applicant || applicant.convertedToStudent) return;
    if (tenantSchool && state.students.length >= tenantSchool.studentQuota) {
      pushToast(
        'Kuota siswa paket tercapai',
        `Paket ${tenantSchool.planTier} membatasi maksimal ${tenantSchool.studentQuota} siswa. Tingkatkan paket melalui Superadmin.`,
        'warning'
      );
      return;
    }

    const newStudentId = `stu-${Date.now()}`;
    const emailDomain = tenantSchool ? `${tenantSchool.slug}.${BASE_DOMAIN}` : 'cendekia.sch.id';
    const newStudent: Student = {
      id: newStudentId,
      nisn: applicant.nisn,
      name: applicant.fullName,
      classGroup: targetClass,
      gender: applicant.gender,
      parentName: applicant.parentName,
      parentPhone: applicant.parentPhone,
      email: `${applicant.fullName.toLowerCase().replace(/[^a-z]+/g, '.')}@${emailDomain}`,
      status: 'Aktif',
      attendanceRate: 100,
      gpa: applicant.averageScore,
    };

    setState((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      attendance: [
        ...prev.attendance,
        {
          id: `att-${TODAY_ISO}-${newStudentId}`,
          date: TODAY_ISO,
          studentId: newStudentId,
          classGroup: targetClass,
          status: 'Hadir',
          note: 'Siswa baru dari seleksi PPDB',
          updatedAt: 'Baru dikonversi',
        },
      ],
      ppdbApplicants: prev.ppdbApplicants.map((a) =>
        a.id === applicantId
          ? {
              ...a,
              status: 'Diterima',
              convertedToStudent: true,
              verifierNote: `Resmi masuk Direktori Siswa Aktif (${targetClass}).`,
            }
          : a
      ),
      auditLogs: [
        makeAuditEntry(
          'PPDB Online',
          'Konversi Siswa Aktif',
          `${applicant.fullName} (${applicant.regNumber}) dikonversi menjadi siswa aktif kelas ${targetClass}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast(
      'Berhasil dikonversi ke Siswa Aktif',
      `${applicant.fullName} kini terdaftar di kelas ${targetClass}.`
    );
  };

  // --- Finance / SPP ---
  const payTuitionBill = (
    billId: string,
    method: NonNullable<TuitionBill['paymentMethod']>
  ) => {
    const bill = state.tuitionBills.find((b) => b.id === billId);
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setState((prev) => ({
      ...prev,
      tuitionBills: prev.tuitionBills.map((b) =>
        b.id === billId
          ? { ...b, status: 'Lunas', paidAt: `25 Nov 2026 · ${nowTime}`, paymentMethod: method }
          : b
      ),
      auditLogs: [
        makeAuditEntry(
          'Keuangan SPP',
          'Pembayaran Lunas',
          `${bill?.receiptNumber ?? billId} (${bill?.studentName ?? ''}) lunas melalui ${method}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast(
      'Pembayaran SPP terkonfirmasi',
      `Status berubah menjadi Lunas (${method}). Kuitansi digital siap dicetak.`
    );
  };

  const addTuitionBill = (payload: {
    studentId: string;
    periodLabel: string;
    amount: number;
    dueDate: string;
  }) => {
    const stu = state.students.find((s) => s.id === payload.studentId);
    if (!stu) return;
    const seq = String(state.tuitionBills.length + 1).padStart(3, '0');
    const created: TuitionBill = {
      id: `spp-${Date.now()}`,
      receiptNumber: `KWT-2026-12-${seq}`,
      studentId: stu.id,
      studentName: stu.name,
      classGroup: stu.classGroup,
      periodLabel: payload.periodLabel,
      amount: payload.amount,
      dueDate: payload.dueDate,
      status: 'Belum Lunas',
    };
    setState((prev) => ({
      ...prev,
      tuitionBills: [created, ...prev.tuitionBills],
    }));
    pushToast('Tagihan SPP diterbitkan', `Tagihan ${created.periodLabel} untuk ${stu.name} telah dibuat.`);
  };

  // --- Library Circulation ---
  const addLibraryBook = (book: Omit<LibraryBook, 'id' | 'availableCopies'>) => {
    const created: LibraryBook = {
      ...book,
      id: `bk-${Date.now()}`,
      availableCopies: book.totalCopies,
    };
    setState((prev) => ({ ...prev, libraryBooks: [created, ...prev.libraryBooks] }));
    pushToast('Koleksi buku ditambahkan', `"${created.title}" kini tersedia di katalog perpustakaan.`);
  };

  const borrowLibraryBook = (bookId: string) => {
    const book = state.libraryBooks.find((b) => b.id === bookId);
    if (!book || book.availableCopies <= 0) return;

    const persona = ROLE_PERSONAS[activeRole];
    const loan: BookLoan = {
      id: `ln-${Date.now()}`,
      bookId: book.id,
      bookTitle: book.title,
      borrowerName: persona.name,
      borrowerRole: persona.title,
      borrowedAt: '25 Nov 2026',
      dueDate: '02 Des 2026',
      status: 'Dipinjam',
    };

    setState((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === bookId ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
      ),
      bookLoans: [loan, ...prev.bookLoans],
    }));
    pushToast('Peminjaman buku tercatat', `"${book.title}" jatuh tempo 02 Des 2026.`);
  };

  const returnLibraryBook = (loanId: string) => {
    const loan = state.bookLoans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'Dikembalikan') return;

    setState((prev) => ({
      ...prev,
      bookLoans: prev.bookLoans.map((l) =>
        l.id === loanId ? { ...l, status: 'Dikembalikan', returnedAt: '25 Nov 2026' } : l
      ),
      libraryBooks: prev.libraryBooks.map((b) =>
        b.id === loan.bookId
          ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) }
          : b
      ),
    }));
    pushToast('Pengembalian dicatat', `Stok "${loan.bookTitle}" kembali bertambah.`);
  };

  // --- Announcements & Counseling ---
  const addAnnouncement = (ann: Omit<SchoolAnnouncement, 'id' | 'createdAt'>) => {
    const created: SchoolAnnouncement = { ...ann, id: `ann-${Date.now()}`, createdAt: '25 Nov 2026' };
    setState((prev) => ({ ...prev, announcements: [created, ...prev.announcements] }));
    pushToast('Pengumuman diterbitkan', `Ditujukan untuk ${created.audience}.`);
  };

  const deleteAnnouncement = (id: string) => {
    setState((prev) => ({ ...prev, announcements: prev.announcements.filter((a) => a.id !== id) }));
    pushToast('Pengumuman dihapus', 'Pengumuman dihapus dari papan informasi.', 'default');
  };

  const addCounselingRecord = (rec: Omit<CounselingRecord, 'id' | 'date'>) => {
    const created: CounselingRecord = { ...rec, id: `bkc-${Date.now()}`, date: '25 Nov 2026' };
    setState((prev) => ({ ...prev, counselingRecords: [created, ...prev.counselingRecords] }));
    pushToast('Catatan BK/Prestasi tersimpan', `Tercatat pada rekam jejak ${created.studentName}.`);
  };

  const deleteCounselingRecord = (id: string) => {
    setState((prev) => ({
      ...prev,
      counselingRecords: prev.counselingRecords.filter((r) => r.id !== id),
    }));
    pushToast('Catatan dihapus', 'Rekaman BK/Prestasi dihapus.', 'default');
  };

  // --- Academic Calendar ---
  const addAcademicEvent = (ev: Omit<AcademicEvent, 'id'>) => {
    const created: AcademicEvent = { ...ev, id: `ev-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      academicEvents: [...prev.academicEvents, created].sort((a, b) =>
        a.dateIso.localeCompare(b.dateIso)
      ),
      auditLogs: [
        makeAuditEntry('Kalender Akademik', 'Tambah Agenda', `Menambahkan agenda "${created.title}" (${created.dateLabel}).`),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Agenda kalender ditambahkan', `"${created.title}" tampil di kalender seluruh peran.`);
  };

  const deleteAcademicEvent = (id: string) => {
    setState((prev) => ({
      ...prev,
      academicEvents: prev.academicEvents.filter((e) => e.id !== id),
    }));
    pushToast('Agenda dihapus', 'Agenda kalender akademik dihapus.', 'default');
  };

  // --- CBT Online Exams ---
  const addCbtExam = (exam: Omit<CbtExam, 'id'>) => {
    const created: CbtExam = { ...exam, id: `cbt-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      cbtExams: [created, ...prev.cbtExams],
      auditLogs: [
        makeAuditEntry(
          'Ujian CBT',
          'Buat Paket Ujian',
          `Menerbitkan paket CBT "${created.title}" (${created.questions.length} soal) untuk ${created.classGroup}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Ujian CBT dipublikasikan', `"${created.title}" kini dapat dikerjakan oleh siswa ${created.classGroup}.`);
  };

  const deleteCbtExam = (id: string) => {
    setState((prev) => ({
      ...prev,
      cbtExams: prev.cbtExams.filter((e) => e.id !== id),
      cbtAttempts: prev.cbtAttempts.filter((a) => a.examId !== id),
    }));
    pushToast('Paket CBT dihapus', 'Ujian telah dihapus dari bank soal aktif.', 'default');
  };

  const submitCbtAttempt = (examId: string, selectedIndices: number[]): CbtAttempt | null => {
    const exam = state.cbtExams.find((e) => e.id === examId);
    if (!exam) return null;

    let correctCount = 0;
    exam.questions.forEach((q, idx) => {
      if (selectedIndices[idx] === q.correctIndex) correctCount++;
    });
    const score =
      exam.questions.length > 0 ? Math.round((correctCount / exam.questions.length) * 100) : 0;

    const student = ROLE_PERSONAS.student;
    const attempt: CbtAttempt = {
      id: `att-cbt-${Date.now()}`,
      examId: exam.id,
      studentId: student.id,
      studentName: student.name,
      classGroup: exam.classGroup,
      score,
      correctCount,
      totalQuestions: exam.questions.length,
      submittedAt: nowStamp(),
    };

    // Automatically push CBT score directly into Buku Nilai (grades)
    updateGradeEntry(
      student.id,
      exam.classGroup,
      exam.subject,
      exam.targetGradeComponent,
      score
    );

    setState((prev) => ({
      ...prev,
      cbtAttempts: [
        attempt,
        ...prev.cbtAttempts.filter((a) => !(a.examId === exam.id && a.studentId === student.id)),
      ],
      auditLogs: [
        makeAuditEntry(
          'Ujian CBT',
          'Koreksi Otomatis',
          `${student.name} menyelesaikan "${exam.title}" dengan skor ${score} (otomatis disinkronkan ke komponen ${exam.targetGradeComponent.toUpperCase()} Buku Nilai).`
        ),
        ...prev.auditLogs,
      ],
    }));

    pushToast(
      `Ujian selesai · Skor ${score}`,
      `Nilai otomatis masuk ke Buku Nilai ${exam.subject} (${exam.targetGradeComponent.toUpperCase()}).`
    );
    return attempt;
  };

  // --- Extracurricular & UKS ---
  const joinExtracurricular = (clubId: string, studentId: string) => {
    const club = state.extracurricularClubs.find((c) => c.id === clubId);
    const stu = state.students.find((s) => s.id === studentId);
    if (!club || !stu) return;

    const already = state.extracurricularMembers.some(
      (m) => m.clubId === clubId && m.studentId === studentId
    );
    if (already) {
      pushToast('Sudah terdaftar', `${stu.name} sudah tergabung di ${club.name}.`, 'default');
      return;
    }

    const member: ExtracurricularMember = {
      id: `em-${Date.now()}`,
      clubId,
      studentId: stu.id,
      studentName: stu.name,
      classGroup: stu.classGroup,
      attendanceCount: 1,
      predicate: 'Baik',
      note: 'Baru mendaftar semester ini dan aktif mengikuti pertemuan perdana.',
    };

    setState((prev) => ({
      ...prev,
      extracurricularMembers: [member, ...prev.extracurricularMembers],
    }));
    pushToast('Pendaftaran ekskul berhasil', `${stu.name} bergabung pada ${club.name}.`);
  };

  const updateExtracurricularMember = (
    memberId: string,
    updates: Partial<Pick<ExtracurricularMember, 'attendanceCount' | 'predicate' | 'note'>>
  ) => {
    setState((prev) => ({
      ...prev,
      extracurricularMembers: prev.extracurricularMembers.map((m) =>
        m.id === memberId ? { ...m, ...updates } : m
      ),
    }));
    pushToast('Predikat ekskul diperbarui', 'Perubahan langsung tersinkronisasi ke e-Rapor Resmi.');
  };

  const addUksVisit = (visit: Omit<UksVisit, 'id' | 'date' | 'timeLabel'>) => {
    const timeLabel = `${new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })} WIB`;
    const created: UksVisit = {
      ...visit,
      id: `uks-${Date.now()}`,
      date: '25 Nov 2026',
      timeLabel,
    };
    setState((prev) => ({
      ...prev,
      uksVisits: [created, ...prev.uksVisits],
      auditLogs: [
        makeAuditEntry(
          'Catatan UKS',
          'Kunjungan Kesehatan',
          `${created.studentName} (${created.classGroup}) ditangani di UKS — ${created.status}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast(
      'Catatan UKS tersimpan',
      `Notifikasi kesehatan ${created.studentName} langsung tampil bagi Wali Kelas & Orang Tua.`
    );
  };

  const updateUksStatus = (visitId: string, status: UksVisit['status']) => {
    setState((prev) => ({
      ...prev,
      uksVisits: prev.uksVisits.map((v) => (v.id === visitId ? { ...v, status } : v)),
    }));
    pushToast('Status UKS diperbarui', `Kondisi siswa diperbarui menjadi "${status}".`);
  };

  // --- Official Digital Letters (e-Surat) ---
  const requestOfficialLetter = (payload: {
    type: OfficialLetterType;
    studentId: string;
    purpose: string;
  }) => {
    const stu = state.students.find((s) => s.id === payload.studentId);
    if (!stu) return;
    const persona = ROLE_PERSONAS[activeRole];
    const autoApprove = activeRole === 'admin';
    const seq = 120 + state.officialLetters.length;

    const created: OfficialLetter = {
      id: `ltr-${Date.now()}`,
      letterNumber: autoApprove ? `421.3/${seq}/SMACN-TU/XI/2026` : 'MENUNGGU-NOMOR',
      type: payload.type,
      studentId: stu.id,
      studentName: stu.name,
      classGroup: stu.classGroup,
      purpose: payload.purpose.trim(),
      requestedBy: `${persona.name} (${persona.shortLabel})`,
      requestedAt: '25 Nov 2026',
      status: autoApprove ? 'Terbit' : 'Menunggu Persetujuan',
      signedBy: 'Dr. Ratna Wulandari, M.Pd.',
      issuedAt: autoApprove ? '25 Nov 2026' : undefined,
    };

    setState((prev) => ({
      ...prev,
      officialLetters: [created, ...prev.officialLetters],
      auditLogs: [
        makeAuditEntry(
          'e-Surat TU',
          autoApprove ? 'Terbitkan Surat' : 'Ajukan Surat',
          `${created.type} untuk ${stu.name} (${created.status}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast(
      autoApprove ? 'Surat resmi diterbitkan' : 'Pengajuan e-Surat terkirim',
      autoApprove
        ? `Nomor ${created.letterNumber} siap dicetak.`
        : 'Permohonan masuk ke antrean verifikasi Tata Usaha (Admin).'
    );
  };

  const approveOfficialLetter = (letterId: string) => {
    const seq = 120 + state.officialLetters.filter((l) => l.status === 'Terbit').length + 1;
    const num = `421.3/${seq}/SMACN-TU/XI/2026`;
    const target = state.officialLetters.find((l) => l.id === letterId);

    setState((prev) => ({
      ...prev,
      officialLetters: prev.officialLetters.map((l) =>
        l.id === letterId
          ? { ...l, status: 'Terbit', letterNumber: num, issuedAt: '25 Nov 2026' }
          : l
      ),
      auditLogs: [
        makeAuditEntry(
          'e-Surat TU',
          'Setujui & Beri Nomor',
          `Menerbitkan ${target?.type ?? 'Surat'} (${num}) untuk ${target?.studentName ?? ''}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Surat disetujui & diterbitkan', `Nomor resmi ${num} siap dicetak.`);
  };

  const rejectOfficialLetter = (letterId: string) => {
    setState((prev) => ({
      ...prev,
      officialLetters: prev.officialLetters.map((l) =>
        l.id === letterId ? { ...l, status: 'Ditolak' } : l
      ),
    }));
    pushToast('Pengajuan surat ditolak', 'Status permohonan telah diperbarui.', 'default');
  };

  // --- Facilities & Conflict-Free Room Reservations ---
  const addFacilityAsset = (asset: Omit<FacilityAsset, 'id'>) => {
    const created: FacilityAsset = { ...asset, id: `ast-${Date.now()}` };
    setState((prev) => ({ ...prev, facilityAssets: [created, ...prev.facilityAssets] }));
    pushToast('Aset sarpras ditambahkan', `${created.assetCode} — ${created.name} masuk daftar inventaris.`);
  };

  const updateFacilityCondition = (assetId: string, condition: FacilityAsset['condition']) => {
    setState((prev) => ({
      ...prev,
      facilityAssets: prev.facilityAssets.map((a) =>
        a.id === assetId ? { ...a, condition } : a
      ),
    }));
    pushToast('Kondisi aset diperbarui', `Status kondisi diubah menjadi ${condition}.`);
  };

  const createRoomReservation = (payload: {
    roomName: string;
    day: DayOfWeek;
    periodIndex: number;
    purpose: string;
  }): { ok: boolean; reason?: string } => {
    const period = PERIODS.find((p) => p.index === payload.periodIndex) ?? PERIODS[0];

    // Check live collision against scheduled classes in schedule.slots
    const classConflict = state.schedule.slots.find(
      (s) =>
        s.day === payload.day &&
        s.periodIndex === payload.periodIndex &&
        s.room === payload.roomName
    );
    if (classConflict) {
      const reason = `Bentrok jadwal kelas: ${payload.roomName} sedang dipakai ${classConflict.classGroup} (${classConflict.subject} · ${classConflict.teacherName}) pada ${payload.day}, ${period.timeRange}.`;
      pushToast('Reservasi ruang ditolak (Bentrok)', reason, 'warning');
      return { ok: false, reason };
    }

    // Check collision against existing room reservations
    const resConflict = state.roomReservations.find(
      (r) =>
        r.roomName === payload.roomName &&
        r.day === payload.day &&
        r.periodIndex === payload.periodIndex
    );
    if (resConflict) {
      const reason = `Ruang sudah dipesan oleh ${resConflict.requesterName} untuk "${resConflict.purpose}" pada ${payload.day}, ${period.timeRange}.`;
      pushToast('Reservasi ruang ditolak (Bentrok)', reason, 'warning');
      return { ok: false, reason };
    }

    const persona = ROLE_PERSONAS[activeRole];
    const created: RoomReservation = {
      id: `res-${Date.now()}`,
      roomName: payload.roomName,
      day: payload.day,
      periodIndex: payload.periodIndex,
      timeRange: period.timeRange,
      purpose: payload.purpose.trim(),
      requesterName: persona.name,
      requesterRole: persona.title,
      status: 'Disetujui',
    };

    setState((prev) => ({
      ...prev,
      roomReservations: [created, ...prev.roomReservations],
      auditLogs: [
        makeAuditEntry(
          'Sarpras & Lab',
          'Reservasi Ruang',
          `${created.roomName} dipesan untuk "${created.purpose}" (${created.day}, ${created.timeRange}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast(
      'Reservasi ruang disetujui',
      `${created.roomName} bebas bentrok jadwal pada ${created.day} (${created.timeRange}).`
    );
    return { ok: true };
  };

  const deleteRoomReservation = (id: string) => {
    setState((prev) => ({
      ...prev,
      roomReservations: prev.roomReservations.filter((r) => r.id !== id),
    }));
    pushToast('Reservasi dibatalkan', 'Slot ruangan kembali tersedia.', 'default');
  };

  // --- Alumni & Tracer Study ---
  const addAlumniRecord = (record: Omit<AlumniRecord, 'id'>) => {
    const created: AlumniRecord = { ...record, id: `alm-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      alumniRecords: [created, ...prev.alumniRecords],
      auditLogs: [
        makeAuditEntry(
          'Tracer Alumni',
          'Catat Sebaran PTN',
          `${created.name} (${created.graduationYear}) diterima di ${created.institution} (${created.pathway}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    pushToast('Data alumni tersimpan', `Statistik sebaran PTN pada Portal Publik ikut diperbarui.`);
  };

  const deleteAlumniRecord = (id: string) => {
    setState((prev) => ({
      ...prev,
      alumniRecords: prev.alumniRecords.filter((a) => a.id !== id),
    }));
    pushToast('Data alumni dihapus', 'Entri dihapus dari direktori tracer study.', 'default');
  };

  const resetSimulation = () => {
    if (tenantSchool && onResetWorkspace) {
      void onResetWorkspace().then((fresh) => {
        if (fresh) {
          hasMountedRef.current = false;
          setState(mergeWithFallback(fresh as Partial<PersistedState>));
          setReadNotificationIds([]);
          pushToast(
            'Data ruang kerja direset',
            `Seluruh modul ${tenantSchool.name} dikembalikan ke template demo awal.`,
            'default'
          );
        } else {
          pushToast('Gagal mereset ruang kerja', 'Silakan coba beberapa saat lagi.', 'warning');
        }
      });
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    setState(buildInitialState());
    setReadNotificationIds([]);
    pushToast('Data simulasi direset', 'Seluruh data kembali ke kondisi awal preview.', 'default');
  };

  const value = useMemo<SchoolContextValue>(
    () => ({
      ...state,
      tenantSchool,
      portalMode,
      setPortalMode,
      activeRole,
      setActiveRole,
      activeTab,
      setActiveTab,
      toasts,
      pushToast,
      dismissToast,
      readNotificationIds,
      markNotificationsRead,
      addArticleComment,
      toggleCommentLike,
      addCommentReply,
      createArticle,
      updateArticle,
      deleteArticle,
      deleteArticleComment,
      addStudent,
      updateStudent,
      deleteStudent,
      advanceAcademicSemester,
      promoteClassesMass,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      addStaff,
      updateStaff,
      deleteStaff,
      updateAttendanceStatus,
      markClassAllPresent,
      submitStudentLeaveRequest,
      addTeachingJournal,
      deleteTeachingJournal,
      addLessonPlan,
      updateLessonPlan,
      deleteLessonPlan,
      toggleLessonPlanStatus,
      addTeachingModule,
      deleteTeachingModule,
      toggleModuleCompleted,
      addAssignment,
      updateAssignment,
      deleteAssignment,
      submitAssignment,
      gradeSubmission,
      updateGradeEntry,
      upsertP5Assessment,
      updateScheduleConstraints,
      regenerateSchedule,
      swapScheduleSlots,
      submitPpdbApplication,
      updatePpdbStatus,
      convertPpdbToStudent,
      payTuitionBill,
      addTuitionBill,
      addLibraryBook,
      borrowLibraryBook,
      returnLibraryBook,
      addAnnouncement,
      deleteAnnouncement,
      addCounselingRecord,
      deleteCounselingRecord,
      addAcademicEvent,
      deleteAcademicEvent,
      addCbtExam,
      deleteCbtExam,
      submitCbtAttempt,
      joinExtracurricular,
      updateExtracurricularMember,
      addUksVisit,
      updateUksStatus,
      requestOfficialLetter,
      approveOfficialLetter,
      rejectOfficialLetter,
      addFacilityAsset,
      updateFacilityCondition,
      createRoomReservation,
      deleteRoomReservation,
      addAlumniRecord,
      deleteAlumniRecord,
      resetSimulation,
    }),
    [state, tenantSchool, portalMode, activeRole, activeTab, toasts, readNotificationIds]
  );

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
}

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used inside SchoolProvider');
  return ctx;
}
