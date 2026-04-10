import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard, Users, Settings, BookOpen, Brain, ClipboardList,
  BarChart3, GraduationCap, FileText, TrendingUp, Bell, HelpCircle,
  LogOut, Shield, ChevronRight, KeyRound
} from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { to: '/admin/users', label: 'User Management', icon: <Users size={18} /> },
  { to: '/admin/subjects', label: 'Subjects', icon: <BookOpen size={18} /> },
  { to: '/admin/settings', label: 'System Settings', icon: <Settings size={18} /> },
];

const teacherNav: NavItem[] = [
  { to: '/teacher', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { to: '/teacher/subjects', label: 'My Subjects', icon: <BookOpen size={18} /> },
  { to: '/teacher/quizzes', label: 'Quiz Builder', icon: <Brain size={18} /> },
  { to: '/teacher/assignments', label: 'Assignments', icon: <ClipboardList size={18} /> },
  { to: '/teacher/analytics', label: 'Analytics', icon: <BarChart3 size={18} /> },
];

const studentNav: NavItem[] = [
  { to: '/student', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { to: '/student/subjects', label: 'My Subjects', icon: <GraduationCap size={18} /> },
  { to: '/student/quizzes', label: 'Quizzes', icon: <Brain size={18} /> },
  { to: '/student/assignments', label: 'Assignments', icon: <FileText size={18} /> },
  { to: '/student/grades', label: 'GPA Tracker', icon: <TrendingUp size={18} /> },
];

const bottomNav: NavItem[] = [
  { to: '/account/security', label: 'Account Security', icon: <KeyRound size={18} /> },
  { to: '/notifications', label: 'Notifications', icon: <Bell size={18} /> },
  { to: '/help', label: 'Help Center', icon: <HelpCircle size={18} /> },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { profile, signOut } = useAuth();

  const navItems = profile?.role === 'admin' ? adminNav
    : profile?.role === 'teacher' ? teacherNav
    : studentNav;

  const roleColors = {
    admin: { bg: 'bg-red-100', text: 'text-red-700', icon: 'text-red-600', label: 'Administrator' },
    teacher: { bg: 'bg-teal-100', text: 'text-teal-700', icon: 'text-teal-600', label: 'Teacher' },
    student: { bg: 'bg-blue-100', text: 'text-blue-700', icon: 'text-blue-600', label: 'Student' },
  };
  const rc = roleColors[profile?.role || 'student'];

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={onClose} />
      )}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-gray-900 flex flex-col transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:inset-auto
      `}>
        <div className="h-16 flex items-center px-5 border-b border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <div>
              <span className="text-white font-bold text-base tracking-tight">A-LMS</span>
              <span className="block text-gray-400 text-[10px] leading-tight">Adaptive Learning</span>
            </div>
          </div>
        </div>

        <div className="px-4 py-4 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
              {profile?.full_name?.charAt(0).toUpperCase() || '?'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-sm font-medium truncate">{profile?.full_name || 'User'}</p>
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${rc.bg} ${rc.text} mt-0.5`}>
                {rc.label}
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="text-gray-500 text-[10px] font-semibold uppercase tracking-widest px-3 mb-2">Navigation</p>
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to.split('/').length <= 2}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`
              }
            >
              {item.icon}
              <span className="flex-1">{item.label}</span>
              <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </NavLink>
          ))}

          <div className="pt-4 mt-4 border-t border-gray-800">
            <p className="text-gray-500 text-[10px] font-semibold uppercase tracking-widest px-3 mb-2">Support</p>
            {bottomNav.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                    isActive ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="px-3 pb-4">
          <button
            onClick={signOut}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-900/20 transition-all w-full"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
