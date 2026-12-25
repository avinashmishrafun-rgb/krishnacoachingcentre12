import React, { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ArrowLeft,
} from 'lucide-react';
import type { ExamResultRecord, OnlineExamRecord } from '../types';

interface ExamRunnerProps {
  exam: OnlineExamRecord;
  studentUid: string;
  studentName: string;
  studentId: string;
  onExit: () => void;
  onSubmitResult: (result: Omit<ExamResultRecord, 'id' | 'createdAt'>) => Promise<void>;
}

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  exam,
  studentUid,
  studentName,
  studentId,
  onExit,
  onSubmitResult,
}) => {
  const totalSeconds = Math.max(60, exam.durationMinutes * 60);
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() => exam.questions.map(() => -1));
  const [marked, setMarked] = useState<boolean[]>(() => exam.questions.map(() => false));
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<Omit<ExamResultRecord, 'id' | 'createdAt'> | null>(null);

  const finalizeExam = useCallback(async () => {
    if (submitted || submitting) return;
    setSubmitting(true);

    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;

    exam.questions.forEach((q, i) => {
      const sel = answers[i];
      if (sel === -1 || sel === undefined) {
        unattemptedCount += 1;
      } else if (sel === q.correctAnswerIndex) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    });

    const totalMarks = exam.questions.length * exam.marksPerQuestion;
    const negativeMarksDeducted = Number((wrongCount * exam.negativeMarking).toFixed(2));
    const score = Number((correctCount * exam.marksPerQuestion - negativeMarksDeducted).toFixed(2));
    const percentage = totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(1)) : 0;

    const payload: Omit<ExamResultRecord, 'id' | 'createdAt'> = {
      examId: exam.id,
      examTitle: exam.title,
      subject: exam.subject,
      className: exam.className,
      studentUid,
      studentName,
      studentId,
      score,
      totalMarks,
      percentage,
      correctCount,
      wrongCount,
      unattemptedCount,
      negativeMarksDeducted,
      timeTakenSeconds: totalSeconds - timeLeft,
      selectedAnswers: answers,
      published: true,
    };

    try {
      await onSubmitResult(payload);
    } catch (err) {
      console.error('Could not persist exam result:', err);
    }
    setSummary(payload);
    setSubmitted(true);
    setSubmitting(false);
  }, [answers, exam, onSubmitResult, studentId, studentName, studentUid, submitted, submitting, timeLeft, totalSeconds]);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void finalizeExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted, finalizeExam]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (submitted && summary) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Exam Result & Performance Analysis
          </h2>
          <button
            onClick={onExit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Exams
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <p className="text-xs font-medium text-blue-800 dark:text-blue-400">{exam.subject} · {exam.className}</p>
          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
            {exam.title}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500">Score</p>
              <p className="font-mono text-2xl font-bold text-blue-900 dark:text-blue-300 tabular-nums">
                {summary.score}/{summary.totalMarks}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Percentage</p>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {summary.percentage}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Correct</p>
              <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {summary.correctCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Wrong (-{summary.negativeMarksDeducted})</p>
              <p className="font-mono text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums">
                {summary.wrongCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Unattempted</p>
              <p className="font-mono text-2xl font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                {summary.unattemptedCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Question-by-Question Review
          </h4>
          {exam.questions.map((q, idx) => {
            const sel = summary.selectedAnswers[idx];
            const isCorrect = sel === q.correctAnswerIndex;
            const isSkipped = sel === -1 || sel === undefined;
            return (
              <div
                key={q.id || idx}
                className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  {isSkipped ? (
                    <MinusCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  ) : isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Q{idx + 1}. {q.question}
                  </p>
                </div>
                <div className="pl-6 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <p>
                    Your answer:{' '}
                    <span className="font-semibold text-slate-900 dark:text-slate-200">
                      {isSkipped ? 'Not Attempted' : q.options[sel]}
                    </span>
                  </p>
                  <p>
                    Correct answer:{' '}
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {q.options[q.correctAnswerIndex]}
                    </span>
                  </p>
                  {q.explanation && <p className="text-slate-500 italic">{q.explanation}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const question = exam.questions[currentIdx];
  const answeredCount = answers.filter((a) => a !== -1).length;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {exam.subject} · {exam.className} · +{exam.marksPerQuestion} / -{exam.negativeMarking}
          </p>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {exam.title}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-mono text-sm font-bold tabular-nums border ${
              timeLeft < 120
                ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                : 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            {formatTime(timeLeft)}
          </div>
          <button
            onClick={finalizeExam}
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Exam'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Question Card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-blue-900 dark:text-blue-300 tabular-nums">
                Question {currentIdx + 1} of {exam.questions.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMarked((prev) => prev.map((m, i) => (i === currentIdx ? !m : m)))
                }
                className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                  marked[currentIdx]
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {marked[currentIdx] ? 'Marked for Review' : 'Mark for Review'}
              </button>
            </div>

            <p className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
              {question.question}
            </p>

            <div className="space-y-2.5">
              {question.options.map((opt, oi) => {
                const isSelected = answers[currentIdx] === oi;
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => prev.map((a, i) => (i === currentIdx ? oi : a)))
                    }
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <span className="font-mono text-xs mr-2.5 opacity-75">
                      {String.fromCharCode(65 + oi)}.
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                setAnswers((prev) => prev.map((a, i) => (i === currentIdx ? -1 : a)))
              }
              className="text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
            >
              Clear Answer
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={currentIdx === exam.questions.length - 1}
                onClick={() =>
                  setCurrentIdx((i) => Math.min(exam.questions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-blue-800 text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Question Palette */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Question Palette</h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {answeredCount}/{exam.questions.length} Answered
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {exam.questions.map((q, i) => {
              const isCurrent = i === currentIdx;
              const isAns = answers[i] !== -1;
              const isMark = marked[i];
              let cls =
                'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950';
              if (isMark) {
                cls = 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300';
              } else if (isAns) {
                cls = 'border-emerald-600 bg-emerald-600 text-white';
              }
              return (
                <button
                  key={q.id || i}
                  type="button"
                  onClick={() => setCurrentIdx(i)}
                  className={`h-10 rounded-lg border font-mono text-xs font-semibold tabular-nums cursor-pointer ${cls} ${
                    isCurrent ? 'ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-slate-900' : ''
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <p><span className="font-semibold text-emerald-700 dark:text-emerald-400">Green:</span> Answered</p>
            <p><span className="font-semibold text-amber-700 dark:text-amber-400">Amber:</span> Marked for review</p>
            <p><span className="font-semibold text-slate-700 dark:text-slate-300">Light:</span> Not answered</p>
          </div>

          <button
            onClick={onExit}
            className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
          >
            Exit Without Submitting
          </button>
        </div>
      </div>
    </div>
  );
};
