import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { CaseSummary } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { CaseDetailModal } from './CaseDetailModal';
import {
  Search, Filter, Clock, Eye, AlertTriangle, CheckCircle2,
  RefreshCw, School, Shield, User, ArrowUpRight, Sparkles,
  Inbox, FileText, ChevronRight
} from 'lucide-react';

interface CaseQueueProps {
  initialDepartment?: string;
}

export const CaseQueue: React.FC<CaseQueueProps> = ({
  initialDepartment = 'All',
}) => {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState(initialDepartment);

  const fetchCases = async () => {
    setLoading(true);
    try {
      const data = await api.listCases({
        department: departmentFilter,
        status: statusFilter,
        severity: severityFilter,
      });
      setCases(data);
    } catch (err) {
      console.error('Failed to fetch cases', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, [statusFilter, severityFilter, departmentFilter]);

  // Client-side search filtering
  const filteredCases = cases.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.anonymous_token.toLowerCase().includes(q) ||
      (c.title && c.title.toLowerCase().includes(q)) ||
      c.bullying_type.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
    );
  });

  // Calculate high-contrast stats
  const totalCount = cases.length;
  const criticalCount = cases.filter((c) => c.severity_level === 'Critical' || c.threat_score >= 80).length;
  const activeCount = cases.filter((c) => c.case_status !== 'RESOLVED').length;
  const resolvedCount = cases.filter((c) => c.case_status === 'RESOLVED').length;
  const criticalIncident = cases.find((c) => c.severity_level === 'Critical' || c.threat_score >= 80);

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Module 3.6: Real-Time Incoming Notification Alert */}
      {criticalIncident && (
        <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-500 shadow-glow-rose flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-scale-in">
          <div className="flex items-start sm:items-center gap-3">
            <span className="flex h-3 w-3 rounded-full bg-rose-400 shadow-glow-rose animate-pulse shrink-0 mt-1 sm:mt-0" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-extrabold text-[10px] text-rose-200 bg-rose-900/90 px-2 py-0.5 rounded border border-rose-400">
                  REAL-TIME ALERT (MODULE 3.6)
                </span>
                <span className="font-bold text-xs text-white">
                  Incoming High-Priority Incident: {criticalIncident.anonymous_token}
                </span>
                <span className="text-[11px] font-mono text-rose-300">
                  • Threat Index: {criticalIncident.threat_score}/100
                </span>
              </div>
              <p className="text-xs text-rose-200/90 mt-1">
                AI Triage classified as <strong>{criticalIncident.bullying_type} Bullying</strong>. Expedited counselor intake required under RA 10627.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedCaseId(criticalIncident.case_id)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs transition-all shadow-glow-rose self-start sm:self-center shrink-0 flex items-center gap-1.5 btn-tactile"
          >
            <Eye className="w-3.5 h-3.5" /> Inspect Incident Now
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-sky-950 text-sky-300 border border-sky-500 shadow-glow-sky">
              <Inbox className="w-4 h-4 text-sky-400" />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
              Guidance Counselor Case Docket
            </span>
          </div>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white">
            Incident Triage & Restorative Justice Queue
          </h2>
        </div>

        <button
          onClick={fetchCases}
          className="px-4 py-2 rounded-xl bg-pro-card hover:bg-pro-surface border border-pro-border hover:border-sky-400 text-white font-bold text-xs transition-all flex items-center gap-2 self-start sm:self-center shadow-pro-sm btn-tactile"
        >
          <RefreshCw className={`w-4 h-4 text-sky-400 ${loading ? 'animate-spin' : ''}`} />
          Refresh Docket
        </button>
      </div>

      {/* KPI Metric Summary Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl pro-card-elevated border border-pro-border shadow-pro-sm">
          <span className="text-slate-400 block text-xs font-mono font-bold uppercase">Total Incidents</span>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-white mt-1">
            {totalCount}
          </div>
          <span className="text-[11px] text-sky-400 mt-1 block font-mono font-semibold">100% EXIF Scrubbed</span>
        </div>

        <div className="p-4 rounded-2xl pro-card-elevated border border-rose-500/80 shadow-glow-rose">
          <div className="text-rose-300 flex items-center gap-1.5 text-xs font-mono font-bold uppercase">
            <AlertTriangle className="w-4 h-4 text-rose-400" /> Critical Escort
          </div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-rose-200 mt-1">
            {criticalCount}
          </div>
          <span className="text-[11px] text-rose-300 mt-1 block font-mono font-semibold">High Threat Index</span>
        </div>

        <div className="p-4 rounded-2xl pro-card-elevated border border-amber-500/80">
          <div className="text-amber-300 flex items-center gap-1.5 text-xs font-mono font-bold uppercase">
            <Clock className="w-4 h-4 text-amber-400" /> Active RJ Cases
          </div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-amber-200 mt-1">
            {activeCount}
          </div>
          <span className="text-[11px] text-amber-300 mt-1 block font-mono font-semibold">In Pre-Conference / Circle</span>
        </div>

        <div className="p-4 rounded-2xl pro-card-elevated border border-emerald-500/80 shadow-glow-emerald">
          <div className="text-emerald-300 flex items-center gap-1.5 text-xs font-mono font-bold uppercase">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Closed Cases
          </div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-emerald-200 mt-1">
            {resolvedCount}
          </div>
          <span className="text-[11px] text-emerald-300 mt-1 block font-mono font-semibold">Compact Fulfilled</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl pro-card-elevated border border-pro-border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-pro-sm">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by token, title, campus, or typology..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl pro-input text-xs"
          />
          <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-3" />
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl pro-input text-xs font-bold"
          >
            <option value="All">All UC Departments</option>
            <option value="K12_BasicEd">DepEd K-12 Basic Ed</option>
            <option value="College_OSA">College / OSA</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl pro-input text-xs font-bold"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="PRE_CONFERENCE">Pre-Conference</option>
            <option value="MEDIATION_ACTIVE">Mediation Active</option>
            <option value="AGREEMENT_MONITORING">Agreement Monitoring</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl pro-input text-xs font-bold"
          >
            <option value="ALL">All Severities</option>
            <option value="Critical">Critical Threat</option>
            <option value="High">High Risk</option>
            <option value="Moderate">Moderate</option>
            <option value="Low">Low Risk</option>
          </select>
        </div>
      </div>

      {/* Case List Cards */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-300 font-mono">
          <RefreshCw className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
          Querying confidential case records...
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="py-16 text-center rounded-2xl pro-card-elevated border border-pro-border p-8">
          <Inbox className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h4 className="font-display font-extrabold text-base text-white">No Incident Cases Found</h4>
          <p className="text-xs text-slate-300 mt-1">
            Try adjusting your search criteria or filter selections.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCases.map((c) => (
            <div
              key={c.case_id}
              onClick={() => setSelectedCaseId(c.case_id)}
              className="p-5 rounded-2xl pro-card-elevated border border-pro-border hover:border-sky-400 transition-all cursor-pointer shadow-pro-sm flex flex-col md:flex-row md:items-center justify-between gap-4 btn-tactile group"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono font-extrabold text-xs text-sky-300 bg-sky-950 px-2.5 py-0.5 rounded-md border border-sky-500">
                    {c.anonymous_token}
                  </span>
                  <SeverityBadge severity={c.severity_level} threatScore={c.threat_score} size="sm" />
                  <span className="text-xs text-slate-400 font-mono font-semibold">
                    {new Date(c.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>

                <h3 className="font-display font-extrabold text-base text-white group-hover:text-sky-300 transition-colors truncate">
                  {c.title || `${c.bullying_type} Bullying Incident`}
                </h3>

                <div className="flex items-center gap-3 text-xs text-slate-300 flex-wrap font-medium">
                  <span>{c.bullying_type} Bullying</span>
                  <span>•</span>
                  <span>Zone: {c.location}</span>
                  <span>•</span>
                  <span className="font-mono text-sky-400">{c.routed_department === 'K12_BasicEd' ? 'DepEd K-12' : 'College OSA'}</span>
                </div>
              </div>

              {/* Status and Action Arrow */}
              <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${
                  c.case_status === 'RESOLVED'
                    ? 'bg-emerald-950 text-emerald-200 border-emerald-400 shadow-glow-emerald'
                    : c.case_status === 'AGREEMENT_MONITORING'
                    ? 'bg-sky-950 text-sky-200 border-sky-400 shadow-glow-sky'
                    : 'bg-amber-950 text-amber-200 border-amber-400'
                }`}>
                  {c.case_status.replace(/_/g, ' ')}
                </span>
                <div className="p-2 rounded-xl bg-pro-surface group-hover:bg-sky-600 group-hover:text-white text-slate-300 transition-all">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Case Detail EMR Modal */}
      {selectedCaseId && (
        <CaseDetailModal
          caseId={selectedCaseId}
          isOpen={true}
          onClose={() => {
            setSelectedCaseId(null);
            fetchCases();
          }}
        />
      )}
    </div>
  );
};
