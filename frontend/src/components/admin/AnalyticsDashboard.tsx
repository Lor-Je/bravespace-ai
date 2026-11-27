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
      <div className="py-24 text-center text-xs font-mono text-slate-400 animate-fade-in">
        <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto mb-3" />
        Aggregating campus safety data...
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
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      
      {/* Top Header with Department Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
              Executive Analytics & DepEd Oversight
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Safety Telemetry & Restorative Metrics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Systemwide incident trends, restorative justice resolution rates, and compliance indicators.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Department Filter Pills */}
          <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1 text-xs font-medium">
            {['All', 'K12_BasicEd', 'College_OSA'].map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={`px-3 py-1.5 rounded-md transition-all ${
                  selectedDept === dept
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {dept === 'All' ? 'All Campuses' : dept === 'K12_BasicEd' ? 'DepEd K-12' : 'College OSA'}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowComplianceModal(true)}
            className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" /> Generate Report PDF
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Reports</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.total_reports}
          </div>
          <span className="text-[11px] text-slate-400 block">Logged incidents</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <Award className="w-3.5 h-3.5" /> RJ Success Rate
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {analytics.restorative_success_rate}%
          </div>
          <span className="text-[11px] text-slate-400 block">Reconciliation pacts</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Cases</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.active_cases}
          </div>
          <span className="text-[11px] text-slate-400 block">In peace circles</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Avg Intake SLA</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.avg_response_hours}h
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block">&lt; 4h Compliant</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 col-span-2 md:col-span-1 shadow-sm space-y-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> High Threat
          </div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
            {analytics.critical_alerts_count}
          </div>
          <span className="text-[11px] text-slate-400 block">Security priority</span>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Incident vs Resolution Trends */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                Monthly Intake Volume vs. Restorative Case Closures
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Intake reports received vs. resolved restitution compacts
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              6-Month View
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.monthly_trends}>
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line
                  type="monotone"
                  dataKey="reports"
                  name="Reports Received"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#0284C7' }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Cases Resolved"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#10B981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Breakdown Donut Chart */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
              Severity Distribution
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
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
                  outerRadius={68}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#FFFFFF',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {severityData.map((item) => (
              <div key={item.name} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-slate-700 dark:text-slate-300 font-medium text-xs">{item.name}:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white ml-auto">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Typology Bar Chart */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
            Bullying Typology Distribution (DepEd RA 10627)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Incidents categorized under Philippine Child Protection Policy classifications
          </p>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={typologyData}>
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.95)',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#FFFFFF',
                }}
              />
              <Bar dataKey="count" fill="#0284C7" radius={[4, 4, 0, 0]} />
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