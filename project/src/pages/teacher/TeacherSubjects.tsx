import { useEffect, useState } from 'react';
import { BookOpen, Users, Brain, ClipboardList, TrendingUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Subject } from '../../lib/types';

export function TeacherSubjects() {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState<(Subject & { student_count?: number; quiz_count?: number; assignment_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const fetchData = async () => {
      const { data } = await supabase.from('subjects').select('*').eq('teacher_id', profile.id).eq('is_active', true);
      if (!data) { setLoading(false); return; }
      const enriched = await Promise.all(data.map(async sub => {
        const [students, quizzes, assignments] = await Promise.all([
          supabase.from('student_subjects').select('id', { count: 'exact', head: true }).eq('subject_id', sub.id),
          supabase.from('quizzes').select('id', { count: 'exact', head: true }).eq('subject_id', sub.id),
          supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('subject_id', sub.id),
        ]);
        return { ...sub, student_count: students.count || 0, quiz_count: quizzes.count || 0, assignment_count: assignments.count || 0 };
      }));
      setSubjects(enriched);
      setLoading(false);
    };
    fetchData();
  }, [profile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin w-10 h-10 rounded-full border-4 border-teal-500 border-t-transparent" />
          <p className="text-sm text-gray-400 animate-pulse">Loading your subjects...</p>
        </div>
      </div>
    );
  }

  const totalStudents = subjects.reduce((a, s) => a + (s.student_count || 0), 0);
  const totalQuizzes = subjects.reduce((a, s) => a + (s.quiz_count || 0), 0);
  const totalAssignments = subjects.reduce((a, s) => a + (s.assignment_count || 0), 0);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-500 via-teal-600 to-emerald-700 p-8 text-white shadow-lg">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `radial-gradient(circle at 20% 50%, white 1px, transparent 1px),
                            radial-gradient(circle at 80% 20%, white 1px, transparent 1px),
                            radial-gradient(circle at 60% 80%, white 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }} />
        <div className="relative flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={16} className="text-teal-200" />
              <span className="text-teal-200 text-sm font-medium tracking-wide uppercase">Teaching</span>
            </div>
            <h1 className="text-3xl font-bold mb-1">My Subjects</h1>
            <p className="text-teal-200 text-sm">
              {subjects.length > 0
                ? `Teaching ${subjects.length} active subject${subjects.length > 1 ? 's' : ''}`
                : 'You have no subjects assigned yet'}
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <BookOpen size={28} className="text-white" />
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="relative mt-6 flex flex-wrap gap-3">
            {[
              { label: 'Subjects', value: subjects.length, icon: BookOpen },
              { label: 'Students', value: totalStudents, icon: Users },
              { label: 'Quizzes', value: totalQuizzes, icon: Brain },
              { label: 'Tasks', value: totalAssignments, icon: ClipboardList },
            ].map(stat => (
              <div key={stat.label} className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 text-center min-w-[72px]">
                <div className="text-xl font-bold">{stat.value}</div>
                <div className="text-teal-200 text-xs">{stat.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Empty state */}
      {subjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-20 h-20 rounded-full bg-teal-50 flex items-center justify-center mb-4">
            <BookOpen size={36} className="text-teal-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No subjects assigned</h3>
          <p className="text-gray-400 text-sm text-center max-w-xs">Contact your administrator to be assigned subjects to teach</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects.map((sub, idx) => (
            <div
              key={sub.id}
              className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              {/* Gradient top */}
              <div
                className="h-24 relative flex items-end p-4"
                style={{ background: `linear-gradient(135deg, ${sub.color}dd, ${sub.color}88)` }}
              >
                <div className="absolute inset-0 opacity-20"
                  style={{ backgroundImage: `radial-gradient(circle at 80% 20%, white 60px, transparent 60px)` }}
                />
                <div className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <BookOpen size={18} className="text-white" />
                </div>
                <span className="relative text-white/80 text-xs font-mono font-semibold tracking-widest bg-white/20 px-2 py-0.5 rounded-md">
                  {sub.code}
                </span>
              </div>

              <div className="p-5">
                <h3 className="font-bold text-gray-900 text-base mb-1 group-hover:text-teal-700 transition-colors">{sub.name}</h3>

                {sub.description && (
                  <p className="text-xs text-gray-500 line-clamp-2 mb-4 leading-relaxed">{sub.description}</p>
                )}

                {/* 3-column stats */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-50">
                  {[
                    { icon: Users, value: sub.student_count, label: 'Students' },
                    { icon: Brain, value: sub.quiz_count, label: 'Quizzes' },
                    { icon: ClipboardList, value: sub.assignment_count, label: 'Tasks' },
                  ].map(stat => (
                    <div
                      key={stat.label}
                      className="flex flex-col items-center rounded-lg py-2"
                      style={{ backgroundColor: sub.color + '12' }}
                    >
                      <stat.icon size={13} style={{ color: sub.color }} className="mb-1" />
                      <span className="text-sm font-bold text-gray-900">{stat.value}</span>
                      <span className="text-xs text-gray-400">{stat.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
