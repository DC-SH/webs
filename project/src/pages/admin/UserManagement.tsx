import { useEffect, useState } from 'react';
import { Search, CheckCircle, XCircle, Users, Filter, Pencil, KeyRound } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import type { Profile } from '../../lib/types';

type RoleFilter = 'all' | 'admin' | 'teacher' | 'student';
type StatusFilter = 'all' | 'approved' | 'pending';

export function UserManagement() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [filtered, setFiltered] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState<string | null>(null);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: '',
    role: 'student' as 'admin' | 'teacher' | 'student',
    is_approved: false,
    phone: '',
    bio: '',
  });

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setUsers(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  useEffect(() => {
    let result = [...users];
    if (search) result = result.filter(u =>
      u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
    );
    if (roleFilter !== 'all') result = result.filter(u => u.role === roleFilter);
    if (statusFilter === 'approved') result = result.filter(u => u.is_approved);
    if (statusFilter === 'pending') result = result.filter(u => !u.is_approved);
    setFiltered(result);
  }, [users, search, roleFilter, statusFilter]);

  const toggleApproval = async (user: Profile) => {
    setActionLoading(user.id);
    await supabase.from('profiles').update({ is_approved: !user.is_approved }).eq('id', user.id);
    await fetchUsers();
    setActionLoading(null);
  };

  const roleVariant = (role: string): 'blue' | 'teal' | 'red' | 'gray' =>
    role === 'admin' ? 'red' : role === 'teacher' ? 'teal' : 'blue';

  const openEdit = (user: Profile) => {
    setEditError(null);
    setEditUserId(user.id);
    setForm({
      full_name: user.full_name || '',
      role: user.role,
      is_approved: !!user.is_approved,
      phone: user.phone || '',
      bio: user.bio || '',
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editUserId) return;
    setEditSaving(true);
    setEditError(null);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name,
        role: form.role,
        is_approved: form.is_approved,
        phone: form.phone || null,
        bio: form.bio || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', editUserId);

    setEditSaving(false);
    if (error) {
      setEditError(error.message);
      return;
    }
    setEditOpen(false);
    setEditUserId(null);
    await fetchUsers();
  };

  const sendPasswordReset = async (email: string, userId: string) => {
    setPasswordLoading(userId);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error('Not authenticated');

      const res = await fetch(`${supabaseUrl}/functions/v1/admin-reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ email }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload?.error || 'Failed to send reset email');

      alert(`Password reset email sent to ${email}`);
    } catch (e) {
      alert(String(e));
    } finally {
      setPasswordLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-500 text-sm mt-1">{users.length} total users across all roles</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="amber" dot>{users.filter(u => !u.is_approved && u.role !== 'admin').length} pending</Badge>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-gray-400" />
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value as RoleFilter)}
              className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="teacher">Teacher</option>
              <option value="student">Student</option>
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as StatusFilter)}
              className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left bg-gray-50">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">User</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Role</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Joined</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center">
                    <Users size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-400 text-sm">No users found</p>
                  </td>
                </tr>
              ) : (
                filtered.map(user => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-teal-400 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {user.full_name?.charAt(0).toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{user.full_name || '—'}</p>
                          <p className="text-xs text-gray-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={roleVariant(user.role)}>{user.role}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={user.is_approved ? 'green' : 'amber'} dot>
                        {user.is_approved ? 'Approved' : 'Pending'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<Pencil size={14} />}
                          onClick={() => openEdit(user)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          loading={passwordLoading === user.id}
                          icon={<KeyRound size={14} />}
                          onClick={() => sendPasswordReset(user.email, user.id)}
                        >
                          Reset password
                        </Button>
                        {user.role !== 'admin' && (
                          <Button
                            variant={user.is_approved ? 'danger' : 'secondary'}
                            size="sm"
                            loading={actionLoading === user.id}
                            icon={user.is_approved ? <XCircle size={14} /> : <CheckCircle size={14} />}
                            onClick={() => toggleApproval(user)}
                          >
                            {user.is_approved ? 'Revoke' : 'Approve'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={editOpen}
        onClose={() => { setEditOpen(false); setEditUserId(null); setEditError(null); }}
        title="Edit profile"
        footer={
          <>
            <Button variant="outline" onClick={() => { setEditOpen(false); setEditUserId(null); setEditError(null); }}>
              Cancel
            </Button>
            <Button onClick={saveEdit} loading={editSaving}>
              Save
            </Button>
          </>
        }
      >
        {editError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {editError}
          </div>
        )}
        <div className="space-y-4">
          <Input
            label="Full name"
            value={form.full_name}
            onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
              <select
                value={form.role}
                onChange={e => setForm(p => ({ ...p, role: e.target.value as 'admin' | 'teacher' | 'student' }))}
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="admin">admin</option>
                <option value="teacher">teacher</option>
                <option value="student">student</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.is_approved}
                  onChange={e => setForm(p => ({ ...p, is_approved: e.target.checked }))}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Approved
              </label>
            </div>
          </div>
          <Input
            label="Phone"
            value={form.phone}
            onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
          />
          <Textarea
            label="Bio"
            rows={4}
            value={form.bio}
            onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
            placeholder="Short description..."
          />
        </div>
      </Modal>
    </div>
  );
}
