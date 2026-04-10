import { useEffect, useState } from 'react';
import { Brain, ClipboardList, BookOpen, Users, Clock, TrendingUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import type { Quiz, Assignment } from '../../lib/types';

export function TeacherDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({ subjects: 0, quizzes: 0, assignments: 0, students: 0 });
  const [recentQuizzes, setRecentQuizzes] = useState<(Quiz & { subjects?: { name: string } })[]>([]);
  const [recentAssignments, setRecentAssignments] = useState<(Assignment & { subjects?: { name: string } })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const fetchData = async () => {
      const [subjectsRes, quizzesRes, assignmentsRes, studentsRes] = await Promise.all([
        supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('teacher_id', profile.id),
        supabase.from('quizzes').select('id', { count: 'exact', head: true }).eq('teacher_id', profile.id),
        supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('teacher_id', profile.id),
        supabase.from('student_subjects').select('id', { count: 'exact', head: true })
          .in('subject_id', (await supabase.from('subjects').select('id').eq('teacher_id', profile.id)).data?.map(s => s.id) || []),
      ]);
      const [recentQ, recentA] = await Promise.all([
        supabase.from('quizzes').select('*, subjects(name)').eq('teacher_id', profile.id).order('created_at', { ascending: false }).limit(4),
        supabase.from('assignments').select('*, subjects(name)').eq('teacher_id', profile.id).order('created_at', { ascending: false }).limit(4),
      ]);
      setStats({
        subjects: subjectsRes.count || 0,
        quizzes: quizzesRes.count || 0,
        assignments: assignmentsRes.count || 0,
        students: studentsRes.count || 0,
      });
      setRecentQuizzes((recentQ.data as (Quiz & { subjects?: { name: string } })[]) || []);
      setRecentAssignments((recentA.data as (Assignment & { subjects?: { name: string } })[]) || []);
      setLoading(false);
    };
    fetchData();
  }, [profile]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Teacher Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your subjects, quizzes and assignments</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="My Subjects" value={stats.subjects} icon={<BookOpen size={20} />} color="blue" />
        <StatCard title="Total Quizzes" value={stats.quizzes} icon={<Brain size={20} />} color="teal" />
        <StatCard title="Assignments" value={stats.assignments} icon={<ClipboardList size={20} />} color="amber" />
        <StatCard title="Enrolled Students" value={stats.students} icon={<Users size={20} />} color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Quizzes</h2>
            <Link to="/teacher/quizzes" className="text-xs text-blue-600 hover:underline font-medium">View all</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentQuizzes.length === 0 ? (
              <div className="py-8 text-center text-gray-400 text-sm">
                <Brain size={28} className="mx-auto mb-2 text-gray-200" />
                No quizzes yet
              </div>
            ) : recentQuizzes.map(q => (
              <div key={q.id} className="px-6 py-3.5 flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">{q.title}</p>
                  <p className="text-xs text-gray-400">{q.subjects?.name}</p>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  {q.ai_generated && <Badge variant="teal" size="sm">AI</Badge>}
                  <Badge variant={q.is_published ? 'green' : 'amber'} dot>
                    {q.is_published ? 'Published' : 'Draft'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Assignments</h2>
            <Link to="/teacher/assignments" className="text-xs text-blue-600 hover:underline font-medium">View all</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentAssignments.length === 0 ? (
              <div className="py-8 text-center text-gray-400 text-sm">
                <ClipboardList size={28} className="mx-auto mb-2 text-gray-200" />
                No assignments yet
              </div>
            ) : recentAssignments.map(a => (
              <div key={a.id} className="px-6 py-3.5 flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">{a.title}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Clock size={11} className="text-gray-300" />
                    <p className="text-xs text-gray-400">
                      Due {new Date(a.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                <Badge variant={a.is_published ? 'green' : 'amber'} dot>
                  {a.is_published ? 'Published' : 'Draft'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-teal-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-lg mb-1">Generate a Quiz with AI</h3>
            <p className="text-blue-100 text-sm">Use our AI assistant to create comprehensive math and science quizzes instantly</p>
          </div>
          <div className="flex items-center gap-3">
            <TrendingUp size={24} className="text-white/60 hidden sm:block" />
            <Link
              to="/teacher/quizzes"
              className="bg-white text-blue-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-50 transition-colors whitespace-nowrap"
            >
              Start Building
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
