import { useEffect, useState, useRef } from 'react';
import { Plus, Brain, Send, Trash2, Eye, EyeOff, Sparkles, ChevronDown, ChevronUp, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import type { Quiz, Subject, QuizQuestion } from '../../lib/types';

interface ChatMessage { role: 'user' | 'assistant'; content: string; }

export function QuizBuilder() {
  const { profile } = useAuth();
  const [quizzes, setQuizzes] = useState<(Quiz & { subjects?: { name: string }; question_count?: number })[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [questionsModal, setQuestionsModal] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedQ, setExpandedQ] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [generatedQuiz, setGeneratedQuiz] = useState<{ title: string; description: string; questions: Omit<QuizQuestion, 'id'>[] } | null>(null);
  const [newQuizForm, setNewQuizForm] = useState({ title: '', description: '', subject_id: '', time_limit_minutes: '', max_attempts: '1', due_date: '' });

  const fetchData = async () => {
    if (!profile) return;
    const [quizzesRes, subjectsRes] = await Promise.all([
      supabase.from('quizzes').select('*, subjects(name)').eq('teacher_id', profile.id).order('created_at', { ascending: false }),
      supabase.from('subjects').select('*').eq('teacher_id', profile.id).eq('is_active', true),
    ]);
    const quizData = quizzesRes.data || [];
    const withCounts = await Promise.all(quizData.map(async q => {
      const { count } = await supabase.from('questions').select('id', { count: 'exact', head: true }).eq('quiz_id', q.id);
      return { ...q, question_count: count || 0 };
    }));
    setQuizzes(withCounts as (Quiz & { subjects?: { name: string }; question_count?: number })[]);
    setSubjects(subjectsRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [profile]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendAiMessage = async () => {
    if (!aiInput.trim() || aiLoading) return;
    const userMsg = aiInput.trim();
    setAiInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setAiLoading(true);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      const res = await fetch(`${supabaseUrl}/functions/v1/generate-quiz`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ prompt: userMsg, history: messages }),
      });
      const data = await res.json();
      if (data.quiz) {
        setGeneratedQuiz(data.quiz);
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `I've generated a quiz titled **"${data.quiz.title}"** with ${data.quiz.questions.length} questions. You can review and save it below.`
        }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: data.message || 'Here is your generated quiz!' }]);
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again or check the edge function setup.' }]);
    }
    setAiLoading(false);
  };

  const saveGeneratedQuiz = async () => {
    if (!generatedQuiz || !newQuizForm.subject_id || !profile) return;
    setSaving(true);
    const { data: quiz } = await supabase.from('quizzes').insert({
      title: generatedQuiz.title,
      description: generatedQuiz.description,
      subject_id: newQuizForm.subject_id,
      teacher_id: profile.id,
      ai_generated: true,
      time_limit_minutes: newQuizForm.time_limit_minutes ? parseInt(newQuizForm.time_limit_minutes) : null,
      max_attempts: parseInt(newQuizForm.max_attempts),
    }).select().single();
    if (quiz) {
      await supabase.from('questions').insert(
        generatedQuiz.questions.map((q, i) => ({ ...q, quiz_id: quiz.id, order_index: i }))
      );
    }
    setSaving(false);
    setAiModalOpen(false);
    setGeneratedQuiz(null);
    setMessages([]);
    await fetchData();
  };

  const createManualQuiz = async () => {
    if (!newQuizForm.title || !newQuizForm.subject_id || !profile) return;
    setSaving(true);
    await supabase.from('quizzes').insert({
      title: newQuizForm.title,
      description: newQuizForm.description || null,
      subject_id: newQuizForm.subject_id,
      teacher_id: profile.id,
      time_limit_minutes: newQuizForm.time_limit_minutes ? parseInt(newQuizForm.time_limit_minutes) : null,
      max_attempts: parseInt(newQuizForm.max_attempts),
      due_date: newQuizForm.due_date || null,
    });
    setSaving(false);
    setCreateModalOpen(false);
    setNewQuizForm({ title: '', description: '', subject_id: '', time_limit_minutes: '', max_attempts: '1', due_date: '' });
    await fetchData();
  };

  const viewQuestions = async (quizId: string) => {
    const { data } = await supabase.from('questions').select('*').eq('quiz_id', quizId).order('order_index');
    setQuizQuestions((data as QuizQuestion[]) || []);
    setQuestionsModal(true);
  };

  const togglePublish = async (quiz: Quiz) => {
    await supabase.from('quizzes').update({ is_published: !quiz.is_published }).eq('id', quiz.id);
    await fetchData();
  };

  const deleteQuiz = async (id: string) => {
    if (!confirm('Delete this quiz and all its questions?')) return;
    await supabase.from('quizzes').delete().eq('id', id);
    await fetchData();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quiz Builder</h1>
          <p className="text-gray-500 text-sm mt-1">{quizzes.length} quizzes created</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={<Sparkles size={16} />} onClick={() => { setMessages([]); setGeneratedQuiz(null); setAiModalOpen(true); }}>
            AI Generate
          </Button>
          <Button icon={<Plus size={16} />} onClick={() => setCreateModalOpen(true)}>
            New Quiz
          </Button>
        </div>
      </div>

      {quizzes.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 text-center">
          <Brain size={48} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-700 mb-2">No quizzes yet</h3>
          <p className="text-gray-400 text-sm mb-4">Create your first quiz manually or use AI to generate one</p>
          <Button icon={<Sparkles size={16} />} variant="secondary" onClick={() => setAiModalOpen(true)}>Generate with AI</Button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Quiz</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Subject</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Questions</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {quizzes.map(q => (
                <tr key={q.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900 text-sm">{q.title}</p>
                      {q.ai_generated && <Badge variant="teal" size="sm">AI</Badge>}
                    </div>
                    {q.time_limit_minutes && (
                      <p className="text-xs text-gray-400 mt-0.5">{q.time_limit_minutes} min limit</p>
                    )}
                  </td>
                  <td className="px-6 py-4 hidden sm:table-cell text-sm text-gray-500">{q.subjects?.name}</td>
                  <td className="px-6 py-4 hidden md:table-cell text-sm text-gray-500">{q.question_count}</td>
                  <td className="px-6 py-4">
                    <Badge variant={q.is_published ? 'green' : 'amber'} dot>
                      {q.is_published ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <button onClick={() => viewQuestions(q.id)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Questions">
                        <Eye size={15} />
                      </button>
                      <button onClick={() => togglePublish(q)} className="p-1.5 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors" title={q.is_published ? 'Unpublish' : 'Publish'}>
                        {q.is_published ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                      <button onClick={() => deleteQuiz(q.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={aiModalOpen} onClose={() => setAiModalOpen(false)} title="AI Quiz Generator" size="xl">
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-teal-50 to-blue-50 rounded-xl p-4 border border-teal-100">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={16} className="text-teal-600" />
              <p className="text-sm font-semibold text-teal-800">AI-Powered Quiz Generation</p>
            </div>
            <p className="text-xs text-teal-600">Describe the topic, difficulty, and number of questions. Supports MathTeX formatting for equations.</p>
          </div>

          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="h-72 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {messages.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <Brain size={32} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">Start a conversation to generate your quiz</p>
                  <p className="text-xs mt-1">Try: "Generate 5 calculus questions on derivatives, medium difficulty"</p>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 px-4 py-3 rounded-2xl rounded-bl-sm">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="flex gap-2 p-3 border-t border-gray-200 bg-white">
              <input
                type="text"
                value={aiInput}
                onChange={e => setAiInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendAiMessage()}
                placeholder="e.g. 10 physics questions on Newton's laws, with equations"
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button size="sm" onClick={sendAiMessage} loading={aiLoading} icon={<Send size={14} />}>
                Send
              </Button>
            </div>
          </div>

          {generatedQuiz && (
            <div className="border border-green-200 rounded-xl bg-green-50 p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-semibold text-green-800">{generatedQuiz.title}</p>
                  <p className="text-xs text-green-600">{generatedQuiz.questions.length} questions generated</p>
                </div>
                <Badge variant="green">Ready to Save</Badge>
              </div>
              <div className="space-y-2 mb-4">
                {generatedQuiz.questions.slice(0, 3).map((q, i) => (
                  <div key={i} className="bg-white rounded-lg p-3 border border-green-100 text-xs">
                    <p className="font-medium text-gray-700 mb-1">Q{i + 1}: {q.question_text}</p>
                    {q.options && (
                      <div className="grid grid-cols-2 gap-1">
                        {(q.options as string[]).map((opt, j) => (
                          <span key={j} className={`px-2 py-0.5 rounded ${opt === q.correct_answer ? 'bg-green-100 text-green-700' : 'bg-gray-50 text-gray-500'}`}>
                            {opt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {generatedQuiz.questions.length > 3 && (
                  <p className="text-xs text-green-600 text-center">...and {generatedQuiz.questions.length - 3} more</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Subject *</label>
                  <select
                    value={newQuizForm.subject_id}
                    onChange={e => setNewQuizForm(p => ({ ...p, subject_id: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select subject</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <Input
                  label="Time Limit (min)"
                  type="number"
                  value={newQuizForm.time_limit_minutes}
                  onChange={e => setNewQuizForm(p => ({ ...p, time_limit_minutes: e.target.value }))}
                  placeholder="e.g. 30"
                />
              </div>
              <Button onClick={saveGeneratedQuiz} loading={saving} icon={<Save size={14} />} className="w-full">
                Save Quiz to Database
              </Button>
            </div>
          )}
        </div>
      </Modal>

      <Modal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Create New Quiz"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateModalOpen(false)}>Cancel</Button>
            <Button onClick={createManualQuiz} loading={saving}>Create Quiz</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Quiz Title" value={newQuizForm.title} onChange={e => setNewQuizForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Algebra Mid-Term Quiz" required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Subject *</label>
            <select value={newQuizForm.subject_id} onChange={e => setNewQuizForm(p => ({ ...p, subject_id: e.target.value }))}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select a subject</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Time Limit (min)" type="number" value={newQuizForm.time_limit_minutes} onChange={e => setNewQuizForm(p => ({ ...p, time_limit_minutes: e.target.value }))} placeholder="No limit" />
            <Input label="Max Attempts" type="number" value={newQuizForm.max_attempts} onChange={e => setNewQuizForm(p => ({ ...p, max_attempts: e.target.value }))} />
          </div>
          <Input label="Due Date" type="datetime-local" value={newQuizForm.due_date} onChange={e => setNewQuizForm(p => ({ ...p, due_date: e.target.value }))} />
        </div>
      </Modal>

      <Modal isOpen={questionsModal} onClose={() => setQuestionsModal(false)} title="Quiz Questions" size="lg">
        <div className="space-y-3">
          {quizQuestions.length === 0 ? (
            <div className="py-8 text-center text-gray-400">
              <Brain size={32} className="mx-auto mb-2 text-gray-200" />
              <p className="text-sm">No questions added yet</p>
            </div>
          ) : quizQuestions.map((q, i) => (
            <div key={q.id} className="border border-gray-200 rounded-xl overflow-hidden">
              <button
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 text-left"
                onClick={() => setExpandedQ(expandedQ === i ? null : i)}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                  <span className="text-sm font-medium text-gray-800 line-clamp-1">{q.question_text}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="gray">{q.points} pt{q.points !== 1 ? 's' : ''}</Badge>
                  {expandedQ === i ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                </div>
              </button>
              {expandedQ === i && (
                <div className="px-4 pb-4 border-t border-gray-100 pt-3">
                  {q.options && (
                    <div className="grid grid-cols-1 gap-1.5 mb-3">
                      {(q.options as string[]).map((opt, j) => (
                        <div key={j} className={`px-3 py-2 rounded-lg text-xs flex items-center gap-2 ${opt === q.correct_answer ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-gray-50 text-gray-600'}`}>
                          <span className="w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 text-xs font-bold">
                            {['A', 'B', 'C', 'D'][j]}
                          </span>
                          {opt}
                          {opt === q.correct_answer && <span className="ml-auto text-green-600 font-medium">Correct</span>}
                        </div>
                      ))}
                    </div>
                  )}
                  {q.question_type === 'short_answer' && (
                    <p className="text-xs text-gray-500">Answer: <span className="text-green-700 font-medium">{q.correct_answer}</span></p>
                  )}
                  {q.question_type === 'true_false' && (
                    <p className="text-xs text-gray-500">Answer: <span className="text-green-700 font-medium">{q.correct_answer}</span></p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
