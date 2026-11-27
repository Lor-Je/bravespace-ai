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
    <form onSubmit={handleSubmit} className="space-y-4 animate-tab-fade text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Restorative Pre-Conference Assessment
            </h4>
            <p className="text-[11px] text-slate-500">
              Evaluate participant readiness, voluntary consent, and safety dynamics before a peace circle.
            </p>
          </div>
        </div>

        <span className={`text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full ${
          victimReadiness >= 3 && offenderAccountability >= 3 && powerImbalanceSafe && voluntaryConsent
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
        }`}>
          {victimReadiness >= 3 && offenderAccountability >= 3 && powerImbalanceSafe && voluntaryConsent
            ? 'RJ Cleared'
            : 'Caution Required'}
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
          <span>Pre-conference evaluation recorded successfully!</span>
        </div>
      )}

      {/* Rating Selectors (1-5) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex justify-between items-center">
            <label className="font-medium text-slate-800 dark:text-slate-200">
              Victim Readiness & Emotional Safety
            </label>
            <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{victimReadiness}/5</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Willingness of the affected student to participate in facilitated dialogue without fear of retaliation.
          </p>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => setVictimReadiness(val)}
                className={`flex-1 py-1.5 rounded-lg font-mono font-medium text-xs transition-colors ${
                  victimReadiness === val
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex justify-between items-center">
            <label className="font-medium text-slate-800 dark:text-slate-200">
              Offender Accountability & Remorse
            </label>
            <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{offenderAccountability}/5</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Admission of harm caused, remorse, and genuine willingness to fulfill restorative repair commitments.
          </p>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => setOffenderAccountability(val)}
                className={`flex-1 py-1.5 rounded-lg font-mono font-medium text-xs transition-colors ${
                  offenderAccountability === val
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Safety Gate Checkboxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={powerImbalanceSafe}
            onChange={(e) => setPowerImbalanceSafe(e.target.checked)}
            className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
          />
          <div>
            <span className="font-medium text-slate-800 dark:text-slate-200 block">Power Imbalance Evaluated & Safe</span>
            <span className="text-[11px] text-slate-500">No intimidation dynamics prevent fair dialogue</span>
          </div>
        </label>

        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={voluntaryConsent}
            onChange={(e) => setVoluntaryConsent(e.target.checked)}
            className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
          />
          <div>
            <span className="font-medium text-slate-800 dark:text-slate-200 block">Voluntary Consent Confirmed</span>
            <span className="text-[11px] text-slate-500">Both parties agree freely to participate</span>
          </div>
        </label>
      </div>

      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
          Counselor Assessment Notes
        </label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
          placeholder="Enter pre-conference observations..."
        />
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50 btn-tactile"
        >
          {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Pre-Conference Evaluation
        </button>
      </div>
    </form>
  );
};