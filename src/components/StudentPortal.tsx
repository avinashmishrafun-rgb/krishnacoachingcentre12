import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  User,
  CalendarCheck,
  IndianRupee,
  ClipboardList,
  BarChart3,
  BookOpen,
  Bell,
  Sparkles,
  LogOut,
  Home,
  Sun,
  Moon,
  Menu,
  X,
  Printer,
  Shield,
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
import { INSTITUTE } from '../lib/constants';
import { AiToolsPanel } from './AiToolsPanel';
import { ExamRunner } from './ExamRunner';
import { ReceiptModal } from './ReceiptModal';
import type {
  AnnouncementRecord,
  AttendanceRecord,
  ExamResultRecord,
  FeeRecord,
  OnlineExamRecord,
  StudentRecord,
  StudyMaterialRecord,
} from '../types';

type StudentTab =
  | 'overview'
  | 'profile'
  | 'attendance'
  | 'fees'
  | 'exams'
  | 'results'
  | 'materials'
  | 'announcements'
  | 'ai';

interface StudentPortalProps {
  onGoHome: () => void;
  onSwitchToAdmin?: () => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({ onGoHome, onSwitchToAdmin }) => {
  const { user, profile, isAdmin, refreshProfile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [tab, setTab] = useState<StudentTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [studentRecord, setStudentRecord] = useState<StudentRecord | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [exams, setExams] = useState<OnlineExamRecord[]>([]);
  const [results, setResults] = useState<ExamResultRecord[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeExam, setActiveExam] = useState<OnlineExamRecord | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<FeeRecord | null>(null);
  const [readingMaterial, setReadingMaterial] = useState<StudyMaterialRecord | null>(null);
  const [matFilter, setMatFilter] = useState('All');

  // Editable Profile fields
  const [editName, setEditName] = useState(profile?.displayName || '');
  const [editMobile, setEditMobile] = useState(profile?.mobile || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    setEditName(profile?.displayName || user?.displayName || '');
    setEditMobile(profile?.mobile || '');
  }, [profile, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const uid = user.uid;

    async function loadStudentPortalData() {
      setLoading(true);
      try {
        const [stuSnap, attSnap, feeSnap, examSnap, resSnap, matSnap, annSnap] = await Promise.all([
          getDocs(query(collection(db, 'students'), where('userId', '==', uid), limit(1))),
          getDocs(query(collection(db, 'attendance'), where('userId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'fees'), where('userId', '==', uid), limit(50))),
          getDocs(query(collection(db, 'exams'), where('published', '==', true), limit(30))),
          getDocs(query(collection(db, 'exam_results'), where('studentUid', '==', uid), limit(50))),
          getDocs(query(collection(db, 'materials'), limit(50))),
          getDocs(query(collection(db, 'announcements'), limit(20))),
        ]);

        if (!active) return;

        if (!stuSnap.empty) {
          setStudentRecord({ id: stuSnap.docs[0].id, ...(stuSnap.docs[0].data() as Omit<StudentRecord, 'id'>) });
        } else {
          setStudentRecord(null);
        }

        const attRows = attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) }));
        attRows.sort((a, b) => b.date.localeCompare(a.date));
        setAttendance(attRows);

        const feeRows = feeSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeeRecord, 'id'>) }));
        feeRows.sort((a, b) => b.month.localeCompare(a.month));
        setFees(feeRows);

        setExams(examSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OnlineExamRecord, 'id'>) })));
        setResults(resSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResultRecord, 'id'>) })));
        setMaterials(matSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyMaterialRecord, 'id'>) })));
        const annRows = annSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) }));
        annRows.sort((a, b) => Number(b.pinned) - Number(a.pinned));
        setAnnouncements(annRows);
      } catch (err) {
        console.error('Student portal load warning:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadStudentPortalData();
    return () => {
      active = false;
    };
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMsg('');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: editName.trim().slice(0, 120),
        mobile: editMobile.trim().slice(0, 20),
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitExamResult = async (payload: Omit<ExamResultRecord, 'id' | 'createdAt'>) => {
    try {
      const ref = await addDoc(collection(db, 'exam_results'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
      setResults((prev) => [{ id: ref.id, ...payload }, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'exam_results');
    }
  };

  const totalPresent = attendance.filter((a) => a.status === 'present' || a.status === 'late').length;
  const attendancePct = attendance.length > 0 ? Math.round((totalPresent / attendance.length) * 100) : 0;
  const pendingFeeTotal = fees.reduce((acc, f) => acc + f.balanceAmount, 0);
  const avgScore =
    results.length > 0
      ? Math.round(results.reduce((acc, r) => acc + r.percentage, 0) / results.length)
      : 0;

  const navItems: { id: StudentTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'fees', label: 'Fee Status', icon: IndianRupee },
    { id: 'exams', label: 'Online Tests', icon: ClipboardList },
    { id: 'results', label: 'Test Results', icon: BarChart3 },
    { id: 'materials', label: 'Study Materials', icon: BookOpen },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'ai', label: 'AI Teacher', icon: Sparkles },
  ];

  const chartData = results.slice(0, 8).map((r) => ({
    name: r.subject.slice(0, 10),
    percentage: r.percentage,
  }));

  const filteredMaterials =
    matFilter === 'All' ? materials : materials.filter((m) => m.subject === matFilter);
  const subjectFilters = ['All', ...Array.from(new Set(materials.map((m) => m.subject)))];

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        <div className="px-4 pt-5 pb-3 border-b border-slate-200 dark:border-slate-800">
          <p className="font-display text-base font-bold text-blue-900 dark:text-blue-300">
            {INSTITUTE.name}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Student Learning Portal</p>
        </div>

        <nav className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id && !activeExam;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setActiveExam(null);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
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

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
        {isAdmin && onSwitchToAdmin && (
          <button
            onClick={onSwitchToAdmin}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            Admin Dashboard
          </button>
        )}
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
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen overflow-y-auto no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-white dark:bg-slate-900 h-full shadow-xl overflow-y-auto">
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-slate-950/50"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen((v) => !v)}
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Toggle sidebar"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="truncate">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Student Portal / {activeExam ? 'Active Exam' : navItems.find((n) => n.id === tab)?.label}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate max-w-[180px]">
              {studentRecord?.name || profile?.displayName || user?.email}
            </p>
            <p className="text-[11px] text-slate-500 font-mono tabular-nums">
              {studentRecord?.studentId || 'Account Pending Link'}
            </p>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
                ))}
              </div>
            </div>
          ) : activeExam ? (
            <ExamRunner
              exam={activeExam}
              studentUid={user?.uid || ''}
              studentName={studentRecord?.name || profile?.displayName || user?.email || 'Student'}
              studentId={studentRecord?.studentId || 'PORTAL'}
              onExit={() => setActiveExam(null)}
              onSubmitResult={handleSubmitExamResult}
            />
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                      Welcome, {studentRecord?.name || profile?.displayName || 'Student'}
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {studentRecord
                        ? `${studentRecord.className} · ${studentRecord.board} · Student ID: ${studentRecord.studentId}`
                        : 'You are signed in. Ask the Admin to link your Student ID for attendance and fee records — meanwhile you have full access to Online Tests, Notes, and AI Teacher.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Attendance</p>
                      <p className="font-mono text-2xl font-bold text-blue-900 dark:text-blue-300 mt-1 tabular-nums">
                        {attendance.length > 0 ? `${attendancePct}%` : '—'}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Pending Fees</p>
                      <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                        ₹{pendingFeeTotal.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Tests Attempted</p>
                      <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                        {results.length}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Average Score</p>
                      <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                        {results.length > 0 ? `${avgScore}%` : '—'}
                      </p>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        Performance Trend
                      </h2>
                      {chartData.length > 0 ? (
                        <div className="h-56">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Bar dataKey="percentage" fill="#1e40af" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-slate-500">
                          <p>No exams attempted yet.</p>
                          <button
                            onClick={() => setTab('exams')}
                            className="mt-3 px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            Take an Online Test
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        Latest Announcements
                      </h2>
                      {announcements.length === 0 ? (
                        <p className="text-sm text-slate-500">No announcements posted yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                          {announcements.slice(0, 4).map((a) => (
                            <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white">{a.title}</p>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">{a.message}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PROFILE */}
              {tab === 'profile' && (
                <div className="max-w-2xl space-y-6">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Personal Profile
                  </h2>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                    {studentRecord && (
                      <div className="grid sm:grid-cols-2 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">Student ID</p>
                          <p className="font-mono font-bold tabular-nums">{studentRecord.studentId}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Class & Board</p>
                          <p className="font-semibold">{studentRecord.className} · {studentRecord.board}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Father’s Name</p>
                          <p>{studentRecord.fatherName}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Subjects</p>
                          <p>{studentRecord.subjects.join(', ')}</p>
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      {profileMsg && (
                        <p className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          {profileMsg}
                        </p>
                      )}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Display Name
                        </label>
                        <input
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Mobile Number
                        </label>
                        <input
                          value={editMobile}
                          onChange={(e) => setEditMobile(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Email (Verified Account)
                        </label>
                        <input
                          disabled
                          value={user?.email || ''}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-5 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                      >
                        {savingProfile ? 'Saving...' : 'Save Changes'}
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* ATTENDANCE */}
              {tab === 'attendance' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                        My Attendance
                      </h2>
                      <p className="text-sm text-slate-500">
                        Total classes recorded: {attendance.length} · Present rate: {attendancePct}%
                      </p>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    {attendance.length === 0 ? (
                      <p className="p-8 text-center text-sm text-slate-500">
                        No attendance entries linked to your account yet.
                      </p>
                    ) : (
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Date</th>
                            <th className="px-4 py-3 font-semibold">Class</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 font-semibold">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {attendance.map((a) => (
                            <tr key={a.id}>
                              <td className="px-4 py-3 font-mono tabular-nums">{a.date}</td>
                              <td className="px-4 py-3">{a.className}</td>
                              <td className="px-4 py-3 capitalize font-semibold">
                                <span
                                  className={
                                    a.status === 'present'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : a.status === 'late'
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-red-700 dark:text-red-400'
                                  }
                                >
                                  {a.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-500">{a.remarks || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* FEES */}
              {tab === 'fees' && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Fee Status & Receipts
                  </h2>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    {fees.length === 0 ? (
                      <p className="p-8 text-center text-sm text-slate-500">
                        No fee records linked to your account yet.
                      </p>
                    ) : (
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Receipt</th>
                            <th className="px-4 py-3 font-semibold">Month</th>
                            <th className="px-4 py-3 font-semibold text-right">Total</th>
                            <th className="px-4 py-3 font-semibold text-right">Paid</th>
                            <th className="px-4 py-3 font-semibold text-right">Balance</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {fees.map((f) => (
                            <tr key={f.id}>
                              <td className="px-4 py-3 font-mono text-xs tabular-nums">{f.receiptNumber}</td>
                              <td className="px-4 py-3 font-mono tabular-nums">{f.month}</td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">₹{f.totalAmount}</td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">₹{f.paidAmount}</td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums text-red-700 dark:text-red-400">₹{f.balanceAmount}</td>
                              <td className="px-4 py-3 capitalize font-semibold">{f.status}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => setSelectedReceipt(f)}
                                  className="text-xs font-semibold text-blue-800 dark:text-blue-400 hover:underline cursor-pointer"
                                >
                                  Receipt
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* ONLINE EXAMS */}
              {tab === 'exams' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      Online Examinations
                    </h2>
                    <p className="text-sm text-slate-500">
                      Timed MCQ assessments with automatic evaluation and negative marking analysis.
                    </p>
                  </div>
                  {exams.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
                      No published online exams are available right now. Check back soon or practice with the AI Quiz Generator!
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-5">
                      {exams.map((ex) => (
                        <div
                          key={ex.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-1.5">
                            <p className="text-xs text-blue-800 dark:text-blue-400 font-medium">
                              {ex.className} · {ex.board} · {ex.subject}
                            </p>
                            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                              {ex.title}
                            </h3>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {ex.questions.length} Questions · {ex.durationMinutes} min · +{ex.marksPerQuestion} / -{ex.negativeMarking}
                            </p>
                          </div>
                          <button
                            onClick={() => setActiveExam(ex)}
                            className="w-full py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold cursor-pointer"
                          >
                            Start Examination
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TEST RESULTS */}
              {tab === 'results' && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Test Results & Performance Report
                  </h2>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    {results.length === 0 ? (
                      <p className="p-8 text-center text-sm text-slate-500">
                        Attempt an online exam to view your detailed scorecard here.
                      </p>
                    ) : (
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Exam Title</th>
                            <th className="px-4 py-3 font-semibold">Subject</th>
                            <th className="px-4 py-3 font-semibold text-right">Score</th>
                            <th className="px-4 py-3 font-semibold text-right">%</th>
                            <th className="px-4 py-3 font-semibold text-right">Correct / Wrong</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {results.map((r) => (
                            <tr key={r.id}>
                              <td className="px-4 py-3 font-medium">{r.examTitle}</td>
                              <td className="px-4 py-3 text-slate-500">{r.subject}</td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                                {r.score}/{r.totalMarks}
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-blue-900 dark:text-blue-300">
                                {r.percentage}%
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums text-xs">
                                <span className="text-emerald-700 dark:text-emerald-400">{r.correctCount}</span>
                                {' / '}
                                <span className="text-red-700 dark:text-red-400">{r.wrongCount}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* STUDY MATERIALS */}
              {tab === 'materials' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      Study Materials & Notes
                    </h2>
                    <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
                      {subjectFilters.map((sf) => (
                        <button
                          key={sf}
                          onClick={() => setMatFilter(sf)}
                          className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                            matFilter === sf
                              ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {sf}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    {filteredMaterials.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-3"
                      >
                        <div>
                          <p className="text-xs text-blue-800 dark:text-blue-400 font-medium">
                            {m.className} · {m.subject} · {m.medium}
                          </p>
                          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-1">
                            {m.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{m.summary}</p>
                        </div>
                        <button
                          onClick={() => setReadingMaterial(m)}
                          className="inline-flex items-center justify-center gap-2 py-2 rounded-lg border border-blue-800 dark:border-blue-500 text-blue-900 dark:text-blue-300 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Open & Download / Print
                        </button>
                      </div>
                    ))}
                    {filteredMaterials.length === 0 && (
                      <p className="text-sm text-slate-500">No study materials found.</p>
                    )}
                  </div>
                </div>
              )}

              {/* ANNOUNCEMENTS */}
              {tab === 'announcements' && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Announcements
                  </h2>
                  <div className="space-y-3">
                    {announcements.map((a) => (
                      <div
                        key={a.id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5"
                      >
                        <p className="text-xs text-blue-800 dark:text-blue-400 font-medium capitalize">
                          {a.category} · {a.targetClass} {a.pinned ? '· Pinned' : ''}
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                          {a.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">{a.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AI TEACHER */}
              {tab === 'ai' && <AiToolsPanel role="student" />}
            </>
          )}
        </main>
      </div>

      <ReceiptModal fee={selectedReceipt} onClose={() => setSelectedReceipt(null)} />

      {readingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden print-only-area">
            <div className="flex items-start justify-between gap-4 px-6 py-4 bg-blue-900 text-white">
              <div>
                <p className="text-xs text-blue-200">
                  {readingMaterial.className} · {readingMaterial.subject} · {readingMaterial.medium}
                </p>
                <h3 className="font-display text-lg font-bold">{readingMaterial.title}</h3>
              </div>
              <button onClick={() => setReadingMaterial(null)} className="no-print p-1 hover:bg-blue-800 rounded cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 max-h-[68vh] overflow-y-auto academic-prose text-slate-800 dark:text-slate-200">
              <ReactMarkdown>{readingMaterial.content}</ReactMarkdown>
            </div>
            <div className="no-print px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
