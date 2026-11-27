import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { ComplianceHistoryItem } from '../../types';
import {
  FileText, Download, CheckCircle2, AlertCircle, RefreshCw,
  Sparkles, Calendar, School, ShieldCheck, X, Eye
} from 'lucide-react';
import { ComplianceReportPreviewModal } from '../common/ComplianceReportPreviewModal';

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
  const [previewCaseId, setPreviewCaseId] = useState<number | null>(null);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 animate-modal-pop">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                Compliance Report Generator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate official DepEd Order No. 40 / RA 10627 compliance documentation.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Generator Form */}
        <div className="py-5 space-y-5">
          <div>
            <label className="block font-medium text-xs text-slate-700 dark:text-slate-300 mb-2">
              Select Framework
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setReportType('DEPED_RA10627')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  reportType === 'DEPED_RA10627'
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="font-semibold text-xs text-emerald-800 dark:text-emerald-300 mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> DepEd RA 10627 Official PDF
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Child Protection Committee (CPC) incident report and restorative justice log.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setReportType('COLLEGE_OSA')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  reportType === 'COLLEGE_OSA'
                    ? 'bg-sky-50/60 dark:bg-sky-950/30 border-sky-400 dark:border-sky-700'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="font-semibold text-xs text-sky-800 dark:text-sky-300 mb-1 flex items-center gap-1.5">
                  <School className="w-4 h-4" /> College OSA Grievance PDF
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Higher Education Student Conduct & disciplinary record summary.
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-xs text-slate-700 dark:text-slate-300 mb-1.5">
                Reporting Period
              </label>
              <select
                value={reportPeriod}
                onChange={(e) => setReportPeriod(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="SY 2025-2026 Quarter 1">SY 2025-2026 - 1st Quarter</option>
                <option value="SY 2025-2026 Quarter 2">SY 2025-2026 - 2nd Quarter</option>
                <option value="SY 2025-2026 Semester 1">SY 2025-2026 - 1st Semester (Tertiary)</option>
                <option value="SY 2025-2026 Annual Audit">SY 2025-2026 - Annual CPC Audit</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-xs text-slate-700 dark:text-slate-300 mb-1.5">
                Target Institution Campus
              </label>
              <select
                value={schoolId}
                onChange={(e) => setSchoolId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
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
                    <option value={3}>University of Cebu - LM Campus</option>
                    <option value={4}>University of Cebu - METC Campus</option>
                    <option value={5}>University of Cebu - Prieto Campus</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPreviewCaseId(1)}
              className="w-full sm:w-auto px-4 py-2 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-sky-500" />
              Preview Document
            </button>

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full sm:w-auto px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5" />
                  Generate Report PDF
                </>
              )}
            </button>
          </div>

          {/* Generated Result Notice */}
          {generatedPdf && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in text-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white block">
                    {generatedPdf.filename}
                  </span>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    PDF ready for review and printing.
                  </span>
                </div>
              </div>

              <a
                href={generatedPdf.download_url}
                target="_blank"
                rel="noreferrer"
                download
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            </div>
          )}
        </div>

        {/* Compliance History Archive */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
          <h4 className="font-semibold text-xs text-slate-700 dark:text-slate-300 mb-2.5">
            Previous Generated Reports
          </h4>

          {loadingHistory ? (
            <div className="py-4 text-center text-xs text-slate-400 font-mono">Loading archive...</div>
          ) : history.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No previous compliance exports found.</p>
          ) : (
            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {history.map((h) => (
                <div
                  key={h.compliance_id}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="truncate">
                    <span className="font-medium text-slate-800 dark:text-slate-200 block truncate">{h.filename}</span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {h.report_period} • {new Date(h.generated_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewCaseId(1)}
                      className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                      title="Preview"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={h.download_url}
                      download
                      className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                      title="Download"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Embedded Document Preview Sheet Modal */}
      {previewCaseId && (
        <ComplianceReportPreviewModal
          caseId={previewCaseId}
          isOpen={Boolean(previewCaseId)}
          onClose={() => setPreviewCaseId(null)}
        />
      )}
    </div>
  );
};