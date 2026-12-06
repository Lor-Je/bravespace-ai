import React, { useState } from 'react';
import { api } from '../../api/client';
import { User, WeeklyQuota } from '../../types';
import {
  ShieldCheck, Lock, IdCard, AlertCircle, RefreshCw, GraduationCap,
  CheckCircle2, ArrowRight, EyeOff, Clock
} from 'lucide-react';

interface StudentLoginGateProps {
  onStudentLoginSuccess: (user: User, quota: WeeklyQuota) => void;
  onNavigateToTracker: () => void;
}

const DEMO_UC_MAIN_STUDENTS = [
  {
    id: '23804800',
    name: 'Juan Dela Cruz',
    info: 'Grade 11 STEM - Curie (K-12)',
    campus: 'UC Main Campus',
    allowed: true,
  },
  {
    id: '237842451',
    name: 'Maria Clara Reyes',
    info: 'BSIT 3rd Year - Sec A (College)',
    campus: 'UC Main Campus',
    allowed: true,
  },
  {
    id: '23819402',
    name: 'Miguel Santos',
    info: 'Grade 9 - Rizal (K-12)',
    campus: 'UC Main Campus',
    allowed: true,
  },
];

export const StudentLoginGate: React.FC<StudentLoginGateProps> = ({
  onStudentLoginSuccess,
  onNavigateToTracker,
}) => {
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.studentLogin(studentId.trim(), password);
      onStudentLoginSuccess(res.user, res.weekly_quota);
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please check your UC Main Campus School ID and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (idNum: string) => {
    setStudentId(idNum);
    setPassword('StudentPass123!');
    setError(null);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Login Form */}
        <div className="lg:col-span-7 liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-bold">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>University of Cebu - Main Campus Only</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Student School ID Verification
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Sign in with your official <strong>UC Main Campus School ID</strong> to prevent outsider troll reports. Your identity stays <strong>100% hidden</strong> from peers and counselors unless you voluntarily choose to reveal it.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Official School ID Number
              </label>
              <div className="relative">
                <IdCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="e.g. 23804800 or 237842451"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Student Portal Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  placeholder="Enter your school-issued password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !studentId.trim() || !password.trim()}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 btn-tactile disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Verifying UC Main Enrollment...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" /> Verify School ID &amp; Continue
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Already have a case token?</span>
            <button
              type="button"
              onClick={onNavigateToTracker}
              className="font-bold text-sky-600 dark:text-sky-400 hover:underline"
            >
              Track Case Token Directly &rarr;
            </button>
          </div>
        </div>

        {/* Right: Privacy Safeguards & Quick Demo IDs */}
        <div className="lg:col-span-5 space-y-4">
          <div className="neu-card rounded-3xl p-5 space-y-3.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Anti-Troll &amp; Privacy Safeguards
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>UC Main Campus Only:</strong> Accounts from outside or other campuses are automatically blocked.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>3 Reports / Week Limit:</strong> Prevents spam floods so guidance counselors can prioritize genuine cases.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <EyeOff className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Pseudonymous Shield (RA 10173):</strong> Counselors only see your random tracking token until you click <em>Reveal Identity</em>.
                </p>
              </div>
            </div>
          </div>

          {/* Demo UC Main Student Accounts */}
          <div className="liquid-glass rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Demo UC Main Student IDs
              </span>
              <span className="text-[10px] font-mono text-slate-400">Click to auto-fill</span>
            </div>
            <div className="space-y-2">
              {DEMO_UC_MAIN_STUDENTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleQuickFill(s.id)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 dark:bg-slate-800/80 dark:hover:bg-sky-950/40 border border-slate-200 dark:border-slate-700 hover:border-sky-300 transition-all text-left flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="font-mono text-sky-600 dark:text-sky-400">{s.id}</span>
                      <span>• {s.name}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.info}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                    UC Main
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
