export type PortalMode = 'public' | 'internal';

export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';

export type InternalTab =
  | 'dashboard'
  | 'calendar'
  | 'ppdb'
  | 'students'
  | 'teachers'
  | 'staff'
  | 'alumni'
  | 'attendance'
  | 'curriculum'
  | 'assignments'
  | 'cbt'
  | 'grading'
  | 'schedule'
  | 'extracurricular'
  | 'letters'
  | 'facilities'
  | 'finance'
  | 'library'
  | 'announcements'
  | 'cms';

export type ArticleCategory =
  | 'Lingkungan Sekolah'
  | 'Akademik & Riset'
  | 'Prestasi'
  | 'Kegiatan Siswa';

export interface ArticleReply {
  id: string;
  author: string;
  roleLabel: string;
  content: string;
  createdAt: string;
}

export interface ArticleComment {
  id: string;
  author: string;
  roleLabel: string;
  content: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
  replies: ArticleReply[];
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: ArticleCategory;
  author: string;
  authorRole: string;
  publishedAt: string;
  readTime: string;
  featured?: boolean;
  imageUrl: string;
  imageCaption: string;
  pullQuote: string;
  marginNote: {
    label: string;
    text: string;
  };
  body: string[];
  comments: ArticleComment[];
}

export interface SchoolAgenda {
  id: string;
  dateLabel: string;
  monthLabel: string;
  title: string;
  location: string;
  category: string;
}

export type ClassGroup = 'X MIPA 1' | 'XI MIPA 1' | 'XI IPS 1' | 'XII MIPA 1';

export interface Student {
  id: string;
  nisn: string;
  name: string;
  classGroup: ClassGroup;
  gender: 'L' | 'P';
  parentName: string;
  parentPhone: string;
  email: string;
  status: 'Aktif' | 'Cuti' | 'Alumni';
  attendanceRate: number;
  gpa: number;
}

export interface Teacher {
  id: string;
  nip: string;
  name: string;
  subject: string;
  homeroomClass?: ClassGroup;
  education: string;
  email: string;
  phone: string;
  weeklyHours: number;
  status: 'Tetap' | 'Honorer';
}

export interface StaffMember {
  id: string;
  employeeId: string;
  name: string;
  division: 'Tata Usaha' | 'Perpustakaan' | 'Laboratorium' | 'Bimbingan Konseling' | 'Sarana Prasarana' | 'Keuangan';
  position: string;
  email: string;
  phone: string;
  shift: 'Pagi (07.00–15.00)' | 'Siang (09.00–17.00)';
  status: 'Aktif' | 'Cuti';
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';

export interface AttendanceRecord {
  id: string;
  date: string;
  studentId: string;
  classGroup: ClassGroup;
  status: AttendanceStatus;
  note?: string;
  updatedAt: string;
}

export interface LessonPlan {
  id: string;
  code: string;
  title: string;
  subject: string;
  gradeLevel: 'Kelas X' | 'Kelas XI' | 'Kelas XII';
  teacherName: string;
  durationJp: number;
  competency: string;
  objectives: string[];
  activities: string;
  assessmentMethod: string;
  status: 'Terbit' | 'Draft';
  updatedAt: string;
}

export interface TeachingModule {
  id: string;
  title: string;
  subject: string;
  gradeLevel: 'Kelas X' | 'Kelas XI' | 'Kelas XII';
  teacherName: string;
  format: 'PDF Modul' | 'Slide Presentasi' | 'Lembar Praktikum';
  fileSize: string;
  summary: string;
  keyTopics: string[];
  uploadedAt: string;
  completedByStudent?: boolean;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  classGroup: ClassGroup;
  submittedAt: string;
  fileName: string;
  referenceLink?: string;
  notes: string;
  score?: number;
  feedback?: string;
  status: 'Terkumpul' | 'Dinilai';
}

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  classGroup: ClassGroup;
  teacherName: string;
  dueDate: string;
  description: string;
  maxScore: number;
  attachmentLabel: string;
  createdAt: string;
}

export interface GradeEntry {
  id: string;
  studentId: string;
  classGroup: ClassGroup;
  subject: string;
  tugas: number;
  uts: number;
  uas: number;
}

export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';

export interface ScheduleSlot {
  id: string;
  day: DayOfWeek;
  periodIndex: number;
  timeRange: string;
  classGroup: ClassGroup;
  subject: string;
  teacherId: string;
  teacherName: string;
  room: string;
}

export interface ScheduleConstraints {
  prioritizeExactMorning: boolean;
  avoidConsecutiveSameSubject: boolean;
  balanceDailyLoad: boolean;
}

// --- NEW ENRICHMENT ENTITIES ---

export type PpdbTrack = 'Prestasi Akademik' | 'Zonasi' | 'Afirmasi & Riset';
export type PpdbStatus = 'Menunggu Verifikasi' | 'Diterima' | 'Cadangan' | 'Perlu Perbaikan';

export interface PpdbApplicant {
  id: string;
  regNumber: string;
  fullName: string;
  nisn: string;
  gender: 'L' | 'P';
  originSchool: string;
  track: PpdbTrack;
  averageScore: number;
  parentName: string;
  parentPhone: string;
  submittedAt: string;
  status: PpdbStatus;
  verifierNote: string;
  convertedToStudent?: boolean;
}

export type PaymentStatus = 'Lunas' | 'Belum Lunas' | 'Jatuh Tempo';

export interface TuitionBill {
  id: string;
  receiptNumber: string;
  studentId: string;
  studentName: string;
  classGroup: ClassGroup;
  periodLabel: string;
  amount: number;
  dueDate: string;
  status: PaymentStatus;
  paidAt?: string;
  paymentMethod?: 'Virtual Account' | 'Transfer Bank' | 'QRIS Sekolah' | 'Tunai TU';
}

export interface LibraryBook {
  id: string;
  catalogCode: string;
  title: string;
  author: string;
  category: 'Sains & Matematika' | 'Sastra & Bahasa' | 'Sejarah & Sosial' | 'Referensi & Riset';
  year: number;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
}

export interface BookLoan {
  id: string;
  bookId: string;
  bookTitle: string;
  borrowerName: string;
  borrowerRole: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt?: string;
  status: 'Dipinjam' | 'Dikembalikan' | 'Terlambat';
}

export type AnnouncementAudience = 'Seluruh Civitas' | 'Khusus Guru & Staf' | 'Siswa & Orang Tua' | ClassGroup;

export interface SchoolAnnouncement {
  id: string;
  title: string;
  content: string;
  audience: AnnouncementAudience;
  priority: 'Informasi' | 'Penting';
  author: string;
  createdAt: string;
}

export type CounselingType = 'Prestasi' | 'Konseling Akademik' | 'Kedisiplinan';

export interface CounselingRecord {
  id: string;
  studentId: string;
  studentName: string;
  classGroup: ClassGroup;
  type: CounselingType;
  title: string;
  summary: string;
  followUp: string;
  points: number;
  recordedBy: string;
  date: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'success' | 'warning';
}

// --- SIMS / SIAKAD STANDARD ENTITIES ---

export interface AcademicCycle {
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
}

export type P5Predicate =
  | 'Sangat Berkembang'
  | 'Berkembang Sesuai Harapan'
  | 'Sedang Berkembang';

export interface P5Assessment {
  id: string;
  studentId: string;
  theme: string;
  projectTitle: string;
  dimension: string;
  predicate: P5Predicate;
  note: string;
}

export interface TeachingJournal {
  id: string;
  date: string;
  day: DayOfWeek;
  periodLabel: string;
  classGroup: ClassGroup;
  subject: string;
  teacherId: string;
  teacherName: string;
  topic: string;
  attendancePresentCount: number;
  teacherStatus: 'Hadir Mengajar' | 'Digantikan' | 'Tugas Mandiri';
  notes: string;
}

export type AcademicEventCategory =
  | 'Ujian & Evaluasi'
  | 'Akademik'
  | 'Rapor & Libur'
  | 'Kesiswaan';

export interface AcademicEvent {
  id: string;
  dateIso: string;
  dateLabel: string;
  title: string;
  category: AcademicEventCategory;
  target: string;
  description: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  module: string;
  action: string;
  detail: string;
}

export interface CbtQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface CbtExam {
  id: string;
  title: string;
  subject: string;
  classGroup: ClassGroup;
  teacherName: string;
  durationMinutes: number;
  targetGradeComponent: 'tugas' | 'uts' | 'uas';
  status: 'Aktif' | 'Selesai' | 'Draft';
  questions: CbtQuestion[];
}

export interface CbtAttempt {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  classGroup: ClassGroup;
  score: number;
  correctCount: number;
  totalQuestions: number;
  submittedAt: string;
}

export interface ExtracurricularClub {
  id: string;
  name: string;
  category: 'Sains & Riset' | 'Seni & Budaya' | 'Olahraga' | 'Bahasa & Kepemimpinan';
  coach: string;
  scheduleLabel: string;
  room: string;
  quota: number;
}

export interface ExtracurricularMember {
  id: string;
  clubId: string;
  studentId: string;
  studentName: string;
  classGroup: ClassGroup;
  attendanceCount: number;
  predicate: 'Sangat Baik' | 'Baik' | 'Cukup';
  note: string;
}

export interface UksVisit {
  id: string;
  studentId: string;
  studentName: string;
  classGroup: ClassGroup;
  date: string;
  timeLabel: string;
  complaint: string;
  allergyNote: string;
  actionTaken: string;
  status: 'Istirahat di UKS' | 'Kembali ke Kelas' | 'Dirujuk / Dijemput Orang Tua';
  recordedBy: string;
}

export type OfficialLetterType =
  | 'Surat Keterangan Siswa Aktif'
  | 'Surat Pengantar Lomba'
  | 'Surat Izin Orang Tua'
  | 'Surat Keterangan Lulus (SKL)';

export interface OfficialLetter {
  id: string;
  letterNumber: string;
  type: OfficialLetterType;
  studentId: string;
  studentName: string;
  classGroup: ClassGroup;
  purpose: string;
  requestedBy: string;
  requestedAt: string;
  status: 'Menunggu Persetujuan' | 'Terbit' | 'Ditolak';
  signedBy: string;
  issuedAt?: string;
}

export interface FacilityAsset {
  id: string;
  assetCode: string;
  name: string;
  category: 'Laboratorium' | 'Ruang Pertemuan' | 'Perangkat AV & TI' | 'Sarana Olahraga';
  location: string;
  quantity: number;
  condition: 'Baik' | 'Perlu Perawatan' | 'Rusak Ringan';
}

export interface RoomReservation {
  id: string;
  roomName: string;
  day: DayOfWeek;
  periodIndex: number;
  timeRange: string;
  purpose: string;
  requesterName: string;
  requesterRole: string;
  status: 'Disetujui' | 'Menunggu';
}

export type AlumniPathway =
  | 'SNBP'
  | 'SNBT'
  | 'Universitas Luar Negeri'
  | 'Kedinasan / Swasta Unggulan';

export interface AlumniRecord {
  id: string;
  graduationYear: number;
  name: string;
  majorStream: 'MIPA' | 'IPS';
  pathway: AlumniPathway;
  institution: string;
  studyProgram: string;
  city: string;
}

