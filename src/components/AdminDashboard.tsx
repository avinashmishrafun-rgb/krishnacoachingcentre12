import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  IndianRupee,
  FileText,
  ClipboardList,
  BarChart3,
  Bell,
  Award,
  MessageSquare,
  Sparkles,
  LogOut,
  Home,
  Sun,
  Moon,
  Menu,
  X,
  Download,
  Trash2,
  Edit3,
  Check,
  Plus,
  Printer,
  Copy,
  Database,
  Loader2,
  Eye,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { BOARD_OPTIONS, CLASS_OPTIONS, INSTITUTE } from '../lib/constants';
import {
  exportFeesReportExcel,
  exportStudentsToExcel,
  exportStudentsToPdf,
} from '../lib/exports';
import { seedInstituteDemoData } from '../lib/seedData';
import { AiToolsPanel } from './AiToolsPanel';
import { ReceiptModal } from './ReceiptModal';
import type {
  AchievementRecord,
  AdmissionRecord,
  AnnouncementCategory,
  AnnouncementRecord,
  AttendanceRecord,
  AttendanceStatus,
  BoardType,
  CourseClassRecord,
  ExamQuestion,
  ExamResultRecord,
  FeeRecord,
  InquiryRecord,
  MaterialType,
  MediumType,
  OnlineExamRecord,
  PaymentMode,
  StudentRecord,
  StudyMaterialRecord,
  TeacherRecord,
} from '../types';

type AdminTab =
  | 'overview'
  | 'students'
  | 'admissions'
  | 'teachers'
  | 'classes'
  | 'attendance'
  | 'fees'
  | 'materials'
  | 'exams'
  | 'results'
  | 'announcements'
  | 'achievements'
  | 'inquiries'
  | 'ai';

interface AdminDashboardProps {
  onGoHome: () => void;
  onPreviewStudent: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onGoHome,
  onPreviewStudent,
}) => {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Live Firestore collections
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [classesList, setClassesList] = useState<CourseClassRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialRecord[]>([]);
  const [exams, setExams] = useState<OnlineExamRecord[]>([]);
  const [results, setResults] = useState<ExamResultRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);

  // Search / UI states
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<FeeRecord | null>(null);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  // Student Form
  const [stuForm, setStuForm] = useState({
    name: '',
    fatherName: '',
    motherName: '',
    mobile: '',
    email: '',
    userId: 'unlinked',
    address: '',
    className: 'Class 10',
    board: 'CBSE' as BoardType,
    subjects: 'Mathematics, Science',
    monthlyFee: 1100,
    status: 'active' as 'active' | 'inactive' | 'alumni',
  });

  // Attendance State
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attClassFilter, setAttClassFilter] = useState('All');
  const [attDraft, setAttDraft] = useState<Record<string, AttendanceStatus>>({});
  const [savingAtt, setSavingAtt] = useState(false);

  // Fee Form
  const [feeForm, setFeeForm] = useState({
    studentDocId: '',
    month: new Date().toISOString().slice(0, 7),
    totalAmount: 1100,
    paidAmount: 1100,
    paymentMode: 'upi' as PaymentMode,
    paymentDate: new Date().toISOString().slice(0, 10),
    remarks: '',
  });

  // Teacher Form
  const [teacherForm, setTeacherForm] = useState({
    name: '',
    qualification: '',
    subject: '',
    experience: '',
    classes: '',
    bio: '',
    isDirector: false,
  });

  // Class Form
  const [classForm, setClassForm] = useState({
    name: '',
    category: 'School Board' as 'School Board' | 'Foundation' | 'Entrance Prep',
    board: 'CBSE / ICSE / UP Board',
    subjects: 'Mathematics, Science',
    medium: 'English with Hindi Support',
    monthlyFee: 1000,
    schedule: 'Mon–Sat · 4:00 PM – 5:30 PM',
    description: '',
  });

  // Material Form
  const [matForm, setMatForm] = useState({
    title: '',
    className: 'Class 10',
    board: 'CBSE',
    subject: 'Mathematics',
    chapter: '',
    type: 'notes' as MaterialType,
    medium: 'Bilingual' as MediumType,
    summary: '',
    content: '',
    isPublic: true,
  });

  // Announcement Form
  const [annForm, setAnnForm] = useState({
    title: '',
    message: '',
    category: 'general' as AnnouncementCategory,
    targetClass: 'All Classes',
    pinned: false,
  });

  // Achievement Form
  const [achForm, setAchForm] = useState({
    studentName: '',
    score: '',
    title: '',
    rankText: '',
    board: 'UP Board',
    className: 'Class 10',
    session: '2025–26',
    description: '',
    featured: false,
  });

  // Exam Form
  const [examForm, setExamForm] = useState({
    title: '',
    className: 'Class 10',
    board: 'CBSE',
    subject: 'Mathematics',
    durationMinutes: 20,
    marksPerQuestion: 4,
    negativeMarking: 1,
    instructions: 'Select the best option for each question. Negative marking applies for incorrect answers.',
    qText: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctIdx: 0,
  });
  const [examDraftQuestions, setExamDraftQuestions] = useState<ExamQuestion[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [
        stuS,
        admS,
        tS,
        clsS,
        attS,
        feeS,
        matS,
        exS,
        resS,
        annS,
        achS,
        inqS,
      ] = await Promise.all([
        getDocs(query(collection(db, 'students'), limit(200))),
        getDocs(query(collection(db, 'admissions'), limit(100))),
        getDocs(query(collection(db, 'teachers'), limit(50))),
        getDocs(query(collection(db, 'classes'), limit(50))),
        getDocs(query(collection(db, 'attendance'), limit(200))),
        getDocs(query(collection(db, 'fees'), limit(200))),
        getDocs(query(collection(db, 'materials'), limit(100))),
        getDocs(query(collection(db, 'exams'), limit(50))),
        getDocs(query(collection(db, 'exam_results'), limit(150))),
        getDocs(query(collection(db, 'announcements'), limit(50))),
        getDocs(query(collection(db, 'achievements'), limit(50))),
        getDocs(query(collection(db, 'inquiries'), limit(100))),
      ]);

      const stuList = stuS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentRecord, 'id'>) }));
      setStudents(stuList);
      setAdmissions(admS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdmissionRecord, 'id'>) })));
      setTeachers(tS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherRecord, 'id'>) })));
      setClassesList(clsS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseClassRecord, 'id'>) })));
      setAttendance(attS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) })));
      setFees(feeS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeeRecord, 'id'>) })));
      setMaterials(matS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyMaterialRecord, 'id'>) })));
      setExams(exS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OnlineExamRecord, 'id'>) })));
      setResults(resS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResultRecord, 'id'>) })));
      setAnnouncements(annS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) })));
      setAchievements(achS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AchievementRecord, 'id'>) })));
      setInquiries(inqS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryRecord, 'id'>) })));

      if (stuList.length > 0 && !feeForm.studentDocId) {
        setFeeForm((prev) => ({ ...prev, studentDocId: stuList[0].id, totalAmount: stuList[0].monthlyFee, paidAmount: stuList[0].monthlyFee }));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_dashboard_load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void loadAllAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSeedDemo = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const res = await seedInstituteDemoData(user.uid);
      showToast(res.message);
      await loadAllAdminData();
    } catch (err: any) {
      showToast(err?.message || 'Unable to seed sample data.');
    } finally {
      setSeeding(false);
    }
  };

  // --- CRUD Handlers ---
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const subjects = stuForm.subjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    try {
      if (editingStudentId) {
        await updateDoc(doc(db, 'students', editingStudentId), {
          name: stuForm.name.trim(),
          fatherName: stuForm.fatherName.trim(),
          motherName: stuForm.motherName.trim(),
          mobile: stuForm.mobile.trim(),
          email: stuForm.email.trim(),
          userId: stuForm.userId.trim() || 'unlinked',
          address: stuForm.address.trim(),
          className: stuForm.className,
          board: stuForm.board,
          subjects: subjects.length ? subjects : ['Mathematics'],
          monthlyFee: Number(stuForm.monthlyFee) || 0,
          status: stuForm.status,
          updatedAt: serverTimestamp(),
        });
        showToast('Student updated.');
        setEditingStudentId(null);
      } else {
        const stuId = `KCC-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;
        await addDoc(collection(db, 'students'), {
          studentId: stuId,
          userId: stuForm.userId.trim() || 'unlinked',
          name: stuForm.name.trim(),
          fatherName: stuForm.fatherName.trim(),
          motherName: stuForm.motherName.trim(),
          dob: '',
          mobile: stuForm.mobile.trim(),
          email: stuForm.email.trim(),
          address: stuForm.address.trim(),
          className: stuForm.className,
          board: stuForm.board,
          subjects: subjects.length ? subjects : ['Mathematics'],
          admissionDate: new Date().toISOString().slice(0, 10),
          monthlyFee: Number(stuForm.monthlyFee) || 0,
          status: stuForm.status,
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Student added with ID ${stuId}`);
      }
      setStuForm({
        name: '',
        fatherName: '',
        motherName: '',
        mobile: '',
        email: '',
        userId: 'unlinked',
        address: '',
        className: 'Class 10',
        board: 'CBSE',
        subjects: 'Mathematics, Science',
        monthlyFee: 1100,
        status: 'active',
      });
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'students');
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'students', id));
      setStudents((prev) => prev.filter((s) => s.id !== id));
      showToast('Student deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `students/${id}`);
    }
  };

  const handleReviewAdmission = async (adm: AdmissionRecord, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'admissions', adm.id), {
        status,
        remarks: status === 'approved' ? 'Approved via Admin Dashboard' : 'Application declined',
        updatedAt: serverTimestamp(),
      });

      if (status === 'approved') {
        const stuId = `KCC-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;
        await addDoc(collection(db, 'students'), {
          studentId: stuId,
          userId: adm.applicantUid !== 'guest' ? adm.applicantUid : 'unlinked',
          name: adm.studentName,
          fatherName: adm.fatherName,
          motherName: adm.motherName || '',
          dob: adm.dob || '',
          mobile: adm.mobile,
          email: adm.email || '',
          address: adm.address || '',
          className: adm.className,
          board: adm.board,
          subjects: adm.subjects,
          admissionDate: new Date().toISOString().slice(0, 10),
          monthlyFee: 1000,
          status: 'active',
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Admission approved! Created Student ID ${stuId}`);
      } else {
        showToast('Admission marked as rejected.');
      }
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `admissions/${adm.id}`);
    }
  };

  const handleSaveAttendance = async () => {
    if (!user) return;
    const rowsToMark = students.filter(
      (s) => attClassFilter === 'All' || s.className === attClassFilter
    );
    if (rowsToMark.length === 0) return;

    setSavingAtt(true);
    try {
      const batch = writeBatch(db);
      rowsToMark.forEach((s) => {
        const status = attDraft[s.id] || 'present';
        const docId = `${attDate}_${s.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        batch.set(doc(db, 'attendance', docId), {
          studentDocId: s.id,
          studentId: s.studentId,
          userId: s.userId || 'unlinked',
          studentName: s.name,
          className: s.className,
          date: attDate,
          status,
          remarks: '',
          markedBy: user.uid,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
      showToast(`Attendance saved for ${rowsToMark.length} students on ${attDate}.`);
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'attendance');
    } finally {
      setSavingAtt(false);
    }
  };

  const handleAddFeeRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === feeForm.studentDocId);
    if (!stu) {
      showToast('Please select a student first.');
      return;
    }
    const total = Number(feeForm.totalAmount) || 0;
    const paid = Number(feeForm.paidAmount) || 0;
    const balance = Math.max(0, total - paid);
    const status = balance === 0 ? 'paid' : paid > 0 ? 'partial' : 'pending';
    const receiptNo = `REC-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`;

    try {
      await addDoc(collection(db, 'fees'), {
        receiptNumber: receiptNo,
        studentDocId: stu.id,
        studentId: stu.studentId,
        userId: stu.userId || 'unlinked',
        studentName: stu.name,
        className: stu.className,
        month: feeForm.month,
        totalAmount: total,
        paidAmount: paid,
        balanceAmount: balance,
        status,
        paymentDate: paid > 0 ? feeForm.paymentDate : '',
        paymentMode: paid > 0 ? feeForm.paymentMode : 'none',
        remarks: feeForm.remarks.trim(),
        reminderCount: 0,
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Fee entry saved (${receiptNo}).`);
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'fees');
    }
  };

  const handleCopyFeeReminder = async (f: FeeRecord) => {
    const msg = `Dear Parent, this is a gentle reminder from Krishna Coaching Center, Kadipur. Pending fee for ${f.studentName} (${f.className}, ID: ${f.studentId}) for month ${f.month} is Rs. ${f.balanceAmount}. Please contact 8887721981 / 7704916280.`;
    await navigator.clipboard.writeText(msg);
    try {
      await updateDoc(doc(db, 'fees', f.id), {
        reminderCount: (f.reminderCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });
      setFees((prev) =>
        prev.map((item) =>
          item.id === f.id ? { ...item, reminderCount: (item.reminderCount || 0) + 1 } : item
        )
      );
    } catch (err) {
      console.warn('Could not update reminderCount:', err);
    }
    showToast('Fee reminder message copied to clipboard!');
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'teachers'), {
        ...teacherForm,
        order: teachers.length + 1,
        isSample: false,
        createdAt: serverTimestamp(),
      });
      setTeacherForm({ name: '', qualification: '', subject: '', experience: '', classes: '', bio: '', isDirector: false });
      showToast('Teacher added.');
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'teachers');
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'classes'), {
        name: classForm.name.trim(),
        category: classForm.category,
        board: classForm.board.trim(),
        subjects: classForm.subjects.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12),
        medium: classForm.medium.trim(),
        monthlyFee: Number(classForm.monthlyFee) || 0,
        schedule: classForm.schedule.trim(),
        description: classForm.description.trim(),
        isSample: false,
        createdAt: serverTimestamp(),
      });
      setClassForm({ ...classForm, name: '', description: '' });
      showToast('Class added.');
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'classes');
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'materials'), {
        ...matForm,
        uploadedBy: user?.displayName || 'Admin',
        isSample: false,
        createdAt: serverTimestamp(),
      });
      setMatForm({ ...matForm, title: '', chapter: '', summary: '', content: '' });
      showToast('Study material published.');
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'materials');
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'announcements'), {
        ...annForm,
        authorName: user?.displayName || 'Admin',
        isSample: false,
        createdAt: serverTimestamp(),
      });
      setAnnForm({ title: '', message: '', category: 'general', targetClass: 'All Classes', pinned: false });
      showToast('Announcement sent.');
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'announcements');
    }
  };

  const handleAddAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'achievements'), {
        ...achForm,
        isSample: false,
        createdAt: serverTimestamp(),
      });
      setAchForm({ studentName: '', score: '', title: '', rankText: '', board: 'UP Board', className: 'Class 10', session: '2025–26', description: '', featured: false });
      showToast('Achievement added.');
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'achievements');
    }
  };

  const handleAddDraftQuestion = () => {
    if (!examForm.qText.trim() || !examForm.optA.trim() || !examForm.optB.trim()) return;
    setExamDraftQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        question: examForm.qText.trim(),
        options: [examForm.optA.trim(), examForm.optB.trim(), examForm.optC.trim() || 'None', examForm.optD.trim() || 'All of the above'],
        correctAnswerIndex: Number(examForm.correctIdx),
      },
    ]);
    setExamForm({ ...examForm, qText: '', optA: '', optB: '', optC: '', optD: '', correctIdx: 0 });
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || examDraftQuestions.length === 0) {
      showToast('Add at least one MCQ question first.');
      return;
    }
    try {
      await addDoc(collection(db, 'exams'), {
        title: examForm.title.trim(),
        className: examForm.className,
        board: examForm.board,
        subject: examForm.subject,
        durationMinutes: Number(examForm.durationMinutes) || 20,
        marksPerQuestion: Number(examForm.marksPerQuestion) || 4,
        negativeMarking: Number(examForm.negativeMarking) || 0,
        published: true,
        instructions: examForm.instructions.trim(),
        questions: examDraftQuestions.slice(0, 30),
        createdBy: user.uid,
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setExamDraftQuestions([]);
      setExamForm({ ...examForm, title: '' });
      showToast('Online exam created & published!');
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'exams');
    }
  };

  const handleSaveAiExam = async (payload: {
    title: string;
    subject: string;
    className: string;
    board: string;
    questions: ExamQuestion[];
  }) => {
    if (!user) return;
    await addDoc(collection(db, 'exams'), {
      title: payload.title,
      className: payload.className,
      board: payload.board,
      subject: payload.subject,
      durationMinutes: Math.max(10, payload.questions.length * 2),
      marksPerQuestion: 4,
      negativeMarking: 1,
      published: false,
      instructions: 'AI-generated MCQ test. Review and publish from Online Exams tab.',
      questions: payload.questions.slice(0, 30),
      createdBy: user.uid,
      isSample: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await loadAllAdminData();
  };

  // --- Computed Dashboard KPIs ---
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const todayPresentCount = attendance.filter(
    (a) => a.date === today && (a.status === 'present' || a.status === 'late')
  ).length;
  const monthlyCollection = fees
    .filter((f) => f.month === currentMonth)
    .reduce((acc, f) => acc + f.paidAmount, 0);
  const totalPendingFees = fees.reduce((acc, f) => acc + f.balanceAmount, 0);
  const pendingAdmissionsCount = admissions.filter((a) => a.status === 'pending').length;

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      s.mobile.toLowerCase().includes(q) ||
      s.studentId.toLowerCase().includes(q)
    );
  });

  // Fee chart by class
  const classFeeMap = new Map<string, { className: string; collected: number; pending: number }>();
  fees.forEach((f) => {
    const entry = classFeeMap.get(f.className) || { className: f.className, collected: 0, pending: 0 };
    entry.collected += f.paidAmount;
    entry.pending += f.balanceAmount;
    classFeeMap.set(f.className, entry);
  });
  const feeChartData = Array.from(classFeeMap.values());

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'admissions', label: 'Admissions', icon: UserPlus },
    { id: 'teachers', label: 'Teachers', icon: GraduationCap },
    { id: 'classes', label: 'Classes & Fees', icon: BookOpen },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'fees', label: 'Fee Ledger', icon: IndianRupee },
    { id: 'materials', label: 'Study Materials', icon: FileText },
    { id: 'exams', label: 'Online Exams', icon: ClipboardList },
    { id: 'results', label: 'Exam Results', icon: BarChart3 },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'achievements', label: 'Achievements', icon: Award },
    { id: 'inquiries', label: 'Inquiries', icon: MessageSquare },
    { id: 'ai', label: 'AI Studio', icon: Sparkles },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-4">
        <div className="px-4 pt-5 pb-3 border-b border-slate-200 dark:border-slate-800">
          <p className="font-display text-base font-bold text-blue-900 dark:text-blue-300">
            {INSTITUTE.name}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Admin Console</p>
        </div>

        <nav className="px-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-800 text-white dark:bg-blue-600'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          onClick={onPreviewStudent}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          Preview Student Portal
        </button>
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>
        <button
          onClick={onGoHome}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Public Website
        </button>
        <button
          onClick={async () => {
            await signOut();
            onGoHome();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen overflow-y-auto no-print">
        {sidebarContent}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-white dark:bg-slate-900 h-full shadow-xl overflow-y-auto">
            {sidebarContent}
          </div>
          <div className="flex-1 bg-slate-950/50" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawerOpen((v) => !v)}
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Toggle admin sidebar"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Admin / {navItems.find((n) => n.id === tab)?.label}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSeedDemo}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              Load Sample Data
            </button>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg bg-slate-900 text-white text-xs font-semibold shadow-lg border border-slate-700">
            {toast}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                      Institute Dashboard
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                      Live overview synced with Cloud Firestore · Click “Load Sample Data” once if starting fresh.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Total Students</p>
                      <p className="font-mono text-3xl font-bold text-blue-900 dark:text-blue-300 mt-1 tabular-nums">
                        {students.length}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Total Teachers</p>
                      <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                        {teachers.length}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Today’s Attendance</p>
                      <p className="font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                        {todayPresentCount}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Monthly Fee Collection ({currentMonth})</p>
                      <p className="font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                        ₹{monthlyCollection.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Pending Fees</p>
                      <p className="font-mono text-3xl font-bold text-red-700 dark:text-red-400 mt-1 tabular-nums">
                        ₹{totalPendingFees.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">New Admissions (Pending)</p>
                      <p className="font-mono text-3xl font-bold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
                        {pendingAdmissionsCount}
                      </p>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                      <h2 className="font-display text-base font-bold">Fee Collection vs Pending by Class</h2>
                      {feeChartData.length > 0 ? (
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={feeChartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="className" tick={{ fontSize: 11 }} />
                              <YAxis tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Bar dataKey="collected" name="Collected (INR)" fill="#1e40af" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="pending" name="Pending (INR)" fill="#dc2626" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500 py-16 text-center">
                          Record fee payments or load sample data to see collection analytics.
                        </p>
                      )}
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                      <h2 className="font-display text-base font-bold">Quick Actions</h2>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        <button onClick={() => setTab('students')} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer">
                          Add / Export Students
                        </button>
                        <button onClick={() => setTab('admissions')} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer">
                          Review Admissions ({pendingAdmissionsCount})
                        </button>
                        <button onClick={() => setTab('attendance')} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer">
                          Mark Daily Attendance
                        </button>
                        <button onClick={() => setTab('fees')} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer">
                          Record Fee Payment
                        </button>
                        <button onClick={() => setTab('exams')} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer">
                          Create Online Exam
                        </button>
                        <button onClick={() => setTab('ai')} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer">
                          Open AI Question Generator
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STUDENTS */}
              {tab === 'students' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-2xl font-bold">Student Management</h2>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => exportStudentsToExcel(filteredStudents)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export Excel
                      </button>
                      <button
                        onClick={() => exportStudentsToPdf(filteredStudents)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-800 text-blue-900 dark:text-blue-300 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Export PDF
                      </button>
                    </div>
                  </div>

                  {/* Add / Edit Student Form */}
                  <form
                    onSubmit={handleSaveStudent}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                  >
                    <h3 className="font-display text-sm font-bold">
                      {editingStudentId ? 'Edit Student Record' : 'Add New Student'}
                    </h3>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input required placeholder="Student Name *" value={stuForm.name} onChange={(e) => setStuForm({ ...stuForm, name: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                      <input required placeholder="Father's Name *" value={stuForm.fatherName} onChange={(e) => setStuForm({ ...stuForm, fatherName: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                      <input required placeholder="Mobile Number *" value={stuForm.mobile} onChange={(e) => setStuForm({ ...stuForm, mobile: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                      <input placeholder="Email (optional)" value={stuForm.email} onChange={(e) => setStuForm({ ...stuForm, email: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                      <select value={stuForm.className} onChange={(e) => setStuForm({ ...stuForm, className: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <select value={stuForm.board} onChange={(e) => setStuForm({ ...stuForm, board: e.target.value as BoardType })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        {BOARD_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                      </select>
                      <input placeholder="Subjects (comma-separated)" value={stuForm.subjects} onChange={(e) => setStuForm({ ...stuForm, subjects: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                      <input type="number" placeholder="Monthly Fee (INR)" value={stuForm.monthlyFee} onChange={(e) => setStuForm({ ...stuForm, monthlyFee: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                      <input placeholder="Linked Firebase UID (optional)" value={stuForm.userId} onChange={(e) => setStuForm({ ...stuForm, userId: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 sm:col-span-2" />
                      <input placeholder="Address" value={stuForm.address} onChange={(e) => setStuForm({ ...stuForm, address: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 sm:col-span-2" />
                    </div>
                    <div className="flex gap-2 justify-end">
                      {editingStudentId && (
                        <button type="button" onClick={() => setEditingStudentId(null)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
                          Cancel
                        </button>
                      )}
                      <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-800 hover:bg-blue-900 text-white cursor-pointer">
                        {editingStudentId ? 'Update Student' : 'Add Student'}
                      </button>
                    </div>
                  </form>

                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search students by name, Student ID, class, or mobile..."
                    className="w-full max-w-md px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />

                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Student ID</th>
                          <th className="px-4 py-3 font-semibold">Name</th>
                          <th className="px-4 py-3 font-semibold">Class / Board</th>
                          <th className="px-4 py-3 font-semibold">Mobile</th>
                          <th className="px-4 py-3 font-semibold text-right">Fee</th>
                          <th className="px-4 py-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredStudents.map((s) => (
                          <tr key={s.id}>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums">{s.studentId}</td>
                            <td className="px-4 py-3 font-medium">
                              {s.name}
                              {s.isSample && <span className="ml-1.5 text-[11px] text-amber-700 dark:text-amber-400">Sample</span>}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{s.className} · {s.board}</td>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums">{s.mobile}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">₹{s.monthlyFee}</td>
                            <td className="px-4 py-3 text-right space-x-2">
                              <button
                                onClick={() => {
                                  setEditingStudentId(s.id);
                                  setStuForm({
                                    name: s.name,
                                    fatherName: s.fatherName,
                                    motherName: s.motherName || '',
                                    mobile: s.mobile,
                                    email: s.email || '',
                                    userId: s.userId || 'unlinked',
                                    address: s.address || '',
                                    className: s.className,
                                    board: s.board,
                                    subjects: s.subjects.join(', '),
                                    monthlyFee: s.monthlyFee,
                                    status: s.status,
                                  });
                                }}
                                className="inline-flex text-blue-800 dark:text-blue-400 hover:opacity-80 cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteStudent(s.id)}
                                className="inline-flex text-red-700 dark:text-red-400 hover:opacity-80 cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredStudents.length === 0 && (
                          <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No students found.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ADMISSIONS */}
              {tab === 'admissions' && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl font-bold">Online Admissions Review</h2>
                  <div className="space-y-3">
                    {admissions.map((adm) => (
                      <div key={adm.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1 text-sm">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-bold text-blue-900 dark:text-blue-300 tabular-nums">{adm.applicationNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize font-semibold">{adm.status}</span>
                          </div>
                          <p className="font-display text-base font-bold">{adm.studentName} ({adm.className} · {adm.board})</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Father: {adm.fatherName} · Mobile: {adm.mobile} · Subjects: {adm.subjects.join(', ')}
                          </p>
                        </div>
                        {adm.status === 'pending' && (
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => handleReviewAdmission(adm, 'approved')}
                              className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve & Enroll
                            </button>
                            <button
                              onClick={() => handleReviewAdmission(adm, 'rejected')}
                              className="px-4 py-2 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                    {admissions.length === 0 && (
                      <p className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
                        No online admission applications submitted yet.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* TEACHERS */}
              {tab === 'teachers' && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-bold">Teachers Management</h2>
                  <form onSubmit={handleAddTeacher} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input required placeholder="Name *" value={teacherForm.name} onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Qualification (e.g. M.Sc., B.Ed.)" value={teacherForm.qualification} onChange={(e) => setTeacherForm({ ...teacherForm, qualification: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Subject" value={teacherForm.subject} onChange={(e) => setTeacherForm({ ...teacherForm, subject: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Experience (e.g. 10+ Years)" value={teacherForm.experience} onChange={(e) => setTeacherForm({ ...teacherForm, experience: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Classes Taught" value={teacherForm.classes} onChange={(e) => setTeacherForm({ ...teacherForm, classes: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Short Bio" value={teacherForm.bio} onChange={(e) => setTeacherForm({ ...teacherForm, bio: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                      <button type="submit" className="px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">Add Teacher</button>
                    </div>
                  </form>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {teachers.map((t) => (
                      <div key={t.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between gap-2">
                        <div>
                          <p className="font-display font-bold">{t.name} {t.isSample && <span className="text-[11px] text-amber-700">Sample</span>}</p>
                          <p className="text-xs text-blue-800 dark:text-blue-400">{t.qualification} · {t.subject}</p>
                          <p className="text-xs text-slate-500 mt-1">{t.classes} · {t.experience}</p>
                        </div>
                        <button onClick={async () => { await deleteDoc(doc(db, 'teachers', t.id)); await loadAllAdminData(); }} className="text-red-600 self-start cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CLASSES & SUBJECTS */}
              {tab === 'classes' && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-bold">Classes, Subjects & Fee Structure</h2>
                  <form onSubmit={handleAddClass} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input required placeholder="Course / Batch Name *" value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <select value={classForm.category} onChange={(e) => setClassForm({ ...classForm, category: e.target.value as any })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="School Board">School Board</option>
                      <option value="Foundation">Foundation</option>
                      <option value="Entrance Prep">Entrance Prep</option>
                    </select>
                    <input required type="number" placeholder="Monthly Fee (INR)" value={classForm.monthlyFee} onChange={(e) => setClassForm({ ...classForm, monthlyFee: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    <input required placeholder="Subjects (comma-separated)" value={classForm.subjects} onChange={(e) => setClassForm({ ...classForm, subjects: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Schedule" value={classForm.schedule} onChange={(e) => setClassForm({ ...classForm, schedule: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Description" value={classForm.description} onChange={(e) => setClassForm({ ...classForm, description: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                      <button type="submit" className="px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">Add Class</button>
                    </div>
                  </form>
                  <div className="grid md:grid-cols-2 gap-4">
                    {classesList.map((c) => (
                      <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between gap-3">
                        <div>
                          <p className="font-display font-bold">{c.name}</p>
                          <p className="text-xs text-slate-500">{c.category} · {c.subjects.join(', ')}</p>
                          <p className="text-xs font-mono font-semibold text-blue-800 dark:text-blue-400 mt-1 tabular-nums">₹{c.monthlyFee}/month · {c.schedule}</p>
                        </div>
                        <button onClick={async () => { await deleteDoc(doc(db, 'classes', c.id)); await loadAllAdminData(); }} className="text-red-600 self-start cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ATTENDANCE */}
              {tab === 'attendance' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-2xl font-bold">Daily Attendance</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                      <select value={attClassFilter} onChange={(e) => setAttClassFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                        <option value="All">All Classes</option>
                        {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <button
                        onClick={handleSaveAttendance}
                        disabled={savingAtt}
                        className="px-5 py-2 rounded-lg bg-blue-800 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                      >
                        {savingAtt ? 'Saving...' : 'Save Attendance'}
                      </button>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Student ID</th>
                          <th className="px-4 py-3 font-semibold">Name</th>
                          <th className="px-4 py-3 font-semibold">Class</th>
                          <th className="px-4 py-3 font-semibold text-right">Mark Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {students
                          .filter((s) => attClassFilter === 'All' || s.className === attClassFilter)
                          .map((s) => {
                            const status = attDraft[s.id] || 'present';
                            return (
                              <tr key={s.id}>
                                <td className="px-4 py-3 font-mono text-xs tabular-nums">{s.studentId}</td>
                                <td className="px-4 py-3 font-medium">{s.name}</td>
                                <td className="px-4 py-3 text-slate-500">{s.className}</td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                                    {(['present', 'absent', 'late'] as AttendanceStatus[]).map((st) => (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() => setAttDraft((prev) => ({ ...prev, [s.id]: st }))}
                                        className={`px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                                          status === st
                                            ? st === 'present'
                                              ? 'bg-emerald-700 text-white'
                                              : st === 'absent'
                                              ? 'bg-red-700 text-white'
                                              : 'bg-amber-600 text-white'
                                            : 'text-slate-600 dark:text-slate-300'
                                        }`}
                                      >
                                        {st}
                                      </button>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* FEES */}
              {tab === 'fees' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-2xl font-bold">Fees Management & Receipts</h2>
                    <button
                      onClick={() => exportFeesReportExcel(fees)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export Fee Ledger (Excel)
                    </button>
                  </div>

                  <form onSubmit={handleAddFeeRecord} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <select
                      required
                      value={feeForm.studentDocId}
                      onChange={(e) => {
                        const s = students.find((x) => x.id === e.target.value);
                        setFeeForm({
                          ...feeForm,
                          studentDocId: e.target.value,
                          totalAmount: s ? s.monthlyFee : feeForm.totalAmount,
                          paidAmount: s ? s.monthlyFee : feeForm.paidAmount,
                        });
                      }}
                      className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="">Select Student *</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.className})</option>
                      ))}
                    </select>
                    <input type="month" required value={feeForm.month} onChange={(e) => setFeeForm({ ...feeForm, month: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input type="number" required placeholder="Total Fee" value={feeForm.totalAmount} onChange={(e) => setFeeForm({ ...feeForm, totalAmount: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    <input type="number" required placeholder="Paid Amount" value={feeForm.paidAmount} onChange={(e) => setFeeForm({ ...feeForm, paidAmount: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    <select value={feeForm.paymentMode} onChange={(e) => setFeeForm({ ...feeForm, paymentMode: e.target.value as PaymentMode })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="upi">UPI</option>
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="cheque">Cheque</option>
                    </select>
                    <input type="date" value={feeForm.paymentDate} onChange={(e) => setFeeForm({ ...feeForm, paymentDate: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input placeholder="Remarks (optional)" value={feeForm.remarks} onChange={(e) => setFeeForm({ ...feeForm, remarks: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 sm:col-span-2" />
                    <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                      <button type="submit" className="px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                        Save Fee Entry & Receipt
                      </button>
                    </div>
                  </form>

                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Receipt</th>
                          <th className="px-4 py-3 font-semibold">Student</th>
                          <th className="px-4 py-3 font-semibold">Month</th>
                          <th className="px-4 py-3 font-semibold text-right">Total</th>
                          <th className="px-4 py-3 font-semibold text-right">Paid</th>
                          <th className="px-4 py-3 font-semibold text-right">Balance</th>
                          <th className="px-4 py-3 font-semibold">Status</th>
                          <th className="px-4 py-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {fees.map((f) => (
                          <tr key={f.id}>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums">{f.receiptNumber}</td>
                            <td className="px-4 py-3 font-medium">{f.studentName}</td>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums">{f.month}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">₹{f.totalAmount}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">₹{f.paidAmount}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-red-700 dark:text-red-400">₹{f.balanceAmount}</td>
                            <td className="px-4 py-3 capitalize font-semibold">{f.status}</td>
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              <button onClick={() => setSelectedReceipt(f)} className="text-xs font-semibold text-blue-800 dark:text-blue-400 hover:underline cursor-pointer">
                                Receipt
                              </button>
                              {f.balanceAmount > 0 && (
                                <button onClick={() => handleCopyFeeReminder(f)} className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer">
                                  <Copy className="w-3 h-3" />
                                  Remind ({f.reminderCount || 0})
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MATERIALS */}
              {tab === 'materials' && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-bold">Study Materials & Notes</h2>
                  <form onSubmit={handleAddMaterial} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input required placeholder="Title *" value={matForm.title} onChange={(e) => setMatForm({ ...matForm, title: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 sm:col-span-2" />
                      <select value={matForm.className} onChange={(e) => setMatForm({ ...matForm, className: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <select value={matForm.medium} onChange={(e) => setMatForm({ ...matForm, medium: e.target.value as MediumType })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        <option value="English">English</option>
                        <option value="Hindi">Hindi</option>
                        <option value="Bilingual">Bilingual</option>
                      </select>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input required placeholder="Subject" value={matForm.subject} onChange={(e) => setMatForm({ ...matForm, subject: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                      <select value={matForm.type} onChange={(e) => setMatForm({ ...matForm, type: e.target.value as MaterialType })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        <option value="notes">Notes</option>
                        <option value="worksheet">Worksheet</option>
                        <option value="syllabus">Syllabus</option>
                        <option value="pyq">PYQ</option>
                      </select>
                      <label className="flex items-center gap-2 text-xs font-medium px-2">
                        <input type="checkbox" checked={matForm.isPublic} onChange={(e) => setMatForm({ ...matForm, isPublic: e.target.checked })} />
                        Visible on Public Homepage
                      </label>
                    </div>
                    <input required placeholder="Short summary *" value={matForm.summary} onChange={(e) => setMatForm({ ...matForm, summary: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <textarea required rows={4} placeholder="Markdown notes content..." value={matForm.content} onChange={(e) => setMatForm({ ...matForm, content: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <div className="flex justify-end">
                      <button type="submit" className="px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">Upload Material</button>
                    </div>
                  </form>
                  <div className="space-y-2.5">
                    {materials.map((m) => (
                      <div key={m.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm">{m.title}</p>
                          <p className="text-xs text-slate-500">{m.className} · {m.subject} · {m.medium} · {m.isPublic ? 'Public' : 'Students Only'}</p>
                        </div>
                        <button onClick={async () => { await deleteDoc(doc(db, 'materials', m.id)); await loadAllAdminData(); }} className="text-red-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ONLINE EXAMS */}
              {tab === 'exams' && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-bold">Online Examination Manager</h2>
                  <form onSubmit={handleCreateExam} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input required placeholder="Exam Title *" value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 sm:col-span-2" />
                      <select value={examForm.className} onChange={(e) => setExamForm({ ...examForm, className: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input required placeholder="Subject" value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                      <input type="number" placeholder="Duration (min)" value={examForm.durationMinutes} onChange={(e) => setExamForm({ ...examForm, durationMinutes: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                      <input type="number" step="0.5" placeholder="Marks / Q" value={examForm.marksPerQuestion} onChange={(e) => setExamForm({ ...examForm, marksPerQuestion: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                      <input type="number" step="0.25" placeholder="Negative Mark" value={examForm.negativeMarking} onChange={(e) => setExamForm({ ...examForm, negativeMarking: Number(e.target.value) })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </div>

                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                      <p className="text-xs font-semibold">Add MCQ Question ({examDraftQuestions.length} added)</p>
                      <input placeholder="Question text" value={examForm.qText} onChange={(e) => setExamForm({ ...examForm, qText: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                      <div className="grid sm:grid-cols-2 gap-2">
                        <input placeholder="Option A" value={examForm.optA} onChange={(e) => setExamForm({ ...examForm, optA: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                        <input placeholder="Option B" value={examForm.optB} onChange={(e) => setExamForm({ ...examForm, optB: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                        <input placeholder="Option C" value={examForm.optC} onChange={(e) => setExamForm({ ...examForm, optC: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                        <input placeholder="Option D" value={examForm.optD} onChange={(e) => setExamForm({ ...examForm, optD: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <select value={examForm.correctIdx} onChange={(e) => setExamForm({ ...examForm, correctIdx: Number(e.target.value) })} className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                          <option value={0}>Correct: Option A</option>
                          <option value={1}>Correct: Option B</option>
                          <option value={2}>Correct: Option C</option>
                          <option value={3}>Correct: Option D</option>
                        </select>
                        <button type="button" onClick={handleAddDraftQuestion} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-800 text-blue-900 dark:text-blue-300 text-xs font-semibold cursor-pointer">
                          <Plus className="w-3.5 h-3.5" /> Add Question
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                        Publish Exam
                      </button>
                    </div>
                  </form>

                  <div className="space-y-3">
                    {exams.map((ex) => (
                      <div key={ex.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm">{ex.title}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {ex.className} · {ex.subject} · {ex.questions.length} Qs · {ex.durationMinutes} min · -{ex.negativeMarking} neg · {ex.published ? 'Published' : 'Draft'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={async () => {
                              await updateDoc(doc(db, 'exams', ex.id), { published: !ex.published, updatedAt: serverTimestamp() });
                              await loadAllAdminData();
                            }}
                            className="px-3 py-1.5 rounded-lg border border-blue-800 text-blue-900 dark:text-blue-300 text-xs font-semibold cursor-pointer"
                          >
                            {ex.published ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            onClick={async () => {
                              await deleteDoc(doc(db, 'exams', ex.id));
                              await loadAllAdminData();
                            }}
                            className="text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* EXAM RESULTS */}
              {tab === 'results' && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl font-bold">Student Exam Results</h2>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Student</th>
                          <th className="px-4 py-3 font-semibold">Exam</th>
                          <th className="px-4 py-3 font-semibold text-right">Score</th>
                          <th className="px-4 py-3 font-semibold text-right">%</th>
                          <th className="px-4 py-3 font-semibold text-right">C / W / U</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {results.map((r) => (
                          <tr key={r.id}>
                            <td className="px-4 py-3 font-medium">{r.studentName}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{r.examTitle}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">{r.score}/{r.totalMarks}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-bold">{r.percentage}%</td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{r.correctCount}/{r.wrongCount}/{r.unattemptedCount}</td>
                          </tr>
                        ))}
                        {results.length === 0 && (
                          <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No exam attempts recorded yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ANNOUNCEMENTS */}
              {tab === 'announcements' && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-bold">Announcements</h2>
                  <form onSubmit={handleAddAnnouncement} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                    <input required placeholder="Announcement Title *" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <textarea required rows={3} placeholder="Message *" value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <div className="flex flex-wrap items-center gap-3">
                      <select value={annForm.category} onChange={(e) => setAnnForm({ ...annForm, category: e.target.value as AnnouncementCategory })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        <option value="general">General</option>
                        <option value="admission">Admission</option>
                        <option value="exam">Exam</option>
                        <option value="holiday">Holiday</option>
                        <option value="event">Event</option>
                      </select>
                      <input placeholder="Target Class" value={annForm.targetClass} onChange={(e) => setAnnForm({ ...annForm, targetClass: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                      <label className="flex items-center gap-2 text-xs font-medium">
                        <input type="checkbox" checked={annForm.pinned} onChange={(e) => setAnnForm({ ...annForm, pinned: e.target.checked })} /> Pin to top
                      </label>
                      <button type="submit" className="ml-auto px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">Post Notice</button>
                    </div>
                  </form>
                  <div className="space-y-2.5">
                    {announcements.map((a) => (
                      <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm">{a.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{a.message}</p>
                        </div>
                        <button onClick={async () => { await deleteDoc(doc(db, 'announcements', a.id)); await loadAllAdminData(); }} className="text-red-600 self-start cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ACHIEVEMENTS */}
              {tab === 'achievements' && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-bold">Student Achievements</h2>
                  <form onSubmit={handleAddAchievement} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input required placeholder="Student Name *" value={achForm.studentName} onChange={(e) => setAchForm({ ...achForm, studentName: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Marks / Score (e.g. 96.83%)" value={achForm.score} onChange={(e) => setAchForm({ ...achForm, score: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Title (e.g. District Topper)" value={achForm.title} onChange={(e) => setAchForm({ ...achForm, title: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Rank (e.g. UP State Rank 6)" value={achForm.rankText} onChange={(e) => setAchForm({ ...achForm, rankText: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Class / Board" value={achForm.className} onChange={(e) => setAchForm({ ...achForm, className: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input required placeholder="Session (e.g. 2025–26)" value={achForm.session} onChange={(e) => setAchForm({ ...achForm, session: e.target.value })} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                      <button type="submit" className="px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">Add Achievement</button>
                    </div>
                  </form>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {achievements.map((ach) => (
                      <div key={ach.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between gap-3">
                        <div>
                          <p className="font-display font-bold">{ach.studentName} — {ach.score}</p>
                          <p className="text-xs text-blue-800 dark:text-blue-400">{ach.title} · {ach.rankText}</p>
                          <p className="text-xs text-slate-500">{ach.className} · {ach.board} · {ach.session}</p>
                        </div>
                        <button onClick={async () => { await deleteDoc(doc(db, 'achievements', ach.id)); await loadAllAdminData(); }} className="text-red-600 self-start cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* INQUIRIES */}
              {tab === 'inquiries' && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl font-bold">Website Inquiries</h2>
                  <div className="space-y-3">
                    {inquiries.map((inq) => (
                      <div key={inq.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5 text-sm">
                          <p className="font-semibold">{inq.name} · {inq.mobile} ({inq.className})</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400">{inq.message}</p>
                        </div>
                        <select
                          value={inq.status}
                          onChange={async (e) => {
                            await updateDoc(doc(db, 'inquiries', inq.id), { status: e.target.value });
                            await loadAllAdminData();
                          }}
                          className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>
                    ))}
                    {inquiries.length === 0 && (
                      <p className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
                        No contact inquiries yet.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* AI STUDIO */}
              {tab === 'ai' && <AiToolsPanel role="admin" onSaveAsExam={handleSaveAiExam} />}
            </>
          )}
        </main>
      </div>

      <ReceiptModal fee={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
    </div>
  );
};
