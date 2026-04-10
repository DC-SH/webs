import { useEffect, useState } from 'react';
import { Plus, BookOpen, Pencil, X, Check, Layers, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import type { Subject, Profile } from '../../lib/types';

const COLORS = ['#2563EB', '#0D9488', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#EC4899', '#6366F1'];

export function AdminSubjects() {
  const [subjects, setSubjects] = useState<(Subject & { teacher?: Profile })[]>([]);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', description: '', code: '', color: COLORS[0], teacher_id: '' });

  const fetchData = async () => {
    const [subjectsRes, teachersRes] = await Promise.all([
      supabase.from('subjects').select('*, teacher:profiles!subjects_teacher_id_fkey(*)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('role', 'teacher').eq('is_approved', true),
    ]);
    setSubjects((subjectsRes.data as (Subject & { teacher?: Profile })[] | null) || []);
    setTeachers(teachersRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ name: '', description: '', code: '', color: COLORS[0], teacher_id: '' });
    setModalOpen(true);
  };

  const openEdit = (subject: Subject & { teacher?: Profile }) => {
    setEditId(subject.id);
    setForm({ name: subject.name, description: subject.description || '', code: subject.code, color: subject.color, teacher_id: subject.teacher_id || '' });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.code.trim()) return;
    setSaving(true);
    if (editId) {
      await supabase.from('subjects').update({ ...form, teacher_id: form.teacher_id || null, updated_at: new Date().toISOString() }).eq('id', editId);
    } else {
      await supabase.from('subjects').insert({ ...form, teacher_id: form.teacher_id || null });
    }
    setSaving(false);
    setModalOpen(false);
    await fetchData();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from('subjects').update({ is_active: !current }).eq('id', id);
    await fetchData();
  };

  const filtered = subjects.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.code.toLowerCase().includes(search.toLowerCase())
  );
  const activeCount = subjects.filter(s => s.is_active).length;
  const inactiveCount = subjects.length - activeCount;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin w-10 h-10 rounded-full border-4 border-indigo-500 border-t-transparent" />
          <p className="text-sm text-gray-400 animate-pulse">Loading subjects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-8 text-white shadow-lg">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `radial-gradient(circle at 20% 50%, white 1px, transparent 1px),
                            radial-gradient(circle at 80% 20%, white 1px, transparent 1px),
                            radial-gradient(circle at 60% 80%, white 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }} />
        <div className="relative flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Layers size={16} className="text-violet-200" />
              <span className="text-violet-200 text-sm font-medium tracking-wide uppercase">Administration</span>
            </div>
            <h1 className="text-3xl font-bold mb-1">Subjects</h1>
            <p className="text-violet-200 text-sm">Manage academic subjects and course categories</p>
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-white text-indigo-700 font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-indigo-50 transition-colors shadow-sm"
          >
            <Plus size={16} />
            New Subject
          </button>
        </div>

        <div className="relative mt-6 flex flex-wrap gap-3">
          {[
            { label: 'Total', value: subjects.length },
            { label: 'Active', value: activeCount },
            { label: 'Inactive', value: inactiveCount },
          ].map(stat => (
            <div key={stat.label} className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 text-center min-w-[72px]">
              <div className="text-xl font-bold">{stat.value}</div>
              <div className="text-violet-200 text-xs">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Search + Grid */}
      <div className="space-y-5">
        {/* Search bar */}
        <div className="relative max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or code..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="w-20 h-20 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
              <BookOpen size={36} className="text-indigo-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              {search ? 'No subjects found' : 'No subjects yet'}
            </h3>
            <p className="text-gray-400 text-sm text-center max-w-xs">
              {search ? `No results for "${search}"` : 'Create your first subject to get started'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((subject, idx) => (
              <div
                key={subject.id}
                className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1"
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                {/* Gradient top */}
                <div
                  className="h-24 relative flex items-end p-4"
                  style={{ background: `linear-gradient(135deg, ${subject.color}dd, ${subject.color}88)` }}
                >
                  <div className="absolute inset-0 opacity-20"
                    style={{ backgroundImage: `radial-gradient(circle at 80% 20%, white 60px, transparent 60px)` }}
                  />
                  <div className="absolute top-4 right-4">
                    <Badge variant={subject.is_active ? 'green' : 'gray'} dot>
                      {subject.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <span className="relative text-white/80 text-xs font-mono font-semibold tracking-widest bg-white/20 px-2 py-0.5 rounded-md">
                    {subject.code}
                  </span>
                </div>

                <div className="p-5">
                  <h3 className="font-bold text-gray-900 text-base mb-1 group-hover:text-indigo-700 transition-colors truncate">
                    {subject.name}
                  </h3>

                  {subject.description && (
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3 leading-relaxed">{subject.description}</p>
                  )}

                  {subject.teacher && (
                    <div className="flex items-center gap-2 mb-4">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm"
                        style={{ backgroundColor: subject.color }}
                      >
                        {subject.teacher.full_name?.charAt(0)}
                      </div>
                      <span className="text-xs text-gray-600 font-medium">{subject.teacher.full_name}</span>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 pt-3 border-t border-gray-50">
                    <button
                      onClick={() => openEdit(subject)}
                      className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-indigo-700 bg-gray-50 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Pencil size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => toggleActive(subject.id, subject.is_active)}
                      className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                        subject.is_active
                          ? 'text-red-600 bg-red-50 hover:bg-red-100'
                          : 'text-green-700 bg-green-50 hover:bg-green-100'
                      }`}
                    >
                      {subject.is_active ? <X size={12} /> : <Check size={12} />}
                      {subject.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Edit Subject' : 'Create Subject'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} loading={saving}>
              {editId ? 'Save Changes' : 'Create Subject'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Subject Name"
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Advanced Calculus"
            required
          />
          <Input
            label="Subject Code"
            value={form.code}
            onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
            placeholder="e.g. MATH301"
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              rows={3}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              placeholder="Brief subject description..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Assign Teacher</label>
            <select
              value={form.teacher_id}
              onChange={e => setForm(p => ({ ...p, teacher_id: e.target.value }))}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">No teacher assigned</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.full_name} ({t.email})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Color Tag</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm(p => ({ ...p, color }))}
                  title={color}
                  className={`w-8 h-8 rounded-full transition-all hover:scale-110 border-2 ${
                    form.color === color ? 'border-gray-800 scale-110 shadow-md' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
