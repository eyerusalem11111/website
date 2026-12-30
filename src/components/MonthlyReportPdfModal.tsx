import React from 'react';
const { useState, useEffect, Suspense, useMemo } = React;
import { createPortal } from 'react-dom';
import { MonthlyReport, SupportedLanguage } from '../types';
import { Download, X, FileText, Loader2, ClipboardList } from 'lucide-react';
import { getLocalizedPersonName, getLocalizedMonth, getLocalizedScore } from '../data/dashboardLocalization';
import { TRANSLATIONS } from '../data/translations';
import { getMonthlyReportTranslations } from '../data/monthlyReportTranslations';
import {
  generateMonthlyReportPdfFromRecord,
  downloadMonthlyReportFromRecord,
  buildMonthlyReportFileName,
  isStaticTemplatePdfUrl,
} from '../utils/monthlyReportPdfGenerator';

const SafeDocumentViewer = React.lazy(() =>
  import('./SafeDocumentViewer').then((m) => ({ default: m.SafeDocumentViewer }))
);

interface MonthlyReportPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: MonthlyReport;
  tutorName?: string;
  language?: SupportedLanguage | string;
  onDownloadPdf?: () => void;
}

export const MonthlyReportPdfModal: React.FC<MonthlyReportPdfModalProps> = ({
  isOpen,
  onClose,
  report,
  tutorName,
  language = 'en',
}) => {
  const resolvedTutorName = tutorName || report?.tutorName || '';
  const rawStoredPdfUrl = String(report?.reportPdfUrl || '').trim();
  const isFreshPreviewBlob =
    Boolean(rawStoredPdfUrl) &&
    rawStoredPdfUrl.startsWith('blob:') &&
    String(report?.id || '').startsWith('preview-');
  const hasValidStoredPdf =
    isFreshPreviewBlob ||
    (Boolean(rawStoredPdfUrl) &&
      !isStaticTemplatePdfUrl(rawStoredPdfUrl, report?.reportPdfFileName));
  const effectiveStoredPdfUrl = hasValidStoredPdf ? rawStoredPdfUrl : '';

  const [generatedPdfUrl, setGeneratedPdfUrl] = useState<string>('');
  const [generatedPdfName, setGeneratedPdfName] = useState<string>('');
  const [generatedPdfSize, setGeneratedPdfSize] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationFailed, setGenerationFailed] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'pdf_file' | 'details'>('pdf_file');

  const isRtl = String(language).toLowerCase() === 'ar';
  const mrTr = getMonthlyReportTranslations(language);
  const baseT = TRANSLATIONS[language as SupportedLanguage] || TRANSLATIONS.en;

  const reportFingerprint = useMemo(() => {
    if (!report) return '';
    return [
      report.id,
      report.updatedAt || '',
      report.pdfGeneratedAt || '',
      report.studentName || '',
      report.parentName || '',
      report.parentEmail || '',
      resolvedTutorName,
      report.grade || '',
      report.month || '',
      report.totalHours ?? '',
      report.overallScore || '',
      report.subjectsCovered || '',
      report.attendanceSummary || '',
      report.progressNotes || '',
      report.strengths || '',
      report.improvements || '',
      report.tutorRemarks || '',
      report.adminNotes || '',
      report.status || '',
      report.dispatchedAt || '',
    ].join('|');
  }, [report, resolvedTutorName]);

  useEffect(() => {
    if (!isOpen || !report) {
      setGeneratedPdfUrl('');
      setGeneratedPdfName('');
      setGeneratedPdfSize('');
      setGenerationFailed(false);
      setIsGenerating(false);
      setViewMode('pdf_file');
      return;
    }

    if (effectiveStoredPdfUrl) {
      setGeneratedPdfUrl('');
      setGeneratedPdfName('');
      setGeneratedPdfSize('');
      setGenerationFailed(false);
      setIsGenerating(false);
      return;
    }

    let cancelled = false;
    setIsGenerating(true);
    setGenerationFailed(false);
    setGeneratedPdfUrl('');
    setGeneratedPdfName('');
    setGeneratedPdfSize('');

    generateMonthlyReportPdfFromRecord({ ...report, tutorName: resolvedTutorName })
      .then((res) => {
        if (cancelled) return;
        setGeneratedPdfUrl(res.dataUrl);
        setGeneratedPdfName(res.fileName);
        setGeneratedPdfSize(res.sizeMb);
      })
      .catch(() => {
        if (!cancelled) {
          setGenerationFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, reportFingerprint, effectiveStoredPdfUrl, resolvedTutorName]);

  if (!isOpen || !report) return null;

  const actualPdfUrl = effectiveStoredPdfUrl || generatedPdfUrl;
  const fallbackFileName = buildMonthlyReportFileName(
    report.studentName || 'Student',
    report.month || 'Report',
    report.submittedDate
  );
  const actualPdfName =
    (hasValidStoredPdf && report.reportPdfFileName && !isStaticTemplatePdfUrl('https://valid.local/doc.pdf', report.reportPdfFileName)
      ? report.reportPdfFileName
      : '') ||
    generatedPdfName ||
    fallbackFileName;
  const actualPdfSize =
    (hasValidStoredPdf ? report.reportPdfFileSizeMb : '') || generatedPdfSize || '';

  const handleDownload = async () => {
    try {
      setIsGenerating(true);
      setGenerationFailed(false);
      const res = await downloadMonthlyReportFromRecord(
        {
          ...report,
          reportPdfUrl: actualPdfUrl || report.reportPdfUrl,
          reportPdfFileName: actualPdfName || report.reportPdfFileName,
        },
        resolvedTutorName
      );
      setGeneratedPdfName(res.fileName);
      setGeneratedPdfSize(res.sizeMb);
    } catch {
      setGenerationFailed(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateLivePdf = async () => {
    try {
      setIsGenerating(true);
      setGenerationFailed(false);
      const res = await generateMonthlyReportPdfFromRecord({
        ...report,
        tutorName: resolvedTutorName,
      });
      setGeneratedPdfUrl(res.dataUrl);
      setGeneratedPdfName(res.fileName);
      setGeneratedPdfSize(res.sizeMb);
      setViewMode('pdf_file');
    } catch {
      setGenerationFailed(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const statusLabel =
    report.status === 'approved_for_parent' || report.status === 'dispatched_to_parent'
      ? mrTr.statusSentToParent
      : mrTr.statusPendingAdminReview;

  const formattedDispatchedDate = report.dispatchedAt
    ? new Date(Number(report.dispatchedAt)).toLocaleString()
    : '';

  const detailSections: Array<{ label: string; value?: string; wrapBdi?: boolean }> = [
    { label: mrTr.subjectsCoveredLabel, value: report.subjectsCovered || report.subject },
    { label: mrTr.attendanceSummaryLabel, value: report.attendanceSummary, wrapBdi: true },
    { label: mrTr.progressScoresLabel, value: report.progressNotes, wrapBdi: true },
    { label: mrTr.strengthsPlaceholder ? 'Strengths Identified' : 'Strengths', value: report.strengths },
    { label: mrTr.improvementsPlaceholder ? 'Areas to Improve' : 'Improvements', value: report.improvements },
    { label: mrTr.tutorRemarksLabel, value: report.tutorRemarks },
    { label: mrTr.adminFeedbackLabel, value: report.adminNotes },
  ].filter((sec) => Boolean(sec.value && String(sec.value).trim()));

  return createPortal(
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#004AAD]/80 backdrop-blur-sm overflow-hidden overscroll-contain"
    >
      <div className="monthly-report-modal-window flex flex-col max-w-[95vw] w-full sm:max-w-3xl h-[88dvh] max-h-[88dvh] mx-auto bg-[#004AAD] border-2 border-white rounded-2xl overflow-hidden shadow-2xl text-white">
        {/* Sticky Header */}
        <div className="sticky top-0 z-20 shrink-0">
          <div className="w-full flex items-center justify-between px-3 sm:px-4 py-2.5 sm:py-3 bg-[#004AAD] border-b border-white shrink-0 gap-2 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1.5 bg-[#004AAD] px-2 py-1 rounded-md min-w-0 shrink border border-white text-white">
                <img
                  src="./ador-logo-mark.png"
                  alt="Ador Logo"
                  className="ador-logo-icon-wrap w-4 h-4 object-contain shrink-0 bg-white rounded-2xs p-0.5 text-[#004AAD]"
                />
                <span className="font-bold text-xs text-white truncate max-w-[140px] sm:max-w-none">
                  {baseT.brandTitle || 'Ador Tutorial Center'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ms-auto">
              <button
                type="button"
                onClick={handleDownload}
                disabled={isGenerating}
                className="ador-report-download-btn flex items-center gap-1 px-2.5 py-1 bg-white text-[#004AAD] rounded-md text-xs font-bold hover:bg-white transition whitespace-nowrap shadow-sm cursor-pointer border border-[#004AAD] disabled:opacity-60"
                title={mrTr.downloadPdfBtn}
              >
                {isGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="hidden min-[380px]:inline sm:inline">{mrTr.downloadPdfBtn}</span>
                <span className="inline min-[380px]:hidden">PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="monthly-report-exit-btn w-8 h-8 rounded-full bg-[#004AAD] text-white border border-white flex items-center justify-center transition shrink-0 cursor-pointer"
                title="Close"
                aria-label="Close"
              >
                <X className="w-4 h-4 text-white shrink-0" />
              </button>
            </div>
          </div>

          {/* Mode Switcher: Live PDF vs Submitted Form Details */}
          <div className="w-full flex flex-wrap items-center justify-between px-2.5 sm:px-3 py-1.5 bg-[#004AAD] border-b border-white shrink-0 gap-1.5 sm:gap-2 text-white">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('pdf_file')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                  viewMode === 'pdf_file'
                    ? 'bg-white text-[#004AAD] border border-[#004AAD] shadow-2xs'
                    : 'bg-[#004AAD] text-white border border-white'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>{mrTr.modalAutoPdfTag}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('details')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                  viewMode === 'details'
                    ? 'bg-white text-[#004AAD] border border-[#004AAD] shadow-2xs'
                    : 'bg-[#004AAD] text-white border border-white'
                }`}
              >
                <ClipboardList className="w-3 h-3" />
                <span>{mrTr.modalSummaryTab}</span>
              </button>
            </div>

            <span className="text-[11px] text-white font-bold whitespace-nowrap truncate max-w-[180px] sm:max-w-[280px] shrink-0 ms-auto">
              <bdi>{actualPdfName}</bdi>
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        {viewMode === 'pdf_file' ? (
          <div className="flex-1 overflow-auto p-2 sm:p-3 bg-white text-[#004AAD] min-h-0 flex flex-col">
            {isGenerating ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center text-[#004AAD]">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-sm font-extrabold">{mrTr.generatingPdfBtn}</p>
              </div>
            ) : generationFailed || !actualPdfUrl ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center text-[#004AAD]">
                <p className="text-sm font-bold">{mrTr.pdfGenerationError}</p>
                <button
                  type="button"
                  onClick={handleRegenerateLivePdf}
                  className="px-4 py-2 rounded-lg bg-[#004AAD] text-white text-xs font-bold border border-[#004AAD] cursor-pointer"
                >
                  {mrTr.modalRegenerateBtn}
                </button>
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="p-8 text-center font-bold text-[#004AAD]">
                    {mrTr.generatingPdfBtn}
                  </div>
                }
              >
                <SafeDocumentViewer
                  url={actualPdfUrl}
                  title={actualPdfName}
                  fileName={actualPdfName}
                  mimeType="application/pdf"
                  tutorName={resolvedTutorName}
                  docType={mrTr.reportPdfSectionTitle}
                  onDownload={handleDownload}
                />
              </Suspense>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-auto p-3 sm:p-5 bg-white text-[#004AAD] min-h-0 space-y-4">
            {/* Branded Summary Header */}
            <div className="rounded-xl bg-[#004AAD] text-white p-4 border border-[#004AAD] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white">
                  {mrTr.reportPdfSectionTitle}
                </p>
                <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
                  {getLocalizedPersonName(report.studentName, language)}
                </h3>
              </div>
              <span className="self-start sm:self-auto px-2.5 py-1 rounded-md bg-white text-[#004AAD] text-[11px] font-extrabold shrink-0">
                {statusLabel}
              </span>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                  {mrTr.parentNameLabel}
                </span>
                <strong className="text-sm font-extrabold text-[#004AAD] block break-words">
                  {report.parentName || report.parentEmail || '—'}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                  Tutor
                </span>
                <strong className="text-sm font-extrabold text-[#004AAD] block break-words">
                  {getLocalizedPersonName(resolvedTutorName || '—', language)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                  {mrTr.gradeLevelLabel}
                </span>
                <strong className="text-sm font-extrabold text-[#004AAD] block">
                  <bdi>{report.grade || '—'}</bdi>
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                  Reporting Period
                </span>
                <strong className="text-sm font-extrabold text-[#004AAD] block">
                  <bdi>{getLocalizedMonth(report.month, language)}</bdi>
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                  Total Hours
                </span>
                <strong className="text-sm font-extrabold text-[#004AAD] block">
                  <bdi>{report.totalHours ?? '—'}</bdi>
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                  Overall Score
                </span>
                <strong className="text-sm font-extrabold text-[#004AAD] block">
                  <bdi>{getLocalizedScore(report.overallScore, language)}</bdi>
                </strong>
              </div>
              {report.submittedDate && (
                <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                    {mrTr.generatedOnLabel}
                  </span>
                  <strong className="text-sm font-extrabold text-[#004AAD] block">
                    <bdi>{report.submittedDate}</bdi>
                  </strong>
                </div>
              )}
              {formattedDispatchedDate && (
                <div className="p-3 rounded-xl bg-white border border-[#004AAD] space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#004AAD] block">
                    {mrTr.dispatchedLabel}
                  </span>
                  <strong className="text-sm font-extrabold text-[#004AAD] block">
                    <bdi>{formattedDispatchedDate}</bdi>
                  </strong>
                </div>
              )}
            </div>

            {/* Dynamic Submitted Form Sections */}
            <div className="space-y-3">
              {detailSections.map((section, idx) => (
                <div
                  key={`${section.label}-${idx}`}
                  className="rounded-xl border border-[#004AAD] bg-white overflow-hidden"
                >
                  <div className="bg-[#004AAD] text-white px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider">
                    {section.label}
                  </div>
                  <div className="p-3.5 text-xs sm:text-sm text-[#004AAD] font-medium leading-relaxed whitespace-pre-line break-words">
                    {section.wrapBdi ? <bdi>{section.value}</bdi> : section.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sticky Footer */}
        <div className="sticky bottom-0 z-20 flex items-center justify-between px-4 py-3 bg-[#004AAD] border-t border-white shrink-0 text-white gap-2">
          <span className="text-[11px] sm:text-xs text-white font-bold truncate">
            <bdi>{actualPdfName}</bdi>
            {actualPdfSize ? (
              <>
                {' '}
                (<bdi>{actualPdfSize}</bdi>)
              </>
            ) : null}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRegenerateLivePdf}
              disabled={isGenerating}
              className="px-3 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs font-bold border border-white cursor-pointer shrink-0 disabled:opacity-60"
            >
              {mrTr.modalRegenerateBtn}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-white text-[#004AAD] text-xs font-bold border border-white cursor-pointer shrink-0"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
