import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { AuditLog } from '../../types';
import { Shield, RefreshCw, Filter, Clock, MapPin, User, Activity } from 'lucide-react';

export const AuditLogViewer: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState<string>('All');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await api.getAuditLogs(moduleFilter);
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [moduleFilter]);

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-sky-500" />
            Security & Compliance Audit Log
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Immutable audit trail tracking system operations, status changes, and restorative justice actions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="All">All Modules</option>
            <option value="CASE_MANAGEMENT">Case Management</option>
            <option value="RESTORATIVE_JUSTICE">Restorative Justice</option>
            <option value="COMPLIANCE">Compliance & PDFs</option>
            <option value="STAFF_MANAGEMENT">Staff & Access</option>
            <option value="AUTH">Authentication</option>
          </select>

          <button
            onClick={fetchLogs}
            className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            title="Refresh Audit Logs"
          >
            <RefreshCw className={`w-4 h-4 text-sky-500 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400 font-mono">
            <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto mb-2" />
            Loading audit records...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 uppercase font-semibold text-[11px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Module</th>
                  <th className="p-4">IP Address</th>
                  <th className="p-4">Event Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-4 text-slate-500 dark:text-slate-400 whitespace-nowrap text-xs font-mono">
                      {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                    </td>

                    <td className="p-4 font-medium text-slate-900 dark:text-white">
                      {log.user_email || 'System'}
                    </td>

                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {log.action}
                      </span>
                    </td>

                    <td className="p-4 text-slate-600 dark:text-slate-400 text-xs">
                      {log.module}
                    </td>

                    <td className="p-4 text-slate-400 font-mono text-xs">
                      {log.ip_address}
                    </td>

                    <td className="p-4 text-slate-700 dark:text-slate-300 max-w-sm truncate text-xs">
                      {log.details || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};