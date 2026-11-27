import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { CaseDetail, CaseMessage } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { PreConferenceForm } from './PreConferenceForm';
import { MediationManager } from './MediationManager';
import { AgreementTracker } from './AgreementTracker';
import { ComplianceReportPreviewModal } from '../common/ComplianceReportPreviewModal';
import {
  X, ShieldCheck, Sparkles, MessageSquare, Clock, UserCheck,
  FileCheck, AlertTriangle, Send, RefreshCw, Eye, School,
  Calendar, CheckCircle2, ChevronRight, FileText, Lock, HeartHandshake,
  Bot, ArrowRightLeft, Info, Scale, Gavel, BookOpen, CheckSquare,
  ZoomIn, Image as ImageIcon, Download, Check, ShieldAlert, Radio,
  User, Phone, MapPin, ChevronDown, ChevronUp, ExternalLink, Shield, Search
} from 'lucide-react';
import { FormattedChatMessage } from '../common/FormattedChatMessage';

interface CaseDetailModalProps {
  caseId: number;
  isOpen: boolean;
  onClose: () => void;
}

const getLegalDetails = (categorization: string = '') => {
  const cat = categorization.toLowerCase();
  if (cat.includes('cyber')) {
    return {
      law: 'RA 10627 Section 2(d) • DepEd Order No. 40, s. 2012',
      title: 'Cyberbullying & Electronic Harassment',
      standard: 'Severe or repeated use of electronic expression, social media posts, group chat threats, or digital defamation causing mental intimidation or hostile learning environment.',
      mandate: 'CPC non-punitive jurisdiction; digital evidence preservation, zero-retaliation safeguards, and Behavioral Repair Agreement.',
    };
  }
  if (cat.includes('physical')) {
    return {
      law: 'RA 10627 Section 2(a) • DepEd Order No. 40, s. 2012',
      title: 'Physical Bullying & Bodily Harm',
      standard: 'Unwanted physical contact, punching, kicking, pushing, tripping, or physical intimidation resulting in bodily injury or physical fear on campus.',
      mandate: 'Immediate physical safety monitoring, parent/guardian conference, and restorative pre-conference readiness check.',
    };
  }
  if (cat.includes('gender') || cat.includes('safe spaces') || cat.includes('11313')) {
    return {
      law: 'Republic Act No. 11313 (Safe Spaces Act) • DepEd Order No. 40',
      title: 'Gender-Based Sexual Harassment (GBSH)',
      standard: 'Unwanted sexual remarks, sexist slurs, homophobic intimidation, cyberstalking, or inappropriate digital sexual advances inside educational institutions.',
      mandate: 'Mandatory CPC & CODI trauma-informed psychological first aid, anti-retaliation safeguards, and accountability measures.',
    };
  }
  if (cat.includes('social') || cat.includes('relational')) {
    return {
      law: 'RA 10627 Section 2(c) • DepEd Order No. 40, s. 2012',
      title: 'Social / Relational Bullying',
      standard: 'Intentional malicious exclusion, spreading false rumors, public humiliation, or damaging peer social standing.',
      mandate: 'Facilitated restorative peer circle, reconciliation dialogue, empathy building, and classroom social dynamics monitoring.',
    };
  }
  return {
    law: 'RA 10627 Section 2(b) • DepEd Order No. 40, s. 2012',
    title: 'Verbal Bullying & Oral Intimidation',
    standard: 'Repeated use of spoken insults, teasing, name-calling, oral threats, or verbal taunting causing mental anguish and emotional degradation.',
    mandate: 'Guidance counseling intake, voluntary pre-conference readiness check, and Behavioral Repair Contract.',
  };
};

const cleanAiReasoning = (raw?: string) => {
  if (!raw) return 'Evaluated under Philippine Anti-Bullying standards (RA 10627).';
  return raw.replace(/^\[.*?\]\s*/, '').trim();
};

export const CaseDetailModal: React.FC<CaseDetailModalProps> = ({
  caseId,
  isOpen,
  onClose,
}) => {
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Focused, calm tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'analysis' | 'restorative' | 'chat' | 'notes' | 'close'>('overview');
  const [restorativeSubTab, setRestorativeSubTab] = useState<'preconf' | 'mediation' | 'agreement'>('preconf');
  const [showFullLegalDetails, setShowFullLegalDetails] = useState(false);

  // Case notes, preview & chat states
  const [newNote, setNewNote] = useState('');
  const [counselorMsg, setCounselorMsg] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [togglingAi, setTogglingAi] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [closureSummary, setClosureSummary] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [casePdfUrl, setCasePdfUrl] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Custody & Security Action States
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [commitNotes, setCommitNotes] = useState('CPC Guidance Counselor has assumed formal custody. Confidential restorative care and zero-retaliation safeguards are active.');
  const [committing, setCommitting] = useState(false);
  const [showCsuModal, setShowCsuModal] = useState(false);
  const [csuNotes, setCsuNotes] = useState('Campus escort and perimeter monitoring deployed to designated hotspots.');
  const [csuHotspots, setCsuHotspots] = useState('Main Gate, Canteen Breezeway, South Stairwell');
  const [dispatchingCsu, setDispatchingCsu] = useState(false);

  // Dismissal Action States
  const [showDismissModal, setShowDismissModal] = useState(false);
  const [dismissalReason, setDismissalReason] = useState('Prank / Troll Submission');
  const [dismissalNotes, setDismissalNotes] = useState('');
  const [dismissing, setDismissing] = useState(false);

  const handleDismissCase = async () => {
    if (!caseData) return;
    setDismissing(true);
    try {
      await api.dismissCase(caseId, {
        dismissal_reason: dismissalReason,
        dismissal_notes: dismissalNotes.trim(),
      });
      await fetchCaseDetail();
      setShowDismissModal(false);
    } catch (err: any) {
      alert(err.message || 'Failed to dismiss case.');
    } finally {
      setDismissing(false);
    }
  };

  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const scrollToChatBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'chat') {
      setTimeout(scrollToChatBottom, 100);
    }
  }, [activeTab, caseData?.messages]);

  const fetchCaseDetail = async () => {
    setLoading(true);
    try {
      const data = await api.getCaseDetails(caseId);
      setCaseData(data);
      if (data.closure_summary && !closureSummary) {
        setClosureSummary(data.closure_summary);
      }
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

  const handleToggleAiControl = async () => {
    if (!caseData) return;
    setTogglingAi(true);
    try {
      await api.toggleAiChat(caseId);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle AI chat control.');
    } finally {
      setTogglingAi(false);
    }
  };

  const handleSendCounselorMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counselorMsg.trim() || !caseData) return;

    const outgoing = counselorMsg.trim();
    const tempCounselorMsg: CaseMessage = {
      message_id: Date.now(),
      report_id: caseData.case_id,
      sender_type: 'COUNSELOR',
      sender_name: 'School Counselor',
      message_text: outgoing,
      created_at: new Date().toISOString(),
    };
    setCaseData(prev => prev ? {
      ...prev,
      messages: [...prev.messages, tempCounselorMsg]
    } : null);
    setCounselorMsg('');
    setSendingMsg(true);
    setTimeout(scrollToChatBottom, 50);

    try {
      await api.sendCounselorMessage(caseId, outgoing);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to send message.');
    } finally {
      setSendingMsg(false);
      setTimeout(scrollToChatBottom, 100);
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

  const handleCloseCase = async () => {
    if (!closureSummary.trim()) {
      alert('Please provide a formal closure summary and reconciliation findings.');
      return;
    }
    setUpdatingStatus(true);
    try {
      await api.closeCase(caseId, closureSummary.trim());
      await fetchCaseDetail();
      alert('Case successfully resolved under DepEd RA 10627 Restorative Justice protocols!');
    } catch (err: any) {
      alert(err.message || 'Failed to resolve case. Please ensure Pre-Conference and Mediation milestones are completed.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleExportCasePdf = async () => {
    if (!caseData) return;
    setGeneratingPdf(true);
    try {
      const isOsa = caseData.routed_department?.toLowerCase().includes('college') ||
                    caseData.routed_department?.toLowerCase().includes('osa');
      const res = await api.generateCompliancePDF({
        case_id: caseId,
        school_id: caseData.school_id,
        report_type: isOsa ? 'COLLEGE_OSA' : 'DEPED_RA10627',
        report_period: 'SY 2025-2026 Restorative Case Docket',
      });
      setCasePdfUrl(res.download_url);
      window.open(res.download_url, '_blank');
    } catch (err: any) {
      alert(err.message || 'Failed to generate official compliance PDF document.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleReverseImageSearch = (imgRelativeUrl: string) => {
    const fullUrl = window.location.origin + imgRelativeUrl;
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocal) {
      window.open('https://lens.google.com/', '_blank');
      alert('Google Lens opened in a new tab!\n\nNote: Because this is a local development server (localhost), external web search engines cannot directly fetch localhost URLs. You can drag and drop or paste this evidence image directly into the open Google Lens tab to search for its internet origins.');
    } else {
      window.open(`https://lens.google.com/uploadbyurl?url=${encodeURIComponent(fullUrl)}`, '_blank');
    }
  };

  const handleCommitToCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommitting(true);
    try {
      await api.commitToCase(caseId, {
        staff_commitment_notes: commitNotes.trim(),
        primary_lead_desk: 'Guidance Counselor / CPC',
        notify_student: true,
      });
      setShowCommitModal(false);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to commit to case.');
    } finally {
      setCommitting(false);
    }
  };

  const handleToggleCsu = async (dispatch: boolean) => {
    setDispatchingCsu(true);
    try {
      const fullNotes = dispatch
        ? `${csuNotes.trim()} | Target Hotspots: ${csuHotspots.trim()}`
        : 'Patrol recalled. Campus zone verified secure.';
      await api.dispatchCSU(caseId, {
        csu_dispatched: dispatch,
        csu_dispatch_notes: fullNotes,
        campus_hotspots: csuHotspots.trim(),
      });
      setShowCsuModal(false);
      await fetchCaseDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to update CSU dispatch status.');
    } finally {
      setDispatchingCsu(false);
    }
  };

  if (!isOpen) return null;

  const displayTitle = caseData?.title
    ? (caseData.title.charAt(0).toUpperCase() + caseData.title.slice(1))
    : `${caseData?.bullying_type || 'Confidential'} Bullying Incident`;
  const threatValue = (caseData?.threat_score ?? caseData?.triage?.threat_score) ?? 0;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-md animate-backdrop overflow-y-auto">
      <div className="relative w-full max-w-4xl my-auto rounded-2xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col max-h-[88vh] border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 animate-modal-pop">
        
        {/* Clean, Non-Overwhelming Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {caseData?.anonymous_token || `CASE #${caseId}`}
                </span>
                {caseData?.case_status && (
                  <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                    caseData.case_status === 'RESOLVED'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                  }`}>
                    {caseData.case_status.replace(/_/g, ' ')}
                  </span>
                )}
                <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                  • {caseData?.school_name}
                </span>
              </div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white mt-1 truncate">
                {displayTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {caseData && (
              <SeverityBadge
                severity={caseData.severity_level}
                threatScore={threatValue}
                size="sm"
              />
            )}
            <button
              type="button"
              onClick={() => setPreviewModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm btn-tactile"
              title="Preview official compliance document"
            >
              <Eye className="w-3.5 h-3.5 text-sky-500" />
              <span>Preview Doc</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Intuitive Tab Navigation */}
        <div className="flex items-center gap-1 px-6 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium overflow-x-auto">
          {[
            { key: 'overview', label: 'Overview', icon: FileText },
            { key: 'analysis', label: 'AI & Legal Analysis', icon: Sparkles },
            { key: 'restorative', label: 'Restorative Justice', icon: HeartHandshake, badge: caseData?.case_status === 'RESOLVED' ? 'Done' : undefined },
            { key: 'chat', label: 'Direct Chat', icon: MessageSquare, count: caseData?.messages?.length },
            { key: 'notes', label: 'Case Notes', icon: BookOpen },
            { key: 'close', label: 'Resolution Sign-Off', icon: CheckCircle2, badge: caseData?.case_status === 'RESOLVED' ? 'Resolved' : undefined },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-3 py-2 rounded-lg transition-all duration-150 btn-tactile flex items-center gap-2 whitespace-nowrap ${
                  isActive
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {loading || !caseData ? (
            <div className="py-20 text-center text-xs text-slate-400 font-mono">
              <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto mb-2" />
              Loading case file...
            </div>
          ) : (
            <>
              {/* TAB 1: CALM EXECUTIVE OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-4 animate-tab-fade">
                  
                  {/* Top Status & Guidance Action Bar */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${caseData.staff_committed_at ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {caseData.staff_committed_at ? 'Formal Case Custody Pledged' : 'Awaiting Counselor Intake Pledge'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {caseData.staff_committed_at
                            ? 'Zero-retaliation safe spaces protection active under DepEd RA 10627'
                            : 'Mandated Child Protection Committee review • DepEd Order No. 40, s. 2012'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0 flex-wrap">
                      {!caseData.staff_committed_at ? (
                        <button
                          type="button"
                          onClick={() => setShowCommitModal(true)}
                          className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5 btn-tactile"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accept Custody
                        </button>
                      ) : (
                        <span className="px-3 py-1 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Custody Assumed
                        </span>
                      )}

                      {/* CSU Physical Security Toggle */}
                      {caseData.csu_dispatched ? (
                        <button
                          type="button"
                          disabled={dispatchingCsu}
                          onClick={() => handleToggleCsu(false)}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-medium transition-colors hover:bg-amber-100 btn-tactile"
                        >
                          Recall CSU Escort
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowCsuModal(true)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-xs font-medium transition-colors flex items-center gap-1.5 btn-tactile"
                          title="Deploy campus security patrol for physical hotspots"
                        >
                          <Radio className="w-3.5 h-3.5 text-amber-500" /> Dispatch CSU Escort
                        </button>
                      )}

                      {/* Dismiss as False / Unsubstantiated Button */}
                      {caseData.case_status === 'DISMISSED' ? (
                        <span className="px-3 py-1 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" /> Dismissed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowDismissModal(true)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-300 text-xs font-medium transition-colors flex items-center gap-1.5 btn-tactile"
                          title="Dismiss report as false, prank, troll, or unsubstantiated"
                        >
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" /> Dismiss Report
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Dismissed Case Status Banner if applicable */}
                  {caseData.case_status === 'DISMISSED' && (
                    <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3 text-xs animate-fade-in">
                      <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                          <span>Case Formally Dismissed (Unsubstantiated / False Report)</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300 font-bold uppercase">Archived</span>
                        </div>
                        <p className="text-rose-700 dark:text-rose-300 text-[11px] leading-relaxed">
                          This complaint was officially dismissed from active guidance docket. {caseData.closure_summary || 'Classified as false or unsubstantiated submission. Maintained in immutable audit archive for legal compliance.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 1. PRIMARY AI INTELLIGENCE & GUIDANCE CARD (Emphasized & First) */}
                  {caseData.triage && (
                    <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/40 dark:from-slate-800/95 dark:via-slate-800/70 dark:to-indigo-950/40 border-2 border-sky-300/80 dark:border-sky-600/60 shadow-md space-y-4 animate-fade-in">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-sky-100 dark:border-slate-700/80">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-300 dark:border-sky-700 flex items-center justify-center shrink-0 shadow-sm">
                            <Sparkles className="w-5 h-5 text-sky-500" />
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-sky-600 dark:text-sky-400 block">
                              Automated Multimodal Triage Directive
                            </span>
                            <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                              AI Guidance & Intake Recommendation
                            </h4>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            {caseData.triage.categorization}
                          </span>
                          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-sky-100/90 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300 border border-sky-200 dark:border-sky-700">
                            {Math.round(caseData.triage.confidence_score * 100)}% Confidence
                          </span>
                        </div>
                      </div>

                      {/* Large, High-Readability Narrative Assessment */}
                      <p className="text-sm sm:text-[14.5px] text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                        {cleanAiReasoning(caseData.triage.reasoning)}
                      </p>

                      {/* Directive Footer */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-sky-100 dark:border-slate-700/80 text-xs">
                        <span className="text-slate-500 dark:text-slate-400 text-xs">
                          Mandated Desk: <strong className="text-slate-700 dark:text-slate-200">{caseData.routed_department === 'K12_BasicEd' ? 'DepEd Child Protection Committee (RA 10627)' : 'College OSA Restorative Desk'}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('analysis')}
                          className="inline-flex items-center gap-1 font-bold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 hover:underline transition-colors text-xs self-end sm:self-center"
                        >
                          Review Detailed Legal Protocols <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Visual Forensics Alert Banner if Stock/Faked Evidence Suspected */}
                  {caseData.triage && (caseData.triage.image_authenticity === 'SUSPECTED_INTERNET_STOCK' || caseData.triage.image_authenticity === 'FAKED_CHAT_GENERATOR') && (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs flex items-start justify-between gap-3 text-amber-900 dark:text-amber-200 animate-fade-in shadow-sm">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <span className="font-bold text-sm text-amber-900 dark:text-amber-200 block">
                            ⚠️ Visual Forensics Warning: {caseData.triage.image_authenticity === 'SUSPECTED_INTERNET_STOCK' ? 'Suspected Internet / Stock Photo Evidence' : 'Spoofed Chat Generator Artifacts'}
                          </span>
                          <p className="text-[12px] text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
                            {caseData.triage.web_forensics_notes || 'The attached visual evidence exhibits characteristics of stock photography or web-downloaded graphics rather than an authentic smartphone camera capture. Counselors are advised to perform a reverse image search before taking action.'}
                          </p>
                        </div>
                      </div>
                      {caseData.evidences && caseData.evidences.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const firstEv = caseData.evidences[0];
                            const cleanName = firstEv.file_name || (firstEv.file_path ? firstEv.file_path.split(/[/\\]/).pop() : 'evidence.jpg');
                            handleReverseImageSearch(`/uploads/${cleanName}`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shrink-0 btn-tactile flex items-center gap-1.5 shadow-sm whitespace-nowrap self-start sm:self-center"
                        >
                          <Search className="w-3.5 h-3.5" /> Google Lens Search
                        </button>
                      )}
                    </div>
                  )}

                  {/* 2. Clean 5-Metric Horizontal Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Typology</span>
                      <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 mt-0.5 block truncate">
                        {caseData.bullying_type} Bullying
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Location</span>
                      <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 mt-0.5 block truncate">
                        {caseData.location || 'Campus Grounds'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Handling Desk</span>
                      <span className="font-semibold text-xs text-sky-600 dark:text-sky-400 mt-0.5 block truncate">
                        {caseData.routed_department === 'K12_BasicEd' ? 'DepEd K-12 CPC' : 'College OSA'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Threat Score</span>
                      <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 mt-0.5 block font-mono">
                        {threatValue} / 100
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">AI Credibility</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`font-semibold text-xs font-mono ${
                          (caseData.triage?.credibility_score ?? 85) >= 75
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : (caseData.triage?.credibility_score ?? 85) >= 50
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400 font-bold'
                        }`}>
                          {caseData.triage?.credibility_score ?? 85}%
                        </span>
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-medium truncate ${
                          (caseData.triage?.credibility_score ?? 85) >= 75
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : (caseData.triage?.credibility_score ?? 85) >= 50
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}>
                          {caseData.triage?.authenticity_assessment || ((caseData.triage?.credibility_score ?? 85) >= 75 ? 'Reliable' : 'Suspect')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 3. Primary Incident Narrative Statement Card */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-sky-500" />
                        <h4 className="font-semibold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Reported Incident Statement
                        </h4>
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-400 font-mono text-[11px]">
                          {caseData.date_of_incident ? new Date(caseData.date_of_incident).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently Logged'}
                        </span>
                        {caseData.is_identity_revealed ? (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200">
                            Disclosed: {caseData.revealed_name} ({caseData.revealed_grade_section})
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-slate-400" /> Anonymous Student (RA 10173 Protected)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Student Narrative Statement */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border-l-4 border-sky-500 text-sm text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap font-medium">
                      "{caseData.description}"
                    </div>

                    {/* Attached Evidence Preview if available */}
                    {caseData.evidences && caseData.evidences.length > 0 && (
                      <div className="pt-2">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-sky-500" /> Attached Evidence ({caseData.evidences.length})
                          </span>
                          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                            ✓ EXIF Purged
                          </span>
                        </div>
                        <div className="flex items-center gap-3 overflow-x-auto pb-1">
                          {caseData.evidences.map((ev) => {
                            const cleanName = ev.file_name || (ev.file_path ? ev.file_path.split(/[/\\]/).pop() : 'evidence.jpg');
                            const imgUrl = `/uploads/${cleanName}`;
                            return (
                              <div key={ev.evidence_id} className="flex flex-col gap-1.5 shrink-0">
                                <div
                                  onClick={() => setPreviewImage(imgUrl)}
                                  className="relative group w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shrink-0 cursor-pointer hover:border-sky-400 transition-all shadow-sm"
                                >
                                  <img
                                    src={imgUrl}
                                    alt={ev.file_name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                    <ZoomIn className="w-4 h-4" />
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleReverseImageSearch(imgUrl)}
                                  className="px-2 py-1 rounded-md bg-slate-100 hover:bg-sky-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 flex items-center justify-center gap-1 transition-colors"
                                  title="Reverse image search on Google Lens"
                                >
                                  <Search className="w-2.5 h-2.5" /> Reverse Lens
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 2: DETAILED AI & LEGAL INTELLIGENCE (Kept clean and structured) */}
              {activeTab === 'analysis' && (
                <div className="space-y-5 animate-tab-fade">
                  {caseData.triage && (() => {
                    const legal = getLegalDetails(caseData.triage.categorization);
                    return (
                      <div className="space-y-4">
                        {/* Legal Classification Card */}
                        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                              <Scale className="w-4 h-4 text-sky-500" /> Statutory Legal Classification
                            </span>
                            <span className="text-xs font-mono text-slate-500">
                              {legal.law}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 block">Prohibited Conduct Standard</span>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{legal.standard}</p>
                            </div>
                            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 block">Restorative Protocol Mandate</span>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{legal.mandate}</p>
                            </div>
                          </div>
                        </div>

                        {/* Quantitative Risk Breakdown */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                            <span className="text-slate-400 block font-medium">Threat Severity Score</span>
                            <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                              {caseData.triage.threat_score} <span className="text-xs font-normal text-slate-400">/ 100</span>
                            </div>
                            <p className="text-[11px] text-slate-500">{caseData.triage.severity_level} risk level</p>
                          </div>

                          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                            <span className="text-slate-400 block font-medium">Sentiment Polarity</span>
                            <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                              {caseData.triage.sentiment_score.toFixed(2)}
                            </div>
                            <p className="text-[11px] text-slate-500">Emotional trauma indicator</p>
                          </div>

                          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                            <span className="text-slate-400 block font-medium">Assigned Department</span>
                            <div className="text-base font-bold text-slate-900 dark:text-white">
                              {caseData.triage.routed_department === 'K12_BasicEd' ? 'DepEd K-12 CPC' : 'College OSA'}
                            </div>
                            <p className="text-[11px] text-slate-500">Target Intake SLA: &lt; 4 Hours</p>
                          </div>

                          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                            <span className="text-slate-400 block font-medium">Credibility & Authenticity</span>
                            <div className={`text-xl font-bold font-mono ${
                              (caseData.triage.credibility_score ?? 85) >= 75
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : (caseData.triage.credibility_score ?? 85) >= 50
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}>
                              {caseData.triage.credibility_score ?? 85}%
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium">
                              {caseData.triage.authenticity_assessment || 'High Reliability'}
                            </p>
                          </div>
                        </div>

                        {/* Low Credibility Alert Card */}
                        {(caseData.triage.credibility_score ?? 85) < 50 && (
                          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-900 dark:text-rose-200 flex items-start justify-between gap-3 animate-fade-in">
                            <div className="flex items-start gap-2.5">
                              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                              <div className="space-y-1">
                                <span className="font-bold text-rose-700 dark:text-rose-300 block">
                                  Low Credibility / Potential Fabricated Report Detected
                                </span>
                                <p className="text-[11px] text-rose-800/90 dark:text-rose-300 leading-relaxed">
                                  Natural language heuristics detected sparse narrative markers, incoherent text, or troll keywords. Counselors should independently verify the allegations or dismiss this case to prevent false accusations.
                                </p>
                              </div>
                            </div>
                            {caseData.case_status !== 'DISMISSED' && (
                              <button
                                type="button"
                                onClick={() => setShowDismissModal(true)}
                                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0 btn-tactile shadow-sm"
                              >
                                Dismiss Case
                              </button>
                            )}
                          </div>
                        )}

                        {/* Gemini NLP Linguistic Analysis */}
                        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                            <Bot className="w-4 h-4 text-purple-500" /> Google Gemini NLP & Linguistic Profiling
                          </span>
                          <div className="space-y-2 text-xs">
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                              {caseData.triage.text_analysis || 'Linguistic tone indicates distress and hostility markers evaluated via natural language processing.'}
                            </p>
                          </div>
                        </div>

                        {/* Image Origin & Reverse Search Forensics */}
                        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                              <Search className="w-4 h-4 text-sky-500" /> Visual Origin & Reverse Search Forensics
                            </span>
                            <div className="flex items-center gap-1.5">
                              {caseData.triage.image_authenticity === 'AUTHENTIC_CAPTURE' ? (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Authentic Device Capture
                                </span>
                              ) : caseData.triage.image_authenticity === 'SUSPECTED_INTERNET_STOCK' ? (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800 flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 text-rose-600" /> Suspected Internet / Stock Photo
                                </span>
                              ) : caseData.triage.image_authenticity === 'FAKED_CHAT_GENERATOR' ? (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 text-amber-600" /> Faked Chat Generator Artifacts
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                  No Visual Evidence Attached
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2 text-xs">
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                              {caseData.triage.web_forensics_notes || caseData.triage.image_analysis || 'Automated visual origin evaluation inspects aspect ratios, EXIF signatures, compression artifacts, and stock catalog markers.'}
                            </p>

                            {caseData.evidences && caseData.evidences.length > 0 && (
                              <div className="flex items-center gap-2 pt-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const firstEv = caseData.evidences[0];
                                    const cleanName = firstEv.file_name || (firstEv.file_path ? firstEv.file_path.split(/[/\\]/).pop() : 'evidence.jpg');
                                    handleReverseImageSearch(`/uploads/${cleanName}`);
                                  }}
                                  className="px-3.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                                >
                                  <Search className="w-3.5 h-3.5" /> 1-Click Reverse Image Search (Google Lens) <ExternalLink className="w-3 h-3 ml-0.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Recommended Action Checklist */}
                        {caseData.triage.recommended_actions && (
                          <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                              <CheckSquare className="w-4 h-4 text-emerald-500" /> DepEd Action Plan (Recommended Counselor Steps)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              {caseData.triage.recommended_actions.split(/\n+/).filter(Boolean).map((act, i) => (
                                <div key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 flex items-start gap-2">
                                  <span className="font-mono font-bold text-[10px] text-slate-400 mt-0.5">{i + 1}.</span>
                                  <span>{act.replace(/^\d+\.\s*/, '')}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* TAB 3: RESTORATIVE JUSTICE WORKFLOW */}
              {activeTab === 'restorative' && (
                <div className="space-y-5 animate-tab-fade">
                  {/* Clean Sub-tab Navigation */}
                  <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setRestorativeSubTab('preconf')}
                      className={`px-3 py-1.5 rounded-lg transition-all duration-150 btn-tactile flex items-center gap-1.5 ${
                        restorativeSubTab === 'preconf'
                          ? 'bg-sky-600 text-white font-semibold shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      1. Pre-Conference
                      {caseData.mediation?.pre_conference_done && <Check className="w-3 h-3 text-emerald-300 ml-1" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setRestorativeSubTab('mediation')}
                      className={`px-3 py-1.5 rounded-lg transition-all duration-150 btn-tactile flex items-center gap-1.5 ${
                        restorativeSubTab === 'mediation'
                          ? 'bg-sky-600 text-white font-semibold shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <HeartHandshake className="w-3.5 h-3.5" />
                      2. Peace Circle
                      {caseData.mediation?.session_outcome && caseData.mediation.session_outcome !== 'PENDING' && (
                        <Check className="w-3 h-3 text-emerald-300 ml-1" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setRestorativeSubTab('agreement')}
                      className={`px-3 py-1.5 rounded-lg transition-all duration-150 btn-tactile flex items-center gap-1.5 ${
                        restorativeSubTab === 'agreement'
                          ? 'bg-sky-600 text-white font-semibold shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <FileCheck className="w-3.5 h-3.5" />
                      3. Repair Compact
                      {caseData.agreement && <Check className="w-3 h-3 text-emerald-300 ml-1" />}
                    </button>
                  </div>

                  {restorativeSubTab === 'preconf' && (
                    <div className="animate-tab-fade">
                      <PreConferenceForm
                        caseId={caseId}
                        initialData={caseData.mediation}
                        onSuccess={fetchCaseDetail}
                      />
                    </div>
                  )}

                  {restorativeSubTab === 'mediation' && (
                    <div className="animate-tab-fade">
                      <MediationManager
                        caseId={caseId}
                        initialData={caseData.mediation}
                        onSuccess={fetchCaseDetail}
                      />
                    </div>
                  )}

                  {restorativeSubTab === 'agreement' && (
                    <div className="animate-tab-fade">
                      <AgreementTracker
                        caseId={caseId}
                        initialData={caseData.agreement}
                        onSuccess={fetchCaseDetail}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: DIRECT 2-WAY ENCRYPTED CHAT */}
              {activeTab === 'chat' && (
                <div className="space-y-4 animate-tab-fade">
                  {/* Clean AI Mode Handover Banner */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                        {caseData.ai_chat_active !== false ? <Bot className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                          {caseData.ai_chat_active !== false ? 'AI Companion Active' : 'Live Counselor Mode'}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {caseData.ai_chat_active !== false
                            ? 'Gemini provides trauma-informed first aid. You can take over at any time.'
                            : 'AI companion is paused. You are chatting directly with the anonymous student.'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={togglingAi}
                      onClick={handleToggleAiControl}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors shrink-0"
                    >
                      {togglingAi ? 'Updating...' : caseData.ai_chat_active !== false ? 'Take Over Thread' : 'Return to AI Companion'}
                    </button>
                  </div>

                  {/* Messages Feed */}
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {caseData.messages && caseData.messages.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400 font-mono">
                        No messages exchanged yet in this case file.
                      </div>
                    ) : (
                      caseData.messages && caseData.messages.map((msg) => {
                        const isCounselor = msg.sender_type === 'COUNSELOR';
                        const isAI = msg.sender_type === 'AI';
                        const isSystem = msg.sender_type === 'SYSTEM';

                        if (isSystem) {
                          return (
                            <div key={msg.message_id} className="flex justify-center my-2">
                              <span className="text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                                {msg.message_text}
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={msg.message_id}
                            className={`flex flex-col ${isCounselor ? 'items-end' : 'items-start'} animate-message-pop`}
                          >
                            <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-400">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {isAI ? 'BraveSpace AI' : msg.sender_name}
                              </span>
                              <span>•</span>
                              <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div
                              className={`p-3.5 rounded-xl max-w-lg text-xs leading-relaxed ${
                                isCounselor
                                  ? 'bg-sky-600 text-white rounded-tr-none'
                                  : isAI
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none border-l-2 border-emerald-500'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none'
                              }`}
                            >
                              <FormattedChatMessage
                                text={msg.message_text}
                                isAI={isAI}
                                isCounselor={isCounselor}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Send Message Form */}
                  <form onSubmit={handleSendCounselorMessage} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type message directly to student..."
                      value={counselorMsg}
                      onChange={(e) => setCounselorMsg(e.target.value)}
                      className="flex-1 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !counselorMsg.trim()}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {sendingMsg ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Send
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 5: COUNSELOR LOG & NOTES */}
              {activeTab === 'notes' && (
                <div className="space-y-4 animate-tab-fade">
                  <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                      Confidential Case Notes Ledger
                    </span>
                    <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-60 overflow-y-auto">
                      {caseData.case_notes || 'No case log entries logged yet.'}
                    </div>

                    <form onSubmit={handleAddCaseNote} className="space-y-2 pt-2">
                      <textarea
                        rows={3}
                        placeholder="Log new counseling interaction, parent conference, or observation..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                      />
                      <button
                        type="submit"
                        disabled={!newNote.trim()}
                        className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-medium text-xs transition-colors disabled:opacity-50"
                      >
                        Append Entry
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 6: CLOSURE PROTOCOL */}
              {activeTab === 'close' && (
                <div className="space-y-5 animate-tab-fade">
                  {caseData.case_status === 'RESOLVED' ? (
                    <div className="p-6 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-base text-emerald-900 dark:text-emerald-100">
                            Case Officially Resolved & Archived
                          </h4>
                          <span className="text-xs text-emerald-700 dark:text-emerald-300 font-mono">
                            Resolved: {caseData.resolved_at ? new Date(caseData.resolved_at).toLocaleDateString() : 'Recently'}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {caseData.closure_summary || closureSummary || 'Reconciliation completed. Mutual respect pact verified.'}
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setPreviewModalOpen(true)}
                          className="px-4 py-2 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                        >
                          Preview Compliance Doc
                        </button>
                        <button
                          type="button"
                          onClick={handleExportCasePdf}
                          disabled={generatingPdf}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
                        >
                          {generatingPdf ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                          Download Official DepEd PDF
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                          Formal Case Resolution Sign-Off
                        </span>
                        {!caseData.mediation?.pre_conference_done && (
                          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                            Note: Pre-conference assessment recommended before closure
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Under DepEd Order No. 40, formal case closure requires verifying that restitution commitments were fulfilled and no peer retaliation occurred.
                      </p>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Reconciliation Findings & Resolution Summary <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          rows={4}
                          placeholder="Summarize the reconciliation outcome, behavioral agreement fulfillment, and guidance conclusion..."
                          value={closureSummary}
                          onChange={(e) => setClosureSummary(e.target.value)}
                          className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setPreviewModalOpen(true)}
                          className="px-4 py-2 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                        >
                          Preview Report
                        </button>
                        <button
                          type="button"
                          disabled={updatingStatus || !closureSummary.trim()}
                          onClick={handleCloseCase}
                          className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
                        >
                          {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          Resolve Case File
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Compliance Report Preview Modal */}
      <ComplianceReportPreviewModal
        caseId={caseId}
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
      />

      {/* Custody Pledge Modal */}
      {showCommitModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-sky-500" /> Accept Formal Case Custody
              </span>
              <button
                type="button"
                onClick={() => setShowCommitModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Accepting custody designates you as the lead guidance counselor responsible for confidential psycho-social care and restorative justice processing.
            </p>

            <form onSubmit={handleCommitToCase} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Initial Handling Notes
                </label>
                <textarea
                  rows={3}
                  value={commitNotes}
                  onChange={(e) => setCommitNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCommitModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={committing || !commitNotes.trim()}
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium transition-colors"
                >
                  {committing ? 'Saving...' : 'Confirm Custody'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSU Escort Modal */}
      {showCsuModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-500" /> Deploy CSU Campus Security Patrol
              </span>
              <button
                type="button"
                onClick={() => setShowCsuModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              CSU marshals monitor gates and hallways to prevent violence or harassment. Marshals do not conduct counseling.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Designated Campus Hotspots
                </label>
                <input
                  type="text"
                  value={csuHotspots}
                  onChange={(e) => setCsuHotspots(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Directives & Notes
                </label>
                <textarea
                  rows={2}
                  value={csuNotes}
                  onChange={(e) => setCsuNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCsuModal(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dispatchingCsu || !csuNotes.trim()}
                onClick={() => handleToggleCsu(true)}
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium transition-colors"
              >
                {dispatchingCsu ? 'Deploying...' : 'Deploy Patrol'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dismiss Case Confirmation Modal */}
      {showDismissModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-md my-auto bg-white dark:bg-slate-900 rounded-2xl border border-rose-500/40 p-5 shadow-2xl space-y-4 animate-modal-pop text-left max-h-[calc(100vh-2rem)] overflow-y-auto flex flex-col">
            <div className="shrink-0 flex items-center justify-between pb-2 border-b border-rose-100 dark:border-rose-900/50">
              <span className="font-bold text-sm text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-500" /> Dismiss Incident Report
              </span>
              <button
                type="button"
                onClick={() => setShowDismissModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Dismissing this report flags it as false, troll, prank, or unsubstantiated. The case will be closed and removed from active docket while preserving an immutable audit record for compliance.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Primary Dismissal Reason
                </label>
                <select
                  value={dismissalReason}
                  onChange={(e) => setDismissalReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500"
                >
                  <option value="Prank / Troll Submission">Prank / Troll Submission (Meme / Nonsense Text)</option>
                  <option value="Malicious / Fabricated Accusation">Malicious / Fabricated Accusation (False Claim)</option>
                  <option value="Duplicate or Spam Report">Duplicate or Spam Report</option>
                  <option value="Unsubstantiated / Inconclusive Findings">Unsubstantiated / Inconclusive Findings</option>
                  <option value="Resolved Informally / Mistaken Report">Resolved Informally / Mistaken Report</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Counselor Investigative Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Reviewed narrative and evidence. Identified as troll text with zero corroborating details. Report dismissed."
                  value={dismissalNotes}
                  onChange={(e) => setDismissalNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-rose-500 resize-none leading-relaxed"
                />
              </div>

              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-[11px] text-slate-500 space-y-0.5">
                <span className="font-semibold block text-slate-700 dark:text-slate-300">Compliance Audit Notice</span>
                <p>An immutable log entry will be saved with your counselor identity and timestamp.</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowDismissModal(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dismissing}
                onClick={handleDismissCase}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 btn-tactile disabled:opacity-50"
              >
                {dismissing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Dismissing...
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" /> Confirm Dismissal
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] flex flex-col items-center animate-modal-pop" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex items-center justify-between pb-2 text-white text-xs">
              <span className="font-mono text-slate-300 truncate max-w-[240px]">
                {previewImage.split('/').pop()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReverseImageSearch(previewImage)}
                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center gap-1.5 shadow-sm btn-tactile text-xs"
                >
                  <Search className="w-3 h-3" /> Search Google Lens
                </button>
                <a
                  href={previewImage}
                  download
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-1 border border-slate-700 text-xs"
                >
                  <Download className="w-3 h-3" /> Save
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1 rounded-lg text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <img
              src={previewImage}
              alt="Evidence Full Preview"
              className="max-w-full max-h-[75vh] object-contain rounded-xl border border-slate-700 shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};