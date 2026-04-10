import { useState, FormEvent } from 'react';
import { KeyRound, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function AccountSecurity() {
  const { user, changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    const { error } = await changePassword(currentPassword, newPassword);
    setLoading(false);
    if (error) {
      setError(error);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setSuccess('Password updated successfully.');
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Account Security</h1>
        <p className="text-gray-500 text-sm mt-1">Update your password using your current password for confirmation.</p>
      </div>

      <Card>
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <div className="p-2.5 bg-blue-50 rounded-xl">
            <ShieldCheck size={20} className="text-blue-600" />
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-900">Change Password</h2>
            <p className="text-xs text-gray-400 truncate">{user?.email || ''}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {success}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <Input
            label="Current password"
            type={showCurrent ? 'text' : 'password'}
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            leftIcon={<KeyRound size={16} />}
            rightIcon={
              <button type="button" onClick={() => setShowCurrent(p => !p)} className="hover:text-gray-600">
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
            required
          />

          <Input
            label="New password"
            type={showNew ? 'text' : 'password'}
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            autoComplete="new-password"
            hint="At least 8 characters"
            leftIcon={<KeyRound size={16} />}
            rightIcon={
              <button type="button" onClick={() => setShowNew(p => !p)} className="hover:text-gray-600">
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
            required
          />

          <div className="pt-1">
            <Button type="submit" loading={loading}>
              Update password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

