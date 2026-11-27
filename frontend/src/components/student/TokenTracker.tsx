import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../api/client';
import { PublicReportStatus, CaseMessage } from '../../types';
import {
  Search, Lock, CheckCircle2, Clock, MessageSquare, Send,
  AlertCircle, RefreshCw, Sparkles, HeartHandshake, ShieldCheck,
  Calendar, MapPin, School, ArrowRight, UserCheck, Bot, Info, Scale,
  UserPlus, ShieldAlert, X, Phone, ChevronRight
} from 'lucide-react';
import { TypingIndicator } from '../common/TypingIndicator';
import { TypewriterText } from '../common/TypewriterText';
import { FormattedChatMessage } from '../common/FormattedChatMessage';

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

  // Chat message & typing states
  const [newMessage, setNewMessage] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgSuccess, setMsgSuccess] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [animatingMessageId, setAnimatingMessageId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Voluntary identity disclosure state
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [revealName, setRevealName] = useState('');
  const [revealGradeSection, setRevealGradeSection] = useState('');
  const [revealContact, setRevealContact] = useState('');
  const [revealProtocol, setRevealProtocol] = useState('DISCREET_CALL_SLIP');
  const [revealNotes, setRevealNotes] = useState('');
  const [revealing, setRevealing] = useState(false);

  const handleRevealIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusData || !revealName.trim() || !revealGradeSection.trim()) return;
    setRevealing(true);
    try {
      await api.revealIdentity(statusData.anonymous_token, {
        revealed_name: revealName.trim(),
        revealed_grade_section: revealGradeSection.trim(),
        revealed_contact: revealContact.trim() || undefined,
        preferred_contact_method: revealProtocol,
        revealed_notes: revealNotes.trim() || undefined,
      });
      setShowRevealModal(false);
      await fetchStatus(statusData.anonymous_token);
      alert('Your identity has been safely disclosed to your guidance counselor under Data Privacy Act protection.');
    } catch (err: any) {
      alert(err.message || 'Failed to disclose identity.');
    } finally {
      setRevealing(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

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

    const outgoingText = newMessage.trim();
    const isAiActive = statusData.ai_chat_active !== false;

    // Optimistically show student message immediately
    const tempStudentMsg: CaseMessage = {
      message_id: Date.now(),
      sender_type: 'STUDENT',
      sender_name: 'You (Anonymous Student)',
      message_text: outgoingText,
      created_at: new Date().toISOString(),
    };

    setStatusData(prev => prev ? {
      ...prev,
      messages: [...prev.messages, tempStudentMsg]
    } : null);

    setNewMessage('');
    setSendingMsg(true);
    if (isAiActive) {
      setIsAiThinking(true);
    }
    setTimeout(scrollToBottom, 50);

    try {
      await api.sendStudentMessage(statusData.anonymous_token, outgoingText);
      setMsgSuccess(true);
      setTimeout(() => setMsgSuccess(false), 3500);

      // Fetch fresh status including newly generated AI companion reply
      const updatedData = await api.getPublicStatus(statusData.anonymous_token);
      
      // Animate typing for the newly received AI message
      if (updatedData && updatedData.messages.length > 0) {
        const lastMsg = updatedData.messages[updatedData.messages.length - 1];
        if (lastMsg.sender_type === 'AI') {
          setAnimatingMessageId(lastMsg.message_id);
        }
      }
      setStatusData(updatedData);
    } catch (err: any) {
      alert(err.message || 'Failed to send message.');
    } finally {
      setSendingMsg(false);
      setIsAiThinking(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  // Helper for RJ Stepper State
  const steps = [
    { key: 'REPORT_LODGED', label: 'Intake Lodged', desc: 'Secure & EXIF Purged' },
    { key: 'AI_TRIAGED', label: 'AI Triage', desc: 'Classification Complete' },
    { key: 'PRE_CONFERENCE', label: 'Pre-Conference', desc: 'Counselor Safety Check' },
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
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      
      {/* Search Header Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm border border-slate-200 dark:border-slate-800 text-center">
        <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3">
          <Search className="w-5 h-5" />
        </div>
        <h2 className="font-bold text-xl text-slate-900 dark:text-white">
          Anonymous Case Status Tracker
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
          Enter your 10-character tracking token to check progress and chat directly with your assigned guidance counselor.
        </p>

        {/* Search Bar Input Form */}
        <form onSubmit={handleSearch} className="mt-5 max-w-sm mx-auto flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="e.g. BSA-2026-X8K92"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono font-medium text-xs uppercase focus:outline-none focus:border-sky-500 text-slate-900 dark:text-white"
            />
            <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          </div>

          <button
            type="submit"
            disabled={loading || !tokenInput.trim()}
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Track
          </button>
        </form>

        {/* Demo Tokens Quick Select */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-center gap-1.5 text-xs">
          <span className="text-slate-400 text-[11px]">Quick Demo Cases:</span>
          {['BSA-2026-X8K92', 'BSA-2026-R4M17', 'BSA-2026-C9V33', 'BSA-2026-P2L88'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTokenInput(t);
                fetchStatus(t);
              }}
              className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sky-600 dark:text-sky-400 font-mono text-[11px] transition-colors"
            >
              {t}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 max-w-md mx-auto p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* CASE STATUS DETAILS */}
      {statusData && (
        <div className="space-y-5 animate-fade-in">
          
          {/* Main Case Status Card */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {statusData.anonymous_token}
                  </span>
                  <span className="text-xs text-slate-400">
                    Lodged: {new Date(statusData.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                  {statusData.bullying_type} Bullying Incident • {statusData.location}
                </h3>
              </div>

              <span className={`self-start sm:self-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium ${
                statusData.status === 'RESOLVED'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
              }`}>
                {statusData.status.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Metadata Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-medium">Institution</span>
                <span className="font-medium text-slate-900 dark:text-white mt-0.5 block truncate">
                  {statusData.school_name}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-medium">Typology</span>
                <span className="font-medium text-sky-600 dark:text-sky-400 mt-0.5 block">
                  {statusData.bullying_type} Bullying
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-medium">Location</span>
                <span className="font-medium text-slate-900 dark:text-white mt-0.5 block">
                  {statusData.location}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-medium">Assigned Counselor</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400 mt-0.5 block truncate">
                  {statusData.assigned_counselor_name || 'Assigned to Guidance Desk'}
                </span>
              </div>
            </div>

            {/* Restorative Justice Pipeline Stepper */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Restorative Justice Case Pipeline
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                {steps.map((s, idx) => {
                  const state = getStepStatus(s.key, statusData.status);
                  return (
                    <div
                      key={s.key}
                      className={`p-2.5 rounded-lg border transition-colors ${
                        state === 'completed'
                          ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : state === 'current'
                          ? 'bg-sky-50 dark:bg-sky-950/30 border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 font-medium'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {state === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : state === 'current' ? (
                          <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0" />
                        )}
                        <span className="font-medium truncate text-xs">
                          {idx + 1}. {s.label}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-snug">
                        {s.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Voluntary Identity Disclosure Card */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                    {statusData.is_identity_revealed
                      ? 'Identity Disclosed to Counselor'
                      : 'Voluntary Identity Disclosure'}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {statusData.is_identity_revealed
                      ? `Your counselor has your details under '${statusData.preferred_contact_method || 'Discreet Call-Slip'}' protocol.`
                      : 'You can stay 100% anonymous. When ready, disclose to your counselor for discreet in-person support.'}
                  </p>
                </div>
              </div>

              {!statusData.is_identity_revealed && (
                <button
                  type="button"
                  onClick={() => setShowRevealModal(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs transition-colors shrink-0 self-start sm:self-center"
                >
                  Reveal Identity
                </button>
              )}
            </div>
          </div>

          {/* 2-Way Encrypted Chat Feed */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-sky-500" />
                <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                  Confidential Guidance Feed
                </h4>
              </div>
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                Protected Channel
              </span>
            </div>

            {/* Message Stream */}
            <div className="space-y-3 mb-4 max-h-80 overflow-y-auto pr-1">
              {statusData.messages.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 font-mono">
                  No messages yet. Send a note below to start chatting.
                </div>
              ) : (
                statusData.messages.map((msg) => {
                  const isStudent = msg.sender_type === 'STUDENT';
                  const isAI = msg.sender_type === 'AI';
                  const isCounselor = msg.sender_type === 'COUNSELOR';

                  return (
                    <div
                      key={msg.message_id}
                      className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'} animate-message-pop`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {isStudent ? 'You' : isAI ? 'BraveSpace AI' : msg.sender_name}
                        </span>
                        <span>•</span>
                        <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div
                        className={`p-3.5 rounded-xl max-w-lg text-xs leading-relaxed ${
                          isStudent
                            ? 'bg-sky-600 text-white rounded-tr-none'
                            : isAI
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none border-l-2 border-emerald-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none'
                        }`}
                      >
                        <FormattedChatMessage
                          text={msg.message_text}
                          isAI={isAI}
                          isStudent={isStudent}
                          isCounselor={isCounselor}
                        />
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Send Reply Form */}
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                placeholder="Type confidential message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={sendingMsg || !newMessage.trim()}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                {sendingMsg ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Voluntary Identity Disclosure Modal */}
      {showRevealModal && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4 text-xs text-slate-900 dark:text-slate-100 animate-modal-pop">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-sm flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-purple-500" /> Disclose Identity Confidentially
              </span>
              <button
                type="button"
                onClick={() => setShowRevealModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-slate-500 leading-relaxed">
              Only your assigned guidance counselor will see this. Peers and respondents will never be informed.
            </p>

            <form onSubmit={handleRevealIdentity} className="space-y-3">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Legal Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Juan Dela Cruz"
                  value={revealName}
                  onChange={(e) => setRevealName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Grade Level & Section
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grade 11 STEM - Curie"
                  value={revealGradeSection}
                  onChange={(e) => setRevealGradeSection(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Preferred Discreet Meeting Method
                </label>
                <select
                  value={revealProtocol}
                  onChange={(e) => setRevealProtocol(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
                >
                  <option value="DISCREET_CALL_SLIP">
                    Discreet Call-Slip (3 peers called so no one suspects)
                  </option>
                  <option value="PRIVATE_SIDE_ROOM">
                    Private Annex Room (Side stairs entrance)
                  </option>
                  <option value="DIRECT_COUNSELOR">
                    Direct Guidance Office Meeting
                  </option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRevealModal(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={revealing || !revealName.trim() || !revealGradeSection.trim()}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium shadow-sm transition-colors"
                >
                  {revealing ? 'Disclosing...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};