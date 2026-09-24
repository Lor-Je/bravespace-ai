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
    <form onSubmit={handleSubmit} className="space-y-5 animate-slide-up">
      <div className="flex items-center justify-between pb-3 border-b border-pro-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-950 text-sky-300 border border-sky-500 shadow-glow-sky">
            <FileCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h4 className="font-display font-extrabold text-sm text-white">
              Behavioral Repair Agreement & Monitoring Compact (RJ Step 3)
            </h4>
            <p className="text-xs text-slate-300 font-medium">
              Track binding restitution commitments, positive community actions, and compliance milestones.
            </p>
          </div>
        </div>

        <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${
          complianceStatus === 'FULFILLED'
            ? 'bg-emerald-950 text-emerald-200 border-emerald-400 shadow-glow-emerald'
            : complianceStatus === 'BREACHED'
            ? 'bg-rose-950 text-rose-200 border-rose-400 shadow-glow-rose'
            : 'bg-sky-950 text-sky-200 border-sky-400'
        }`}>
          {complianceStatus.replace(/_/g, ' ')}
        </span>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950 border border-rose-500 text-rose-100 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
          <span>{error}</span>
        </div>
      )}

      {savedSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-200 text-xs font-bold flex items-center gap-2 animate-scale-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Behavioral Repair Agreement updated & monitoring schedule synchronized!</span>
        </div>
      )}

      <div>
        <label className="block font-bold text-xs text-white mb-1.5">
          Agreement Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-bold"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Offender Commitments */}
        <div>
          <label className="block font-bold text-xs text-white mb-1.5">
            Offender Behavioral Commitments & Boundaries
          </label>
          <textarea
            rows={4}
            value={commitments}
            onChange={(e) => setCommitments(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl pro-input text-xs resize-none leading-relaxed"
          />
        </div>

        {/* Repair & Restitution Actions */}
        <div>
          <label className="block font-bold text-xs text-white mb-1.5">
            Positive Restorative Repair Actions
          </label>
          <textarea
            rows={4}
            value={repairActions}
            onChange={(e) => setRepairActions(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl pro-input text-xs resize-none leading-relaxed"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block font-bold text-xs text-white mb-1.5">
            Monitoring Frequency
          </label>
          <select
            value={monitoringFreq}
            onChange={(e) => setMonitoringFreq(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-bold"
          >
            <option value="Weekly">Weekly Check-in</option>
            <option value="Bi-weekly">Bi-weekly Check-in</option>
            <option value="Monthly">Monthly Check-in</option>
          </select>
        </div>

        <div>
          <label className="block font-bold text-xs text-white mb-1.5 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-400" />
            Target Completion Date
          </label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-mono"
          />
        </div>

        <div>
          <label className="block font-bold text-xs text-white mb-1.5">
            Compliance Status
          </label>
          <select
            value={complianceStatus}
            onChange={(e) => setComplianceStatus(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-bold"
          >
            <option value="IN_PROGRESS">In Progress (Active Monitoring)</option>
            <option value="FULFILLED">Fulfilled (100% Satisfied)</option>
            <option value="BREACHED">Breached (Escalated to Disciplinary)</option>
          </select>
        </div>
      </div>

      {/* Monitoring Check-in Log */}
      <div className="p-4 rounded-2xl bg-pro-card border border-pro-border space-y-3">
        <label className="block font-bold text-xs text-white">
          Monitoring Check-In History & Counselor Observation Log
        </label>
        
        {checkInNotes ? (
          <div className="p-3.5 rounded-xl bg-[#080D1A] border border-pro-border text-xs text-slate-200 font-mono whitespace-pre-wrap max-h-36 overflow-y-auto">
            {checkInNotes}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">No check-in entries logged yet.</p>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add new check-in entry..."
            value={newCheckIn}
            onChange={(e) => setNewCheckIn(e.target.value)}
            className="flex-1 px-4 py-2 rounded-xl pro-input text-xs"
          />
          <button
            type="button"
            onClick={handleAddCheckIn}
            disabled={!newCheckIn.trim()}
            className="px-4 py-2 rounded-xl bg-pro-surface hover:bg-sky-600 border border-pro-border text-white text-xs font-bold transition-all disabled:opacity-40 btn-tactile"
          >
            Log Entry
          </button>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-all flex items-center gap-2 shadow-glow-emerald disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Repair Agreement
        </button>
      </div>
    </form>
  );
};
