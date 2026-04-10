import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import type { ReactNode } from 'react';

const Unauthorized = lazy(() => import('./pages/Unauthorized').then(m => ({ default: m.Unauthorized })));
const Notifications = lazy(() => import('./pages/Notifications').then(m => ({ default: m.Notifications })));
const Help = lazy(() => import('./pages/Help').then(m => ({ default: m.Help })));
const AccountSecurity = lazy(() => import('./pages/AccountSecurity').then(m => ({ default: m.AccountSecurity })));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const UserManagement = lazy(() => import('./pages/admin/UserManagement').then(m => ({ default: m.UserManagement })));
const SystemSettings = lazy(() => import('./pages/admin/SystemSettings').then(m => ({ default: m.SystemSettings })));
const AdminSubjects = lazy(() => import('./pages/admin/AdminSubjects').then(m => ({ default: m.AdminSubjects })));

const TeacherDashboard = lazy(() => import('./pages/teacher/TeacherDashboard').then(m => ({ default: m.TeacherDashboard })));
const TeacherSubjects = lazy(() => import('./pages/teacher/TeacherSubjects').then(m => ({ default: m.TeacherSubjects })));
const QuizBuilder = lazy(() => import('./pages/teacher/QuizBuilder').then(m => ({ default: m.QuizBuilder })));
const TeacherAssignments = lazy(() => import('./pages/teacher/TeacherAssignments').then(m => ({ default: m.TeacherAssignments })));
const TeacherAnalytics = lazy(() => import('./pages/teacher/TeacherAnalytics').then(m => ({ default: m.TeacherAnalytics })));

const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard').then(m => ({ default: m.StudentDashboard })));
const StudentSubjects = lazy(() => import('./pages/student/StudentSubjects').then(m => ({ default: m.StudentSubjects })));
const StudentQuizzes = lazy(() => import('./pages/student/StudentQuizzes').then(m => ({ default: m.StudentQuizzes })));
const StudentAssignments = lazy(() => import('./pages/student/StudentAssignments').then(m => ({ default: m.StudentAssignments })));
const GPATracker = lazy(() => import('./pages/student/GPATracker').then(m => ({ default: m.GPATracker })));

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading A-LMS...</p>
      </div>
    </div>
  );
}

function RequireAuth({ children, roles }: { children: ReactNode; roles?: string[] }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && profile && !roles.includes(profile.role)) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

function RoleRedirect() {
  const { user, profile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <LoadingScreen />;
  if (profile.role === 'admin') return <Navigate to="/admin" replace />;
  if (profile.role === 'teacher') return <Navigate to="/teacher" replace />;
  return <Navigate to="/student" replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/" element={<RoleRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="/account/security" element={<RequireAuth><Layout title="Account Security" /></RequireAuth>}>
          <Route index element={<AccountSecurity />} />
        </Route>

        <Route path="/admin" element={<RequireAuth roles={['admin']}><Layout /></RequireAuth>}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="subjects" element={<AdminSubjects />} />
          <Route path="settings" element={<SystemSettings />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="help" element={<Help />} />
        </Route>

        <Route path="/teacher" element={<RequireAuth roles={['teacher']}><Layout /></RequireAuth>}>
          <Route index element={<TeacherDashboard />} />
          <Route path="subjects" element={<TeacherSubjects />} />
          <Route path="quizzes" element={<QuizBuilder />} />
          <Route path="assignments" element={<TeacherAssignments />} />
          <Route path="analytics" element={<TeacherAnalytics />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="help" element={<Help />} />
        </Route>

        <Route path="/student" element={<RequireAuth roles={['student']}><Layout /></RequireAuth>}>
          <Route index element={<StudentDashboard />} />
          <Route path="subjects" element={<StudentSubjects />} />
          <Route path="quizzes" element={<StudentQuizzes />} />
          <Route path="assignments" element={<StudentAssignments />} />
          <Route path="grades" element={<GPATracker />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="help" element={<Help />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
