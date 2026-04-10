import { useEffect, useState } from 'react';
import { BookOpen, Brain, ClipboardList, GraduationCap, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Subject, Profile } from '../../lib/types';

export function StudentSubjects() {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState<(Subject & { teacher?: Profile; quiz_count?: number; assignment_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const fetchData = async () => {
      const { data: enrollments } = await supabase.from('student_subjects').select('subject_id').eq('student_id', profile.id);
      const subjectIds = enrollments?.map(e => e.subject_id) || [];
      if (subjectIds.length === 0) { setLoading(false); return; }

      const { data } = await supabase.from('subjects').select('*, teacher:profiles!subjects_teacher_id_fkey(*)').in('id', subjectIds);
      const enriched = await Promise.all((data || []).map(async sub => {
        const [quizzes, assignments] = await Promise.all([
          supabase.from('quizzes').select('id', { count: 'exact', head: true }).eq('subject_id', sub.id).eq('is_published', true),
          supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('subject_id', sub.id).eq('is_published', true),
        ]);
        return { ...sub, quiz_count: quizzes.count || 0, assignment_count: assignments.count || 0 };
      }));
      setSubjects(enriched as (Subject & { teacher?: Profile; quiz_count?: number; assignment_count?: number })[]);
      setLoading(false);
    };
    fetchData();
  }, [profile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin w-10 h-10 rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm text-gray-400 animate-pulse">Loading your subjects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-8 text-white shadow-lg">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `radial-gradient(circle at 20% 50%, white 1px, transparent 1px),
                            radial-gradient(circle at 80% 20%, white 1px, transparent 1px),
                            radial-gradient(circle at 60% 80%, white 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }} />
        <div className="relative flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={16} className="text-blue-200" />
              <span className="text-blue-200 text-sm font-medium tracking-wide uppercase">My Learning</span>
            </div>
            <h1 className="text-3xl font-bold mb-1">My Subjects</h1>
            <p className="text-blue-200 text-sm">
              {subjects.length > 0
                ? `You are enrolled in ${subjects.length} subject${subjects.length > 1 ? 's' : ''}`
                : 'Your enrolled courses will appear here'}
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <GraduationCap size={28} className="text-white" />
          </div>
        </div>
        {subjects.length > 0 && (
          <div className="relative mt-6 flex gap-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-xl font-bold">{subjects.length}</div>
              <div className="text-blue-200 text-xs">Subjects</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-xl font-bold">{subjects.reduce((a, s) => a + (s.quiz_count || 0), 0)}</div>
              <div className="text-blue-200 text-xs">Total Quizzes</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
              <div className="text-xl font-bold">{subjects.reduce((a, s) => a + (s.assignment_count || 0), 0)}</div>
              <div className="text-blue-200 text-xs">Total Tasks</div>
            </div>
          </div>
        )}
      </div>

      {subjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center mb-4">
            <GraduationCap size={36} className="text-blue-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No subjects enrolled yet</h3>
          <p className="text-gray-400 text-sm text-center max-w-xs">Contact your administrator to get enrolled in subjects and start learning</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects.map((sub, idx) => (
            <div
              key={sub.id}
              className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              {/* Gradient top strip + icon */}
              <div
                className="h-24 relative flex items-end p-4"
                style={{ background: `linear-gradient(135deg, ${sub.color}dd, ${sub.color}88)` }}
              >
                <div className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: `radial-gradient(circle at 80% 20%, white 60px, transparent 60px)`
                  }}
                />
                <div className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <BookOpen size={18} className="text-white" />
                </div>
                <span className="relative text-white/80 text-xs font-mono font-semibold tracking-widest bg-white/20 px-2 py-0.5 rounded-md">
                  {sub.code}
                </span>
              </div>

              <div className="p-5">
                <h3 className="font-bold text-gray-900 text-base mb-1 group-hover:text-blue-700 transition-colors">{sub.name}</h3>

                {sub.description && (
                  <p className="text-xs text-gray-500 line-clamp-2 mb-3 leading-relaxed">{sub.description}</p>
                )}

                {sub.teacher && (
                  <div className="flex items-center gap-2 mb-4">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm"
                      style={{ backgroundColor: sub.color }}
                    >
                      {sub.teacher.full_name?.charAt(0)}
                    </div>
                    <span className="text-xs text-gray-600 font-medium">Prof. {sub.teacher.full_name}</span>
                  </div>
                )}

                {/* Stats */}
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-50">
                  <div
                    className="flex items-center gap-2 rounded-lg px-3 py-2"
                    style={{ backgroundColor: sub.color + '15' }}
                  >
                    <Brain size={13} style={{ color: sub.color }} />
                    <span className="text-xs text-gray-600">
                      <strong className="text-gray-900">{sub.quiz_count}</strong> Quizzes
                    </span>
                  </div>
                  <div
                    className="flex items-center gap-2 rounded-lg px-3 py-2"
                    style={{ backgroundColor: sub.color + '15' }}
                  >
                    <ClipboardList size={13} style={{ color: sub.color }} />
                    <span className="text-xs text-gray-600">
                      <strong className="text-gray-900">{sub.assignment_count}</strong> Tasks
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
