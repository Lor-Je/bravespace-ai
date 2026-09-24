import { useState, useEffect, useCallback } from 'react';
import {
  Shield, Eye, EyeOff, Upload, Check, Copy, ChevronRight,
  LayoutDashboard, FolderOpen, Scale, BarChart3, Bell, Search,
  Clock, TrendingUp, Users, AlertTriangle, ChevronDown, X,
  FileText, MessageSquare, Smartphone, Hand, UserX, ArrowRight,
  ShieldCheck, CheckCircle2, Circle, Loader2, Lock, Sparkles,
  Menu, LogOut, Settings, HelpCircle, Calendar, Filter,
  AlertCircle, Info, HeartPulse, BookOpen, Building2, ChevronLeft
} from 'lucide-react';

/* ─── CONSTANTS ─── */
const SUBTITLES = [
  // Step 0: Scene 1 (Explainer Intro)
  [
    { start: 0, end: 4, text: "In many educational institutions today" },
    { start: 4, end: 10, text: "traditional bullying reporting channels remain underutilized." },
    { start: 10, end: 22, text: "Victims and witnesses often stay silent due to a deeply rooted fear of retaliation, social stigma, or a general lack of confidence in administrative processes." },
    { start: 22, end: 30, text: "This leaves a critical gap in student safety, where cases go unnoticed and unaddressed." },
  ],
  // Step 1: Student Portal
  [
    { start: 30, end: 36, text: "The system operates through an end-to-end framework." },
    { start: 36, end: 48, text: "When a report is submitted, our backend categorizes the incident severity, tracks the status of the case, and instantly alerts guidance counselors." },
  ],
  // Step 2: Counselor Dashboard
  [
    { start: 48, end: 54, text: "This replaces slow, paper-based workflows with centralized dashboards," },
    { start: 54, end: 60, text: "automated tracking, and data-driven insights tailored for quick institutional responses." },
  ],
  // Step 3: Counselor Dashboard + SDG Overlay
  [
    { start: 60, end: 70, text: "Aligned directly with UN Sustainable Development Goals 3, 4, and 16, BraveSpace AI moves beyond mere punishment." },
    { start: 70, end: 80, text: "It integrates restorative justice principles to manage resolutions, support rehabilitation, and foster healthier school environments." },
  ],
  // Step 4: Outro
  [
    { start: 80, end: 90, text: "BraveSpace AI: transforming reporting into a catalyst for institutional healing and student peace of mind." }
  ]
];

const CATEGORIES = [
  { value: 'cyber', label: 'Cyberbullying', icon: Smartphone, desc: 'Online harassment, threats, or humiliation' },
  { value: 'verbal', label: 'Verbal Bullying', icon: MessageSquare, desc: 'Name-calling, threats, or intimidation' },
  { value: 'physical', label: 'Physical Bullying', icon: Hand, desc: 'Hitting, pushing, or physical intimidation' },
  { value: 'social', label: 'Social Exclusion', icon: UserX, desc: 'Deliberate isolation, rumors, or manipulation' },
];

const CASES = [
  {
    id: 'BRA-2026-A1',
    category: 'Cyberbullying',
    severity: 'Critical',
    severityColor: 'red',
    status: 'Under Review',
    assignee: 'Dr. Sarah Chen',
    timeAgo: '2 hours ago',
    summary: 'Threatening messages sent via social media targeting a 9th-grade student.',
    aiConfidence: 97,
    tags: ['Immediate Action', 'Parent Notification'],
  },
  {
    id: 'BRA-2026-B2',
    category: 'Verbal Bullying',
    severity: 'High',
    severityColor: 'orange',
    status: 'Counselor Assigned',
    assignee: 'Mr. James Rivera',
    timeAgo: '5 hours ago',
    summary: 'Repeated verbal harassment during lunch periods reported by anonymous student.',
    aiConfidence: 84,
    tags: ['Mediation Recommended'],
  },
  {
    id: 'BRA-2026-C3',
    category: 'Social Exclusion',
    severity: 'Low',
    severityColor: 'green',
    status: 'Mediation Scheduled',
    assignee: 'Ms. Priya Patel',
    timeAgo: '1 day ago',
    summary: 'Student reports being deliberately excluded from group activities in class.',
    aiConfidence: 72,
    tags: ['Restorative Circle'],
  },
  {
    id: 'BRA-2026-D4',
    category: 'Physical Bullying',
    severity: 'High',
    severityColor: 'orange',
    status: 'Under Review',
    assignee: 'Dr. Sarah Chen',
    timeAgo: '3 hours ago',
    summary: 'Physical intimidation reported near the gymnasium after school hours.',
    aiConfidence: 91,
    tags: ['Witness Interview', 'Safety Plan'],
  },
  {
    id: 'BRA-2026-E5',
    category: 'Cyberbullying',
    severity: 'Critical',
    severityColor: 'red',
    status: 'Under Review',
    assignee: 'Mr. James Rivera',
    timeAgo: '45 min ago',
    summary: 'Impersonation account created to spread false information about a student.',
    aiConfidence: 95,
    tags: ['Immediate Action', 'Digital Evidence'],
  },
];

const TIMELINE_STEPS = [
  { label: 'Report Received', desc: 'Anonymous report submitted and encrypted', time: 'Jul 7, 2:14 PM', done: true },
  { label: 'AI Risk Assessment', desc: 'Severity classified as Critical (97% confidence)', time: 'Jul 7, 2:14 PM', done: true },
  { label: 'Counselor Assigned', desc: 'Dr. Sarah Chen notified and case accepted', time: 'Jul 7, 2:31 PM', done: true },
  { label: 'Investigation Phase', desc: 'Evidence review and witness interviews', time: 'Jul 7, 3:00 PM', done: true },
  { label: 'Mediation Circle Scheduled', desc: 'Restorative justice session with all parties', time: 'Jul 8, 10:00 AM', done: false },
  { label: 'Resolution & Follow-up', desc: 'Agreement signed, 30-day monitoring begins', time: 'Pending', done: false },
];

/* ─── SEVERITY BADGE ─── */
function SeverityBadge({ severity, color }) {
  const colors = {
    red: 'bg-red-500/15 text-red-400 border-red-500/30',
    orange: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    green: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  };
  const dotColors = {
    red: 'bg-red-400',
    orange: 'bg-amber-400',
    green: 'bg-emerald-400',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${colors[color]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColors[color]} animate-pulse`} />
      {severity}
    </span>
  );
}

/* ─── VIEW TOGGLE ─── */
function ViewToggle({ view, setView }) {
  return (
    <div className="flex items-center glass rounded-xl p-1 gap-1">
      <button
        onClick={() => setView('student')}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 cursor-pointer ${
          view === 'student'
            ? 'bg-sky-500/20 text-sky-300 shadow-lg shadow-sky-500/10'
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
        }`}
      >
        <Shield size={16} />
        Student Portal
      </button>
      <button
        onClick={() => setView('counselor')}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 cursor-pointer ${
          view === 'counselor'
            ? 'bg-emerald-500/20 text-emerald-300 shadow-lg shadow-emerald-500/10'
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
        }`}
      >
        <LayoutDashboard size={16} />
        Counselor Dashboard
      </button>
    </div>
  );
}

/* ─── NAVBAR ─── */
function Navbar({ view, setView }) {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-slate-700/50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center">
              <ShieldCheck size={20} className="text-slate-900" />
            </div>
            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-900" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              <span className="gradient-text">BraveSpace</span>{' '}
              <span className="text-slate-300 font-medium">AI</span>
            </h1>
          </div>
        </div>

        <ViewToggle view={view} setView={setView} />

        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors cursor-pointer">
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-400 rounded-full" />
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center text-xs font-bold text-slate-900">
            {view === 'student' ? 'A' : 'SC'}
          </div>
        </div>
      </div>
    </nav>
  );
}

/* ════════════════════════════════════════════════════════
   VIEW 1: STUDENT REPORTING PORTAL
   ════════════════════════════════════════════════════════ */

function StudentPortal({ isTourMode, lineIndex }) {
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  // Tour Mode Auto-Typing Effect
  useEffect(() => {
    if (!isTourMode) return;
    
    if (lineIndex < 1) {
      setCategory('');
      setDescription('');
      setStep(1);
      setSubmitted(false);
    } else if (lineIndex >= 1) {
      // Fast-forward animation for a single subtitle line
      setCategory('cyber');
      
      const textToType = "Someone has been posting rumors...";
      let i = 0;
      setDescription('');
      const interval = setInterval(() => {
        if (i < textToType.length) {
          setDescription(prev => prev + textToType.charAt(i));
          i++;
        } else {
          clearInterval(interval);
          if (!submitted && !isSubmitting) {
            setStep(3);
            setIsSubmitting(true);
            setTimeout(() => {
              setIsSubmitting(false);
              setSubmitted(true);
            }, 1000);
          }
        }
      }, 30);
      return () => clearInterval(interval);
    }
  }, [isTourMode, lineIndex]);

  const token = 'BRA-2026-X7Y9';

  const handleSubmit = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 2200);
  };

  const handleCopyToken = () => {
    navigator.clipboard?.writeText(token);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2000);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer?.files || []);
    if (droppedFiles.length > 0) {
      setFiles(prev => [...prev, ...droppedFiles.map(f => f.name)]);
    }
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const simulateFileUpload = () => {
    setFiles(prev => [...prev, `screenshot_${Date.now().toString(36)}.png`]);
  };

  const resetForm = () => {
    setStep(1);
    setCategory('');
    setDescription('');
    setFiles([]);
    setIsSubmitting(false);
    setSubmitted(false);
    setTokenCopied(false);
  };

  const selectedCategory = CATEGORIES.find(c => c.value === category);

  /* ─── SUCCESS STATE ─── */
  if (submitted) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-6 pt-20 pb-12">
        <div className="w-full max-w-lg animate-scale-in">
          <div className="glass-card rounded-2xl p-10 text-center relative overflow-hidden">
            {/* Decorative gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-sky-500/5 pointer-events-none" />

            <div className="relative z-10">
              {/* Success icon */}
              <div className="mx-auto w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center mb-6 animate-checkmark">
                <CheckCircle2 size={40} className="text-emerald-400" />
              </div>

              <h2 className="text-2xl font-bold text-slate-100 mb-2">Report Submitted Securely</h2>
              <p className="text-slate-400 mb-8 text-sm leading-relaxed">
                Your report has been encrypted and submitted anonymously.<br />
                No identifying information has been stored.
              </p>

              {/* Token display */}
              <div className="bg-slate-900/80 rounded-xl p-5 mb-6 border border-slate-700/50">
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 font-medium">Your Tracking Token</p>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-3xl font-mono font-bold tracking-widest gradient-text">
                    {token}
                  </span>
                  <button
                    onClick={handleCopyToken}
                    className={`p-2 rounded-lg transition-all duration-200 cursor-pointer ${
                      tokenCopied
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {tokenCopied ? <Check size={18} /> : <Copy size={18} />}
                  </button>
                </div>
                {tokenCopied && (
                  <p className="text-emerald-400 text-xs mt-2 animate-fade-in">Copied to clipboard!</p>
                )}
              </div>

              <div className="bg-sky-500/5 border border-sky-500/20 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <Info size={18} className="text-sky-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-sky-300/80 text-left leading-relaxed">
                    Save this token to check your report status anonymously. This is the only way to track your case — we do not collect emails or phone numbers.
                  </p>
                </div>
              </div>

              <button
                onClick={resetForm}
                className="w-full py-3 rounded-xl bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition-all duration-200 text-sm cursor-pointer"
              >
                Submit Another Report
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ─── REPORTING FORM ─── */
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-6 pt-20 pb-12">
      <div className="w-full max-w-2xl animate-fade-in-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-medium mb-4">
            <Lock size={12} />
            End-to-End Encrypted
          </div>
          <h1 className="text-3xl font-bold text-slate-100 mb-2">Report an Incident</h1>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            Your identity is completely anonymous. No IP addresses, cookies, or personal data are collected.
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-0 mb-10">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-500 ${
                step === s
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : step > s
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-800/50 text-slate-500 border border-slate-700/50'
              }`}>
                {step > s ? <Check size={12} /> : <span>{s}</span>}
                <span className="hidden sm:inline">
                  {s === 1 ? 'Details' : s === 2 ? 'Evidence' : 'Submit'}
                </span>
              </div>
              {s < 3 && (
                <div className={`w-12 h-px mx-2 transition-colors duration-500 ${
                  step > s ? 'bg-emerald-500/50' : 'bg-slate-700/50'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Form Card */}
        <div className="glass-card rounded-2xl p-8 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-sky-500/5 to-transparent rounded-full -translate-y-32 translate-x-32 pointer-events-none" />

          {/* Step 1: Incident Details */}
          {step === 1 && (
            <div className="animate-fade-in space-y-6 relative z-10">
              <div className={isTourMode && lineIndex >= 1 ? 'animate-slide-up-bounce' : ''}>
                <label className="block text-sm font-medium text-slate-300 mb-2">Incident Category</label>
                <div className="relative">
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="w-full flex items-center justify-between px-4 py-3.5 bg-slate-900/60 border border-slate-700/50 rounded-xl text-sm transition-all duration-200 hover:border-sky-500/30 focus:border-sky-500/50 focus:outline-none cursor-pointer"
                  >
                    {selectedCategory ? (
                      <div className="flex items-center gap-3">
                        <selectedCategory.icon size={18} className="text-sky-400" />
                        <span className="text-slate-200">{selectedCategory.label}</span>
                      </div>
                    ) : (
                      <span className="text-slate-500">Select an incident category...</span>
                    )}
                    <ChevronDown size={16} className={`text-slate-500 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700/50 rounded-xl shadow-2xl shadow-black/30 overflow-hidden z-20 animate-slide-down">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat.value}
                          onClick={() => { setCategory(cat.value); setDropdownOpen(false); }}
                          className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-700/50 cursor-pointer ${
                            category === cat.value ? 'bg-sky-500/10' : ''
                          }`}
                        >
                          <div className={`p-2 rounded-lg ${category === cat.value ? 'bg-sky-500/20' : 'bg-slate-700/50'}`}>
                            <cat.icon size={16} className={category === cat.value ? 'text-sky-400' : 'text-slate-400'} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-200">{cat.label}</p>
                            <p className="text-xs text-slate-500">{cat.desc}</p>
                          </div>
                          {category === cat.value && <Check size={16} className="text-sky-400 ml-auto" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={`transition-all duration-500 ${isTourMode && lineIndex < 1 ? 'opacity-0 translate-y-10 pointer-events-none absolute' : 'opacity-100 translate-y-0 relative'}`}>
                <label className="block text-sm font-medium text-slate-300 mb-2">What Happened</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  className="w-full px-4 py-3.5 bg-slate-900/60 border border-slate-700/50 rounded-xl text-sm text-slate-200 placeholder-slate-500 resize-none transition-all duration-200 hover:border-sky-500/30 focus:border-sky-500/50 focus:outline-none focus:ring-1 focus:ring-sky-500/20"
                  placeholder="Tell us what happened in your own words. You are safe here."
                />
                <p className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
                  <Lock size={10} />
                  Your words are encrypted before being stored
                </p>
              </div>

              <button
                onClick={() => setStep(2)}
                disabled={!category}
                className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold transition-all duration-500 cursor-pointer ${
                  isTourMode && lineIndex < 1 ? 'opacity-0 translate-y-10 pointer-events-none absolute' : 'opacity-100 translate-y-0 relative'
                } ${
                  category
                    ? 'bg-gradient-to-r from-sky-500 to-sky-400 text-slate-900 hover:shadow-lg hover:shadow-sky-500/25 hover:-translate-y-0.5'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Continue
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* Step 2: Evidence Upload */}
          {step === 2 && (
            <div className="animate-fade-in space-y-6 relative z-10">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Upload Evidence</label>
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={simulateFileUpload}
                  className={`relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-300 ${
                    isDragging
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-slate-700/50 hover:border-sky-500/30 hover:bg-sky-500/5'
                  }`}
                >
                  <div className={`mx-auto w-14 h-14 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                    isDragging ? 'bg-sky-500/20' : 'bg-slate-800'
                  }`}>
                    <Upload size={24} className={isDragging ? 'text-sky-400' : 'text-slate-400'} />
                  </div>
                  <p className="text-sm text-slate-300 mb-1 font-medium">
                    Drag & drop files here, or <span className="text-sky-400">click to browse</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Photos, screenshots, or documents (PNG, JPG, PDF up to 10MB)
                  </p>
                </div>

                <div className="mt-3 flex items-start gap-2 px-1">
                  <ShieldCheck size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-emerald-400/80">
                    Location data (EXIF) is automatically stripped from all uploads for your safety.
                  </p>
                </div>
              </div>

              {/* Uploaded files */}
              {files.length > 0 && (
                <div className="space-y-2 animate-fade-in">
                  {files.map((file, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-3 bg-slate-900/60 rounded-xl border border-slate-700/30 animate-slide-in-right" style={{ animationDelay: `${i * 100}ms` }}>
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 rounded-lg bg-sky-500/10">
                          <FileText size={14} className="text-sky-400" />
                        </div>
                        <span className="text-sm text-slate-300">{file}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-emerald-400 flex items-center gap-1">
                          <Check size={12} /> EXIF Stripped
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); setFiles(files.filter((_, j) => j !== i)); }}
                          className="p-1 rounded-md text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium hover:bg-slate-700 transition-all cursor-pointer"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-sky-400 text-slate-900 text-sm font-semibold hover:shadow-lg hover:shadow-sky-500/25 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
                >
                  Continue
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Review & Submit */}
          {step === 3 && (
            <div className="animate-fade-in space-y-6 relative z-10">
              <div className="bg-slate-900/60 rounded-xl p-5 border border-slate-700/30 space-y-4">
                <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <FileText size={16} className="text-sky-400" />
                  Report Summary
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Category</p>
                    <p className="text-sm text-slate-200 font-medium">
                      {selectedCategory?.label || 'Not selected'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Evidence Files</p>
                    <p className="text-sm text-slate-200 font-medium">{files.length} file(s) attached</p>
                  </div>
                </div>

                {description && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Description</p>
                    <p className="text-sm text-slate-300 leading-relaxed">{description || 'No description provided'}</p>
                  </div>
                )}
              </div>

              {/* Privacy assurance */}
              <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck size={18} className="text-emerald-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-emerald-300 mb-1">Privacy Guarantee</p>
                    <p className="text-xs text-emerald-400/70 leading-relaxed">
                      This report will be submitted with zero-knowledge encryption. Your IP address is not logged, no browser fingerprint is recorded, and all metadata is scrubbed before storage.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="px-6 py-3.5 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium hover:bg-slate-700 transition-all cursor-pointer"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-slate-900 text-sm font-bold hover:shadow-lg hover:shadow-emerald-500/25 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Encrypting & Submitting...
                    </>
                  ) : (
                    <>
                      <Lock size={16} />
                      Submit Securely
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Trust badges */}
        <div className="flex items-center justify-center gap-6 mt-8 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <Lock size={10} /> AES-256 Encrypted
          </span>
          <span className="flex items-center gap-1.5">
            <Eye size={10} /> Zero-Knowledge Architecture
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={10} /> FERPA Compliant
          </span>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   VIEW 2: COUNSELOR DASHBOARD
   ════════════════════════════════════════════════════════ */

/* ─── KPI CARD ─── */
function KPICard({ icon: Icon, label, value, sub, color, delay }) {
  const colorMap = {
    sky: 'from-sky-500/20 to-sky-500/5 border-sky-500/20 text-sky-400',
    emerald: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20 text-emerald-400',
    amber: 'from-amber-500/20 to-amber-500/5 border-amber-500/20 text-amber-400',
  };
  const iconBg = {
    sky: 'bg-sky-500/15',
    emerald: 'bg-emerald-500/15',
    amber: 'bg-amber-500/15',
  };
  return (
    <div
      className={`glass-card rounded-2xl p-6 border bg-gradient-to-br ${colorMap[color]} animate-fade-in-up`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`p-2.5 rounded-xl ${iconBg[color]}`}>
          <Icon size={20} className={colorMap[color].split(' ').pop()} />
        </div>
        <Sparkles size={14} className="text-slate-600" />
      </div>
      <p className="text-3xl font-bold text-slate-100 mb-1">{value}</p>
      <p className="text-sm text-slate-400">{label}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

/* ─── SIDEBAR ─── */
function Sidebar({ activeItem, setActiveItem }) {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'cases', label: 'Active Cases', icon: FolderOpen, badge: 5 },
    { id: 'justice', label: 'Restorative Justice', icon: Scale },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  ];

  return (
    <aside className="w-64 fixed top-16 left-0 bottom-0 glass border-r border-slate-700/50 flex flex-col z-40">
      <div className="p-4 flex-1">
        <p className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold px-3 mb-3">Navigation</p>
        <nav className="space-y-1">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveItem(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                activeItem === item.id
                  ? 'bg-sky-500/10 text-sky-300 border border-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
              {item.badge && (
                <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  activeItem === item.id
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-slate-800 text-slate-500'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-700/50">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center text-xs font-bold text-slate-900">
            SC
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-200 truncate">Dr. Sarah Chen</p>
            <p className="text-xs text-slate-500">Lead Counselor</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

/* ─── CASE ROW ─── */
function CaseRow({ caseData, index, onClick }) {
  return (
    <button
      onClick={() => onClick(caseData)}
      className="w-full flex items-center gap-4 px-5 py-4 hover:bg-slate-800/40 transition-all duration-200 border-b border-slate-700/30 last:border-b-0 cursor-pointer text-left animate-fade-in-up group"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* Case ID */}
      <div className="w-36">
        <p className="text-sm font-mono font-semibold text-slate-200 group-hover:text-sky-300 transition-colors">
          #{caseData.id}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">{caseData.timeAgo}</p>
      </div>

      {/* Category */}
      <div className="w-32">
        <p className="text-sm text-slate-300">{caseData.category}</p>
      </div>

      {/* Severity */}
      <div className="w-28">
        <SeverityBadge severity={caseData.severity} color={caseData.severityColor} />
      </div>

      {/* AI Confidence */}
      <div className="w-24">
        <div className="flex items-center gap-1.5">
          <Sparkles size={12} className="text-sky-400" />
          <span className="text-sm text-slate-300 font-medium">{caseData.aiConfidence}%</span>
        </div>
        <div className="w-16 h-1 rounded-full bg-slate-800 mt-1.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
            style={{ width: `${caseData.aiConfidence}%` }}
          />
        </div>
      </div>

      {/* Status */}
      <div className="flex-1">
        <p className="text-sm text-slate-400">{caseData.status}</p>
      </div>

      {/* Assignee */}
      <div className="w-36 text-right">
        <p className="text-sm text-slate-300">{caseData.assignee}</p>
      </div>

      {/* Arrow */}
      <ChevronRight size={16} className="text-slate-600 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
    </button>
  );
}

/* ─── RESTORATIVE JUSTICE DRAWER ─── */
function CaseDrawer({ caseData, onClose }) {
  if (!caseData) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      {/* Drawer */}
      <div className="relative w-full max-w-xl bg-slate-900 border-l border-slate-700/50 shadow-2xl shadow-black/50 animate-drawer overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-slate-900/95 backdrop-blur-sm border-b border-slate-700/50 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-lg font-bold text-slate-100">Case #{caseData.id}</h2>
              <SeverityBadge severity={caseData.severity} color={caseData.severityColor} />
            </div>
            <p className="text-sm text-slate-400">{caseData.category} · {caseData.timeAgo}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Summary */}
          <div className="glass-card rounded-xl p-5">
            <h3 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-2">Report Summary</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{caseData.summary}</p>
          </div>

          {/* AI Analysis */}
          <div className="glass-card rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-sky-400" />
              <h3 className="text-xs uppercase tracking-wider text-slate-500 font-semibold">AI Risk Analysis</h3>
            </div>
            <div className="flex items-center gap-4 mb-3">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-slate-400">Confidence Score</span>
                  <span className="text-sm font-bold text-slate-200">{caseData.aiConfidence}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-700"
                    style={{ width: `${caseData.aiConfidence}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {caseData.tags.map((tag, i) => (
                <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs text-slate-300 border border-slate-700/50">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Assigned Counselor */}
          <div className="glass-card rounded-xl p-5">
            <h3 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">Assigned Counselor</h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center text-sm font-bold text-slate-900">
                {caseData.assignee.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-200">{caseData.assignee}</p>
                <p className="text-xs text-slate-500">Specialization: Conflict Resolution</p>
              </div>
            </div>
          </div>

          {/* Restorative Justice Timeline */}
          <div className="glass-card rounded-xl p-5">
            <div className="flex items-center gap-2 mb-5">
              <Scale size={16} className="text-emerald-400" />
              <h3 className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Restorative Justice Workflow</h3>
            </div>

            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-[15px] top-2 bottom-2 w-px bg-slate-700/50" />

              <div className="space-y-0">
                {TIMELINE_STEPS.map((timelineStep, i) => (
                  <div key={i} className="relative flex gap-4 pb-6 last:pb-0 animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                    {/* Dot */}
                    <div className={`relative z-10 w-[31px] h-[31px] rounded-full border-2 flex items-center justify-center shrink-0 ${
                      timelineStep.done
                        ? 'bg-emerald-500/20 border-emerald-500/50'
                        : 'bg-slate-800 border-slate-600/50'
                    }`}>
                      {timelineStep.done ? (
                        <Check size={14} className="text-emerald-400" />
                      ) : (
                        <Circle size={8} className="text-slate-500" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 pt-0.5">
                      <p className={`text-sm font-medium ${timelineStep.done ? 'text-slate-200' : 'text-slate-400'}`}>
                        {timelineStep.label}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{timelineStep.desc}</p>
                      <p className={`text-xs mt-1 ${timelineStep.done ? 'text-emerald-400/70' : 'text-slate-600'}`}>
                        {timelineStep.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── COUNSELOR DASHBOARD ─── */
function CounselorDashboard({ isTourMode, step, lineIndex }) {
  const [activeItem, setActiveItem] = useState('dashboard');
  const [selectedCase, setSelectedCase] = useState(null);

  return (
    <div className="min-h-screen pt-16">
      <Sidebar activeItem={activeItem} setActiveItem={setActiveItem} />

      {/* Main content */}
      <main className="ml-64 p-8">
        {/* Page header */}
        <div className="flex items-center justify-between mb-8 animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Dashboard Overview</h1>
            <p className="text-sm text-slate-400 mt-1">Good afternoon, Dr. Chen. You have <span className="text-sky-400 font-medium">3 cases</span> requiring attention.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search cases..."
                className="pl-9 pr-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/50 w-64 transition-colors"
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-xl text-sm text-slate-300 hover:bg-slate-700/50 transition-colors cursor-pointer">
              <Filter size={14} />
              Filters
            </button>
          </div>
        </div>

        {/* KPI Cards (Scene 3, Line 2+) */}
        <div className={`grid grid-cols-3 gap-5 mb-8 transition-all duration-500 ${isTourMode && step === 2 && lineIndex < 1 ? 'opacity-0 translate-y-10 pointer-events-none absolute' : 'opacity-100 translate-y-0 relative'}`}>
          <KPICard
            icon={FileText}
            label="Reports This Month"
            value="12"
            sub="↑ 3 from last month"
            color="sky"
            delay={0}
          />
          <KPICard
            icon={Clock}
            label="Avg Response Time"
            value="2.4 hrs"
            sub="↓ 0.8 hrs improvement"
            color="amber"
            delay={100}
          />
          <KPICard
            icon={TrendingUp}
            label="Restorative Success"
            value="88%"
            sub="22 of 25 cases resolved"
            color="emerald"
            delay={200}
          />
        </div>

        {/* Active Cases Table (Scene 3, Line 1+) */}
        <div className={`glass-card rounded-2xl overflow-hidden border border-slate-700/30 transition-all duration-500 ${isTourMode && step === 2 && lineIndex < 0 ? 'opacity-0 translate-y-10 pointer-events-none absolute' : 'opacity-100 translate-y-0 relative animate-slide-up-bounce'}`} style={{ animationDelay: '100ms' }}>
          {/* Table header */}
          <div className="px-5 py-4 border-b border-slate-700/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-slate-200">Active Cases</h2>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 text-xs font-semibold">
                {CASES.length} active
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <AlertCircle size={12} />
              Click a case to view the Restorative Justice workflow
            </div>
          </div>

          {/* Column headers */}
          <div className="flex items-center gap-4 px-5 py-3 text-[11px] uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-700/20 bg-slate-800/20">
            <div className="w-36">Case ID</div>
            <div className="w-32">Category</div>
            <div className="w-28">Severity</div>
            <div className="w-24">AI Score</div>
            <div className="flex-1">Status</div>
            <div className="w-36 text-right">Assignee</div>
            <div className="w-4" />
          </div>

          {/* Rows */}
          {CASES.map((c, i) => (
            <CaseRow key={c.id} caseData={c} index={i} onClick={setSelectedCase} />
          ))}
        </div>
      </main>

      {/* Case Drawer */}
      {selectedCase && (
        <CaseDrawer caseData={selectedCase} onClose={() => setSelectedCase(null)} />
      )}

      {/* Scene 4: SDG Cards Overlay */}
      {isTourMode && step === 3 && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-12 animate-fade-in">
          <div className="text-center mb-16 animate-slide-up-bounce">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight text-white">Fostering Safe and Inclusive Learning Environments</h2>
          </div>
          
          {lineIndex >= 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl w-full">
              {/* SDG 3 */}
              <div className="glass-card rounded-3xl p-10 border border-slate-600/50 flex flex-col items-center text-center group transition-all duration-300 animate-zoom-bounce bg-slate-900/90 shadow-2xl">
                <div className="w-20 h-20 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-8">
                  <HeartPulse size={40} className="text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-100 mb-3">SDG 3</h3>
                <p className="text-sm text-slate-400 font-medium">Good Health and Well-being</p>
              </div>
              
              {/* SDG 4 */}
              <div className="glass-card rounded-3xl p-10 border border-slate-600/50 flex flex-col items-center text-center group transition-all duration-300 animate-zoom-bounce delay-100 bg-slate-900/90 shadow-2xl">
                <div className="w-20 h-20 rounded-2xl bg-sky-500/10 flex items-center justify-center mb-8">
                  <BookOpen size={40} className="text-sky-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-100 mb-3">SDG 4</h3>
                <p className="text-sm text-slate-400 font-medium">Quality Education</p>
              </div>
              
              {/* SDG 16 */}
              <div className="glass-card rounded-3xl p-10 border border-slate-600/50 flex flex-col items-center text-center group transition-all duration-300 animate-zoom-bounce delay-200 bg-slate-900/90 shadow-2xl">
                <div className="w-20 h-20 rounded-2xl bg-amber-500/10 flex items-center justify-center mb-8">
                  <Building2 size={40} className="text-amber-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-100 mb-3">SDG 16</h3>
                <p className="text-sm text-slate-400 font-medium">Peace, Justice &amp; Strong Institutions</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   SPLASH SCREEN
   ════════════════════════════════════════════════════════ */

function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [exiting, setExiting] = useState(false);

  /*
    Phase 0: "BraveSpace AI" logo               (0 – 3s)
    Phase 1: "An Anonymous Bullying..."          (3 – 7s)
    Phase 2: "BraveSpace AI provides a secure…"  (7 – 11s)
    Phase 3: "It empowers students…"             (11 – 15.5s)
    Exit                                          (15.5 – 16.1s)
  */
  useEffect(() => {
    const goToPhase = (p, at) =>
      setTimeout(() => {
        setTransitioning(true);
        setTimeout(() => {
          setPhase(p);
          setTransitioning(false);
        }, 500);
      }, at);

    const timers = [
      goToPhase(1, 3000),
      goToPhase(2, 7000),
      goToPhase(3, 11000),
      setTimeout(() => setExiting(true), 15500),
      setTimeout(() => onComplete(), 16100),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  // Floating particles
  const particles = [
    { left: '20%', top: '30%', size: 4, delay: '0.3s' },
    { left: '75%', top: '25%', size: 3, delay: '0.5s' },
    { left: '60%', top: '65%', size: 5, delay: '0.7s' },
    { left: '30%', top: '70%', size: 3, delay: '0.9s' },
    { left: '85%', top: '50%', size: 4, delay: '0.4s' },
    { left: '15%', top: '55%', size: 3, delay: '0.6s' },
    { left: '50%', top: '20%', size: 4, delay: '0.8s' },
    { left: '40%', top: '80%', size: 3, delay: '1.0s' },
  ];

  const renderPhase = () => {
    switch (phase) {
      case 0:
        return (
          <div className="flex flex-col items-center">
            <div className="splash-text-reveal mb-3">
              <h1 className="text-5xl font-extrabold tracking-tight">
                <span className="gradient-text">BraveSpace</span>{' '}
                <span className="text-slate-200 font-light">AI</span>
              </h1>
            </div>
            <p className="splash-tagline text-sm text-slate-400 tracking-wide text-center max-w-xs leading-relaxed">
              Anonymous Reporting &amp; Restorative Justice
              <br />
              <span className="text-sky-400/70 text-xs mt-1 inline-block">
                Creating safer spaces, together.
              </span>
            </p>
          </div>
        );

      case 1:
        return (
          <div className="flex flex-col items-center max-w-2xl px-6 splash-phase-in">
            <p className="text-2xl sm:text-3xl font-semibold text-center leading-relaxed text-slate-200">
              An Anonymous Bullying Reporting and{' '}
              <span className="gradient-text">Restorative Justice</span>{' '}
              Management System
            </p>
          </div>
        );

      case 2:
        return (
          <div className="flex flex-col items-center max-w-2xl px-6 splash-phase-in">
            <p className="text-xl sm:text-2xl font-medium text-center leading-relaxed text-slate-300">
              <span className="gradient-text font-bold">BraveSpace AI</span>{' '}
              provides a secure,{' '}
              <span className="text-sky-400">fully encrypted</span>{' '}
              platform designed specifically for schools.
            </p>
          </div>
        );

      case 3:
        return (
          <div className="flex flex-col items-center max-w-2xl px-6 splash-phase-in">
            <p className="text-lg sm:text-xl font-normal text-center leading-relaxed text-slate-300/90">
              It empowers students to voice their concerns with{' '}
              <span className="text-emerald-400 font-medium">complete confidence</span>,
              ensuring their true identities remain protected while vital safety
              details are safely forwarded to{' '}
              <span className="text-sky-400 font-medium">administrative authorities</span>.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden ${
        exiting ? 'splash-exit' : ''
      }`}
      style={{
        background: 'radial-gradient(ellipse at center, #0f1a2e 0%, #020617 70%)',
      }}
    >
      {/* Ambient gradient orbs */}
      <div className="absolute w-[500px] h-[500px] rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.3) 0%, transparent 70%)',
          top: '20%',
          left: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      />
      <div className="absolute w-[400px] h-[400px] rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(74,222,128,0.25) 0%, transparent 70%)',
          bottom: '20%',
          right: '25%',
          transform: 'translate(50%, 50%)',
        }}
      />

      {/* Floating particles */}
      {particles.map((p, i) => (
        <div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            background: i % 2 === 0
              ? 'rgba(56, 189, 248, 0.6)'
              : 'rgba(74, 222, 128, 0.6)',
            animation: `splash-particles 2s ease-out ${p.delay} forwards`,
            opacity: 0,
          }}
        />
      ))}

      {/* Phase content with crossfade */}
      <div className="relative flex items-center justify-center min-h-[140px]">
        <div
          className="transition-all duration-500 ease-in-out"
          style={{
            opacity: transitioning ? 0 : 1,
            transform: transitioning ? 'translateY(12px)' : 'translateY(0)',
            filter: transitioning ? 'blur(4px)' : 'blur(0)',
          }}
        >
          {renderPhase()}
        </div>
      </div>

      {/* Progress dots */}
      <div className="absolute bottom-12 flex items-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`rounded-full transition-all duration-500 ${
              phase === i
                ? 'w-6 h-1.5 bg-gradient-to-r from-sky-400 to-emerald-400'
                : phase > i
                  ? 'w-1.5 h-1.5 bg-sky-400/40'
                  : 'w-1.5 h-1.5 bg-slate-700'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   EXPLAINER VIDEO SEQUENCE (SCENES 1-4)
   ════════════════════════════════════════════════════════ */

function ExplainerOverlay({ step, lineIndex }) {
  const activeSubtitle = SUBTITLES[step]?.[lineIndex]?.text;

  // Only render full screen overlay for Scene 1 (step 0) and Outro (step 4)
  const isConceptualScene = step === 0 || step === 4;

  return (
    <div className={`fixed inset-0 z-[90] flex flex-col overflow-hidden pointer-events-none ${isConceptualScene ? 'bg-slate-950 text-slate-100 animate-fade-in pointer-events-auto' : ''}`}>
      
      {isConceptualScene && (
        <>
          {/* Background gradients */}
          <div className="absolute inset-0 grid-pattern opacity-50 pointer-events-none" />
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-sky-500/10 rounded-full blur-[100px] pointer-events-none -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none translate-y-1/2 -translate-x-1/2" />
        </>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative z-10 px-6 pt-12 pb-32 overflow-y-auto pointer-events-none">
        
        {/* SCENE 1: THE PROBLEM */}
        {step === 0 && (
          <div className="flex-1 flex flex-col max-w-6xl mx-auto w-full items-center justify-center animate-fade-in relative h-full">
            {/* Cyberbullying Bubbles (Line 2) */}
            {lineIndex >= 2 && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
                <div className="absolute top-[25%] left-[15%] px-5 py-3 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-2xl animate-bubble-1 backdrop-blur-sm text-lg font-medium shadow-lg shadow-rose-500/10">You're a loser</div>
                <div className="absolute top-[40%] right-[20%] px-5 py-3 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-2xl animate-bubble-2 backdrop-blur-sm text-lg font-medium shadow-lg shadow-rose-500/10">Nobody likes you</div>
                <div className="absolute top-[60%] left-[25%] px-5 py-3 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-2xl animate-bubble-3 backdrop-blur-sm text-lg font-medium shadow-lg shadow-rose-500/10">Watch your back</div>
                <div className="absolute top-[20%] right-[30%] px-5 py-3 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-2xl animate-bubble-4 backdrop-blur-sm text-lg font-medium shadow-lg shadow-rose-500/10">Leave us alone</div>
              </div>
            )}
            
            {/* Silhouette */}
            <div className="w-56 h-56 mb-16 relative animate-zoom-bounce">
              <div className="absolute inset-0 bg-rose-500/10 rounded-full blur-3xl" />
              <UserX size={224} className="text-slate-800 drop-shadow-[0_0_15px_rgba(0,0,0,0.8)]" />
              <Smartphone size={80} className={`absolute bottom-4 right-4 text-slate-600 drop-shadow-lg ${lineIndex >= 3 ? 'animate-pulse text-rose-400' : ''}`} />
            </div>

            {/* Text on Screen (Line 1) */}
            {lineIndex >= 1 && (
              <h2 className="text-5xl md:text-7xl font-bold tracking-tight text-slate-200 mb-6 text-center animate-slide-up-bounce">
                Traditional reporting channels <br/> are <span className="text-rose-400">intimidating.</span>
              </h2>
            )}
          </div>
        )}

        {/* OUTRO SCREEN */}
        {step === 4 && (
          <div className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto w-full h-full pb-20 animate-fade-in">
            <div className="w-28 h-28 rounded-[2rem] bg-gradient-to-br from-sky-400 via-sky-500 to-emerald-400 flex items-center justify-center shadow-2xl shadow-sky-500/20 mb-10 animate-zoom-bounce">
              <ShieldCheck size={56} className="text-slate-900" />
            </div>
            
            <h1 className="text-6xl md:text-8xl font-extrabold tracking-tight mb-8 animate-slide-up-bounce delay-100">
              <span className="gradient-text">BraveSpace</span>{' '}
              <span className="text-slate-200 font-light">AI</span>
            </h1>
            
            <p className="text-2xl text-slate-400 font-light mb-16 tracking-wide text-center max-w-3xl leading-relaxed animate-slide-up-bounce delay-200">
              Transforming reporting into a catalyst for institutional healing and student peace of mind.
            </p>

            <div className="flex items-center gap-8 text-base text-slate-500 animate-slide-up-bounce delay-300">
              <span className="flex items-center gap-2.5 px-6 py-3 rounded-full border border-slate-700/50 bg-slate-800/30 backdrop-blur">
                <Lock size={18} className="text-sky-400" /> Secure
              </span>
              <span className="flex items-center gap-2.5 px-6 py-3 rounded-full border border-slate-700/50 bg-slate-800/30 backdrop-blur">
                <Eye size={18} className="text-emerald-400" /> Anonymous
              </span>
              <span className="flex items-center gap-2.5 px-6 py-3 rounded-full border border-slate-700/50 bg-slate-800/30 backdrop-blur">
                <Scale size={18} className="text-amber-400" /> Restorative
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Cinematic Subtitles overlay */}
      <div className="absolute bottom-12 left-0 right-0 flex justify-center px-12 z-50 pointer-events-none">
        <div className="max-w-5xl w-full text-center">
          {activeSubtitle && (
            <p key={activeSubtitle} className="text-xl md:text-2xl font-medium text-white/95 bg-slate-900/70 backdrop-blur-lg border border-slate-700/60 inline-block px-10 py-5 rounded-2xl shadow-2xl animate-fade-in-up leading-relaxed drop-shadow-md tracking-wide">
              {activeSubtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState('student');
  const [appState, setAppState] = useState('explainer'); // Default to explainer for recording!

  const [step, setStep] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);

  const handleNext = useCallback(() => {
    if (step >= SUBTITLES.length) return;
    
    // Advance subtitle line if more exist in current scene
    if (lineIndex < SUBTITLES[step].length - 1) {
      setLineIndex(i => i + 1);
    } else {
      // Otherwise move to next scene
      if (step < 4) {
        setStep(s => s + 1);
        setLineIndex(0);
      } else {
        setAppState('app');
      }
    }
  }, [step, lineIndex]);

  const prevStep = useCallback(() => {
    // Go back a subtitle line
    if (lineIndex > 0) {
      setLineIndex(i => i - 1);
    } else {
      // Go back a scene
      if (step > 0) {
        setStep(s => s - 1);
        setLineIndex(SUBTITLES[step - 1].length - 1);
      }
    }
  }, [step, lineIndex]);

  // Keyboard navigation for Tour (Still keeping this as a manual override)
  useEffect(() => {
    if (appState !== 'explainer') return;
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') prevStep();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appState, handleNext, prevStep]);

  // Autoplay Tour Logic based on Subtitle Durations
  useEffect(() => {
    if (appState !== 'explainer' || step >= SUBTITLES.length) return;
    
    const currentSubtitle = SUBTITLES[step]?.[lineIndex];
    if (!currentSubtitle) return;
    
    const durationMs = (currentSubtitle.end - currentSubtitle.start) * 1000;
    
    const timerId = setTimeout(() => {
      handleNext();
    }, durationMs);
    
    return () => clearTimeout(timerId);
  }, [appState, step, lineIndex, handleNext]);

  const handleSplashComplete = useCallback(() => {
    setAppState('explainer');
  }, []);

  const isTourMode = appState === 'explainer' && step > 0 && step < 4;
  
  // Determine which component to show during the tour
  const activeView = isTourMode 
    ? (step === 1 ? 'student' : 'counselor') 
    : view;

  return (
    <>
      {appState === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}
      
      {appState === 'explainer' && (
        <ExplainerOverlay step={step} lineIndex={lineIndex} />
      )}

      {/* Main App Background (Visible in normal app or during tour scenes) */}
      <div
        className={`grid-pattern min-h-screen transition-opacity duration-700 ${
          appState === 'app' || isTourMode
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none absolute inset-0'
        }`}
      >
        <Navbar view={activeView} setView={setView} />

        <div className="transition-opacity duration-500">
          {activeView === 'student' ? (
            <StudentPortal isTourMode={isTourMode} lineIndex={lineIndex} />
          ) : (
            <CounselorDashboard isTourMode={isTourMode} step={step} lineIndex={lineIndex} />
          )}
        </div>
      </div>
    </>
  );
}
