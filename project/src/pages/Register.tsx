import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Eye, EyeOff, Shield, GraduationCap, BookOpen } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function Register() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '', role: '' as 'teacher' | 'student' | '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const update = (key: keyof typeof form, val: string) => setForm(prev => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.role) { setError('Please select your role.'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true);
    const { error: signUpError } = await signUp(form.email, form.password, form.fullName, form.role);
    setLoading(false);
    if (signUpError) { setError(signUpError); return; }
    setSuccess(true);
    setTimeout(() => navigate('/login'), 3000);
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-8">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield size={28} className="text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Registration Submitted!</h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            Your account is pending admin approval. You will be notified when your account is activated. Redirecting to login...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-8">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-teal-600 px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
              <Shield size={18} className="text-white" />
            </div>
            <span className="text-white font-bold text-lg">A-LMS</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-4 mb-1">Create your account</h1>
          <p className="text-blue-100 text-sm">Join the adaptive learning platform</p>
        </div>

        <div className="p-8">
          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mb-5">
            <p className="text-sm font-medium text-gray-700 mb-3">I am a...</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'student', label: 'Student', desc: 'Take quizzes & assignments', icon: <GraduationCap size={20} /> },
                { value: 'teacher', label: 'Teacher', desc: 'Create & manage courses', icon: <BookOpen size={20} /> },
              ].map(r => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => update('role', r.value as 'teacher' | 'student')}
                  className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                    form.role === r.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className={`mb-2 ${form.role === r.value ? 'text-blue-600' : 'text-gray-400'}`}>
                    {r.icon}
                  </div>
                  <p className={`font-semibold text-sm ${form.role === r.value ? 'text-blue-700' : 'text-gray-700'}`}>
                    {r.label}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{r.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full name"
              type="text"
              value={form.fullName}
              onChange={e => update('fullName', e.target.value)}
              leftIcon={<User size={16} />}
              placeholder="John Doe"
              required
            />
            <Input
              label="Email address"
              type="email"
              value={form.email}
              onChange={e => update('email', e.target.value)}
              leftIcon={<Mail size={16} />}
              placeholder="you@example.com"
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={e => update('password', e.target.value)}
                leftIcon={<Lock size={16} />}
                rightIcon={
                  <button type="button" onClick={() => setShowPassword(p => !p)}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
                placeholder="Min 8 chars"
                required
              />
              <Input
                label="Confirm password"
                type={showPassword ? 'text' : 'password'}
                value={form.confirm}
                onChange={e => update('confirm', e.target.value)}
                leftIcon={<Lock size={16} />}
                placeholder="Repeat password"
                required
              />
            </div>
            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              Create Account
            </Button>
          </form>

          <div className="mt-5 text-center">
            <p className="text-sm text-gray-500">
              Already have an account?{' '}
              <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
