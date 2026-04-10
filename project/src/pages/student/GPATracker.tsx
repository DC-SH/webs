import { useEffect, useState } from 'react';
import { TrendingUp, Brain, FileText, Award, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/Card';

interface SubjectGrade {
  id: string;
  name: string;
  color: string;
  code: string;
  quizAvg: number;
  assignmentAvg: number;
  overallGrade: number;
  letterGrade: string;
  gpaPoints: number;
  quizCount: number;
  assignmentCount: number;
}

function getLetterGrade(score: number): { letter: string; points: number } {
  if (score >= 93) return { letter: 'A+', points: 4.0 };
  if (score >= 90) return { letter: 'A', points: 4.0 };
  if (score >= 87) return { letter: 'A-', points: 3.7 };
  if (score >= 83) return { letter: 'B+', points: 3.3 };
  if (score >= 80) return { letter: 'B', points: 3.0 };
  if (score >= 77) return { letter: 'B-', points: 2.7 };
  if (score >= 73) return { letter: 'C+', points: 2.3 };
  if (score >= 70) return { letter: 'C', points: 2.0 };
  if (score >= 67) return { letter: 'C-', points: 1.7 };
  if (score >= 63) return { letter: 'D+', points: 1.3 };
  if (score >= 60) return { letter: 'D', points: 1.0 };
  return { letter: 'F', points: 0.0 };
}

export function GPATracker() {
  const { profile } = useAuth();
  const [grades, setGrades] = useState<SubjectGrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [overallGPA, setOverallGPA] = useState(0);

  useEffect(() => {
    if (!profile) return;
    const fetchGrades = async () => {
      const { data: enrollments } = await supabase.from('student_subjects').select('subject_id').eq('student_id', profile.id);
      const subjectIds = enrollments?.map(e => e.subject_id) || [];
      if (subjectIds.length === 0) { setLoading(false); return; }

      const { data: subjects } = await supabase.from('subjects').select('id, name, color, code').in('id', subjectIds);

      const subjectGrades = await Promise.all((subjects || []).map(async sub => {
        const { data: quizIds } = await supabase.from('quizzes').select('id').eq('subject_id', sub.id);
        const { data: assignIds } = await supabase.from('assignments').select('id, max_points').eq('subject_id', sub.id);

        const qIds = quizIds?.map(q => q.id) || [];
        const aIds = assignIds?.map(a => a.id) || [];

        const [attempts, submissions] = await Promise.all([
          qIds.length > 0 ? supabase.from('quiz_attempts').select('score, max_score').eq('student_id', profile.id).eq('is_completed', true).in('quiz_id', qIds) : { data: [] },
          aIds.length > 0 ? supabase.from('submissions').select('grade, assignment_id').eq('student_id', profile.id).in('assignment_id', aIds) : { data: [] },
        ]);

        const quizAttempts = attempts.data || [];
        const quizAvg = quizAttempts.length > 0
          ? Math.round(quizAttempts.reduce((s, a) => s + (a.score && a.max_score ? (a.score / a.max_score) * 100 : 0), 0) / quizAttempts.length)
          : 0;

        const gradedSubs = (submissions.data || []).filter(s => s.grade !== null);
        const assignmentAvg = gradedSubs.length > 0
          ? Math.round(gradedSubs.reduce((s, sub2) => {
              const assignment = assignIds?.find(a => a.id === sub2.assignment_id);
              const maxPts = assignment?.max_points || 100;
              return s + ((sub2.grade || 0) / maxPts) * 100;
            }, 0) / gradedSubs.length)
          : 0;

        const hasBoth = quizAttempts.length > 0 && gradedSubs.length > 0;
        const overallGrade = hasBoth
          ? Math.round(quizAvg * 0.5 + assignmentAvg * 0.5)
          : quizAttempts.length > 0 ? quizAvg : assignmentAvg;

        const { letter, points } = getLetterGrade(overallGrade);
        return {
          id: sub.id, name: sub.name, color: sub.color, code: sub.code,
          quizAvg, assignmentAvg, overallGrade, letterGrade: letter, gpaPoints: points,
          quizCount: quizAttempts.length, assignmentCount: gradedSubs.length,
        };
      }));

      const validGrades = subjectGrades.filter(g => g.quizCount > 0 || g.assignmentCount > 0);
      setGrades(subjectGrades);
      const gpa = validGrades.length > 0
        ? Math.round((validGrades.reduce((s, g) => s + g.gpaPoints, 0) / validGrades.length) * 100) / 100
        : 0;
      setOverallGPA(gpa);
      setLoading(false);
    };
    fetchGrades();
  }, [profile]);

  const getGPAColor = (gpa: number) => {
    if (gpa >= 3.5) return 'text-emerald-600';
    if (gpa >= 3.0) return 'text-blue-600';
    if (gpa >= 2.0) return 'text-amber-600';
    return 'text-red-600';
  };

  const getLetterBadge = (letter: string): 'green' | 'blue' | 'amber' | 'red' => {
    if (['A+', 'A', 'A-'].includes(letter)) return 'green';
    if (['B+', 'B', 'B-'].includes(letter)) return 'blue';
    if (['C+', 'C', 'C-'].includes(letter)) return 'amber';
    return 'red';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">GPA Tracker</h1>
        <p className="text-gray-500 text-sm mt-1">Real-time academic performance overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 text-center">
          <div className="w-20 h-20 rounded-full border-4 border-blue-100 flex items-center justify-center mx-auto mb-3">
            <span className={`text-3xl font-black ${getGPAColor(overallGPA)}`}>{overallGPA.toFixed(2)}</span>
          </div>
          <p className="font-semibold text-gray-700">Cumulative GPA</p>
          <p className="text-xs text-gray-400 mt-1">4.0 scale</p>
        </div>
        <StatCard title="Subjects Tracked" value={grades.filter(g => g.quizCount > 0 || g.assignmentCount > 0).length} icon={<BookOpen size={20} />} color="blue" />
        <StatCard title="Quiz Attempts" value={grades.reduce((s, g) => s + g.quizCount, 0)} icon={<Brain size={20} />} color="teal" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <TrendingUp size={16} className="text-gray-400" />
          <h2 className="font-semibold text-gray-900">Subject-wise Breakdown</h2>
        </div>
        {grades.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <Award size={36} className="mx-auto mb-2 text-gray-200" />
            <p>No grades yet. Complete quizzes and assignments to see your GPA.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {grades.map(g => (
              <div key={g.id} className="px-6 py-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-10 rounded-full flex-shrink-0" style={{ backgroundColor: g.color }} />
                    <div>
                      <h3 className="font-semibold text-gray-900">{g.name}</h3>
                      <span className="text-xs font-mono text-gray-400">{g.code}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(g.quizCount > 0 || g.assignmentCount > 0) && (
                      <Badge variant={getLetterBadge(g.letterGrade)}>
                        {g.letterGrade} ({g.gpaPoints.toFixed(1)})
                      </Badge>
                    )}
                    {g.quizCount === 0 && g.assignmentCount === 0 && (
                      <Badge variant="gray">No data yet</Badge>
                    )}
                  </div>
                </div>
                {(g.quizCount > 0 || g.assignmentCount > 0) && (
                  <div className="ml-5 space-y-2">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-gray-400 mb-1 flex items-center gap-1">
                          <Brain size={11} /> Quiz Avg ({g.quizCount} attempts)
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${g.quizAvg}%` }} />
                          </div>
                          <span className="text-xs font-semibold text-gray-700 w-10 text-right">{g.quizAvg}%</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-1 flex items-center gap-1">
                          <FileText size={11} /> Assignment Avg ({g.assignmentCount} graded)
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-teal-500 rounded-full" style={{ width: `${g.assignmentAvg}%` }} />
                          </div>
                          <span className="text-xs font-semibold text-gray-700 w-10 text-right">{g.assignmentAvg}%</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-1 flex items-center gap-1">
                          <TrendingUp size={11} /> Overall Grade
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${g.overallGrade >= 80 ? 'bg-emerald-500' : g.overallGrade >= 60 ? 'bg-amber-400' : 'bg-red-400'}`}
                              style={{ width: `${g.overallGrade}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-gray-700 w-10 text-right">{g.overallGrade}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
