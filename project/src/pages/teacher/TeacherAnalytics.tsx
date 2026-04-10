import { useEffect, useState } from 'react';
import { BarChart3, Users, Brain, ClipboardList, TrendingUp, Award } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

interface SubjectAnalytics {
  id: string;
  name: string;
  student_count: number;
  quiz_count: number;
  avg_score: number;
  submission_count: number;
}

export function TeacherAnalytics() {
  const { profile } = useAuth();
  const [subjectStats, setSubjectStats] = useState<SubjectAnalytics[]>([]);
  const [totals, setTotals] = useState({ quizAttempts: 0, avgQuizScore: 0, submissionsGraded: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const fetchData = async () => {
      const { data: mySubjects } = await supabase.from('subjects').select('id, name').eq('teacher_id', profile.id);
      if (!mySubjects || mySubjects.length === 0) { setLoading(false); return; }
      const subjectIds = mySubjects.map(s => s.id);

      const stats = await Promise.all(mySubjects.map(async sub => {
        const [enrolled, quizzes, quizAttempts, submissions] = await Promise.all([
          supabase.from('student_subjects').select('id', { count: 'exact', head: true }).eq('subject_id', sub.id),
          supabase.from('quizzes').select('id', { count: 'exact', head: true }).eq('subject_id', sub.id),
          supabase.from('quiz_attempts').select('score, max_score').eq('is_completed', true)
            .in('quiz_id', (await supabase.from('quizzes').select('id').eq('subject_id', sub.id)).data?.map(q => q.id) || []),
          supabase.from('submissions').select('grade')
            .in('assignment_id', (await supabase.from('assignments').select('id').eq('subject_id', sub.id)).data?.map(a => a.id) || []),
        ]);
        const attempts = quizAttempts.data || [];
        const avgScore = attempts.length > 0
          ? Math.round(attempts.reduce((sum, a) => sum + (a.score && a.max_score ? (a.score / a.max_score) * 100 : 0), 0) / attempts.length)
          : 0;
        return {
          id: sub.id, name: sub.name,
          student_count: enrolled.count || 0,
          quiz_count: quizzes.count || 0,
          avg_score: avgScore,
          submission_count: (submissions.data || []).filter(s => s.grade !== null).length,
        };
      }));
      setSubjectStats(stats);

      const { data: allAttempts } = await supabase.from('quiz_attempts').select('score, max_score, student_id')
        .eq('is_completed', true).in('quiz_id', (await supabase.from('quizzes').select('id').in('subject_id', subjectIds)).data?.map(q => q.id) || []);
      const overallAvg = allAttempts && allAttempts.length > 0
        ? Math.round(allAttempts.reduce((s, a) => s + (a.score && a.max_score ? (a.score / a.max_score) * 100 : 0), 0) / allAttempts.length)
        : 0;
      const { count: gradedCount } = await supabase.from('submissions').select('id', { count: 'exact', head: true })
        .not('grade', 'is', null);
      setTotals({ quizAttempts: allAttempts?.length || 0, avgQuizScore: overallAvg, submissionsGraded: gradedCount || 0 });
      setLoading(false);
    };
    fetchData();
  }, [profile]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'green';
    if (score >= 60) return 'amber';
    return 'red';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-500 text-sm mt-1">Performance insights across your subjects</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Quiz Attempts" value={totals.quizAttempts} icon={<Brain size={20} />} color="blue" />
        <StatCard title="Avg Quiz Score" value={`${totals.avgQuizScore}%`} icon={<TrendingUp size={20} />} color="teal" />
        <StatCard title="Graded Submissions" value={totals.submissionsGraded} icon={<ClipboardList size={20} />} color="amber" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <BarChart3 size={16} className="text-gray-400" />
          <h2 className="font-semibold text-gray-900">Subject Performance Breakdown</h2>
        </div>
        {subjectStats.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <BarChart3 size={36} className="mx-auto mb-2 text-gray-200" />
            <p>No subjects or data available</p>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            {subjectStats.map(sub => (
              <div key={sub.id} className="border border-gray-100 rounded-xl p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{sub.name}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1 text-xs text-gray-500"><Users size={12} />{sub.student_count} students</span>
                      <span className="flex items-center gap-1 text-xs text-gray-500"><Brain size={12} />{sub.quiz_count} quizzes</span>
                      <span className="flex items-center gap-1 text-xs text-gray-500"><ClipboardList size={12} />{sub.submission_count} graded</span>
                    </div>
                  </div>
                  <Badge variant={getScoreColor(sub.avg_score) as 'green' | 'amber' | 'red'}>
                    Avg {sub.avg_score}%
                  </Badge>
                </div>
                <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`absolute left-0 top-0 h-full rounded-full transition-all duration-500 ${
                      sub.avg_score >= 80 ? 'bg-emerald-500' : sub.avg_score >= 60 ? 'bg-amber-400' : 'bg-red-400'
                    }`}
                    style={{ width: `${sub.avg_score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Award size={16} className="text-amber-500" />
          <h2 className="font-semibold text-gray-900">Performance Tips</h2>
        </div>
        <div className="space-y-3">
          {[
            { tip: 'Create more practice quizzes for subjects with average scores below 60%', color: 'red' as const },
            { tip: 'Use the AI quiz generator to diversify question types and difficulty levels', color: 'blue' as const },
            { tip: 'Review and provide detailed feedback on all graded assignments', color: 'teal' as const },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
                item.color === 'red' ? 'bg-red-100 text-red-600' : item.color === 'blue' ? 'bg-blue-100 text-blue-600' : 'bg-teal-100 text-teal-600'
              }`}>{i + 1}</span>
              <p className="text-sm text-gray-600">{item.tip}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
