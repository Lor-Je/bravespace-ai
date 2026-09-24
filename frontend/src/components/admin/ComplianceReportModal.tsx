import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { ComplianceHistoryItem } from '../../types';
import {
  FileText, Download, CheckCircle2, AlertCircle, RefreshCw,
  Sparkles, Calendar, School, ShieldCheck, X
} from 'lucide-react';

interface ComplianceReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ComplianceReportModal: React.FC<ComplianceReportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [reportType, setReportType] = useState<'DEPED_RA10627' | 'COLLEGE_OSA'>('DEPED_RA10627');
  const [reportPeriod, setReportPeriod] = useState<string>('SY 2025-2026 Quarter 1');
  const [schoolId, setSchoolId] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [generatedPdf, setGeneratedPdf] = useState<any>(null);
  const [schools, setSchools] = useState<any[]>([]);
  const [history, setHistory] = useState<ComplianceHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchSchools = async () => {
    try {
      const data = await api.listSchools();
      setSchools(data);
      if (data.length > 0) setSchoolId(data[0].school_id);
    } catch {}
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await api.listComplianceHistory();
      setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSchools();
      fetchHistory();
    }
  }, [isOpen]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await api.generateCompliancePDF({
        school_id: schoolId,
        report_type: reportType,
        report_period: reportPeriod,
      });
      setGeneratedPdf(res);
      fetchHistory();
    } catch (err: any) {
      alert(err.message || 'Failed to generate PDF compliance report.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl pro-card-elevated shadow-pro-lg p-6 sm:p-8 flex flex-col max-h-[90vh] overflow-y-auto border border-pro-border">
        
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-pro-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-950 text-sky-300 border border-sky-500 shadow-glow-sky">
              <FileText className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-lg text-white">
                Official Compliance & Grievance Report Generator
              </h3>
              <p className="text-xs text-slate-300 font-medium">
                Republic Act No. 10627 & Higher Education OSA Incident Registry
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-pro-surface hover:bg-slate-700 text-slate-300 hover:text-white transition-all btn-tactile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Generator Form */}
        <div className="py-5 space-y-5">
          <div>
            <label className="block font-bold text-xs text-white mb-2">
              Select Framework & Educational Department
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setReportType('DEPED_RA10627')}
                className={`p-4 rounded-xl border text-left transition-all btn-tactile ${
                  reportType === 'DEPED_RA10627'
                    ? 'bg-pro-cardHighlight border-emerald-400 shadow-glow-emerald'
                    : 'bg-pro-card border-pro-border hover:bg-pro-surface'
                }`}
              >
                <div className="font-bold text-xs text-emerald-300 mb-1 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" /> DepEd RA 10627 Official PDF
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Compliant with DepEd Order No. 40, s. 2012 Child Protection Committee (CPC) incident report format.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setReportType('COLLEGE_OSA')}
                className={`p-4 rounded-xl border text-left transition-all btn-tactile ${
                  reportType === 'COLLEGE_OSA'
                    ? 'bg-pro-cardHighlight border-indigo-400 shadow-pro-sm'
                    : 'bg-pro-card border-pro-border hover:bg-pro-surface'
                }`}
              >
                <div className="font-bold text-xs text-indigo-300 mb-1 flex items-center gap-2">
                  <School className="w-4 h-4" /> College OSA Grievance PDF
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Higher Education Student Conduct & Restorative Justice Disciplinary Summary.
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-xs text-white mb-1.5">
                Reporting Period
              </label>
              <select
                value={reportPeriod}
                onChange={(e) => setReportPeriod(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-bold"
              >
                <option value="SY 2025-2026 Quarter 1">SY 2025-2026 - 1st Quarter</option>
                <option value="SY 2025-2026 Quarter 2">SY 2025-2026 - 2nd Quarter</option>
                <option value="SY 2025-2026 Semester 1">SY 2025-2026 - 1st Semester (Tertiary)</option>
                <option value="SY 2025-2026 Annual Audit">SY 2025-2026 - Annual CPC Audit</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-xs text-white mb-1.5">
                Target Institution (University of Cebu System)
              </label>
              <select
                value={schoolId}
                onChange={(e) => setSchoolId(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl pro-input text-xs font-bold"
              >
                {schools.length > 0 ? (
                  schools.map((s) => (
                    <option key={s.school_id} value={s.school_id}>
                      {s.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value={1}>University of Cebu - Main Campus</option>
                    <option value={2}>University of Cebu - Banilad Campus</option>
                    <option value={3}>University of Cebu - LM Campus (Lapu-Lapu & Mandaue)</option>
                    <option value={4}>University of Cebu - METC Campus (Maritime)</option>
                    <option value={5}>University of Cebu - Prieto Campus</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs transition-all shadow-glow-sky flex items-center gap-2 disabled:opacity-50 btn-tactile"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Generating Document...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Generate Official Compliance PDF
                </>
              )}
            </button>
          </div>

          {/* Generated Result Banner */}
          {generatedPdf && (
            <div className="p-4 rounded-xl bg-pro-card border border-emerald-500 shadow-glow-emerald flex flex-col sm:flex-row items-center justify-between gap-3 animate-scale-in">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <span className="font-bold text-xs text-white block">
                    {generatedPdf.filename}
                  </span>
                  <span className="text-[11px] text-emerald-300 font-mono font-bold">
                    DepEd-aligned PDF ready for printing & administrative signature.
                  </span>
                </div>
              </div>

              <a
                href={generatedPdf.download_url}
                target="_blank"
                rel="noreferrer"
                download
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-all flex items-center gap-2 shadow-pro-sm btn-tactile"
              >
                <Download className="w-4 h-4" /> Download PDF
              </a>
            </div>
          )}
        </div>

        {/* Compliance History Archive */}
        <div className="pt-4 border-t border-pro-border">
          <h4 className="font-display font-extrabold text-xs text-white mb-3">
            Generated Compliance Documents Archive
          </h4>

          {loadingHistory ? (
            <div className="py-4 text-center text-xs text-slate-400 font-mono">Loading archive...</div>
          ) : history.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No previous compliance exports found.</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {history.map((h) => (
                <div
                  key={h.compliance_id}
                  className="p-3 rounded-xl bg-pro-card border border-pro-border flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-white block truncate">{h.filename}</span>
                    <span className="text-[11px] text-slate-300 font-mono">
                      {h.report_period} • {new Date(h.generated_at).toLocaleDateString()}
                    </span>
                  </div>

                  <a
                    href={h.download_url}
                    download
                    className="p-2 rounded-lg bg-pro-surface hover:bg-sky-600 text-slate-200 hover:text-white transition-all btn-tactile"
                    title="Download Report"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
