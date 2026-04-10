import { useEffect, useState } from 'react';
import { FileText, Clock, CheckCircle, Upload, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Textarea';
import type { Assignment, Submission } from '../../lib/types';

interface AssignmentWithSubmission extends Assignment {
  subjects?: { name: string; color: string };
  submission?: Submission;
}

export function StudentAssignments() {
  const { profile } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentWithSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitModal, setSubmitModal] = useState<AssignmentWithSubmission | null>(null);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    if (!profile) return;
    const { data: enrollments } = await supabase.from('student_subjects').select('subject_id').eq('student_id', profile.id);
    const subjectIds = enrollments?.map(e => e.subject_id) || [];
    if (subjectIds.length === 0) { setLoading(false); return; }

    const { data: assignData } = await supabase.from('assignments').select('*, subjects(name, color)').in('subject_id', subjectIds).eq('is_published', true).order('due_date');
    const { data: submData } = await supabase.from('submissions').select('*').eq('student_id', profile.id);

    const enriched = (assignData || []).map(a => ({
      ...a,
      submission: submData?.find(s => s.assignment_id === a.id),
    }));
    setAssignments(enriched as AssignmentWithSubmission[]);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [profile]);

  const submitAssignment = async () => {
    if (!submitModal || !profile || !content.trim()) return;
    setSubmitting(true);
    await supabase.from('submissions').upsert({
      assignment_id: submitModal.id,
      student_id: profile.id,
      content,
      submitted_at: new Date().toISOString(),
    });
    setSubmitting(false);
    setSubmitModal(null);
    setContent('');
    await fetchData();
  };

  const isPastDue = (date: string) => new Date(date) < new Date();

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
        <p className="text-gray-500 text-sm mt-1">{assignments.filter(a => !a.submission).length} pending assignments</p>
      </div>

      {assignments.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 text-center">
          <FileText size={48} className="text-gray-200 mx-auto mb-4" />
          <p className="text-gray-400">No assignments available yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {assignments.map(a => (
            <div key={a.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <div className="flex items-stretch">
                <div className="w-1.5 flex-shrink-0 rounded-l-xl" style={{ backgroundColor: a.subjects?.color || '#F59E0B' }} />
                <div className="flex-1 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-gray-900">{a.title}</h3>
                        {a.submission ? (
                          <Badge variant="green" dot>
                            {a.submission.grade !== null ? `Graded: ${a.submission.grade}/${a.max_points}` : 'Submitted'}
                          </Badge>
                        ) : isPastDue(a.due_date) ? (
                          <Badge variant="red" dot>Overdue</Badge>
                        ) : (
                          <Badge variant="amber" dot>Pending</Badge>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">{a.subjects?.name} · {a.max_points} pts max</p>
                      <p className="text-sm text-gray-600 mt-2 line-clamp-2">{a.description}</p>
                      <div className="flex items-center gap-1.5 mt-3 text-xs text-gray-400">
                        <Clock size={11} />
                        <span>Due {new Date(a.due_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      {a.submission ? (
                        <div className="text-center">
                          <CheckCircle size={22} className="text-emerald-500 mx-auto" />
                          <span className="text-xs text-emerald-600 font-medium mt-0.5 block">Done</span>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          icon={<Upload size={13} />}
                          onClick={() => { setSubmitModal(a); setContent(''); }}
                          disabled={isPastDue(a.due_date)}
                        >
                          Submit
                        </Button>
                      )}
                    </div>
                  </div>
                  {a.submission?.feedback && (
                    <div className="mt-3 pt-3 border-t border-gray-50">
                      <p className="text-xs font-semibold text-gray-500 mb-1">Teacher Feedback:</p>
                      <p className="text-sm text-blue-700 bg-blue-50 rounded-lg px-3 py-2">{a.submission.feedback}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!submitModal}
        onClose={() => setSubmitModal(null)}
        title={`Submit: ${submitModal?.title}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setSubmitModal(null)}>Cancel</Button>
            <Button onClick={submitAssignment} loading={submitting} icon={<Upload size={14} />}>
              Submit Assignment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {submitModal && (
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-sm text-gray-600">{submitModal.description}</p>
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                <span className="flex items-center gap-1"><Clock size={11} />Due {new Date(submitModal.due_date).toLocaleDateString()}</span>
                <span>{submitModal.max_points} pts max</span>
              </div>
            </div>
          )}
          <Textarea
            label="Your Answer / Work"
            value={content}
            onChange={e => setContent(e.target.value)}
            rows={6}
            placeholder="Write your answer, solution, or explanation here..."
            required
          />
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <AlertCircle size={12} />
            <span>Once submitted, you cannot edit your response unless the teacher allows resubmission.</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
