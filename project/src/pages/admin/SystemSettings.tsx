import { useEffect, useState } from 'react';
import { Shield, ToggleLeft, ToggleRight, Save, RefreshCw, Bell } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { SystemSetting } from '../../lib/types';

export function SystemSettings() {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchSettings = async () => {
    const { data } = await supabase.from('system_settings').select('*');
    const map: Record<string, string> = {};
    (data as SystemSetting[] || []).forEach(s => { map[s.key] = s.value; });
    setSettings(map);
    setLoading(false);
  };

  useEffect(() => { fetchSettings(); }, []);

  const updateSetting = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const toggleBool = (key: string) => {
    updateSetting(key, settings[key] === 'true' ? 'false' : 'true');
  };

  const saveSettings = async () => {
    setSaving(true);
    const updates = Object.entries(settings).map(([key, value]) =>
      supabase.from('system_settings')
        .update({ value, updated_by: profile?.id, updated_at: new Date().toISOString() })
        .eq('key', key)
    );
    await Promise.all(updates);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  const Toggle = ({ settingKey, label, description }: { settingKey: string; label: string; description: string }) => {
    const isOn = settings[settingKey] === 'true';
    return (
      <div className="flex items-center justify-between py-4 border-b border-gray-50 last:border-0">
        <div>
          <p className="font-medium text-gray-900 text-sm">{label}</p>
          <p className="text-xs text-gray-400 mt-0.5">{description}</p>
        </div>
        <button
          onClick={() => toggleBool(settingKey)}
          className={`transition-all duration-200 ${isOn ? 'text-blue-600' : 'text-gray-300'}`}
        >
          {isOn ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Configure platform-wide security and behavior</p>
      </div>

      <Card>
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <div className="p-2.5 bg-blue-50 rounded-xl">
            <Shield size={20} className="text-blue-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Security Configuration</h2>
            <p className="text-xs text-gray-400">Authentication and access control settings</p>
          </div>
        </div>
        <Toggle
          settingKey="otp_enabled"
          label="Require OTP / MFA"
          description="Force all users to verify their identity with a one-time password"
        />
        <Toggle
          settingKey="registration_open"
          label="Open Registration"
          description="Allow new users to register on the platform"
        />
        <Toggle
          settingKey="maintenance_mode"
          label="Maintenance Mode"
          description="Temporarily restrict access to the platform for all non-admin users"
        />
      </Card>

      <Card>
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <div className="p-2.5 bg-teal-50 rounded-xl">
            <Bell size={20} className="text-teal-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Platform Identity</h2>
            <p className="text-xs text-gray-400">Name and branding configuration</p>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Platform Name</label>
          <input
            type="text"
            value={settings['platform_name'] || ''}
            onChange={e => updateSetting('platform_name', e.target.value)}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={saveSettings} loading={saving} icon={<Save size={16} />}>
          {saved ? 'Saved!' : 'Save Changes'}
        </Button>
        <Button variant="outline" onClick={fetchSettings} icon={<RefreshCw size={16} />}>
          Reset
        </Button>
      </div>
    </div>
  );
}
