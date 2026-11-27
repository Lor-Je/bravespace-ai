import React, { useState } from 'react';
import { api } from '../../api/client';
import { HeartHandshake, CheckCircle2, AlertCircle, Save, Calendar, Clock, RefreshCw } from 'lucide-react';

interface MediationManagerProps {
  caseId: number;
  initialData?: any;
  onSuccess: () => void;
}

export const MediationManager: React.FC<MediationManagerProps> = ({
  caseId,
  initialData,
  onSuccess,
}) => {
  const [schedule, setSchedule] = useState<string>(
    initialData?.conference_schedule
      ? new Date(initialData.conference_schedule).toISOString().slice(0, 16)
      : new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16)
  );
  const [outcome, setOutcome] = useState<string>(initialData?.session_outcome || 'CONSENSUS_REACHED');
  const [facilitatorNotes, setFacilitatorNotes] = useState<string>(
    initialData?.facilitator_notes ||
      'Facilitated 45-minute structured dialogue. Offender expressed sincere remorse and delivered an apology. Victim felt acknowledged and safe.'
  );
  const [agreementTerms, setAgreementTerms] = useState<string>(
    initialData?.agreement_terms ||
      '1. Mutual respect pact in common school areas.\n2. Written apology letter.\n3. 10 hours library community service.'
  );

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.recordMediation(caseId, {
        conference_schedule: schedule ? new Date(schedule).toISOString() : new Date().toISOString(),
        session_outcome: outcome,
        facilitator_notes: facilitatorNotes.trim(),
        agreement_terms: agreementTerms.trim(),
        status: outcome === 'CONSENSUS_REACHED' ? 'COMPLETED' : 'SCHEDULED',
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to save mediation conference record.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-tab-fade text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <HeartHandshake className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Facilitated Mediation Circle & Peace Conference
            </h4>
            <p className="text-[11px] text-slate-500">
              Document dialogue outcomes, consensus terms, and restorative reconciliation commitments.
            </p>
          </div>
        </div>

        <span className={`text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full ${
          outcome === 'CONSENSUS_REACHED'
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
            : outcome === 'FAILED_ESCALATE'
            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            : 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
        }`}>
          {outcome.replace(/_/g, ' ')}
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedSuccess && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Mediation conference record updated successfully!</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-sky-500" /> Conference Date & Time
          </label>
          <input
            type="datetime-local"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
            Mediation Circle Outcome
          </label>
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
          >
            <option value="CONSENSUS_REACHED">Consensus Reached (Mutual Reconciliation)</option>
            <option value="INCOMPLETE_ADJOURNED">Incomplete / Adjourned for 2nd Session</option>
            <option value="FAILED_ESCALATE">Failed Consensus (Escalate to Disciplinary Board)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
          Facilitator Dialogue Summary & Counselor Observations
        </label>
        <textarea
          rows={3}
          value={facilitatorNotes}
          onChange={(e) => setFacilitatorNotes(e.target.value)}
          className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
        />
      </div>

      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
          Agreed Restitution Commitments & Terms
        </label>
        <textarea
          rows={3}
          value={agreementTerms}
          onChange={(e) => setAgreementTerms(e.target.value)}
          className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
        />
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Mediation Record
        </button>
      </div>
    </form>
  );
};