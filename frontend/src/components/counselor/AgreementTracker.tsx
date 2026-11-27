import React, { useState } from 'react';
import { api } from '../../api/client';
import { FileCheck, CheckCircle2, AlertCircle, Save, Clock, RefreshCw } from 'lucide-react';

interface AgreementTrackerProps {
  caseId: number;
  initialData?: any;
  onSuccess: () => void;
}

export const AgreementTracker: React.FC<AgreementTrackerProps> = ({
  caseId,
  initialData,
  onSuccess,
}) => {
  const [title, setTitle] = useState<string>(initialData?.title || 'Restorative Repair & Behavioral Compact');
  const [commitments, setCommitments] = useState<string>(
    initialData?.offender_commitments ||
      '1. Formal written reflection and apology delivered to guidance office.\n2. Respect personal and physical space in all school areas.\n3. Attend bi-weekly counseling monitoring.'
  );
  const [repairActions, setRepairActions] = useState<string>(
    initialData?.repair_actions ||
      '10 hours peer assistance in campus library & restorative community service.'
  );
  const [monitoringFreq, setMonitoringFreq] = useState<string>(initialData?.monitoring_frequency || 'Bi-weekly');
  const [targetDate, setTargetDate] = useState<string>(
    initialData?.target_completion_date
      ? new Date(initialData.target_completion_date).toISOString().slice(0, 10)
      : new Date(Date.now() + 86400000 * 21).toISOString().slice(0, 10)
  );
  const [complianceStatus, setComplianceStatus] = useState<string>(initialData?.compliance_status || 'IN_PROGRESS');
  const [checkInNotes, setCheckInNotes] = useState<string>(initialData?.check_in_notes || '');
  const [newCheckIn, setNewCheckIn] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.createAgreement(caseId, {
        title: title.trim(),
        offender_commitments: commitments.trim(),
        repair_actions: repairActions.trim(),
        monitoring_frequency: monitoringFreq,
        target_completion_date: targetDate ? new Date(targetDate).toISOString() : undefined,
        compliance_status: complianceStatus,
        check_in_notes: checkInNotes,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to save Behavioral Repair Agreement.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCheckIn = () => {
    if (!newCheckIn.trim()) return;
    const dateStr = new Date().toISOString().slice(0, 10);
    const updated = (checkInNotes ? checkInNotes + '\n' : '') + `[${dateStr}] ${newCheckIn.trim()}`;
    setCheckInNotes(updated);
    setNewCheckIn('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-tab-fade text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <FileCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Behavioral Repair Agreement & Monitoring Compact
            </h4>
            <p className="text-[11px] text-slate-500">
              Track binding restitution commitments, positive community actions, and compliance milestones.
            </p>
          </div>
        </div>

        <span className={`text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full ${
          complianceStatus === 'FULFILLED'
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
            : complianceStatus === 'BREACHED'
            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            : 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
        }`}>
          {complianceStatus.replace(/_/g, ' ')}
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {savedSuccess && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Behavioral Repair Agreement updated successfully!</span>
        </div>
      )}

      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
          Agreement Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500 font-medium"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
            Offender Behavioral Commitments
          </label>
          <textarea
            rows={3}
            value={commitments}
            onChange={(e) => setCommitments(e.target.value)}
            className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500 leading-relaxed"
          />
        </div>

        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
            Restorative Repair Actions
          </label>
          <textarea
            rows={3}
            value={repairActions}
            onChange={(e) => setRepairActions(e.target.value)}
            className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500 leading-relaxed"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
            Monitoring Frequency
          </label>
          <select
            value={monitoringFreq}
            onChange={(e) => setMonitoringFreq(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
          >
            <option value="Weekly">Weekly Check-in</option>
            <option value="Bi-weekly">Bi-weekly Check-in</option>
            <option value="Monthly">Monthly Check-in</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-sky-500" /> Target Completion Date
          </label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
            Compliance Status
          </label>
          <select
            value={complianceStatus}
            onChange={(e) => setComplianceStatus(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
          >
            <option value="IN_PROGRESS">In Progress (Active Monitoring)</option>
            <option value="FULFILLED">Fulfilled (Satisfied)</option>
            <option value="BREACHED">Breached (Escalated)</option>
          </select>
        </div>
      </div>

      {/* Monitoring Check-in Log */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <label className="block font-medium text-slate-800 dark:text-slate-200">
          Monitoring Check-In History & Observation Log
        </label>
        
        {checkInNotes ? (
          <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-32 overflow-y-auto">
            {checkInNotes}
          </div>
        ) : (
          <p className="text-slate-400 italic">No check-in entries logged yet.</p>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add new check-in observation..."
            value={newCheckIn}
            onChange={(e) => setNewCheckIn(e.target.value)}
            className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={handleAddCheckIn}
            disabled={!newCheckIn.trim()}
            className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-sky-600 hover:text-white text-slate-800 dark:text-slate-200 font-medium transition-colors disabled:opacity-40"
          >
            Log Entry
          </button>
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Repair Agreement
        </button>
      </div>
    </form>
  );
};