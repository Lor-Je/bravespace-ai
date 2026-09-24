import React, { useState } from 'react';
import { api } from '../../api/client';
import { UserCheck, CheckCircle2, AlertCircle, Save, Sparkles, RefreshCw } from 'lucide-react';

interface PreConferenceFormProps {
  caseId: number;
  initialData?: any;
  onSuccess: () => void;
}

export const PreConferenceForm: React.FC<PreConferenceFormProps> = ({
  caseId,
  initialData,
  onSuccess,
}) => {
  const [victimReadiness, setVictimReadiness] = useState<number>(initialData?.victim_readiness || 4);
  const [offenderAccountability, setOffenderAccountability] = useState<number>(initialData?.offender_accountability || 4);
  const [powerImbalanceSafe, setPowerImbalanceSafe] = useState<boolean>(initialData?.power_imbalance_safe ?? true);
  const [voluntaryConsent, setVoluntaryConsent] = useState<boolean>(initialData?.voluntary_consent ?? true);
  const [notes, setNotes] = useState<string>(initialData?.pre_conference_notes || 'Both parties assessed individually. Offender demonstrated remorse and willingness to repair harm.');

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.submitPreConference(caseId, {
        victim_readiness: victimReadiness,
        offender_accountability: offenderAccountability,
        power_imbalance_safe: powerImbalanceSafe,
        voluntary_consent: voluntaryConsent,
        pre_conference_notes: notes.trim(),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to save pre-conference assessment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-slide-up">
      <div className="flex items-center justify-between pb-3 border-b border-pro-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-950 text-sky-300 border border-sky-500 shadow-glow-sky">
            <UserCheck className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <h4 className="font-display font-extrabold text-sm text-white">
              Restorative Pre-Conference Assessment (RJ Step 1)
            </h4>
            <p className="text-xs text-slate-300 font-medium">
              Evaluate participant readiness, voluntary consent, and safety dynamics before a peace circle.
            </p>
          </div>
        </div>

        <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${
          victimReadiness >= 3 && offenderAccountability >= 3 && powerImbalanceSafe && voluntaryConsent
            ? 'bg-emerald-950 text-emerald-200 border-emerald-400 shadow-glow-emerald'
            : 'bg-amber-950 text-amber-200 border-amber-400'
        }`}>
          {victimReadiness >= 3 && offenderAccountability >= 3 && powerImbalanceSafe && voluntaryConsent
            ? 'RJ CLEARED'
            : 'CAUTION REQUIRED'}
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
          <span>Pre-conference evaluation recorded successfully!</span>
        </div>
      )}

      {/* Numerical Rating Selectors (1-5) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Victim Readiness */}
        <div className="p-4 rounded-2xl pro-card border border-pro-border space-y-3">
          <div className="flex justify-between items-center">
            <label className="font-bold text-xs text-white">
              Victim Readiness & Emotional Safety
            </label>
            <span className="font-mono font-extrabold text-sm text-sky-400">{victimReadiness}/5</span>
          </div>
          <p className="text-[11px] text-slate-300">
            Willingness of the affected student to participate in facilitated dialogue without fear of retaliation.
          </p>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => setVictimReadiness(val)}
                className={`flex-1 py-2 rounded-xl font-mono font-extrabold text-xs transition-all btn-tactile ${
                  victimReadiness === val
                    ? 'bg-sky-600 text-white shadow-glow-sky scale-105'
                    : 'bg-pro-surface hover:bg-slate-700 text-slate-300 border border-pro-border'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        {/* Offender Accountability */}
        <div className="p-4 rounded-2xl pro-card border border-pro-border space-y-3">
          <div className="flex justify-between items-center">
            <label className="font-bold text-xs text-white">
              Offender Accountability & Remorse
            </label>
            <span className="font-mono font-extrabold text-sm text-sky-400">{offenderAccountability}/5</span>
          </div>
          <p className="text-[11px] text-slate-300">
            Acknowledgment of harmful behavior and sincere commitment to repair relationships.
          </p>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => setOffenderAccountability(val)}
                className={`flex-1 py-2 rounded-xl font-mono font-extrabold text-xs transition-all btn-tactile ${
                  offenderAccountability === val
                    ? 'bg-sky-600 text-white shadow-glow-sky scale-105'
                    : 'bg-pro-surface hover:bg-slate-700 text-slate-300 border border-pro-border'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Safety Gate Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          onClick={() => setPowerImbalanceSafe(!powerImbalanceSafe)}
          className={`p-4 rounded-2xl border cursor-pointer transition-all btn-tactile ${
            powerImbalanceSafe
              ? 'bg-pro-cardHighlight border-emerald-400 shadow-glow-emerald'
              : 'bg-pro-card border-pro-border'
          }`}
        >
          <div className="flex items-center gap-2.5 mb-1">
            <input
              type="checkbox"
              checked={powerImbalanceSafe}
              onChange={() => {}}
              className="w-4 h-4 rounded text-emerald-500"
            />
            <span className="font-bold text-xs text-white">
              No Severe Coercion / Power Imbalance
            </span>
          </div>
          <p className="text-[11px] text-slate-300 ml-6">
            Confirmed that physical intimidation, systemic gang dynamics, or severe threats are not present.
          </p>
        </div>

        <div
          onClick={() => setVoluntaryConsent(!voluntaryConsent)}
          className={`p-4 rounded-2xl border cursor-pointer transition-all btn-tactile ${
            voluntaryConsent
              ? 'bg-pro-cardHighlight border-emerald-400 shadow-glow-emerald'
              : 'bg-pro-card border-pro-border'
          }`}
        >
          <div className="flex items-center gap-2.5 mb-1">
            <input
              type="checkbox"
              checked={voluntaryConsent}
              onChange={() => {}}
              className="w-4 h-4 rounded text-emerald-500"
            />
            <span className="font-bold text-xs text-white">
              Voluntary Mutual Consent
            </span>
          </div>
          <p className="text-[11px] text-slate-300 ml-6">
            Both parties and their guardians explicitly consent to participate in restorative peace building.
          </p>
        </div>
      </div>

      {/* Assessment Notes */}
      <div>
        <label className="block font-bold text-xs text-white mb-1.5">
          Counselor Diagnostic Notes & Safety Precautions
        </label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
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
          Save Pre-Conference Evaluation
        </button>
      </div>
    </form>
  );
};
