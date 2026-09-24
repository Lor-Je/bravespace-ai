import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { SystemSettings as SystemSettingsType } from '../../types';
import {
  Settings, Calendar, Bell, Sliders, Save, CheckCircle2,
  AlertCircle, RefreshCw, Tag, Clock, ShieldCheck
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
      <div className="py-24 text-center text-xs text-slate-300 font-mono">
        <RefreshCw className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
        Loading institutional system parameters...
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-pro-border">
        <div>
          <h3 className="font-display font-extrabold text-xl text-white flex items-center gap-2.5">
            <Sliders className="w-6 h-6 text-sky-400" />
            Institutional System Configuration (Module 6.6)
          </h3>
          <p className="text-xs text-slate-300 mt-1 font-medium">
            Configure school calendar terms, incident notification triggers, SLA response thresholds, and department routing tags.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="px-3.5 py-1.5 rounded-xl bg-pro-card hover:bg-pro-surface border border-pro-border text-white text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-center shadow-pro-sm btn-tactile"
        >
          <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
          Reset
        </button>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-200 text-xs font-bold flex items-center gap-2.5 shadow-glow-emerald animate-scale-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>System configuration successfully updated and recorded in the audit trail.</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-950 border border-rose-500 text-rose-200 text-xs font-bold flex items-center gap-2.5 shadow-glow-rose animate-scale-in">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: School Calendar & Academic Year */}
        <div className="p-6 rounded-2xl pro-card-elevated border border-pro-border space-y-4 shadow-pro-sm">
          <div className="flex items-center gap-2.5 pb-3 border-b border-pro-border text-sm font-bold text-white">
            <Calendar className="w-4 h-4 text-sky-400" />
            <span>1. School Calendar & Academic Schedule</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Current Academic Year
              </label>
              <input
                type="text"
                value={settings.academic_year}
                onChange={(e) => setSettings({ ...settings, academic_year: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs font-mono"
                placeholder="e.g. SY 2025-2026"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Current Academic Term
              </label>
              <select
                value={settings.academic_term}
                onChange={(e) => setSettings({ ...settings, academic_term: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs font-bold"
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
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Term Start Date
              </label>
              <input
                type="date"
                value={settings.calendar_start_date}
                onChange={(e) => setSettings({ ...settings, calendar_start_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Term Conclusion Date
              </label>
              <input
                type="date"
                value={settings.calendar_end_date}
                onChange={(e) => setSettings({ ...settings, calendar_end_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Notification & SLA Alerts */}
        <div className="p-6 rounded-2xl pro-card-elevated border border-pro-border space-y-4 shadow-pro-sm">
          <div className="flex items-center gap-2.5 pb-3 border-b border-pro-border text-sm font-bold text-white">
            <Bell className="w-4 h-4 text-sky-400" />
            <span>2. Notification Preferences & Response SLA</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-3">
              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-pro-card border border-pro-border cursor-pointer hover:border-sky-400 transition-colors">
                <input
                  type="checkbox"
                  checked={settings.critical_alert_notifications}
                  onChange={(e) => setSettings({ ...settings, critical_alert_notifications: e.target.checked })}
                  className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <span className="font-bold text-xs text-white block">Real-Time Critical In-App Alerts</span>
                  <span className="text-[11px] text-slate-400">Trigger immediate visual banners when threat score &ge; 80</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-pro-card border border-pro-border cursor-pointer hover:border-sky-400 transition-colors">
                <input
                  type="checkbox"
                  checked={settings.counselor_email_alerts}
                  onChange={(e) => setSettings({ ...settings, counselor_email_alerts: e.target.checked })}
                  className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <span className="font-bold text-xs text-white block">Counselor Dispatch Email Alerts</span>
                  <span className="text-[11px] text-slate-400">Email CPC focal person upon incoming incident triage</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-pro-card border border-pro-border cursor-pointer hover:border-sky-400 transition-colors">
                <input
                  type="checkbox"
                  checked={settings.sms_hotline_relay}
                  onChange={(e) => setSettings({ ...settings, sms_hotline_relay: e.target.checked })}
                  className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <span className="font-bold text-xs text-white block">DepEd Hotline Automated SMS Relay</span>
                  <span className="text-[11px] text-slate-400">Escalate severe physical harm cases to Learner Rights Desk</span>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Target Intake Response SLA (Hours)
              </label>
              <input
                type="number"
                min={1}
                max={48}
                value={settings.sla_response_threshold_hours}
                onChange={(e) => setSettings({ ...settings, sla_response_threshold_hours: parseInt(e.target.value) || 4 })}
                className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs font-mono font-bold"
                required
              />
              <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                Standard Philippine DepEd Order No. 40 recommends initial counselor assessment within <strong>4 to 24 hours</strong> of incident intake.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Department Routing Tags */}
        <div className="p-6 rounded-2xl pro-card-elevated border border-pro-border space-y-4 shadow-pro-sm">
          <div className="flex items-center gap-2.5 pb-3 border-b border-pro-border text-sm font-bold text-white">
            <Tag className="w-4 h-4 text-sky-400" />
            <span>3. Department Routing Tags</span>
          </div>

          <p className="text-xs text-slate-300">
            Active organizational units for automated AI triage classification and role-based incident assignment.
          </p>

          <div className="flex flex-wrap gap-2">
            {settings.department_tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1.5 rounded-lg bg-sky-950 text-sky-300 border border-sky-500/70 font-mono text-xs font-bold flex items-center gap-2 shadow-pro-sm"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="text-slate-400 hover:text-rose-400 transition-colors text-sm font-bold"
                  title="Remove tag"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2 max-w-md pt-2">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="Add tag (e.g. Law_School, Junior_High)..."
              className="flex-1 px-3.5 py-2 rounded-xl pro-input text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="px-4 py-2 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border text-white text-xs font-bold transition-all btn-tactile"
            >
              Add Tag
            </button>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-2 disabled:opacity-50 btn-tactile"
          >
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Saving Configuration...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save System Settings
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
