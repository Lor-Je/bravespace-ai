import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { SystemSettings as SystemSettingsType } from '../../types';
import {
  Settings, Calendar, Bell, Sliders, Save, CheckCircle2,
  AlertCircle, RefreshCw, Tag, Clock, ShieldCheck, Sparkles, Key
} from 'lucide-react';

export const SystemSettings: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettingsType>({
    academic_year: 'SY 2025-2026',
    academic_term: '1st Semester',
    calendar_start_date: '2025-08-15',
    calendar_end_date: '2026-06-30',
    critical_alert_notifications: true,
    counselor_email_alerts: true,
    sms_hotline_relay: false,
    sla_response_threshold_hours: 4,
    department_tags: ['K12_BasicEd', 'College_OSA', 'Senior_High', 'Maritime_College'],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTag, setNewTag] = useState('');

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await api.getSystemSettings();
      setSettings(data);
    } catch (err: any) {
      console.error('Failed to load settings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateSystemSettings(settings);
      setSettings(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      setError(err.message || 'Failed to update system settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    if (!newTag.trim()) return;
    if (!settings.department_tags.includes(newTag.trim())) {
      setSettings({
        ...settings,
        department_tags: [...settings.department_tags, newTag.trim()],
      });
    }
    setNewTag('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setSettings({
      ...settings,
      department_tags: settings.department_tags.filter((t) => t !== tagToRemove),
    });
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-xs text-slate-400 font-mono">
        <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto mb-2" />
        Loading system settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Sliders className="w-6 h-6 text-sky-500" />
            Institutional System Configuration
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure academic schedules, alert preferences, SLA thresholds, and AI model parameters.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5 text-sky-500" />
          Reset
        </button>
      </div>

      {savedSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>System configuration successfully updated and recorded.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Section 1: Academic Schedule */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white">
            <Calendar className="w-4 h-4 text-sky-500" />
            <span>1. School Calendar & Academic Schedule</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Current Academic Year
              </label>
              <input
                type="text"
                value={settings.academic_year}
                onChange={(e) => setSettings({ ...settings, academic_year: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                placeholder="e.g. SY 2025-2026"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Current Term
              </label>
              <select
                value={settings.academic_term}
                onChange={(e) => setSettings({ ...settings, academic_term: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
              >
                <option value="1st Semester">1st Semester</option>
                <option value="2nd Semester">2nd Semester</option>
                <option value="Summer Term">Summer Term</option>
                <option value="Quarter 1 (Basic Ed)">Quarter 1 (Basic Ed)</option>
                <option value="Quarter 2 (Basic Ed)">Quarter 2 (Basic Ed)</option>
                <option value="Quarter 3 (Basic Ed)">Quarter 3 (Basic Ed)</option>
                <option value="Quarter 4 (Basic Ed)">Quarter 4 (Basic Ed)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Term Start Date
              </label>
              <input
                type="date"
                value={settings.calendar_start_date}
                onChange={(e) => setSettings({ ...settings, calendar_start_date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Term Conclusion Date
              </label>
              <input
                type="date"
                value={settings.calendar_end_date}
                onChange={(e) => setSettings({ ...settings, calendar_end_date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Notifications & SLA */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white">
            <Bell className="w-4 h-4 text-sky-500" />
            <span>2. Notification Preferences & Response SLA</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.critical_alert_notifications}
                  onChange={(e) => setSettings({ ...settings, critical_alert_notifications: e.target.checked })}
                  className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <span className="font-medium text-xs text-slate-900 dark:text-white block">Priority In-App Banners</span>
                  <span className="text-[11px] text-slate-500">Show notice for critical threat cases</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.counselor_email_alerts}
                  onChange={(e) => setSettings({ ...settings, counselor_email_alerts: e.target.checked })}
                  className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <span className="font-medium text-xs text-slate-900 dark:text-white block">Counselor Email Notifications</span>
                  <span className="text-[11px] text-slate-500">Notify CPC lead when new cases are routed</span>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-500" />
                Target Intake Response SLA (Hours)
              </label>
              <input
                type="number"
                min={1}
                max={48}
                value={settings.sla_response_threshold_hours}
                onChange={(e) => setSettings({ ...settings, sla_response_threshold_hours: parseInt(e.target.value) || 4 })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                required
              />
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                DepEd Order No. 40 recommends initial intake assessment within 4 to 24 hours.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Department Tags */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white">
            <Tag className="w-4 h-4 text-sky-500" />
            <span>3. Department Routing Tags</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {settings.department_tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-mono flex items-center gap-1.5"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="text-slate-400 hover:text-rose-500 transition-colors ml-0.5"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2 max-w-sm pt-1">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="Add unit tag..."
              className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
            >
              Add
            </button>
          </div>
        </div>

        {/* Section 4: AI Engine Configuration */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-500" />
              <span>4. Google Gemini Vision & AI Parameters</span>
            </div>
            <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
              settings.gemini_api_key ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}>
              {settings.gemini_api_key ? 'Active' : 'Offline Engine'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Google Gemini API Key
              </label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={settings.gemini_api_key || ''}
                onChange={(e) => setSettings({ ...settings, gemini_api_key: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Model
              </label>
              <select
                value={settings.gemini_model || 'gemini-1.5-flash'}
                onChange={(e) => setSettings({ ...settings, gemini_model: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
              >
                <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                <option value="gemini-1.5-pro">gemini-1.5-pro</option>
              </select>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};