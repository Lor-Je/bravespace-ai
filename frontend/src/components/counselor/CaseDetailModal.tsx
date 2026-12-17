import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { AITriage, CaseDetail, CaseMessage } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { BraveSpaceLogo } from '../common/BraveSpaceLogo';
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
  User, Phone, MapPin, ChevronDown, ChevronUp, ExternalLink, Shield, Search,
  Video, Volume2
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

const cleanAiReasoning = (
  raw?: string,
  fallback = 'Evaluated under Philippine Anti-Bullying standards (RA 10627).'
) => {
  if (!raw) return fallback;
  return raw.replace(/^\[.*?\]\s*/, '').trim();
};

type EvidenceAlignmentCode =
  | 'MEME_OR_TROLL_MEDIA'
  | 'MISMATCH_CONTRADICTS'
  | 'PARTIALLY_ALIGNED'
  | 'UNVERIFIED_OFFLINE'
  | 'ALIGNED_CORROBORATED'
  | 'NO_EVIDENCE';

type AlignmentTone = 'rose' | 'amber' | 'emerald' | 'slate';

interface ParsedEvidenceAlignment {
  code: EvidenceAlignmentCode;
  label: string;
  tone: AlignmentTone;
  cleanForensicsNotes: string;
}

const ALIGNMENT_META: Record<EvidenceAlignmentCode, { label: string; tone: AlignmentTone }> = {
  MEME_OR_TROLL_MEDIA: {
    label: 'Meme / Prank Media — Likely False',
    tone: 'rose',
  },
  MISMATCH_CONTRADICTS: {
    label: 'Contradicts Written Report',
    tone: 'rose',
  },
  PARTIALLY_ALIGNED: {
    label: 'Partially Aligned — Verify Details',
    tone: 'amber',
  },
  UNVERIFIED_OFFLINE: {
    label: 'Cloud Vision AI Offline — Manual Review Needed',
    tone: 'amber',
  },
  ALIGNED_CORROBORATED: {
    label: 'Evidence Aligns with Report',
    tone: 'emerald',
  },
  NO_EVIDENCE: {
    label: 'Text-Only Narrative',
    tone: 'slate',
  },
};

const VALID_ALIGNMENT_CODES = new Set<EvidenceAlignmentCode>([
  'MEME_OR_TROLL_MEDIA',
  'MISMATCH_CONTRADICTS',
  'PARTIALLY_ALIGNED',
  'UNVERIFIED_OFFLINE',
  'ALIGNED_CORROBORATED',
  'NO_EVIDENCE',
]);

const parseEvidenceAlignment = (triage?: AITriage | null): ParsedEvidenceAlignment => {
  const rawNotes = (triage?.web_forensics_notes || '').trim();
  const rawAnalysis = (triage?.image_analysis || '').trim();
  const analysisLower = rawAnalysis.toLowerCase();
  const auth = triage?.image_authenticity;

  let extractedCode: EvidenceAlignmentCode | null = null;
  let cleanForensicsNotes = rawNotes;

  const prefixMatch = rawNotes.match(/^Alignment:\s*([A-Z0-9_]+)\s*(?:\|\s*([\s\S]*))?$/i);
  if (prefixMatch) {
    const candidate = prefixMatch[1].toUpperCase() as EvidenceAlignmentCode;
    if (VALID_ALIGNMENT_CODES.has(candidate)) {
      extractedCode = candidate;
    }
    cleanForensicsNotes = (prefixMatch[2] || '').trim();
  }

  let code: EvidenceAlignmentCode;
  if (extractedCode) {
    code = extractedCode;
  } else if (
    auth === 'UNVERIFIED_OFFLINE' ||
    analysisLower.includes('offline container check') ||
    analysisLower.includes('cloud vision ai offline')
  ) {
    code = 'UNVERIFIED_OFFLINE';
  } else if (auth === 'UNRELATED_OR_STAGED_MEDIA') {
    code = /(meme|troll|prank|brainrot|shitpost|parody)/i.test(rawAnalysis)
      ? 'MEME_OR_TROLL_MEDIA'
      : 'MISMATCH_CONTRADICTS';
  } else if (auth === 'SUSPECTED_INTERNET_STOCK' || auth === 'FAKED_CHAT_GENERATOR') {
    code = 'MISMATCH_CONTRADICTS';
  } else if (auth === 'AUTHENTIC_CAPTURE') {
    if (rawAnalysis.includes('[Gemini')) {
      code = 'ALIGNED_CORROBORATED';
    } else if (analysisLower.includes('offline') || analysisLower.includes('container')) {
      code = 'UNVERIFIED_OFFLINE';
    } else {
      code = 'ALIGNED_CORROBORATED';
    }
  } else {
    code = 'NO_EVIDENCE';
  }

  return {
    code,
    label: ALIGNMENT_META[code].label,
    tone: ALIGNMENT_META[code].tone,
    cleanForensicsNotes,
  };
};

type EvidenceMediaKind = 'image' | 'video' | 'audio';

const detectEvidenceMediaKind = (ev: {
  media_kind?: string;
  file_type?: string;
  file_name?: string;
  file_path?: string;
}): EvidenceMediaKind => {
  if (ev.media_kind === 'video' || ev.media_kind === 'audio' || ev.media_kind === 'image') {
    return ev.media_kind;
  }
  const mime = (ev.file_type || '').toLowerCase();
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('image/')) return 'image';
  const name = (ev.file_name || ev.file_path || '').toLowerCase();
  if (/\.(mp4|webm|mov|m4v)$/i.test(name)) return 'video';
  if (/\.(mp3|wav|ogg|m4a|aac)$/i.test(name)) return 'audio';
  return 'image';
};

const getCleanEvidenceName = (ev: { file_name?: string; file_path?: string }): string =>
  ev.file_name || (ev.file_path ? ev.file_path.split(/[/\\]/).pop() || 'evidence' : 'evidence');

const formatEvidenceSize = (kb?: number): string => {
  if (!kb || kb <= 0) return '< 1 KB';
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
};

const formatSessionOutcome = (outcome?: string): string => {
  if (!outcome) return 'Pending';
  switch (outcome) {
    case 'NO_CONSENSUS_ESCALATED':
    case 'FAILED_ESCALATE':
      return 'Mediation Unresolved — Escalated to Disciplinary Board';
    case 'CONSENSUS_REACHED':
      return 'Consensus Reached';
    case 'INCOMPLETE_ADJOURNED':
      return 'Adjourned • Follow-Up';
    case 'PARTIAL_AGREEMENT':
      return 'Partial Agreement';
    case 'REFERRED_TO_DISCIPLINARY':
      return 'Referred to Disciplinary Board';
    case 'PENDING':
      return 'Pending';
    default:
      return outcome.replace(/_/g, ' ');
  }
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
  const [rerunningTriage, setRerunningTriage] = useState(false);
  const [triageRefreshedAt, setTriageRefreshedAt] = useState<string | null>(null);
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

  const handleRerunTriage = async () => {
    if (!caseData) return;
    setRerunningTriage(true);
    try {
      await api.rerunTriage(caseData.report_id);
      const refreshed = await api.getCaseDetails(caseId);
      setCaseData(refreshed);
      setTriageRefreshedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    } catch (err: any) {
      alert(err.message || 'Failed to re-run multimodal AI analysis.');
    } finally {
      setRerunningTriage(false);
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
      const routedDeptForPdf =
        caseData.triage?.routed_department ||
        caseData.routed_department ||
        caseData.educational_level;
      const isOsa =
        routedDeptForPdf?.toLowerCase().includes('college') ||
        routedDeptForPdf?.toLowerCase().includes('osa');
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
  const threatValue = caseData?.triage?.threat_score ?? caseData?.threat_score ?? 0;
  const severityValue = caseData?.triage?.severity_level || caseData?.severity_level || 'Moderate';
  const allEvidences = caseData?.evidences || [];
  const imageEvidences = allEvidences.filter((ev) => detectEvidenceMediaKind(ev) === 'image');
  const videoEvidences = allEvidences.filter((ev) => detectEvidenceMediaKind(ev) === 'video');
  const audioEvidences = allEvidences.filter((ev) => detectEvidenceMediaKind(ev) === 'audio');
  const routedDept =
    caseData?.triage?.routed_department ||
    caseData?.routed_department ||
    caseData?.educational_level;
  const mediaAuthenticity = caseData?.triage?.image_authenticity;
  const evidenceAlignment = parseEvidenceAlignment(caseData?.triage);
  const isUnrelatedOrStaged = mediaAuthenticity === 'UNRELATED_OR_STAGED_MEDIA';
  const isSuspectedStock = mediaAuthenticity === 'SUSPECTED_INTERNET_STOCK';
  const isFakedChat = mediaAuthenticity === 'FAKED_CHAT_GENERATOR';
  const isAlignmentMismatch =
    evidenceAlignment.code === 'MEME_OR_TROLL_MEDIA' ||
    evidenceAlignment.code === 'MISMATCH_CONTRADICTS';
  const isUnverifiedOffline =
    !isAlignmentMismatch &&
    (mediaAuthenticity === 'UNVERIFIED_OFFLINE' ||
      evidenceAlignment.code === 'UNVERIFIED_OFFLINE');
  const isMediaFlagged =
    isUnrelatedOrStaged || isSuspectedStock || isFakedChat || isAlignmentMismatch;
  const cleanMediaVerdict = caseData?.triage?.image_analysis
    ? cleanAiReasoning(caseData.triage.image_analysis, '')
    : '';

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/60 backdrop-blur-lg animate-backdrop overflow-y-auto">
      <div className="relative w-full max-w-4xl my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.42)] flex flex-col max-h-[90dvh] overflow-hidden text-slate-900 dark:text-slate-100 animate-modal-pop">
        {/* Subtle Top Aurora Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-sky-400/15 via-indigo-400/10 to-cyan-400/15 blur-xl"
        />

        {/* Liquid Glass Minimalist Header */}
        <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/50 dark:border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-1.5 rounded-2xl neu-pill shrink-0">
              <BraveSpaceLogo size={32} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-[11px] px-2.5 py-0.5 rounded-full neu-pill text-slate-800 dark:text-slate-200">
                  {caseData?.anonymous_token || `CASE #${caseId}`}
                </span>
                {caseData?.case_status && (
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                    caseData.case_status === 'RESOLVED'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                      : caseData.case_status === 'DISMISSED'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40'
                      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
                  }`}>
                    {caseData.case_status.replace(/_/g, ' ')}
                  </span>
                )}
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline truncate">
                  • {caseData?.school_name}
                </span>
              </div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white mt-1 truncate">
                {displayTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {caseData && (
              <SeverityBadge
                severity={severityValue}
                threatScore={threatValue}
                size="sm"
              />
            )}
            <button
              type="button"
              onClick={() => setPreviewModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 neu-pill btn-tactile"
              title="Preview official compliance document"
            >
              <Eye className="w-3.5 h-3.5 text-sky-500" />
              <span>PDF Doc</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors btn-tactile"
              aria-label="Close dossier"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Neumorphic Pill Tab Navigation */}
        <div className="relative z-10 px-3 sm:px-6 py-2.5 border-b border-white/40 dark:border-white/10">
          <div className="flex items-center gap-1 p-1 rounded-2xl neu-inset text-xs font-semibold overflow-x-auto no-scrollbar">
            {[
              { key: 'overview', label: 'Overview', icon: FileText },
              { key: 'analysis', label: 'AI Summary', icon: Sparkles },
              { key: 'restorative', label: 'Restorative', icon: HeartHandshake, badge: caseData?.case_status === 'RESOLVED' ? 'Done' : undefined },
              { key: 'chat', label: 'Chat', icon: MessageSquare, count: caseData?.messages?.length },
              { key: 'notes', label: 'Notes', icon: BookOpen },
              { key: 'close', label: 'Sign-Off', icon: CheckCircle2, badge: caseData?.case_status === 'RESOLVED' ? 'Resolved' : undefined },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className={`px-3.5 py-2 rounded-xl transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'neu-pill text-sky-600 dark:text-sky-300 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 sm:space-y-6">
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

                  {/* 1. PRIMARY AI GUIDANCE CARD (Brief, Luminous Liquid Glass) */}
                  {caseData.triage && (
                    <div className="p-5 rounded-3xl liquid-glass border-sky-400/50 dark:border-sky-500/40 space-y-3.5 animate-fade-in">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                              AI Guidance & Intake Recommendation
                            </h4>
                            <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                              {caseData.triage.categorization} • {Math.round(caseData.triage.confidence_score * 100)}% Confidence
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTab('analysis')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl neu-pill font-bold text-sky-600 dark:text-sky-400 text-xs btn-tactile self-start sm:self-center shrink-0"
                        >
                          Action Plan <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Concise, Scannable Assessment */}
                      <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                        {cleanAiReasoning(caseData.triage.reasoning)}
                      </p>

                      {/* Inline Quick-Glance Metrics Pill Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60 dark:border-white/10 text-[11px] font-semibold">
                        <span className="px-2.5 py-1 rounded-full neu-pill text-slate-700 dark:text-slate-200">
                          {caseData.bullying_type} • {caseData.location || 'Campus'}
                        </span>
                        <span className="px-2.5 py-1 rounded-full neu-pill text-sky-700 dark:text-sky-300">
                          {routedDept === 'K12_BasicEd' ? 'DepEd K-12 CPC' : 'College OSA'}
                        </span>
                        <span className="px-2.5 py-1 rounded-full neu-pill font-mono text-slate-800 dark:text-slate-200">
                          Threat: {threatValue}/100
                        </span>
                        <span className={`px-2.5 py-1 rounded-full neu-pill font-mono ${
                          (caseData.triage?.credibility_score ?? 85) >= 75
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : (caseData.triage?.credibility_score ?? 85) >= 50
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}>
                          Credibility: {caseData.triage?.credibility_score ?? 85}%
                        </span>
                        {isMediaFlagged ? (
                          <span className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-400/50 text-rose-700 dark:text-rose-300 font-bold">
                            ⚠ Contradicts Report / Meme Media
                          </span>
                        ) : isUnverifiedOffline ? (
                          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/50 text-amber-800 dark:text-amber-300 font-bold">
                            ⚠ Cloud AI Offline — Manual Review
                          </span>
                        ) : evidenceAlignment.code === 'PARTIALLY_ALIGNED' ? (
                          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/50 text-amber-800 dark:text-amber-300 font-bold">
                            ⚠ Partially Aligned — Verify Details
                          </span>
                        ) : evidenceAlignment.code === 'ALIGNED_CORROBORATED' ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-700 dark:text-emerald-300 font-bold">
                            ✓ Evidence Aligns with Report
                          </span>
                        ) : null}
                      </div>
                    </div>
                  )}

                  {/* AI Visual/Video Verdict Callout (Evidence Mismatch / Fake Media) */}
                  {caseData.triage && isMediaFlagged && (
                    <div className="p-4 sm:p-5 rounded-3xl liquid-glass border-rose-400/65 dark:border-rose-500/55 text-rose-950 dark:text-rose-100 text-xs space-y-3 animate-fade-in">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center shrink-0 mt-0.5">
                            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-xs sm:text-sm text-rose-900 dark:text-rose-100">
                                AI Visual/Video Verdict — Evidence Mismatch / Fake Media
                              </span>
                              <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/45">
                                {evidenceAlignment.label}
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 block">
                              What the AI saw / heard in the attached media:
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                          {imageEvidences.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const firstImg = imageEvidences[0];
                                const cleanName = getCleanEvidenceName(firstImg);
                                handleReverseImageSearch(`/uploads/${cleanName}`);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs btn-tactile flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                            >
                              <Search className="w-3.5 h-3.5" /> Google Lens
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveTab('analysis')}
                            className="px-3 py-1.5 rounded-xl neu-pill text-rose-700 dark:text-rose-300 font-bold text-xs btn-tactile whitespace-nowrap"
                          >
                            Full Verdict
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-rose-500/10 dark:bg-rose-950/45 border border-rose-400/35 text-xs sm:text-[13px] text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
                        {cleanMediaVerdict ||
                          (isSuspectedStock
                            ? 'Attached photo shows indicators of internet or stock imagery rather than an original campus capture. Verify origin before escalating.'
                            : isFakedChat
                            ? 'Attached screenshot shows artifacts consistent with a spoofed chat generator rather than a genuine conversation capture.'
                            : 'Attached media appears unrelated, meme/prank content, or contradicts the written incident report. Review attached evidence carefully before escalating.')}
                      </div>

                      {evidenceAlignment.cleanForensicsNotes && (
                        <p className="text-[11px] text-rose-800/90 dark:text-rose-200/90 leading-relaxed">
                          <span className="font-bold mr-1">Forensics Notes:</span>
                          {evidenceAlignment.cleanForensicsNotes}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Honest Offline Cloud Vision / Video AI Banner */}
                  {caseData.triage && isUnverifiedOffline && (
                    <div className="p-4 rounded-3xl liquid-glass border-amber-400/60 dark:border-amber-500/50 text-amber-950 dark:text-amber-100 text-xs flex flex-col sm:flex-row sm:items-start justify-between gap-3 animate-fade-in">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0 mt-0.5">
                          <Info className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-xs sm:text-sm text-amber-900 dark:text-amber-100">
                              Cloud Vision / Video AI Offline — Manual Media Review Required
                            </span>
                            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/45">
                              Container Check Only
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                            Only local file container checks ran — no cloud visual, video, or audio AI inspection was performed on the attached media. Please inspect the media manually below before making a determination.
                          </p>
                          <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                            <span className="font-bold">Tip:</span> Configure a{' '}
                            <span className="font-bold">Google Gemini API Key</span> in{' '}
                            <span className="font-semibold">Admin → System Settings</span> (or Render Environment) to enable automatic video, audio &amp; image inspection.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('analysis')}
                        className="px-3 py-1.5 rounded-xl neu-pill text-amber-800 dark:text-amber-300 font-bold text-xs shrink-0 btn-tactile self-start sm:self-center whitespace-nowrap"
                      >
                        Re-Analyze
                      </button>
                    </div>
                  )}

                  {/* 2. Primary Incident Statement & Evidence Card */}
                  <div className="p-5 rounded-3xl liquid-glass space-y-3.5">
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

                    {/* Attached Evidence Preview (Images, Streaming Video & Audio) */}
                    {allEvidences.length > 0 && (
                      <div className="pt-2 space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-sky-500" /> Attached Evidence ({allEvidences.length})
                          </span>
                          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                            {imageEvidences.length > 0 && (videoEvidences.length > 0 || audioEvidences.length > 0)
                              ? '✓ EXIF Purged • Streaming Protected'
                              : imageEvidences.length > 0
                              ? '✓ EXIF Purged'
                              : '✓ Streaming Privacy Protected'}
                          </span>
                        </div>

                        {/* Image Evidence Thumbnails + Lightbox + Google Lens */}
                        {imageEvidences.length > 0 && (
                          <div className="flex items-center gap-3 overflow-x-auto pb-1">
                            {imageEvidences.map((ev) => {
                              const cleanName = getCleanEvidenceName(ev);
                              const imgUrl = `/uploads/${cleanName}`;
                              return (
                                <div key={ev.evidence_id} className="flex flex-col gap-1.5 shrink-0">
                                  <div
                                    onClick={() => setPreviewImage(imgUrl)}
                                    className="relative group w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shrink-0 cursor-pointer hover:border-sky-400 transition-all shadow-sm"
                                  >
                                    <img
                                      src={imgUrl}
                                      alt={cleanName}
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
                        )}

                        {/* Streaming Video Evidence Players */}
                        {videoEvidences.length > 0 && (
                          <div className="space-y-2.5">
                            {videoEvidences.map((ev) => {
                              const cleanName = getCleanEvidenceName(ev);
                              const streamUrl = ev.stream_url || `/api/v1/evidence/stream/${encodeURIComponent(cleanName)}`;
                              return (
                                <div
                                  key={ev.evidence_id}
                                  className="p-3.5 rounded-2xl liquid-glass border-indigo-400/40 space-y-2.5"
                                >
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                                        <Video className="w-4 h-4" />
                                      </span>
                                      <div className="min-w-0">
                                        <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                                          {cleanName}
                                        </span>
                                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                          {formatEvidenceSize(ev.file_size_kb)}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-400/40">
                                        Streaming Video Evidence
                                      </span>
                                      <a
                                        href={streamUrl}
                                        download={cleanName}
                                        className="p-1.5 rounded-lg neu-pill text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                                        title="Download video evidence"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                  <video
                                    controls
                                    preload="metadata"
                                    className="w-full max-h-72 rounded-xl bg-slate-950"
                                    src={streamUrl}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Streaming Audio Evidence Players */}
                        {audioEvidences.length > 0 && (
                          <div className="space-y-2.5">
                            {audioEvidences.map((ev) => {
                              const cleanName = getCleanEvidenceName(ev);
                              const streamUrl = ev.stream_url || `/api/v1/evidence/stream/${encodeURIComponent(cleanName)}`;
                              return (
                                <div
                                  key={ev.evidence_id}
                                  className="p-3.5 rounded-2xl liquid-glass border-emerald-400/40 space-y-2.5"
                                >
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                                        <Volume2 className="w-4 h-4" />
                                      </span>
                                      <div className="min-w-0">
                                        <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                                          {cleanName}
                                        </span>
                                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                          {formatEvidenceSize(ev.file_size_kb)}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40">
                                        Audio Evidence • Streaming
                                      </span>
                                      <a
                                        href={streamUrl}
                                        download={cleanName}
                                        className="p-1.5 rounded-lg neu-pill text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                                        title="Download audio evidence"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                  <audio
                                    controls
                                    preload="metadata"
                                    className="w-full"
                                    src={streamUrl}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 2: BRIEF, SCANNABLE AI & LEGAL SUMMARY (Liquid Glass + Neumorphism) */}
              {activeTab === 'analysis' && (
                <div className="space-y-4 animate-tab-fade">
                  {/* AI Summary Header with Live Multimodal Re-Analysis Action */}
                  <div className="p-4 rounded-3xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                          Multimodal AI Triage &amp; Legal Summary
                        </h4>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                          {triageRefreshedAt
                            ? `Updated at ${triageRefreshedAt} • Threat Index & Credibility refreshed`
                            : allEvidences.length > 0
                            ? `Inspecting written narrative + ${allEvidences.length} attached media file${allEvidences.length === 1 ? '' : 's'}`
                            : 'Inspecting written narrative • Text-only intake'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={rerunningTriage}
                      onClick={handleRerunTriage}
                      className="px-3.5 py-2 rounded-xl neu-pill text-xs font-bold text-sky-700 dark:text-sky-300 hover:text-sky-600 dark:hover:text-sky-200 flex items-center gap-1.5 shrink-0 btn-tactile self-start sm:self-center disabled:opacity-60"
                      title="Re-run Multimodal AI analysis on text, images, video, and audio evidence"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${rerunningTriage ? 'animate-spin' : ''}`} />
                      <span>{rerunningTriage ? 'Re-Analyzing...' : 'Re-Analyze Text & Media'}</span>
                    </button>
                  </div>

                  {caseData.triage && (() => {
                    const legal = getLegalDetails(caseData.triage.categorization);
                    const cred = caseData.triage.credibility_score ?? 85;
                    const distressLabel =
                      caseData.triage.sentiment_score <= -0.6
                        ? 'High Distress'
                        : caseData.triage.sentiment_score <= -0.2
                        ? 'Moderate Distress'
                        : 'Neutral Tone';
                    const inspectedModalities = [
                      imageEvidences.length > 0 ? `${imageEvidences.length} image${imageEvidences.length > 1 ? 's' : ''}` : null,
                      videoEvidences.length > 0 ? `${videoEvidences.length} video${videoEvidences.length > 1 ? 's' : ''}` : null,
                      audioEvidences.length > 0 ? `${audioEvidences.length} audio clip${audioEvidences.length > 1 ? 's' : ''}` : null,
                    ].filter(Boolean);
                    return (
                      <div className="space-y-4">
                        {/* 1. Three Visual Neumorphic Score Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <div className="p-4 rounded-2xl neu-card space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-500 dark:text-slate-400">Threat Level</span>
                              <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                                {caseData.triage.threat_score}/100
                              </span>
                            </div>
                            <div className="h-2 rounded-full neu-inset overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  caseData.triage.threat_score >= 80
                                    ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                                    : caseData.triage.threat_score >= 55
                                    ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                    : 'bg-gradient-to-r from-sky-500 to-indigo-500'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(8, caseData.triage.threat_score))}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                              {caseData.triage.severity_level} Risk • {routedDept === 'K12_BasicEd' ? 'DepEd K-12 CPC' : 'College OSA'}
                            </span>
                          </div>

                          <div className="p-4 rounded-2xl neu-card space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-500 dark:text-slate-400">AI Credibility</span>
                              <span className={`font-mono font-extrabold ${
                                cred >= 75 ? 'text-emerald-600 dark:text-emerald-400' : cred >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
                              }`}>
                                {cred}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full neu-inset overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  cred >= 75 ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : cred >= 50 ? 'bg-gradient-to-r from-amber-400 to-orange-500' : 'bg-gradient-to-r from-rose-500 to-red-600'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(8, cred))}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                              {caseData.triage.authenticity_assessment || 'High Reliability'}
                            </span>
                          </div>

                          <div className="p-4 rounded-2xl neu-card space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-500 dark:text-slate-400">Emotional Tone</span>
                              <span className="font-mono text-[11px] text-slate-500">
                                {caseData.triage.sentiment_score.toFixed(2)}
                              </span>
                            </div>
                            <div className="text-base font-extrabold text-slate-900 dark:text-white pt-0.5">
                              {distressLabel}
                            </div>
                            <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 block">
                              Target Response: &lt; 4 Hours
                            </span>
                          </div>
                        </div>

                        {/* Evidence Mismatch / Meme Media OR Low Credibility Quick Dismiss Strip */}
                        {(isMediaFlagged || cred < 50) && (
                          <div className="p-4 rounded-2xl liquid-glass border-rose-400/65 dark:border-rose-500/55 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-2.5 text-rose-900 dark:text-rose-200">
                              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <strong>
                                    {isAlignmentMismatch
                                      ? 'AI Visual/Video Mismatch Flag:'
                                      : isUnrelatedOrStaged
                                      ? 'Unrelated / Staged Media Flag:'
                                      : isMediaFlagged
                                      ? 'Media Authenticity Flag:'
                                      : 'Low Credibility Flag:'}
                                  </strong>
                                  {isMediaFlagged && (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/45">
                                      {evidenceAlignment.label}
                                    </span>
                                  )}
                                </div>
                                <span className="block text-[11px] opacity-90">
                                  {isMediaFlagged
                                    ? 'Attached image, video, or audio appears to be meme/prank media, unrelated, or contradicts the report narrative. Verify carefully or dismiss safely.'
                                    : 'Likely prank, sparse, or unverified submission. Review or dismiss safely.'}
                                </span>
                              </div>
                            </div>
                            {caseData.case_status !== 'DISMISSED' && (
                              <button
                                type="button"
                                onClick={() => setShowDismissModal(true)}
                                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0 btn-tactile self-start sm:self-center"
                              >
                                Dismiss Case
                              </button>
                            )}
                          </div>
                        )}

                        {/* 2. Multimodal Media Analysis (Image, Video & Audio) & Forensics Card */}
                        <div
                          className={`p-5 rounded-3xl liquid-glass space-y-3.5 ${
                            isUnrelatedOrStaged || isAlignmentMismatch
                              ? 'border-rose-400/60 dark:border-rose-500/50'
                              : isUnverifiedOffline || isSuspectedStock || isFakedChat || evidenceAlignment.code === 'PARTIALLY_ALIGNED'
                              ? 'border-amber-400/55 dark:border-amber-500/45'
                              : evidenceAlignment.code === 'ALIGNED_CORROBORATED'
                              ? 'border-emerald-400/50 dark:border-emerald-500/40'
                              : 'border-sky-400/40 dark:border-sky-500/35'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                              <Eye className="w-4 h-4 text-sky-500 shrink-0" />
                              Multimodal Media Analysis (Image, Video &amp; Audio)
                            </span>
                            {isAlignmentMismatch ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/50 self-start sm:self-center">
                                ⚠ Meme / Contradicts Report
                              </span>
                            ) : isUnrelatedOrStaged ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/50 self-start sm:self-center">
                                ⚠ Unrelated / Staged Media
                              </span>
                            ) : isSuspectedStock ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/45 self-start sm:self-center">
                                ⚠ Suspected Stock Photo
                              </span>
                            ) : isFakedChat ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/45 self-start sm:self-center">
                                ⚠ Fake Chat Artifacts
                              </span>
                            ) : isUnverifiedOffline ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/50 self-start sm:self-center">
                                ⚠ Cloud AI Offline • Manual Review
                              </span>
                            ) : evidenceAlignment.code === 'PARTIALLY_ALIGNED' ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/45 self-start sm:self-center">
                                ⚠ Partially Aligned • Verify Details
                              </span>
                            ) : mediaAuthenticity === 'AUTHENTIC_CAPTURE' || evidenceAlignment.code === 'ALIGNED_CORROBORATED' ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/45 self-start sm:self-center">
                                ✓ Authentic Capture
                              </span>
                            ) : allEvidences.length > 0 ? (
                              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-400/45 self-start sm:self-center">
                                ✓ Media Evidence Attached
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full neu-pill text-slate-500 dark:text-slate-400 self-start sm:self-center">
                                No Media Attached
                              </span>
                            )}
                          </div>

                          {/* Dynamic Inspected Media-Type Badges */}
                          <div className="flex flex-wrap items-center gap-2">
                            {imageEvidences.length > 0 && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full neu-pill text-[11px] font-bold text-sky-700 dark:text-sky-300">
                                <ImageIcon className="w-3.5 h-3.5 text-sky-500" />
                                Image Vision OCR{imageEvidences.length > 1 ? ` (${imageEvidences.length})` : ''}
                              </span>
                            )}
                            {videoEvidences.length > 0 && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full neu-pill text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                                <Video className="w-3.5 h-3.5 text-indigo-500" />
                                Video Motion &amp; Speech AI{videoEvidences.length > 1 ? ` (${videoEvidences.length})` : ''}
                              </span>
                            )}
                            {audioEvidences.length > 0 && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full neu-pill text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                                Audio Speech Analysis{audioEvidences.length > 1 ? ` (${audioEvidences.length})` : ''}
                              </span>
                            )}
                            {allEvidences.length === 0 && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full neu-pill text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                <FileText className="w-3.5 h-3.5 text-slate-400" />
                                Written Narrative Only
                              </span>
                            )}
                          </div>

                          {/* What the AI Saw / Heard & Report Alignment Verdict */}
                          <div
                            className={`p-3.5 sm:p-4 rounded-2xl space-y-2.5 text-xs ${
                              isMediaFlagged
                                ? 'bg-rose-500/10 dark:bg-rose-950/40 border border-rose-400/45'
                                : isUnverifiedOffline
                                ? 'bg-amber-500/10 dark:bg-amber-950/35 border border-amber-400/40'
                                : 'neu-inset'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
                                  isMediaFlagged
                                    ? 'text-rose-700 dark:text-rose-300'
                                    : isUnverifiedOffline
                                    ? 'text-amber-800 dark:text-amber-300'
                                    : 'text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                What the AI Saw / Heard &amp; Report Alignment Verdict
                              </span>
                              <span
                                className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                                  evidenceAlignment.tone === 'rose'
                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/50'
                                    : evidenceAlignment.tone === 'amber'
                                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/50'
                                    : evidenceAlignment.tone === 'emerald'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/50'
                                    : 'neu-pill text-slate-600 dark:text-slate-300 border-transparent'
                                }`}
                              >
                                {evidenceAlignment.label}
                              </span>
                            </div>

                            <p className="text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 leading-relaxed font-semibold">
                              {cleanMediaVerdict ||
                                (allEvidences.length > 0
                                  ? 'Attached media is ready for inspection. Click "Re-Analyze Text & Media" above to refresh multimodal findings.'
                                  : 'No photo, video, or audio attachments were uploaded with this incident report.')}
                            </p>

                            {isUnverifiedOffline && (
                              <div className="p-2.5 rounded-xl bg-amber-500/10 dark:bg-amber-900/25 border border-amber-400/35 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                                <span className="font-bold">Cloud Vision / Video AI Offline:</span> Only local container validation ran. Configure a <span className="font-bold">Google Gemini API Key</span> in <span className="font-semibold">Admin → System Settings</span> (or Render Environment) and click <span className="font-semibold">Re-Analyze Text &amp; Media</span> for automatic visual &amp; video watching.
                              </div>
                            )}

                            {evidenceAlignment.cleanForensicsNotes && (
                              <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                                <span className="font-bold text-slate-800 dark:text-slate-200 mr-1.5">
                                  Media Forensics:
                                </span>
                                {evidenceAlignment.cleanForensicsNotes}
                              </div>
                            )}
                          </div>

                          {/* Media Corroboration Impact on Threat Index (0-100) & Credibility Score (0-100%) */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                            <div className="p-3 rounded-2xl neu-card space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-800 dark:text-slate-100">
                                  Threat Index Impact (0–100)
                                </span>
                                <span className="font-mono font-extrabold text-sky-700 dark:text-sky-300">
                                  {caseData.triage.threat_score}/100
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                                {isMediaFlagged
                                  ? `Flagged media held threat corroboration boost — counselor verification advised before escalation (${caseData.triage.severity_level} Risk).`
                                  : isUnverifiedOffline
                                  ? `Cloud Vision AI offline — Threat Index derived from written narrative only (${caseData.triage.severity_level} Risk). Manual media review required.`
                                  : inspectedModalities.length > 0
                                  ? `Corroborated via ${inspectedModalities.join(', ')} alongside text narrative to calibrate ${caseData.triage.severity_level} Threat Index.`
                                  : `Derived directly from incident narrative severity signals (${caseData.triage.severity_level} Risk).`}
                              </p>
                            </div>

                            <div className="p-3 rounded-2xl neu-card space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-800 dark:text-slate-100">
                                  Credibility Score Impact (0–100%)
                                </span>
                                <span
                                  className={`font-mono font-extrabold ${
                                    cred >= 75
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : cred >= 50
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {cred}%
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                                {isMediaFlagged
                                  ? `Credibility penalized to ${cred}% (${caseData.triage.authenticity_assessment || 'Suspected False / Malicious'}) due to ${
                                      evidenceAlignment.code === 'MEME_OR_TROLL_MEDIA'
                                        ? 'meme or prank media contradicting the report'
                                        : isAlignmentMismatch || isUnrelatedOrStaged
                                        ? 'unrelated, staged, or contradicting media'
                                        : isSuspectedStock
                                        ? 'suspected stock imagery'
                                        : 'spoofed chat artifacts'
                                    }.`
                                  : isUnverifiedOffline
                                  ? `Cloud Vision AI offline — container check passed, but visual/video content was not AI-inspected. Manually verify attached media (${cred}%).`
                                  : inspectedModalities.length > 0
                                  ? `Verified ${inspectedModalities.join(', ')} corroborated report details → ${cred}% (${caseData.triage.authenticity_assessment || 'High Reliability'}).`
                                  : `Scored from narrative consistency and contextual specificity → ${cred}%.`}
                              </p>
                            </div>
                          </div>

                          {/* 1-Click Google Lens Reverse Search (Strictly for Image Attachments) */}
                          {imageEvidences.length > 0 && (
                            <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Image origin check available for {imageEvidences.length} attached photo{imageEvidences.length > 1 ? 's' : ''}.
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const firstImg = imageEvidences[0];
                                  const cleanName = getCleanEvidenceName(firstImg);
                                  handleReverseImageSearch(`/uploads/${cleanName}`);
                                }}
                                className="px-3.5 py-1.5 rounded-xl neu-pill text-sky-700 dark:text-sky-300 text-xs font-bold flex items-center gap-1.5 btn-tactile self-start sm:self-center shrink-0"
                              >
                                <Search className="w-3.5 h-3.5" /> Reverse Search (Google Lens) <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* 3. Brief Legal & Policy Match (No Dense Walls of Text) */}
                        <div className="p-5 rounded-3xl liquid-glass space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                              <Scale className="w-4 h-4 text-sky-500" /> {legal.title}
                            </span>
                            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full neu-pill text-indigo-700 dark:text-indigo-300">
                              {legal.law}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="p-3.5 rounded-2xl neu-inset space-y-1">
                              <span className="font-bold text-slate-900 dark:text-white block">Why It Applies</span>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{legal.standard}</p>
                            </div>
                            <div className="p-3.5 rounded-2xl neu-inset space-y-1">
                              <span className="font-bold text-slate-900 dark:text-white block">Counselor Mandate</span>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{legal.mandate}</p>
                            </div>
                          </div>
                        </div>

                        {/* 4. Recommended Next Steps (Clean Numbered Pills) */}
                        {caseData.triage.recommended_actions && (
                          <div className="p-5 rounded-3xl liquid-glass space-y-3">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                              <CheckSquare className="w-4 h-4 text-emerald-500" /> Recommended Next Steps
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              {caseData.triage.recommended_actions.split(/\n+/).filter(Boolean).map((act, i) => (
                                <div key={i} className="p-3 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 flex items-start gap-2.5 font-medium">
                                  <span className="w-5 h-5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                    {i + 1}
                                  </span>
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
                <div className="space-y-4 animate-tab-fade">
                  {/* Neumorphic 3-Step Restorative Stepper */}
                  <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl neu-inset text-xs font-semibold">
                    {[
                      {
                        key: 'preconf',
                        step: '01',
                        label: 'Pre-Conference',
                        icon: UserCheck,
                        done: !!caseData.mediation?.pre_conference_done,
                      },
                      {
                        key: 'mediation',
                        step: '02',
                        label: 'Peace Circle',
                        icon: HeartHandshake,
                        done: !!(caseData.mediation?.session_outcome && caseData.mediation.session_outcome !== 'PENDING'),
                      },
                      {
                        key: 'agreement',
                        step: '03',
                        label: 'Repair Compact',
                        icon: FileCheck,
                        done: !!caseData.agreement,
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isActive = restorativeSubTab === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setRestorativeSubTab(item.key as any)}
                          className={`px-3 py-2.5 rounded-xl transition-all duration-200 btn-tactile flex items-center justify-center gap-2 ${
                            isActive
                              ? 'neu-pill text-sky-600 dark:text-sky-300 font-bold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                              item.done
                                ? 'bg-emerald-500 text-white'
                                : isActive
                                ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white'
                                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            {item.done ? <Check className="w-3 h-3 stroke-[3]" /> : item.step}
                          </span>
                          <Icon className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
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
                <div className="space-y-3.5 animate-tab-fade">
                  {/* Frosted Liquid Glass AI Handover Banner */}
                  <div className="p-4 rounded-3xl liquid-glass flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-md ${
                          caseData.ai_chat_active !== false
                            ? 'bg-gradient-to-br from-sky-500 to-indigo-600'
                            : 'bg-gradient-to-br from-emerald-500 to-teal-600'
                        }`}
                      >
                        {caseData.ai_chat_active !== false ? <Bot className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {caseData.ai_chat_active !== false ? 'AI Companion Active' : 'Live Counselor Mode'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            E2E Encrypted
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                          {caseData.ai_chat_active !== false
                            ? 'Gemini is providing trauma-informed first aid. Take over anytime.'
                            : 'AI paused — you are replying directly to the anonymous student.'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={togglingAi}
                      onClick={handleToggleAiControl}
                      className="px-3.5 py-2 rounded-xl neu-pill text-xs font-bold text-sky-700 dark:text-sky-300 transition-all shrink-0 btn-tactile self-start sm:self-center"
                    >
                      {togglingAi ? 'Updating...' : caseData.ai_chat_active !== false ? 'Take Over Thread' : 'Return to AI'}
                    </button>
                  </div>

                  {/* Recessed Liquid Glass Messages Feed */}
                  <div className="p-4 rounded-3xl neu-inset space-y-3.5 max-h-80 overflow-y-auto">
                    {caseData.messages && caseData.messages.length === 0 ? (
                      <div className="py-12 text-center space-y-2">
                        <div className="w-10 h-10 rounded-2xl neu-pill flex items-center justify-center mx-auto text-sky-500">
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          No messages exchanged yet in this thread.
                        </p>
                      </div>
                    ) : (
                      caseData.messages && caseData.messages.map((msg) => {
                        const isCounselor = msg.sender_type === 'COUNSELOR';
                        const isAI = msg.sender_type === 'AI';
                        const isSystem = msg.sender_type === 'SYSTEM';

                        if (isSystem) {
                          return (
                            <div key={msg.message_id} className="flex justify-center my-1">
                              <span className="text-[11px] font-mono neu-pill text-slate-600 dark:text-slate-300 px-3 py-1 rounded-full">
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
                            <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-700 dark:text-slate-200">
                                {isAI ? 'BraveSpace AI' : msg.sender_name}
                              </span>
                              <span>•</span>
                              <span className="font-mono text-[10px]">
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <div
                              className={`p-3.5 rounded-2xl max-w-[85%] sm:max-w-lg text-xs leading-relaxed ${
                                isCounselor
                                  ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-tr-sm shadow-lg shadow-sky-500/20'
                                  : isAI
                                  ? 'liquid-glass border-emerald-400/40 text-slate-900 dark:text-slate-100 rounded-tl-sm'
                                  : 'neu-card text-slate-900 dark:text-slate-100 rounded-tl-sm'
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

                  {/* Quick-Reply Suggestion Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {[
                      "You're safe here — I've received your report and I'm reviewing it now.",
                      "Would you feel comfortable meeting privately at the Guidance Office?",
                      "Campus safety monitoring has been alerted to keep you safe.",
                    ].map((quick, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCounselorMsg(quick)}
                        className="px-3 py-1.5 rounded-full neu-pill text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 whitespace-nowrap transition-colors btn-tactile"
                      >
                        + {quick.slice(0, 42)}{quick.length > 42 ? '…' : ''}
                      </button>
                    ))}
                  </div>

                  {/* Floating Pill Composer */}
                  <form onSubmit={handleSendCounselorMessage} className="flex items-center gap-2 p-1.5 rounded-2xl liquid-glass">
                    <input
                      type="text"
                      placeholder="Write a supportive message to the student..."
                      value={counselorMsg}
                      onChange={(e) => setCounselorMsg(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !counselorMsg.trim()}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-md shadow-sky-500/25 disabled:opacity-40 btn-tactile"
                    >
                      {sendingMsg ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Send
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 5: COUNSELOR LOG & NOTES */}
              {activeTab === 'notes' && (() => {
                const rawEntries = (caseData.case_notes || '')
                  .split(/\n\n+/)
                  .map((entry) => entry.trim())
                  .filter(Boolean);
                return (
                  <div className="space-y-4 animate-tab-fade">
                    {/* Header & Timeline Ledger */}
                    <div className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                              Confidential Case Notes
                            </h4>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              Timestamped guidance log • Staff-only visibility
                            </span>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full neu-pill font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          {rawEntries.length} {rawEntries.length === 1 ? 'Entry' : 'Entries'}
                        </span>
                      </div>

                      {/* Timeline Cards */}
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {rawEntries.length === 0 ? (
                          <div className="p-6 rounded-2xl neu-inset text-center text-xs text-slate-500 dark:text-slate-400">
                            No counseling notes logged yet. Add your first observation below.
                          </div>
                        ) : (
                          rawEntries.map((entry, idx) => {
                            const match = entry.match(/^\[([^\]]+)\]\s*([\s\S]*)$/);
                            const timestamp = match ? match[1] : null;
                            const body = match ? match[2] : entry;
                            return (
                              <div key={idx} className="p-3.5 rounded-2xl neu-card flex items-start gap-3">
                                <span className="w-2 h-2 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 mt-1.5 shrink-0" />
                                <div className="min-w-0 flex-1 space-y-1">
                                  {timestamp && (
                                    <span className="inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300">
                                      {timestamp.replace('T', ' ')}
                                    </span>
                                  )}
                                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-medium">
                                    {body}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* New Note Composer Card */}
                    <form onSubmit={handleAddCaseNote} className="p-4 sm:p-5 rounded-3xl liquid-glass space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Add New Log Entry
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {['Counseling Session:', 'Parent Conference:', 'Safety Check-In:'].map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setNewNote((prev) => (prev ? `${prev} ${tag} ` : `${tag} `))}
                              className="px-2.5 py-1 rounded-full neu-pill text-[10px] font-bold text-sky-700 dark:text-sky-300 btn-tactile"
                            >
                              + {tag.replace(':', '')}
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        rows={3}
                        placeholder="Log counseling interaction, parent conference, or follow-up observation..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50 leading-relaxed"
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={!newNote.trim()}
                          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all shadow-lg shadow-sky-500/25 disabled:opacity-40 btn-tactile"
                        >
                          Append Entry
                        </button>
                      </div>
                    </form>
                  </div>
                );
              })()}

              {/* TAB 6: CLOSURE PROTOCOL */}
              {activeTab === 'close' && (
                <div className="space-y-4 animate-tab-fade">
                  {caseData.case_status === 'RESOLVED' ? (
                    <div className="p-5 sm:p-6 rounded-3xl liquid-glass border-emerald-400/50 dark:border-emerald-500/40 space-y-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 shrink-0">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                            Case Officially Resolved & Archived
                          </h4>
                          <span className="text-xs text-emerald-700 dark:text-emerald-300 font-mono font-semibold">
                            Resolved: {caseData.resolved_at ? new Date(caseData.resolved_at).toLocaleDateString() : 'Recently'} • DepEd RA 10627 Compliant
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl neu-inset bg-white/40 dark:bg-slate-900/40 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-medium">
                        {caseData.closure_summary || closureSummary || 'Reconciliation completed. Mutual respect pact verified.'}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setPreviewModalOpen(true)}
                          className="px-4 py-2.5 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 text-xs font-bold btn-tactile flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5 text-sky-500" /> Preview Compliance Doc
                        </button>
                        <button
                          type="button"
                          onClick={handleExportCasePdf}
                          disabled={generatingPdf}
                          className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 btn-tactile"
                        >
                          {generatingPdf ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                          Download Official DepEd PDF
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* 3-Item Visual Restorative Readiness Strip */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                          {
                            label: 'Pre-Conference',
                            done: !!caseData.mediation?.pre_conference_done,
                            subTab: 'preconf' as const,
                          },
                          {
                            label: 'Peace Circle',
                            done: !!(caseData.mediation?.session_outcome && caseData.mediation.session_outcome !== 'PENDING'),
                            subTab: 'mediation' as const,
                            detail:
                              caseData.mediation?.session_outcome && caseData.mediation.session_outcome !== 'PENDING'
                                ? formatSessionOutcome(caseData.mediation.session_outcome)
                                : undefined,
                            isEscalated:
                              caseData.mediation?.session_outcome === 'NO_CONSENSUS_ESCALATED' ||
                              caseData.mediation?.session_outcome === 'FAILED_ESCALATE',
                          },
                          {
                            label: 'Repair Compact',
                            done: !!caseData.agreement,
                            subTab: 'agreement' as const,
                          },
                        ].map((m: { label: string; done: boolean; subTab: 'preconf' | 'mediation' | 'agreement'; detail?: string; isEscalated?: boolean }) => (
                          <button
                            key={m.label}
                            type="button"
                            onClick={() => {
                              setRestorativeSubTab(m.subTab);
                              setActiveTab('restorative');
                            }}
                            className={`p-3.5 rounded-2xl flex items-center justify-between gap-2 text-left transition-all btn-tactile ${
                              m.isEscalated
                                ? 'liquid-glass border-rose-400/50 dark:border-rose-500/40'
                                : m.done
                                ? 'liquid-glass border-emerald-400/50 dark:border-emerald-500/40'
                                : 'neu-card'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                                {m.label}
                              </span>
                              <span
                                className={`text-[10px] font-mono font-bold block truncate ${
                                  m.isEscalated
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : m.done
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                                title={m.detail}
                              >
                                {m.detail ? m.detail : m.done ? '✓ Completed' : 'Recommended'}
                              </span>
                            </div>
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                                m.isEscalated
                                  ? 'bg-rose-500 text-white'
                                  : m.done
                                  ? 'bg-emerald-500 text-white'
                                  : 'neu-inset text-amber-500'
                              }`}
                            >
                              {m.isEscalated ? (
                                <AlertTriangle className="w-3.5 h-3.5" />
                              ) : m.done ? (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* Formal Resolution Sign-Off Card */}
                      <div className="p-5 rounded-3xl liquid-glass space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shrink-0">
                              <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                                Formal Case Resolution Sign-Off
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                DepEd Order No. 40 • Verify repair fulfillment & zero retaliation
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {[
                              {
                                label: 'Reconciliation Verified',
                                text: 'Both parties completed restorative dialogue with mutual respect pact verified. No retaliation reported during follow-up monitoring.',
                              },
                              {
                                label: 'Compact Fulfilled',
                                text: 'Offender fulfilled all Behavioral Repair Compact commitments and reflection sessions. Affected student confirmed feeling safe on campus.',
                              },
                            ].map((tpl) => (
                              <button
                                key={tpl.label}
                                type="button"
                                onClick={() => setClosureSummary(tpl.text)}
                                className="px-2.5 py-1 rounded-full neu-pill text-[10px] font-bold text-emerald-700 dark:text-emerald-300 btn-tactile"
                              >
                                + {tpl.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                            Reconciliation Findings & Resolution Summary <span className="text-rose-500">*</span>
                          </label>
                          <textarea
                            rows={4}
                            placeholder="Summarize the reconciliation outcome, behavioral agreement fulfillment, and guidance conclusion..."
                            value={closureSummary}
                            onChange={(e) => setClosureSummary(e.target.value)}
                            className="w-full p-3.5 rounded-2xl neu-inset bg-white/50 dark:bg-slate-900/50 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 leading-relaxed"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setPreviewModalOpen(true)}
                            className="px-4 py-2.5 rounded-2xl neu-pill text-slate-700 dark:text-slate-200 text-xs font-bold btn-tactile flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-500" /> Preview Report
                          </button>
                          <button
                            type="button"
                            disabled={updatingStatus || !closureSummary.trim()}
                            onClick={handleCloseCase}
                            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 disabled:opacity-40 shadow-lg shadow-emerald-500/25 btn-tactile"
                          >
                            {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Resolve Case File
                          </button>
                        </div>
                      </div>
                    </>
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