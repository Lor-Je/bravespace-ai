import React, { useState } from 'react';
import { api } from '../../api/client';
import { User } from '../../types';
import {
  ShieldCheck, Lock, Mail, Key, ArrowLeft, LogIn, AlertCircle,
  RefreshCw, School, Users, Briefcase, Shield
} from 'lucide-react';

interface StaffLoginPageProps {
  onLoginSuccess: (user: User) => void;
  onNavigateToStudentPortal: () => void;
}

export const StaffLoginPage: React.FC<StaffLoginPageProps> = ({
  onLoginSuccess,
  onNavigateToStudentPortal,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter your institutional email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.login(email.trim(), password.trim());
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(demoEmail, demoPass);
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-10 px-4 animate-fade-in">
      <div className="w-full max-w-md space-y-6">
        
        {/* Back Link to Anonymous Student Portal */}
        <button
          onClick={onNavigateToStudentPortal}
          className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] hover:text-sky-500 transition-colors font-bold btn-tactile"
        >
          <ArrowLeft className="w-4 h-4 text-sky-500" /> Return to Anonymous Student Intake Portal
        </button>

        {/* Login Card */}
        <div className="rounded-2xl pro-card-elevated p-6 sm:p-8 shadow-pro-lg border border-pro-border relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
          
          {/* Institutional Header */}
          <div className="text-center pb-6 border-b border-pro-border relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white font-bold mx-auto mb-3 shadow-glow-sky border border-sky-400/40">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 block">
              University of Cebu System
            </span>
            <h2 className="font-display font-extrabold text-xl text-[var(--text-primary)] mt-1">
              Staff & Counselor Authentication
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-medium mt-1">
              Child Protection Committee & OSA Case Management Portal
            </p>
          </div>

          {error && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2.5 shadow-glow-rose animate-scale-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="mt-5 space-y-4 text-xs">
            <div>
              <label className="block font-bold text-[var(--text-primary)] mb-1.5">
                Institutional Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="counselor@bravespace.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl pro-input text-xs"
                />
                <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[var(--text-primary)] mb-1.5">
                Account Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl pro-input font-mono text-xs"
                />
                <Key className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center justify-center gap-2 disabled:opacity-50 btn-tactile mt-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Verifying Credentials...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" /> Authenticate & Access Workspace
                </>
              )}
            </button>
          </form>

          {/* 1-Click Quick Demo Login Section */}
          <div className="mt-6 pt-6 border-t border-pro-border">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block text-center mb-3">
              One-Click UC Demo Profiles
            </span>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('counselor.k12@bravespace.edu', 'CounselorPass123!')}
                className="w-full p-2.5 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border hover:border-emerald-400 text-left transition-all flex items-center justify-between group btn-tactile"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                    <School className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[var(--text-primary)]">
                      Maria Corazon Dela Cruz, RGC
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      UC Main Campus • DepEd K-12 CPC Desk
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-400/40">
                  K-12 CPC
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('counselor.osa@bravespace.edu', 'CounselorPass123!')}
                className="w-full p-2.5 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border hover:border-indigo-400 text-left transition-all flex items-center justify-between group btn-tactile"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                    <Briefcase className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[var(--text-primary)]">
                      Prof. Ronald Mendoza
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      UC Banilad & LM • Office of Student Affairs
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-500/15 px-2 py-0.5 rounded border border-indigo-400/40">
                  College OSA
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('admin@bravespace.edu', 'AdminPass123!')}
                className="w-full p-2.5 rounded-xl bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border hover:border-amber-400 text-left transition-all flex items-center justify-between group btn-tactile"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    <Shield className="w-4 h-4 text-amber-500" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[var(--text-primary)]">
                      Dr. Alicia Santos
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      University of Cebu System Administrator
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-400/40">
                  System Admin
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
