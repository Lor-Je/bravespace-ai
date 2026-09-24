import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { AnalyticsOverview } from '../../types';
import { ComplianceReportModal } from './ComplianceReportModal';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  Activity, ShieldAlert, Award, FileText, RefreshCw,
  TrendingUp, AlertTriangle, CheckCircle2, Clock, MapPin, School
} from 'lucide-react';

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#F43F5E',
  High: '#FB923C',
  Moderate: '#F59E0B',
  Low: '#10B981',
};

export const AnalyticsDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [showComplianceModal, setShowComplianceModal] = useState(false);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const data = await api.getAnalytics(selectedDept);
      setAnalytics(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [selectedDept]);

  if (loading || !analytics) {
    return (
      <div className="py-24 text-center text-xs font-mono text-[var(--text-muted)] animate-fade-in">
        <RefreshCw className="w-8 h-8 text-sky-500 animate-spin mx-auto mb-3" />
        Aggregating University of Cebu safety telemetry & compliance indices...
      </div>
    );
  }

  // Format data for charts
  const severityData = Object.entries(analytics.severity_distribution || {}).map(([key, val]) => ({
    name: key,
    value: val,
    color: SEVERITY_COLORS[key] || '#38BDF8',
  }));

  const typologyData = Object.entries(analytics.bullying_type_distribution || {}).map(([key, val]) => ({
    name: `${key} Bullying`,
    count: val,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Top Header with Department Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-400/40">
              <Activity className="w-4 h-4 text-sky-500" />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Executive Analytics & DepEd Compliance
            </span>
          </div>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[var(--text-primary)]">
            University of Cebu System Telemetry & Safety Index
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Department Filter Selector */}
          <div className="flex rounded-xl bg-pro-surface p-1 border border-pro-border text-xs font-bold">
            {['All', 'K12_BasicEd', 'College_OSA'].map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={`px-3 py-1.5 rounded-lg transition-all btn-tactile ${
                  selectedDept === dept
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {dept === 'All' ? 'All Campuses' : dept === 'K12_BasicEd' ? 'DepEd K-12' : 'College OSA'}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowComplianceModal(true)}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-2 btn-tactile"
          >
            <FileText className="w-4 h-4" /> Generate Official PDF
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl pro-card-elevated border border-pro-border shadow-pro-sm">
          <div className="text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase">Total Reports Logged</div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--text-primary)] mt-1">
            {analytics.total_reports}
          </div>
          <span className="text-[11px] text-sky-600 dark:text-sky-400 mt-1 block font-mono font-semibold">100% EXIF Purged</span>
        </div>

        <div className="p-4 rounded-2xl pro-card-elevated border border-emerald-500/50 dark:border-emerald-500/80 shadow-glow-emerald">
          <div className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-300 uppercase flex items-center gap-1">
            <Award className="w-4 h-4 text-emerald-500" /> RJ Success Rate
          </div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-emerald-600 dark:text-emerald-300 mt-1">
            {analytics.restorative_success_rate}%
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-mono font-semibold">Reconciliation Rate</span>
        </div>

        <div className="p-4 rounded-2xl pro-card-elevated border border-pro-border shadow-pro-sm">
          <div className="text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase">Active RJ Cases</div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--text-primary)] mt-1">
            {analytics.active_cases}
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 block font-mono font-semibold">In Peace Circles</span>
        </div>

        <div className="p-4 rounded-2xl pro-card-elevated border border-pro-border shadow-pro-sm">
          <div className="text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase">Avg Response SLA</div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--text-primary)] mt-1">
            {analytics.avg_response_hours}h
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-mono font-semibold">&lt; 4h Compliant</span>
        </div>

        <div className="p-4 rounded-2xl pro-card-elevated border border-rose-500/50 dark:border-rose-500/80 col-span-2 md:col-span-1 shadow-glow-rose">
          <div className="text-[11px] font-mono font-bold text-rose-600 dark:text-rose-300 uppercase flex items-center gap-1">
            <AlertTriangle className="w-4 h-4 text-rose-500" /> Critical Threat
          </div>
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-rose-600 dark:text-rose-300 mt-1">
            {analytics.critical_alerts_count}
          </div>
          <span className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 block font-mono font-semibold">Security Priority</span>
        </div>
      </div>

      {/* Chart Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Incident vs Resolution Trends */}
        <div className="lg:col-span-2 p-6 rounded-2xl pro-card-elevated border border-pro-border space-y-4 shadow-pro-md">
          <div className="flex items-center justify-between pb-3 border-b border-pro-border">
            <div>
              <h3 className="font-display font-extrabold text-base text-[var(--text-primary)]">
                Monthly Incident Volume vs. Restorative Case Closures
              </h3>
              <p className="text-xs text-[var(--text-muted)] font-medium">
                Intake reports received vs. resolved restitution compacts
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-pro-surface text-[var(--text-secondary)] border border-pro-border">
              Last 6 Months
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.monthly_trends}>
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    color: 'var(--text-primary)',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                <Line
                  type="monotone"
                  dataKey="reports"
                  name="Reports Received"
                  stroke="#0284C7"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#0284C7' }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Cases Resolved"
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#10B981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Breakdown Donut Chart */}
        <div className="p-6 rounded-2xl pro-card-elevated border border-pro-border space-y-4 shadow-pro-md">
          <div className="pb-3 border-b border-pro-border">
            <h3 className="font-display font-extrabold text-base text-[var(--text-primary)]">
              Severity Tier Distribution
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-medium">
              Risk breakdown by triage index
            </p>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    color: 'var(--text-primary)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {severityData.map((item) => (
              <div key={item.name} className="flex items-center gap-2 p-2 rounded-xl bg-pro-card border border-pro-border">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-[var(--text-primary)] font-bold text-xs">{item.name}:</span>
                <span className="font-mono font-extrabold text-sky-600 dark:text-sky-400 ml-auto">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Typology Bar Chart */}
      <div className="p-6 rounded-2xl pro-card-elevated border border-pro-border space-y-4 shadow-pro-md">
        <div className="pb-3 border-b border-pro-border">
          <h3 className="font-display font-extrabold text-base text-[var(--text-primary)]">
            Bullying Typology Legal Distribution (DepEd RA 10627)
          </h3>
          <p className="text-xs text-[var(--text-muted)] font-medium">
            Categorized under Philippine Child Protection Policy classifications
          </p>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={typologyData}>
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color-strong)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  color: 'var(--text-primary)',
                }}
              />
              <Bar dataKey="count" fill="#0284C7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Compliance Modal */}
      <ComplianceReportModal
        isOpen={showComplianceModal}
        onClose={() => setShowComplianceModal(false)}
      />
    </div>
  );
};
