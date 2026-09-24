import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { CaseDetail } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { PreConferenceForm } from './PreConferenceForm';
import { MediationManager } from './MediationManager';
import { AgreementTracker } from './AgreementTracker';
import {
  X, ShieldCheck, Sparkles, MessageSquare, Clock, UserCheck,
  FileCheck, AlertTriangle, Send, RefreshCw, Eye, School,
  Calendar, CheckCircle2, ChevronRight, FileText, Lock, HeartHandshake
} from 'lucide-react';

interface CaseDetailModalProps {
  caseId: number;
  isOpen: boolean;
  onClose: () => void;
}

export const CaseDetailModal: React.FC<CaseDetailModalProps> = ({
  caseId,
  isOpen,
  onClose,
}) => {
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'triage' | 'preconf' | 'mediation' | 'agreement' | 'chat' | 'notes' | 'close'>('triage');

  // Case notes & chat states
  const [newNote, setNewNote] = useState('');
  const [counselorMsg, setCounselorMsg] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [closureSummary, setClosureSummary] = useState('');

  const fetchCaseDetail = async () => {
    setLoading(true);
    try {
      const data = await api.getCaseDetails(caseId);
      setCaseData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && caseId) {
      fetchCaseDetail();
    }
  }, [isOpen, caseId]);

  const handleSendCounselorMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counselorMsg.trim() || !caseData) return;

    setSendingMsg(true);
    try {
      await api.sendCounselorMessage(caseId, counselorMsg.trim());
      setCounselorMsg('');
      fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to send message.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleAddCaseNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !caseData) return;

    try {
      const updatedNotes = (caseData.case_notes ? caseData.case_notes + '\n\n' : '') +
        `[${new Date().toISOString().slice(0, 16)}] ${newNote.trim()}`;
      await api.updateCaseStatus(caseId, caseData.case_status, updatedNotes);
      setNewNote('');
      fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to update case notes.');
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    setUpdatingStatus(true);
    try {
      await api.updateCaseStatus(caseId, newStatus, undefined, closureSummary);
      fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-2xl pro-card-elevated shadow-pro-lg flex flex-col max-h-[92vh] border border-pro-border overflow-hidden">
        
        {/* Drawer Top Header */}
        <div className="flex items-center justify-between p-5 sm:px-6 border-b border-pro-border bg-[#080D1A]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-950 text-sky-300 border border-sky-500 shadow-glow-sky">
              <ShieldCheck className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-extrabold text-xs text-sky-300 bg-sky-950 px-2.5 py-0.5 rounded border border-sky-500">
                  {caseData?.anonymous_token || `CASE #${caseId}`}
                </span>
                <span className="text-xs text-slate-300 font-bold hidden sm:inline">
                  • {caseData?.school_name}
                </span>
              </div>
              <h3 className="font-display font-extrabold text-base sm:text-lg text-white mt-0.5 truncate max-w-lg">
                {caseData?.title || 'Case File Record'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {caseData && (
              <SeverityBadge
                severity={caseData.severity_level}
                threatScore={caseData.threat_score}
                size="md"
              />
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-pro-surface hover:bg-slate-700 text-slate-300 hover:text-white transition-all btn-tactile"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1.5 px-5 sm:px-6 py-2.5 bg-pro-card border-b border-pro-border overflow-x-auto text-xs font-bold">
          {[
            { key: 'triage', label: '1. Incident & AI Triage', icon: Sparkles },
            { key: 'preconf', label: '2. Pre-Conference', icon: UserCheck },
            { key: 'mediation', label: '3. Peace Circle', icon: HeartHandshake },
            { key: 'agreement', label: '4. Repair Compact', icon: FileCheck },
            { key: 'chat', label: '2-Way Chat', icon: MessageSquare },
            { key: 'notes', label: 'Counselor Log', icon: FileText },
            { key: 'close', label: 'Closure Protocol', icon: CheckCircle2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-3.5 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-2 btn-tactile ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-glow-sky'
                    : 'text-slate-300 hover:text-white hover:bg-pro-surface'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Body Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {loading || !caseData ? (
            <div className="py-20 text-center text-xs text-slate-300 font-mono">
              <RefreshCw className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-2" />
              Loading encrypted case file record...
            </div>
          ) : (
            <>
              {/* TAB 1: INCIDENT NARRATIVE & AI TRIAGE */}
              {activeTab === 'triage' && (
                <div className="space-y-6 animate-slide-up">
                  {/* AI Triage Evaluation Cards */}
                  {caseData.triage && (
                    <div className="p-5 rounded-2xl bg-sky-950/40 border border-sky-500/80 shadow-glow-sky space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-sky-500/40">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-sky-400" />
                          <span className="font-mono font-bold text-xs uppercase tracking-wider text-sky-300">
                            DepEd RA 10627 Multimodal AI Triage Evaluation
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-sky-300 bg-sky-950 px-2.5 py-0.5 rounded border border-sky-500">
                          {Math.round(caseData.triage.confidence_score * 100)}% Model Confidence
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Threat Score</span>
                          <span className="font-display font-extrabold text-2xl text-white mt-0.5 block">
                            {caseData.triage.threat_score}/100
                          </span>
                        </div>
                        <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Sentiment Index</span>
                          <span className="font-display font-extrabold text-2xl text-rose-300 mt-0.5 block">
                            {caseData.triage.sentiment_score.toFixed(2)}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Routed Desk</span>
                          <span className="font-extrabold text-sky-300 text-sm mt-1 block">
                            {caseData.triage.routed_department === 'K12_BasicEd' ? 'DepEd K-12 CPC' : 'College OSA'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="font-bold text-white">
                          Legal Classification: <span className="text-sky-300">{caseData.triage.categorization}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-pro-card border border-pro-border text-slate-200 leading-relaxed font-medium">
                          {caseData.triage.reasoning}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Incident Narrative */}
                  <div className="rounded-2xl pro-card p-5 border border-pro-border space-y-3">
                    <h4 className="font-display font-extrabold text-sm text-white">
                      Full Whistleblower Narrative
                    </h4>
                    <p className="text-xs text-slate-100 leading-relaxed font-medium whitespace-pre-wrap bg-[#080D1A] p-4 rounded-xl border border-pro-border">
                      {caseData.description}
                    </p>
                  </div>

                  {/* Sanitized Evidence Gallery */}
                  {caseData.evidences && caseData.evidences.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-display font-extrabold text-sm text-white flex items-center gap-2">
                        <Lock className="w-4 h-4 text-emerald-400" /> Sanitized Evidence Gallery (EXIF Stripped)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {caseData.evidences.map((ev) => (
                          <div key={ev.evidence_id} className="rounded-2xl pro-card p-3.5 border border-pro-border space-y-2">
                            <span className="font-bold text-xs text-white block truncate">{ev.file_name}</span>
                            <div className="text-[11px] font-mono text-emerald-400 bg-emerald-950 p-2 rounded-lg border border-emerald-500">
                              {ev.metadata_summary || 'EXIF metadata purged: GPS, device IDs erased.'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: PRE-CONFERENCE EVALUATION */}
              {activeTab === 'preconf' && (
                <div className="animate-slide-up">
                  <PreConferenceForm
                    caseId={caseId}
                    initialData={caseData.mediation}
                    onSuccess={fetchCaseDetail}
                  />
                </div>
              )}

              {/* TAB 3: MEDIATION CIRCLE MANAGER */}
              {activeTab === 'mediation' && (
                <div className="animate-slide-up">
                  <MediationManager
                    caseId={caseId}
                    initialData={caseData.mediation}
                    onSuccess={fetchCaseDetail}
                  />
                </div>
              )}

              {/* TAB 4: BEHAVIORAL REPAIR AGREEMENT */}
              {activeTab === 'agreement' && (
                <div className="animate-slide-up">
                  <AgreementTracker
                    caseId={caseId}
                    initialData={caseData.agreement}
                    onSuccess={fetchCaseDetail}
                  />
                </div>
              )}

              {/* TAB 5: 2-WAY ENCRYPTED CHAT */}
              {activeTab === 'chat' && (
                <div className="space-y-4 animate-slide-up">
                  <div className="p-4 rounded-xl bg-sky-950/60 border border-sky-500/80 text-xs text-sky-200">
                    Direct confidential replies sent here will appear instantly on the student's tracker under Token <strong className="text-white font-mono">{caseData.anonymous_token}</strong>.
                  </div>

                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {caseData.messages && caseData.messages.map((msg) => {
                      const isCounselor = msg.sender_type === 'COUNSELOR';
                      return (
                        <div
                          key={msg.message_id}
                          className={`flex flex-col ${isCounselor ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold text-slate-300">{msg.sender_name}</span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div
                            className={`p-3.5 rounded-2xl text-xs max-w-lg leading-relaxed ${
                              isCounselor
                                ? 'bg-sky-600 text-white rounded-tr-none'
                                : 'bg-pro-card border border-pro-border text-slate-100 rounded-tl-none'
                            }`}
                          >
                            {msg.message_text}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleSendCounselorMessage} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Send guidance update to anonymous student..."
                      value={counselorMsg}
                      onChange={(e) => setCounselorMsg(e.target.value)}
                      className="flex-1 px-4 py-2.5 rounded-xl pro-input text-xs"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !counselorMsg.trim()}
                      className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-1.5 disabled:opacity-50 btn-tactile"
                    >
                      {sendingMsg ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Send Message
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 6: COUNSELOR LOG & AUDIT NOTES */}
              {activeTab === 'notes' && (
                <div className="space-y-4 animate-slide-up">
                  <div className="rounded-2xl pro-card p-5 border border-pro-border space-y-3">
                    <h4 className="font-display font-extrabold text-sm text-white">
                      Official Counselor Case Notes Ledger
                    </h4>
                    <div className="p-4 rounded-xl bg-[#080D1A] border border-pro-border text-xs font-mono text-slate-200 whitespace-pre-wrap max-h-60 overflow-y-auto">
                      {caseData.case_notes || 'No case log entries logged yet.'}
                    </div>

                    <form onSubmit={handleAddCaseNote} className="space-y-3 pt-3">
                      <textarea
                        rows={3}
                        placeholder="Log new counseling interaction, parent conference, or disciplinary observation..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                      />
                      <button
                        type="submit"
                        disabled={!newNote.trim()}
                        className="px-4 py-2 rounded-xl bg-pro-surface hover:bg-sky-600 text-white font-bold text-xs transition-all border border-pro-border btn-tactile"
                      >
                        Append to Case Log
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 7: CLOSURE PROTOCOL */}
              {activeTab === 'close' && (
                <div className="space-y-5 animate-slide-up">
                  <div className="p-5 rounded-2xl pro-card border border-pro-border space-y-4">
                    <h4 className="font-display font-extrabold text-sm text-white">
                      Restorative Justice Closure Protocol (DepEd RA 10627 Compliant)
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed font-medium">
                      Formal case resolution requires satisfaction of pre-conference evaluations, consensus agreements, and verified 14-day compliance monitoring.
                    </p>

                    <div>
                      <label className="block font-bold text-xs text-white mb-1.5">
                        Formal Closure Summary & Reconciliation Findings
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Detail the reconciliation outcome, behavioral agreement fulfillment, and guidance conclusion..."
                        value={closureSummary}
                        onChange={(e) => setClosureSummary(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        disabled={updatingStatus || !closureSummary.trim()}
                        onClick={() => handleUpdateStatus('RESOLVED')}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-all shadow-glow-emerald disabled:opacity-50 btn-tactile flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Mark Case as Officially Resolved
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
