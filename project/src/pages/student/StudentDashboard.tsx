import { useEffect, useState } from 'react';
import { BookOpen, Brain, FileText, TrendingUp, Clock, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import type { Quiz, Assignment } from '../../lib/types';

export function StudentDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({ subjects: 0, pendingQuizzes: 0, pendingAssignments: 0, avgGpa: 0 });
  const [upcomingQuizzes, setUpcomingQuizzes] = useState<(Quiz & { subjects?: { name: string; color: string } })[]>([]);
  const [upcomingAssignments, setUpcomingAssignments] = useState<(Assignment & { subjects?: { name: string; color: string } })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const fetchData = async () => {
      const { data: enrollments } = await supabase.from('student_subjects').select('subject_id').eq('student_id', profile.id);
      const subjectIds = enrollments?.map(e => e.subject_id) || [];

      if (subjectIds.length === 0) { setLoading(false); return; }

      const [quizzesRes, assignmentsRes] = await Promise.all([
        supabase.from('quizzes').select('*, subjects(name, color)').in('subject_id', subjectIds).eq('is_published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('assignments').select('*, subjects(name, color)').in('subject_id', subjectIds).eq('is_published', true).order('due_date').limit(4),
      ]);

      const completedAttemptQuizIds = (await supabase.from('quiz_attempts').select('quiz_id').eq('student_id', profile.id).eq('is_completed', true)).data?.map(a => a.quiz_id) || [];
      const submittedAssignmentIds = (await supabase.from('submissions').select('assignment_id').eq('student_id', profile.id)).data?.map(s => s.assignment_id) || [];

      const pendingQuizzes = (quizzesRes.data || []).filter(q => !completedAttemptQuizIds.includes(q.id));
      const pendingAssignments = (assignmentsRes.data || []).filter(a => !submittedAssignmentIds.includes(a.id));

      setStats({
        subjects: subjectIds.length,
        pendingQuizzes: pendingQuizzes.length,
        pendingAssignments: pendingAssignments.length,
        avgGpa: 0,
      });
      setUpcomingQuizzes(pendingQuizzes.slice(0, 3) as (Quiz & { subjects?: { name: string; color: string } })[]);
      setUpcomingAssignments(pendingAssignments.slice(0, 3) as (Assignment & { subjects?: { name: string; color: string } })[]);
      setLoading(false);
    };
    fetchData();
  }, [profile]);

  if (!profile?.is_approved) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock size={28} className="text-amber-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Account Pending Approval</h2>
          <p className="text-gray-500 text-sm">Your account is awaiting administrator approval. Please check back soon.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back! Here's your learning overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Enrolled Subjects" value={stats.subjects} icon={<BookOpen size={20} />} color="blue" />
        <StatCard title="Pending Quizzes" value={stats.pendingQuizzes} icon={<Brain size={20} />} color="amber" />
        <StatCard title="Pending Assignments" value={stats.pendingAssignments} icon={<FileText size={20} />} color="red" />
        <StatCard title="GPA Tracker" value="View" icon={<TrendingUp size={20} />} color="green" subtitle="Click to see grades" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Upcoming Quizzes</h2>
            <Link to="/student/quizzes" className="text-xs text-blue-600 hover:underline font-medium">View all</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {upcomingQuizzes.length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 size={28} className="mx-auto mb-2 text-emerald-300" />
                <p className="text-sm text-gray-400">All caught up!</p>
              </div>
            ) : upcomingQuizzes.map(q => (
              <Link key={q.id} to={`/student/quizzes`} className="px-6 py-3.5 flex items-center justify-between hover:bg-gray-50 block">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: q.subjects?.color || '#2563EB' }} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{q.title}</p>
                    <p className="text-xs text-gray-400">{q.subjects?.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {q.time_limit_minutes && (
                    <span className="text-xs text-gray-400">{q.time_limit_minutes}m</span>
                  )}
                  <Badge variant="amber" dot>Pending</Badge>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Upcoming Assignments</h2>
            <Link to="/student/assignments" className="text-xs text-blue-600 hover:underline font-medium">View all</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {upcomingAssignments.length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 size={28} className="mx-auto mb-2 text-emerald-300" />
                <p className="text-sm text-gray-400">No pending assignments!</p>
              </div>
            ) : upcomingAssignments.map(a => (
              <Link key={a.id} to="/student/assignments" className="px-6 py-3.5 flex items-center justify-between hover:bg-gray-50 block">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: a.subjects?.color || '#F59E0B' }} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{a.title}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Clock size={10} className="text-gray-300" />
                      <p className="text-xs text-gray-400">
                        Due {new Date(a.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                </div>
                <Badge variant={new Date(a.due_date) < new Date() ? 'red' : 'amber'} dot>
                  {new Date(a.due_date) < new Date() ? 'Overdue' : 'Due Soon'}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
