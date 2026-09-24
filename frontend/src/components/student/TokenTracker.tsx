import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { PublicReportStatus, CaseMessage } from '../../types';
import {
  Search, Lock, CheckCircle2, Clock, MessageSquare, Send,
  AlertCircle, RefreshCw, Sparkles, HeartHandshake, ShieldCheck,
  Calendar, MapPin, School, ArrowRight, UserCheck
} from 'lucide-react';

interface TokenTrackerProps {
  initialToken?: string;
  onNavigateToReport: () => void;
}

export const TokenTracker: React.FC<TokenTrackerProps> = ({
  initialToken = '',
  onNavigateToReport,
}) => {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [statusData, setStatusData] = useState<PublicReportStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chat message states
  const [newMessage, setNewMessage] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgSuccess, setMsgSuccess] = useState(false);

  const fetchStatus = async (token: string) => {
    if (!token.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getPublicStatus(token.trim());
      setStatusData(data);
    } catch (err: any) {
      setError(err.message || 'Tracking token not found. Please verify your token.');
      setStatusData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialToken) {
      fetchStatus(initialToken);
    }
  }, [initialToken]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStatus(tokenInput);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !statusData) return;

    setSendingMsg(true);
    try {
      await api.sendStudentMessage(statusData.anonymous_token, newMessage.trim());
      setNewMessage('');
      setMsgSuccess(true);
      setTimeout(() => setMsgSuccess(false), 3500);
      fetchStatus(statusData.anonymous_token);
    } catch (err: any) {
      alert(err.message || 'Failed to send message.');
    } finally {
      setSendingMsg(false);
    }
  };

  // Helper for RJ Stepper State
  const steps = [
    { key: 'REPORT_LODGED', label: 'Intake Lodged', desc: 'Received & EXIF Purged' },
    { key: 'AI_TRIAGED', label: 'AI Triage', desc: 'Severity & DepEd Class' },
    { key: 'PRE_CONFERENCE', label: 'Pre-Conference', desc: 'Counselor Safety Gate' },
    { key: 'MEDIATION', label: 'Peace Circle', desc: 'Facilitated Dialogue' },
    { key: 'AGREEMENT_RESOLVED', label: 'Resolution', desc: 'Restitution Compact' },
  ];

  const getStepStatus = (stepKey: string, currentStatus: string) => {
    const order = ['REPORT_LODGED', 'AI_TRIAGED', 'PRE_CONFERENCE', 'MEDIATION', 'AGREEMENT_RESOLVED'];
    const statusMap: Record<string, number> = {
      PENDING: 0,
      TRIAGED: 1,
      ASSIGNED: 1,
      ACTIVE: 1,
      PRE_CONFERENCE: 2,
      MEDIATION: 3,
      AGREEMENT_MONITORING: 3,
      RESOLVED: 4,
      CLOSED: 4,
    };

    const targetIdx = order.indexOf(stepKey);
    const currentIdx = statusMap[currentStatus] !== undefined ? statusMap[currentStatus] : 0;

    if (currentIdx > targetIdx) return 'completed';
    if (currentIdx === targetIdx) return 'current';
    return 'upcoming';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      
      {/* Search Header Card */}
      <div className="rounded-2xl pro-card-elevated p-6 sm:p-8 shadow-pro-lg border border-pro-border text-center">
        <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-400/40 flex items-center justify-center mx-auto mb-3 shadow-glow-sky">
          <Search className="w-6 h-6 text-sky-500" />
        </div>
        <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[var(--text-primary)]">
          Anonymous Case Verification & Status Tracker
        </h2>
        <p className="text-xs text-[var(--text-muted)] max-w-lg mx-auto mt-1 leading-relaxed">
          Enter your confidential 10-character alphanumeric tracking token to view real-time Restorative Justice milestones and chat directly with your assigned University of Cebu counselor.
        </p>

        {/* Search Bar Input Form */}
        <form onSubmit={handleSearch} className="mt-6 max-w-md mx-auto flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="e.g. BSA-2026-X8K92"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl pro-input font-mono font-bold text-xs uppercase"
            />
            <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
          </div>

          <button
            type="submit"
            disabled={loading || !tokenInput.trim()}
            className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-2 disabled:opacity-50 btn-tactile"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Verify Status
          </button>
        </form>

        {/* Demo Tokens Quick Select */}
        <div className="mt-4 pt-4 border-t border-pro-border flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-[var(--text-muted)] font-mono font-bold text-[11px]">Quick Demo Cases:</span>
          {['BSA-2026-X8K92', 'BSA-2026-R4M17', 'BSA-2026-C9V33', 'BSA-2026-P2L88'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTokenInput(t);
                fetchStatus(t);
              }}
              className="px-2.5 py-1 rounded-lg bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border hover:border-sky-400 text-sky-600 dark:text-sky-300 font-mono font-bold text-[11px] transition-all btn-tactile"
            >
              {t}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 max-w-xl mx-auto p-3.5 rounded-xl bg-rose-500/15 border border-rose-400 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2.5 shadow-glow-rose animate-scale-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* CASE STATUS DETAILS */}
      {statusData && (
        <div className="space-y-6 animate-slide-up">
          
          {/* Main Case Status Card */}
          <div className="rounded-2xl pro-card-elevated p-6 shadow-pro-lg border border-pro-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-pro-border gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-300 bg-sky-500/15 px-2.5 py-0.5 rounded border border-sky-400/40">
                    {statusData.anonymous_token}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] font-medium">
                    Lodged: {new Date(statusData.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-display font-extrabold text-lg text-[var(--text-primary)]">
                  {statusData.bullying_type} Bullying Incident • {statusData.location}
                </h3>
              </div>

              <span className={`self-start sm:self-center px-3.5 py-1 rounded-full text-xs font-mono font-extrabold border ${
                statusData.status === 'RESOLVED'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40 shadow-glow-emerald'
                  : statusData.status === 'AGREEMENT_MONITORING'
                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40 shadow-glow-sky'
                  : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/40'
              }`}>
                {statusData.status.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Metadata Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5 text-xs">
              <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border">
                <span className="text-[var(--text-muted)] block text-[10px] uppercase font-bold">Institution</span>
                <span className="font-bold text-[var(--text-primary)] mt-1 block truncate">
                  {statusData.school_name}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border">
                <span className="text-[var(--text-muted)] block text-[10px] uppercase font-bold">Typology</span>
                <span className="font-bold text-sky-600 dark:text-sky-300 mt-1 block">
                  {statusData.bullying_type} Bullying
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border">
                <span className="text-[var(--text-muted)] block text-[10px] uppercase font-bold">Campus Zone</span>
                <span className="font-bold text-[var(--text-primary)] mt-1 block">
                  {statusData.location}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border">
                <span className="text-[var(--text-muted)] block text-[10px] uppercase font-bold">Assigned Counselor</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 mt-1 block truncate">
                  {statusData.assigned_counselor_name || 'Assigned to Guidance Desk'}
                </span>
              </div>
            </div>

            {/* Restorative Justice Milestone Progress Pipeline */}
            <div className="py-4 border-t border-pro-border">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] mb-4">
                Restorative Justice Case Pipeline
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                {steps.map((s, idx) => {
                  const state = getStepStatus(s.key, statusData.status);
                  return (
                    <div
                      key={s.key}
                      className={`p-3 rounded-xl border transition-all ${
                        state === 'completed'
                          ? 'bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                          : state === 'current'
                          ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-200 shadow-glow-sky animate-pulse-subtle'
                          : 'bg-pro-card border-pro-border text-[var(--text-muted)]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        {state === 'completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : state === 'current' ? (
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-glow-sky animate-pulse shrink-0" />
                        ) : (
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                        )}
                        <span className="font-bold text-xs truncate">
                          {idx + 1}. {s.label}
                        </span>
                      </div>
                      <p className="text-[10px] text-[var(--text-muted)] leading-snug">
                        {s.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2-Way Encrypted Counselor Chat Thread */}
          <div className="rounded-2xl pro-card-elevated p-6 shadow-pro-lg border border-pro-border">
            <div className="flex items-center justify-between pb-4 border-b border-pro-border mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-400/40 shadow-glow-sky">
                  <MessageSquare className="w-4 h-4 text-sky-500" />
                </div>
                <div>
                  <h4 className="font-display font-extrabold text-sm text-[var(--text-primary)]">
                    Confidential 2-Way Counselor Message Feed
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] font-medium">
                    Communicate with the guidance counselor without revealing your identity.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-400/40">
                E2E Token Encrypted
              </span>
            </div>

            {msgSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400 text-emerald-700 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-scale-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Message sent securely to guidance desk!</span>
              </div>
            )}

            {/* Message Stream */}
            <div className="space-y-3 mb-5 max-h-80 overflow-y-auto pr-1">
              {statusData.messages.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)] font-mono">
                  No messages exchanged yet. Use the form below to send an update.
                </div>
              ) : (
                statusData.messages.map((msg) => {
                  const isStudent = msg.sender_type === 'STUDENT';
                  return (
                    <div
                      key={msg.message_id}
                      className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'} animate-slide-up`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[11px] font-bold text-[var(--text-muted)]">
                          {isStudent ? 'You (Anonymous Student)' : msg.sender_name}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div
                        className={`p-3.5 rounded-2xl text-xs max-w-lg leading-relaxed shadow-pro-sm ${
                          isStudent
                            ? 'bg-sky-600 text-white rounded-tr-none'
                            : 'bg-pro-card border border-pro-border text-[var(--text-primary)] rounded-tl-none'
                        }`}
                      >
                        {msg.message_text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Send Reply Form */}
            <form onSubmit={handleSendMessage} className="flex gap-2.5">
              <input
                type="text"
                placeholder="Type confidential reply to guidance counselor..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl pro-input text-xs"
              />
              <button
                type="submit"
                disabled={sendingMsg || !newMessage.trim()}
                className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-1.5 disabled:opacity-50 btn-tactile"
              >
                {sendingMsg ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send Reply
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
