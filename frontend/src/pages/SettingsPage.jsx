import { useState } from 'react';
import { FlaskConical, Palette, Save } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/profile', { currency, theme });
      updateUserState(data.user);
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePopulateSample = async () => {
    setSeeding(true);
    try {
      const { data } = await api.post('/sample-data');
      toast.success(data.message || 'Sample data populated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Customize currency display, color theme, and sample demonstration data
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSaveSettings} className="card space-y-5 p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Palette className="h-5 w-5 text-teal-600" />
            <h2 className="font-display text-lg font-bold">Application Preferences</h2>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Display Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="input-field"
            >
              <option value="INR">INR (₹) – Indian Rupee</option>
              <option value="USD">USD ($) – US Dollar</option>
              <option value="EUR">EUR (€) – Euro</option>
              <option value="GBP">GBP (£) – British Pound</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Appearance Theme</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'light', label: 'Light Mode' },
                { key: 'dark', label: 'Dark Mode' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setTheme(opt.key)}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    theme === opt.key
                      ? 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>

        <div className="card p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 text-teal-600" />
            <h2 className="font-display text-lg font-bold">Sample Dataset</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Add realistic sample income, expense transactions, monthly budgets, and savings goals
            to your account for quick evaluation.
          </p>
          <button
            type="button"
            onClick={handlePopulateSample}
            disabled={seeding}
            className="btn-secondary mt-5 w-full"
          >
            {seeding ? 'Populating...' : 'Populate Sample Data'}
          </button>
        </div>
      </div>
    </div>
  );
}
