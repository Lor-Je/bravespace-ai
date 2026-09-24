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
    <form onSubmit={handleSubmit} className="space-y-5 animate-slide-up">
      <div className="flex items-center justify-between pb-3 border-b border-pro-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-950 text-sky-300 border border-sky-500 shadow-glow-sky">
            <HeartHandshake className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <h4 className="font-display font-extrabold text-sm text-white">
              Facilitated Mediation Circle & Peace Conference (RJ Step 2)
            </h4>
            <p className="text-xs text-slate-300 font-medium">
              Document dialogue outcomes, consensus terms, and restorative reconciliation commitments.
            </p>
          </div>
        </div>

        <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${
          outcome === 'CONSENSUS_REACHED'
            ? 'bg-emerald-950 text-emerald-200 border-emerald-400 shadow-glow-emerald'
            : outcome === 'FAILED_ESCALATE'
            ? 'bg-rose-950 text-rose-200 border-rose-400 shadow-glow-rose'
            : 'bg-sky-950 text-sky-200 border-sky-400'
        }`}>
          {outcome.replace(/_/g, ' ')}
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
          <span>Mediation conference record updated successfully!</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block font-bold text-xs text-white mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-sky-400" /> Conference Date & Time
          </label>
          <input
            type="datetime-local"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-mono"
          />
        </div>

        <div>
          <label className="block font-bold text-xs text-white mb-1.5">
            Mediation Circle Outcome
          </label>
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-bold"
          >
            <option value="CONSENSUS_REACHED">Consensus Reached (Mutual Reconciliation)</option>
            <option value="INCOMPLETE_ADJOURNED">Incomplete / Adjourned for 2nd Session</option>
            <option value="FAILED_ESCALATE">Failed Consensus (Escalate to Disciplinary Board)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block font-bold text-xs text-white mb-1.5">
          Facilitator Dialogue Summary & Counselor Observations
        </label>
        <textarea
          rows={3}
          value={facilitatorNotes}
          onChange={(e) => setFacilitatorNotes(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl pro-input text-xs leading-relaxed"
        />
      </div>

      <div>
        <label className="block font-bold text-xs text-white mb-1.5">
          Agreed Restitution Commitments & Terms
        </label>
        <textarea
          rows={3}
          value={agreementTerms}
          onChange={(e) => setAgreementTerms(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl pro-input text-xs leading-relaxed"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-2 disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Mediation Record
        </button>
      </div>
    </form>
  );
};
