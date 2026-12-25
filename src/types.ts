export type UserRole = 'admin' | 'student';
export type BoardType = 'CBSE' | 'ICSE' | 'UP Board' | 'Foundation' | 'Entrance';
export type MediumType = 'English' | 'Hindi' | 'Bilingual';
export type PaymentMode = 'cash' | 'upi' | 'bank_transfer' | 'cheque' | 'none';
export type AdmissionStatus = 'pending' | 'approved' | 'rejected';
export type AttendanceStatus = 'present' | 'absent' | 'late';
export type FeeStatus = 'paid' | 'partial' | 'pending';
export type MaterialType = 'notes' | 'worksheet' | 'syllabus' | 'pyq';
export type AnnouncementCategory = 'admission' | 'exam' | 'holiday' | 'event' | 'general';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  mobile?: string;
  role: UserRole;
  studentId?: string;
  studentDocId?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface StudentRecord {
  id: string;
  studentId: string;
  userId: string;
  name: string;
  fatherName: string;
  motherName?: string;
  dob?: string;
  mobile: string;
  email?: string;
  address?: string;
  className: string;
  board: BoardType;
  subjects: string[];
  admissionDate: string;
  monthlyFee: number;
  status: 'active' | 'inactive' | 'alumni';
  isSample: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface TeacherRecord {
  id: string;
  name: string;
  qualification: string;
  subject: string;
  experience: string;
  classes: string;
  bio: string;
  isDirector: boolean;
  order: number;
  isSample: boolean;
  createdAt?: any;
}

export interface CourseClassRecord {
  id: string;
  name: string;
  category: 'School Board' | 'Foundation' | 'Entrance Prep';
  board: string;
  subjects: string[];
  medium: string;
  monthlyFee: number;
  schedule: string;
  description: string;
  isSample: boolean;
  createdAt?: any;
}

export interface AdmissionRecord {
  id: string;
  applicationNumber: string;
  applicantUid: string;
  studentName: string;
  fatherName: string;
  motherName?: string;
  dob?: string;
  mobile: string;
  email?: string;
  address?: string;
  className: string;
  board: BoardType;
  subjects: string[];
  previousSchool?: string;
  status: AdmissionStatus;
  remarks?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface AttendanceRecord {
  id: string;
  studentDocId: string;
  studentId: string;
  userId: string;
  studentName: string;
  className: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string;
  markedBy: string;
  createdAt?: any;
}

export interface FeeRecord {
  id: string;
  receiptNumber: string;
  studentDocId: string;
  studentId: string;
  userId: string;
  studentName: string;
  className: string;
  month: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: FeeStatus;
  paymentDate?: string;
  paymentMode: PaymentMode;
  remarks?: string;
  reminderCount?: number;
  isSample: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface StudyMaterialRecord {
  id: string;
  title: string;
  className: string;
  board: string;
  subject: string;
  chapter?: string;
  type: MaterialType;
  medium: MediumType;
  summary: string;
  content: string;
  resourceUrl?: string;
  isPublic: boolean;
  uploadedBy: string;
  isSample: boolean;
  createdAt?: any;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  targetClass: string;
  pinned: boolean;
  authorName: string;
  isSample: boolean;
  createdAt?: any;
}

export interface AchievementRecord {
  id: string;
  studentName: string;
  score: string;
  title: string;
  rankText: string;
  board: string;
  className: string;
  session: string;
  description?: string;
  featured: boolean;
  isSample: boolean;
  createdAt?: any;
}

export interface ExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation?: string;
}

export interface OnlineExamRecord {
  id: string;
  title: string;
  className: string;
  board: string;
  subject: string;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarking: number;
  published: boolean;
  instructions: string;
  questions: ExamQuestion[];
  createdBy: string;
  isSample: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface ExamResultRecord {
  id: string;
  examId: string;
  examTitle: string;
  subject: string;
  className: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  negativeMarksDeducted: number;
  timeTakenSeconds: number;
  selectedAnswers: number[];
  published: boolean;
  createdAt?: any;
}

export interface TestimonialRecord {
  id: string;
  name: string;
  role: string;
  quote: string;
  session: string;
  isSample: boolean;
  createdAt?: any;
}

export interface InquiryRecord {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  className: string;
  message: string;
  status: 'new' | 'contacted' | 'resolved';
  createdAt?: any;
}

export type AppView = 'home' | 'admin' | 'student';
export type AiToolId = 'teacher' | 'notes' | 'paper' | 'mcq' | 'homework' | 'doubt' | 'quiz';
