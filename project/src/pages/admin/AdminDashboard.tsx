import { useEffect, useState } from 'react';
import { Users, BookOpen, Brain, FileText, UserCheck, UserX, TrendingUp, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import type { Profile } from '../../lib/types';

interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalSubjects: number;
  totalQuizzes: number;
  totalAssignments: number;
  pendingApprovals: number;
}

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0, totalTeachers: 0, totalSubjects: 0,
    totalQuizzes: 0, totalAssignments: 0, pendingApprovals: 0
  });
  const [recentUsers, setRecentUsers] = useState<Profile[]>([]);
  const [pendingUsers, setPendingUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const [students, teachers, subjects, quizzes, assignments, pending, recent, pendingList] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('is_approved', true),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'teacher').eq('is_approved', true),
        supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('quizzes').select('id', { count: 'exact', head: true }),
        supabase.from('assignments').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_approved', false).neq('role', 'admin'),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(6),
        supabase.from('profiles').select('*').eq('is_approved', false).neq('role', 'admin').order('created_at', { ascending: false }).limit(6),
      ]);
      setStats({
        totalStudents: students.count || 0,
        totalTeachers: teachers.count || 0,
        totalSubjects: subjects.count || 0,
        totalQuizzes: quizzes.count || 0,
        totalAssignments: assignments.count || 0,
        pendingApprovals: pending.count || 0,
      });
      setRecentUsers(recent.data || []);
      setPendingUsers(pendingList.data || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  const roleVariant = (role: string) => role === 'admin' ? 'red' : role === 'teacher' ? 'teal' : 'blue';

  const approveUser = async (userId: string) => {
    setActionLoading(userId);
    await supabase.from('profiles').update({ is_approved: true }).eq('id', userId);
    const { data } = await supabase.from('profiles').select('*').eq('is_approved', false).neq('role', 'admin').order('created_at', { ascending: false }).limit(6);
    setPendingUsers(data || []);
    setStats(prev => ({ ...prev, pendingApprovals: Math.max(0, prev.pendingApprovals - 1) }));
    setActionLoading(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Platform overview and management hub</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard title="Total Students" value={stats.totalStudents} icon={<Users size={20} />} color="blue" subtitle="Approved accounts" />
        <StatCard title="Total Teachers" value={stats.totalTeachers} icon={<UserCheck size={20} />} color="teal" subtitle="Active instructors" />
        <StatCard title="Active Subjects" value={stats.totalSubjects} icon={<BookOpen size={20} />} color="amber" subtitle="Course categories" />
        <StatCard title="Total Quizzes" value={stats.totalQuizzes} icon={<Brain size={20} />} color="green" subtitle="Published & drafts" />
        <StatCard title="Assignments" value={stats.totalAssignments} icon={<FileText size={20} />} color="slate" subtitle="All assignments" />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingApprovals}
          icon={<UserX size={20} />}
          color="red"
          subtitle="Awaiting review"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Pending approvals</h2>
            <p className="text-xs text-gray-400 mt-0.5">Approve new teacher/student accounts</p>
          </div>
          <Link to="/admin/users" className="text-xs text-blue-600 hover:underline font-medium">
            Open user management
          </Link>
        </div>
        <div className="divide-y divide-gray-50">
          {pendingUsers.length === 0 ? (
            <div className="py-8 text-center text-gray-400 text-sm">No pending accounts</div>
          ) : (
            pendingUsers.map(user => (
              <div key={user.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-gray-50">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-700 text-sm font-semibold flex-shrink-0">
                    {user.full_name?.charAt(0).toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{user.full_name || 'Unknown'}</p>
                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={roleVariant(user.role) as 'blue' | 'teal' | 'red'}>{user.role}</Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={actionLoading === user.id}
                    onClick={() => approveUser(user.id)}
                  >
                    Approve
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Registrations</h2>
            <Activity size={16} className="text-gray-400" />
          </div>
          <div className="divide-y divide-gray-50">
            {recentUsers.length === 0 ? (
              <div className="py-8 text-center text-gray-400 text-sm">No users yet</div>
            ) : (
              recentUsers.map(user => (
                <div key={user.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 text-sm font-semibold">
                      {user.full_name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{user.full_name || 'Unknown'}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={roleVariant(user.role) as 'blue' | 'teal' | 'red'}>
                      {user.role}
                    </Badge>
                    <Badge variant={user.is_approved ? 'green' : 'amber'} dot>
                      {user.is_approved ? 'Active' : 'Pending'}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Quick Actions</h2>
          </div>
          <div className="p-4 space-y-2">
            {[
              { label: 'Manage Users', desc: 'Approve or manage accounts', href: '/admin/users', icon: <Users size={16} />, color: 'text-blue-600 bg-blue-50' },
              { label: 'Manage Subjects', desc: 'Create course categories', href: '/admin/subjects', icon: <BookOpen size={16} />, color: 'text-teal-600 bg-teal-50' },
              { label: 'System Settings', desc: 'Configure OTP and security', href: '/admin/settings', icon: <Activity size={16} />, color: 'text-amber-600 bg-amber-50' },
              { label: 'View Analytics', desc: 'Platform-wide performance', href: '/admin', icon: <TrendingUp size={16} />, color: 'text-slate-600 bg-slate-50' },
            ].map(action => (
              <Link
                key={action.href}
                to={action.href}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <div className={`p-2 rounded-lg ${action.color} group-hover:scale-105 transition-transform`}>
                  {action.icon}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{action.label}</p>
                  <p className="text-xs text-gray-400">{action.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
