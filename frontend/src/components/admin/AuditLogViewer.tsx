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
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-extrabold text-xl text-white flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-sky-400" />
            System Security & Compliance Audit Log
          </h3>
          <p className="text-xs text-slate-300 mt-1 font-medium">
            Immutable audit trail tracking system interactions, status updates, restorative justice actions, and exports across the University of Cebu platform.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-4 py-2 rounded-xl pro-input text-xs font-mono font-bold"
          >
            <option value="All">All Audit Modules</option>
            <option value="CASE_MANAGEMENT">Case Management</option>
            <option value="RESTORATIVE_JUSTICE">Restorative Justice</option>
            <option value="COMPLIANCE">Compliance & PDFs</option>
            <option value="STAFF_MANAGEMENT">Staff & Access</option>
            <option value="AUTH">Authentication</option>
          </select>

          <button
            onClick={fetchLogs}
            className="p-2.5 rounded-xl bg-pro-card hover:bg-pro-surface border border-pro-border hover:border-sky-400 text-slate-200 hover:text-white transition-all btn-tactile"
            title="Refresh Audit Logs"
          >
            <RefreshCw className={`w-4 h-4 text-sky-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl pro-card-elevated overflow-hidden shadow-pro-md border border-pro-border">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-300 font-mono">
            <RefreshCw className="w-6 h-6 text-sky-400 animate-spin mx-auto mb-2" />
            Querying audit log ledger...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D1A] text-slate-300 uppercase font-mono font-bold text-[11px] tracking-wider border-b border-pro-border">
                <tr>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Module</th>
                  <th className="p-4">IP Address</th>
                  <th className="p-4">Event Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pro-border">
                {logs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-pro-surface transition-colors font-mono">
                    <td className="p-4 text-slate-300 whitespace-nowrap text-xs font-semibold">
                      {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                    </td>

                    <td className="p-4 font-sans font-bold text-white">
                      {log.user_email || 'System'}
                    </td>

                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-full border border-sky-500/60 bg-sky-950 text-[10px] font-extrabold text-sky-300">
                        {log.action}
                      </span>
                    </td>

                    <td className="p-4 text-slate-200 font-sans text-xs font-medium">
                      {log.module}
                    </td>

                    <td className="p-4 text-slate-300 text-xs">
                      {log.ip_address}
                    </td>

                    <td className="p-4 font-sans text-slate-100 max-w-sm truncate text-xs font-medium">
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
