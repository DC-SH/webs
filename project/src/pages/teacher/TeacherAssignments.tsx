import { useEffect, useState } from 'react';
import { Plus, ClipboardList, Eye, Trash2, CheckCircle, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import type { Assignment, Subject, Submission, Profile } from '../../lib/types';

export function TeacherAssignments() {
  const { profile } = useAuth();
  const [assignments, setAssignments] = useState<(Assignment & { subjects?: { name: string }; submission_count?: number })[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [submissionsModal, setSubmissionsModal] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<(Submission & { profiles?: Profile })[]>([]);
  const [gradeModal, setGradeModal] = useState(false);
  const [gradeTarget, setGradeTarget] = useState<Submission | null>(null);
  const [gradeForm, setGradeForm] = useState({ grade: '', feedback: '' });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', subject_id: '', due_date: '', max_points: '100' });

  const fetchData = async () => {
    if (!profile) return;
    const [assignRes, subjectsRes] = await Promise.all([
      supabase.from('assignments').select('*, subjects(name)').eq('teacher_id', profile.id).order('created_at', { ascending: false }),
      supabase.from('subjects').select('*').eq('teacher_id', profile.id).eq('is_active', true),
    ]);
    const assignData = assignRes.data || [];
    const withCounts = await Promise.all(assignData.map(async a => {
      const { count } = await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('assignment_id', a.id);
      return { ...a, submission_count: count || 0 };
    }));
    setAssignments(withCounts as (Assignment & { subjects?: { name: string }; submission_count?: number })[]);
    setSubjects(subjectsRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [profile]);

  const createAssignment = async () => {
    if (!form.title || !form.subject_id || !form.due_date || !profile) return;
    setSaving(true);
    await supabase.from('assignments').insert({
      title: form.title, description: form.description, subject_id: form.subject_id,
      teacher_id: profile.id, due_date: form.due_date, max_points: parseInt(form.max_points),
    });
    setSaving(false);
    setCreateModal(false);
    setForm({ title: '', description: '', subject_id: '', due_date: '', max_points: '100' });
    await fetchData();
  };

  const togglePublish = async (a: Assignment) => {
    await supabase.from('assignments').update({ is_published: !a.is_published }).eq('id', a.id);
    await fetchData();
  };

  const viewSubmissions = async (assignmentId: string) => {
    setSelectedAssignmentId(assignmentId);
    const { data } = await supabase.from('submissions').select('*, profiles(*)').eq('assignment_id', assignmentId);
    setSubmissions((data as (Submission & { profiles?: Profile })[]) || []);
    setSubmissionsModal(true);
  };

  const openGradeModal = (submission: Submission) => {
    setGradeTarget(submission);
    setGradeForm({ grade: submission.grade?.toString() || '', feedback: submission.feedback || '' });
    setGradeModal(true);
  };

  const saveGrade = async () => {
    if (!gradeTarget || !profile) return;
    setSaving(true);
    await supabase.from('submissions').update({
      grade: parseInt(gradeForm.grade),
      feedback: gradeForm.feedback,
      graded_at: new Date().toISOString(),
      graded_by: profile.id,
    }).eq('id', gradeTarget.id);
    setSaving(false);
    setGradeModal(false);
    if (selectedAssignmentId) await viewSubmissions(selectedAssignmentId);
  };

  const deleteAssignment = async (id: string) => {
    if (!confirm('Delete this assignment?')) return;
    await supabase.from('assignments').delete().eq('id', id);
    await fetchData();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
          <p className="text-gray-500 text-sm mt-1">{assignments.length} assignments created</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => setCreateModal(true)}>New Assignment</Button>
      </div>

      {assignments.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 text-center">
          <ClipboardList size={48} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-700 mb-2">No assignments yet</h3>
          <Button icon={<Plus size={16} />} onClick={() => setCreateModal(true)}>Create Assignment</Button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Assignment</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Subject</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Due Date</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Submissions</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {assignments.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900 text-sm">{a.title}</p>
                    <p className="text-xs text-gray-400">{a.max_points} pts max</p>
                  </td>
                  <td className="px-6 py-4 hidden sm:table-cell text-sm text-gray-500">{a.subjects?.name}</td>
                  <td className="px-6 py-4 hidden md:table-cell">
                    <div className="flex items-center gap-1.5 text-sm text-gray-500">
                      <Clock size={13} className="text-gray-300" />
                      {new Date(a.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell text-sm text-gray-500">{a.submission_count}</td>
                  <td className="px-6 py-4">
                    <Badge variant={a.is_published ? 'green' : 'amber'} dot>
                      {a.is_published ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <button onClick={() => viewSubmissions(a.id)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Submissions">
                        <Eye size={15} />
                      </button>
                      <button onClick={() => togglePublish(a)} className="p-1.5 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors" title="Toggle Publish">
                        <CheckCircle size={15} />
                      </button>
                      <button onClick={() => deleteAssignment(a.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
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

      <Modal isOpen={createModal} onClose={() => setCreateModal(false)} title="Create Assignment"
        footer={<><Button variant="outline" onClick={() => setCreateModal(false)}>Cancel</Button><Button onClick={createAssignment} loading={saving}>Create</Button></>}
      >
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Assignment title" required />
          <Textarea label="Description" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Instructions and details..." rows={4} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Subject *</label>
            <select value={form.subject_id} onChange={e => setForm(p => ({ ...p, subject_id: e.target.value }))}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select a subject</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Due Date" type="datetime-local" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} required />
            <Input label="Max Points" type="number" value={form.max_points} onChange={e => setForm(p => ({ ...p, max_points: e.target.value }))} />
          </div>
        </div>
      </Modal>

      <Modal isOpen={submissionsModal} onClose={() => setSubmissionsModal(false)} title="Student Submissions" size="lg">
        <div className="space-y-3">
          {submissions.length === 0 ? (
            <div className="py-8 text-center text-gray-400">No submissions yet</div>
          ) : submissions.map(sub => (
            <div key={sub.id} className="border border-gray-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">
                    {sub.profiles?.full_name?.charAt(0) || '?'}
                  </div>
                  <div>
                    <p className="font-medium text-sm text-gray-900">{sub.profiles?.full_name}</p>
                    <p className="text-xs text-gray-400">{new Date(sub.submitted_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {sub.grade !== null ? (
                    <Badge variant="green">{sub.grade} pts</Badge>
                  ) : (
                    <Badge variant="amber" dot>Ungraded</Badge>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openGradeModal(sub)}>Grade</Button>
                </div>
              </div>
              {sub.content && (
                <p className="text-xs text-gray-600 bg-gray-50 rounded-lg p-3 line-clamp-3">{sub.content}</p>
              )}
              {sub.feedback && (
                <p className="text-xs text-blue-600 mt-2">Feedback: {sub.feedback}</p>
              )}
            </div>
          ))}
        </div>
      </Modal>

      <Modal isOpen={gradeModal} onClose={() => setGradeModal(false)} title="Grade Submission"
        footer={<><Button variant="outline" onClick={() => setGradeModal(false)}>Cancel</Button><Button onClick={saveGrade} loading={saving}>Save Grade</Button></>}
      >
        <div className="space-y-4">
          <Input label="Grade (points)" type="number" value={gradeForm.grade} onChange={e => setGradeForm(p => ({ ...p, grade: e.target.value }))} />
          <Textarea label="Feedback" value={gradeForm.feedback} onChange={e => setGradeForm(p => ({ ...p, feedback: e.target.value }))} rows={4} placeholder="Write feedback for the student..." />
        </div>
      </Modal>
    </div>
  );
}
