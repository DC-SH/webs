import { useEffect, useState } from 'react';
import { Brain, Clock, CheckCircle, AlertCircle, Play } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import type { Quiz, Question } from '../../lib/types';

interface QuizWithAttempt extends Quiz {
  subjects?: { name: string; color: string };
  attempt?: { score: number; max_score: number; is_completed: boolean; submitted_at: string | null };
  question_count?: number;
}

export function StudentQuizzes() {
  const { profile } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizWithAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<QuizWithAttempt | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resultModal, setResultModal] = useState<{ score: number; max: number } | null>(null);

  const fetchData = async () => {
    if (!profile) return;
    const { data: enrollments } = await supabase.from('student_subjects').select('subject_id').eq('student_id', profile.id);
    const subjectIds = enrollments?.map(e => e.subject_id) || [];
    if (subjectIds.length === 0) { setLoading(false); return; }

    const { data: quizData } = await supabase.from('quizzes').select('*, subjects(name, color)').in('subject_id', subjectIds).eq('is_published', true);
    const { data: attemptData } = await supabase.from('quiz_attempts').select('*').eq('student_id', profile.id);

    const enriched = await Promise.all((quizData || []).map(async q => {
      const attempt = attemptData?.find(a => a.quiz_id === q.id && a.is_completed);
      const { count } = await supabase.from('questions').select('id', { count: 'exact', head: true }).eq('quiz_id', q.id);
      return {
        ...q,
        attempt: attempt ? { score: attempt.score || 0, max_score: attempt.max_score || 0, is_completed: attempt.is_completed, submitted_at: attempt.submitted_at } : undefined,
        question_count: count || 0,
      };
    }));
    setQuizzes(enriched as QuizWithAttempt[]);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [profile]);

  useEffect(() => {
    if (!timeLeft || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft(t => (t || 0) - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && activeQuiz) submitQuiz();
  }, [timeLeft, activeQuiz]);

  const startQuiz = async (quiz: QuizWithAttempt) => {
    const { data } = await supabase.from('questions').select('*').eq('quiz_id', quiz.id).order('order_index');
    setQuestions(data || []);
    setAnswers({});
    setActiveQuiz(quiz);
    if (quiz.time_limit_minutes) setTimeLeft(quiz.time_limit_minutes * 60);
  };

  const submitQuiz = async () => {
    if (!activeQuiz || !profile) return;
    setSubmitting(true);
    let score = 0;
    let maxScore = 0;
    (questions || []).forEach(q => {
      maxScore += q.points;
      if (answers[q.id] === q.correct_answer) score += q.points;
    });
    await supabase.from('quiz_attempts').insert({
      student_id: profile.id, quiz_id: activeQuiz.id,
      answers, score, max_score: maxScore, is_completed: true, submitted_at: new Date().toISOString(),
    });
    setSubmitting(false);
    setActiveQuiz(null);
    setTimeLeft(null);
    setResultModal({ score, max: maxScore });
    await fetchData();
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  if (activeQuiz) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-900">{activeQuiz.title}</h2>
            <p className="text-sm text-gray-500">{questions.length} questions · {Object.keys(answers).length} answered</p>
          </div>
          <div className="flex items-center gap-3">
            {timeLeft !== null && (
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-mono font-semibold ${timeLeft < 120 ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-700'}`}>
                <Clock size={14} />
                {formatTime(timeLeft)}
              </div>
            )}
            <Button onClick={submitQuiz} loading={submitting} variant="secondary">Submit Quiz</Button>
          </div>
        </div>

        <div className="space-y-4">
          {questions.map((q, i) => (
            <div key={q.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <div className="flex items-start gap-3 mb-4">
                <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <p className="text-gray-900 font-medium text-sm flex-1">{q.question_text}</p>
                <span className="text-xs text-gray-400 flex-shrink-0">{q.points} pt{q.points !== 1 ? 's' : ''}</span>
              </div>
              {q.question_type === 'multiple_choice' && q.options && (
                <div className="grid grid-cols-1 gap-2 ml-10">
                  {(q.options as string[]).map((opt, j) => (
                    <button
                      key={j}
                      onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}
                      className={`px-4 py-3 rounded-lg border text-sm text-left transition-all ${
                        answers[q.id] === opt
                          ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <span className="font-mono text-xs text-gray-400 mr-2">{['A', 'B', 'C', 'D'][j]}.</span>
                      {opt}
                    </button>
                  ))}
                </div>
              )}
              {q.question_type === 'true_false' && (
                <div className="flex gap-3 ml-10">
                  {['True', 'False'].map(opt => (
                    <button
                      key={opt}
                      onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}
                      className={`flex-1 py-3 rounded-lg border text-sm font-medium transition-all ${
                        answers[q.id] === opt
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
              {q.question_type === 'short_answer' && (
                <input
                  type="text"
                  value={answers[q.id] || ''}
                  onChange={e => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Type your answer..."
                  className="ml-10 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end pb-6">
          <Button onClick={submitQuiz} loading={submitting} size="lg">Submit Quiz</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Quizzes</h1>
        <p className="text-gray-500 text-sm mt-1">Assessment hub — your pending and completed quizzes</p>
      </div>

      {quizzes.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 text-center">
          <Brain size={48} className="text-gray-200 mx-auto mb-4" />
          <p className="text-gray-400">No quizzes available yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {quizzes.map(q => (
            <div key={q.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              <div className="h-1.5" style={{ backgroundColor: q.subjects?.color || '#2563EB' }} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{q.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{q.subjects?.name}</p>
                  </div>
                  {q.attempt ? (
                    <CheckCircle size={18} className="text-emerald-500 flex-shrink-0 ml-2" />
                  ) : (
                    <AlertCircle size={18} className="text-amber-400 flex-shrink-0 ml-2" />
                  )}
                </div>
                <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                  <span>{q.question_count} questions</span>
                  {q.time_limit_minutes && (
                    <>
                      <span>·</span>
                      <span className="flex items-center gap-1"><Clock size={11} />{q.time_limit_minutes} min</span>
                    </>
                  )}
                </div>
                {q.attempt ? (
                  <div className="mt-4 pt-3 border-t border-gray-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-gray-500">Score</span>
                      <span className="text-sm font-bold text-gray-900">{q.attempt.score}/{q.attempt.max_score}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${q.attempt.max_score > 0 && (q.attempt.score / q.attempt.max_score) >= 0.7 ? 'bg-emerald-500' : 'bg-amber-400'}`}
                        style={{ width: `${q.attempt.max_score > 0 ? (q.attempt.score / q.attempt.max_score) * 100 : 0}%` }}
                      />
                    </div>
                    <p className="text-xs text-emerald-600 font-medium mt-1.5">
                      {q.attempt.max_score > 0 ? Math.round((q.attempt.score / q.attempt.max_score) * 100) : 0}% — Completed
                    </p>
                  </div>
                ) : (
                  <Button className="w-full mt-4" size="sm" icon={<Play size={14} />} onClick={() => startQuiz(q)}>
                    Start Quiz
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!resultModal}
        onClose={() => setResultModal(null)}
        title="Quiz Completed!"
      >
        {resultModal && (
          <div className="text-center py-4">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 ${
              resultModal.max > 0 && (resultModal.score / resultModal.max) >= 0.7 ? 'bg-emerald-100' : 'bg-amber-100'
            }`}>
              <span className={`text-3xl font-bold ${
                resultModal.max > 0 && (resultModal.score / resultModal.max) >= 0.7 ? 'text-emerald-600' : 'text-amber-600'
              }`}>
                {resultModal.max > 0 ? Math.round((resultModal.score / resultModal.max) * 100) : 0}%
              </span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-1">
              {resultModal.max > 0 && (resultModal.score / resultModal.max) >= 0.7 ? 'Great job!' : 'Keep practicing!'}
            </h3>
            <p className="text-gray-500 text-sm mb-4">
              You scored <strong>{resultModal.score}</strong> out of <strong>{resultModal.max}</strong> points
            </p>
            <Button onClick={() => setResultModal(null)}>Continue</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
