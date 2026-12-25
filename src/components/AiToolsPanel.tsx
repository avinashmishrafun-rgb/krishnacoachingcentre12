import React, { useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen,
  FileText,
  GraduationCap,
  HelpCircle,
  ListChecks,
  Loader2,
  Printer,
  Copy,
  Check,
  Upload,
  AlertCircle,
  PlayCircle,
  PlusCircle,
  X,
} from 'lucide-react';
import type { AiToolId, ExamQuestion } from '../types';
import { BOARD_OPTIONS, CLASS_OPTIONS, SUBJECT_OPTIONS } from '../lib/constants';

interface AiToolsPanelProps {
  role: 'admin' | 'student';
  onSaveAsExam?: (payload: {
    title: string;
    subject: string;
    className: string;
    board: string;
    questions: ExamQuestion[];
  }) => Promise<void>;
}

const TOOL_LIST: { id: AiToolId; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'teacher', label: 'AI Teacher', hint: 'Explain concepts step by step', icon: GraduationCap },
  { id: 'notes', label: 'Notes Generator', hint: 'Chapter-wise revision notes', icon: BookOpen },
  { id: 'paper', label: 'Question Paper', hint: 'Printable exam papers & scheme', icon: FileText },
  { id: 'mcq', label: 'MCQ Generator', hint: 'Practice MCQs with answers', icon: ListChecks },
  { id: 'homework', label: 'Homework Help', hint: 'Guided homework solutions', icon: HelpCircle },
  { id: 'doubt', label: 'Doubt Solver', hint: 'Text or photo doubt resolution', icon: Upload },
  { id: 'quiz', label: 'Quiz Generator', hint: 'Interactive graded quiz', icon: PlayCircle },
];

export const AiToolsPanel: React.FC<AiToolsPanelProps> = ({ role, onSaveAsExam }) => {
  const [tool, setTool] = useState<AiToolId>('teacher');
  const [language, setLanguage] = useState<'English' | 'Hindi' | 'Bilingual'>('English');
  const [className, setClassName] = useState('Class 10');
  const [board, setBoard] = useState<string>('CBSE');
  const [subject, setSubject] = useState('Mathematics');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Moderate' | 'Board Hard'>('Moderate');
  const [questionCount, setQuestionCount] = useState(5);
  const [totalMarks, setTotalMarks] = useState(40);
  const [prompt, setPrompt] = useState('');
  const [imagePreview, setImagePreview] = useState<string>('');
  const [imageMime, setImageMime] = useState<string>('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resultText, setResultText] = useState('');
  const [resultTitle, setResultTitle] = useState('');
  const [resultQuestions, setResultQuestions] = useState<ExamQuestion[]>([]);
  const [copied, setCopied] = useState(false);

  // Interactive Quiz State
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [savingExam, setSavingExam] = useState(false);
  const [examSavedMsg, setExamSavedMsg] = useState('');

  const activeTool = TOOL_LIST.find((t) => t.id === tool)!;

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 3.5 * 1024 * 1024) {
      setError('Please select an image smaller than 3.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(String(reader.result || ''));
      setImageMime(file.type);
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() && !(tool === 'doubt' && imagePreview)) {
      setError('Please enter a topic, chapter, or question first.');
      return;
    }

    setError('');
    setLoading(true);
    setResultText('');
    setResultQuestions([]);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setExamSavedMsg('');

    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool,
          prompt: prompt.trim(),
          subject,
          className,
          board,
          language,
          difficulty,
          count: questionCount,
          totalMarks,
          imageData: tool === 'doubt' ? imagePreview : '',
          imageMime: tool === 'doubt' ? imageMime : '',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Unable to generate response. Please try again.');
        return;
      }

      if (tool === 'mcq' || tool === 'quiz') {
        setResultTitle(data.title || `${subject} Practice Set`);
        setResultQuestions(Array.isArray(data.questions) ? data.questions : []);
      } else {
        setResultText(data.text || '');
      }
    } catch {
      setError('Network error while connecting to the AI server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!resultText) return;
    navigator.clipboard.writeText(resultText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const handleSaveMcqToExam = async () => {
    if (!onSaveAsExam || resultQuestions.length === 0) return;
    setSavingExam(true);
    setExamSavedMsg('');
    try {
      await onSaveAsExam({
        title: resultTitle || `${className} ${subject} AI Test`,
        subject,
        className,
        board,
        questions: resultQuestions,
      });
      setExamSavedMsg('Saved directly to Online Examinations as a draft exam!');
    } catch (err: any) {
      setError(err?.message || 'Unable to save exam.');
    } finally {
      setSavingExam(false);
    }
  };

  const quizScore = resultQuestions.reduce((acc, q, idx) => {
    return acc + (quizAnswers[idx] === q.correctAnswerIndex ? 1 : 0);
  }, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          AI Teacher & Smart Study Tools
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Powered securely by Google Gemini on our server · Supports English, Hindi (हिंदी), and Bilingual study.
        </p>
      </div>

      {/* Tool Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {TOOL_LIST.map((item) => {
          const Icon = item.icon;
          const active = item.id === tool;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTool(item.id);
                setError('');
                setResultText('');
                setResultQuestions([]);
                setQuizAnswers({});
                setQuizSubmitted(false);
                setExamSavedMsg('');
              }}
              className={`flex flex-col items-start gap-1.5 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-800 border-blue-800 text-white dark:bg-blue-600 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-400 dark:hover:border-blue-700'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-blue-100' : 'text-blue-700 dark:text-blue-400'}`} />
              <span className="text-xs font-semibold leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleGenerate}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5 no-print"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {activeTool.label}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{activeTool.hint}</p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['English', 'Hindi', 'Bilingual'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  language === lang
                    ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lang === 'Hindi' ? 'हिंदी' : lang}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Class
            </label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {CLASS_OPTIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Board / Track
            </label>
            <select
              value={board}
              onChange={(e) => setBoard(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {BOARD_OPTIONS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {(tool === 'mcq' || tool === 'quiz') ? (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Questions ({questionCount})
              </label>
              <input
                type="number"
                min={3}
                max={15}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value) || 5)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          ) : tool === 'paper' ? (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Total Marks
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value) || 40)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="Easy">Easy</option>
                <option value="Moderate">Moderate</option>
                <option value="Board Hard">Board Hard</option>
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            {tool === 'teacher' && 'Which concept or topic should AI Teacher explain?'}
            {tool === 'notes' && 'Enter chapter name or topics for revision notes'}
            {tool === 'paper' && 'List chapters/syllabus to cover in the examination paper'}
            {tool === 'mcq' && 'Topic for multiple-choice questions'}
            {tool === 'homework' && 'Type your homework question'}
            {tool === 'doubt' && 'Describe your doubt (or attach a photo below)'}
            {tool === 'quiz' && 'Enter topic for your interactive quiz'}
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              language === 'Hindi'
                ? 'उदाहरण: द्विघात समीकरण, ओम का नियम, प्रकाश संश्लेषण...'
                : 'e.g. Quadratic Equations discriminant rule, Ohm’s Law derivation, Photosynthesis steps...'
            }
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {tool === 'doubt' && (
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Attach Question Photo
            </button>
            {imagePreview && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200">
                <span>Photo attached</span>
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview('');
                    setImageMime('');
                  }}
                  className="hover:text-red-600 cursor-pointer"
                  aria-label="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Generating...' : `Generate with ${activeTool.label}`}
          </button>
        </div>
      </form>

      {/* Markdown Output (Teacher / Notes / Paper / Homework / Doubt) */}
      {resultText && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden print-only-area">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {activeTool.label} · {className} · {subject} · {language}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-800 text-white text-xs font-medium hover:bg-blue-900 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>
          <div className="p-6 academic-prose text-slate-800 dark:text-slate-200">
            <ReactMarkdown>{resultText}</ReactMarkdown>
          </div>
        </div>
      )}

      {/* Structured Output (MCQ Generator & Interactive Quiz Generator) */}
      {resultQuestions.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {resultTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {resultQuestions.length} Questions · {className} · {subject} · {language}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {role === 'admin' && onSaveAsExam && (
                <button
                  type="button"
                  disabled={savingExam}
                  onClick={handleSaveMcqToExam}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingExam ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlusCircle className="w-3.5 h-3.5" />}
                  Save as Online Exam
                </button>
              )}
              {tool === 'quiz' && quizSubmitted && (
                <div className="text-sm font-bold text-blue-900 dark:text-blue-300 tabular-nums">
                  Score: {quizScore} / {resultQuestions.length}
                </div>
              )}
            </div>
          </div>

          {examSavedMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              {examSavedMsg}
            </div>
          )}

          <div className="space-y-5">
            {resultQuestions.map((q, idx) => {
              const selected = quizAnswers[idx];
              const showSolution = tool === 'mcq' || quizSubmitted;
              return (
                <div
                  key={q.id || idx}
                  className="pb-5 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0 space-y-3"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    <span className="font-mono text-blue-800 dark:text-blue-400 mr-2 tabular-nums">
                      Q{idx + 1}.
                    </span>
                    {q.question}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oi) => {
                      const isCorrect = oi === q.correctAnswerIndex;
                      const isSelected = selected === oi;
                      let btnStyle =
                        'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-blue-400';
                      if (showSolution && isCorrect) {
                        btnStyle =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold';
                      } else if (quizSubmitted && isSelected && !isCorrect) {
                        btnStyle =
                          'border-red-400 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200';
                      } else if (isSelected) {
                        btnStyle =
                          'border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-medium';
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={tool === 'mcq' || quizSubmitted}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [idx]: oi }))}
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${btnStyle} ${
                            tool === 'quiz' && !quizSubmitted ? 'cursor-pointer' : ''
                          }`}
                        >
                          <span className="font-mono text-xs mr-2 opacity-70">
                            {String.fromCharCode(65 + oi)}.
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {showSolution && q.explanation && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 bg-blue-50/70 dark:bg-blue-950/30 rounded-lg px-3.5 py-2">
                      <span className="font-semibold text-blue-900 dark:text-blue-300">Explanation: </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {tool === 'quiz' && !quizSubmitted && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setQuizSubmitted(true)}
                className="px-6 py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold cursor-pointer"
              >
                Submit Quiz & Check Score
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
