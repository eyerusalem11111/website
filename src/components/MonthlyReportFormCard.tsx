import React, { useState, useCallback, useEffect } from 'react';
import {
  FileText,
  Eye,
  Download,
  Send,
  CheckCircle2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { MonthlyReport, SupportedLanguage } from '../types';
import type { AssignedStudentOption } from './DailyAttendanceSection';
import {
  getLocalizedPersonName,
  getLocalizedMonth,
  getLocalizedGrade,
  getLocalizedScore,
} from '../data/dashboardLocalization';
import { getMonthlyReportTranslations } from '../data/monthlyReportTranslations';
import {
  buildMonthlyReportPdf,
  buildMonthlyReportFileName,
  triggerPdfBlobDownload,
  isStaticTemplatePdfUrl,
  isValidPdfBytes,
} from '../utils/monthlyReportPdfGenerator';

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), timeoutMs);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
};
import { uploadBinaryFileToServer } from '../utils/documentVaultDb';

export interface MonthlyReportStudentOption extends AssignedStudentOption {
  parentName?: string;
  parentUid?: string;
}

export interface MonthlyReportFormCardProps {
  tutorId: string;
  tutorName: string;
  tutorEmail?: string;
  assignedStudents: MonthlyReportStudentOption[];
  language: SupportedLanguage;
  pt: {
    studentNameLabel: string;
    parentEmailHint?: string;
    monthLabel: string;
    hoursLabel: string;
    scoreLabel: string;
    strengthsLabel: string;
    improvementsLabel: string;
    reportTitle: string;
    reportSubtitle: string;
  };
  onSubmitReport: (
    report: Omit<MonthlyReport, 'id' | 'status' | 'parentDecision' | 'submittedDate'>
  ) => Promise<void> | void;
  onPreviewGeneratedReport: (report: MonthlyReport) => void;
  onAfterSubmitSuccess: () => void;
  showToast: (
    type: 'success' | 'error' | 'info',
    message: string,
    title?: string
  ) => void;
}

const ETHIOPIAN_MONTHS = [
  'First Month (Meskerem / Month 1)',
  'Second Month (Tikimt / Month 2)',
  'Third Month (Hidar / Month 3)',
  'Fourth Month (Tahsas / Month 4)',
  'Fifth Month (Tir / Month 5)',
  'Sixth Month (Yekatit / Month 6)',
  'Seventh Month (Megabit / Month 7)',
  'Eighth Month (Miyazya / Month 8)',
  'Ninth Month (Ginbot / Month 9)',
  'Tenth Month (Sene / Month 10)',
  'Eleventh Month (Hamle / Month 11)',
  'Twelfth Month (Nehasie / Month 12)',
] as const;

const SCORE_OPTIONS: Array<MonthlyReport['overallScore']> = [
  'Excellent (Straight A / 90%+)',
  'Very Good (B+ to A / 80-89%)',
  'Good - Steady Improvement (70-79%)',
  'Needs More Attention / Practice (<70%)',
];

export const MonthlyReportFormCard: React.FC<MonthlyReportFormCardProps> = React.memo(
  ({
    tutorId,
    tutorName,
    tutorEmail,
    assignedStudents,
    language,
    pt,
    onSubmitReport,
    onPreviewGeneratedReport,
    onAfterSubmitSuccess,
    showToast,
  }) => {
    const tr = getMonthlyReportTranslations(language);
    const isRtl = language === 'ar';
    const currentYear = new Date().getFullYear();

    // Isolated local state inside memoized component for zero-lag typing
    const [studentName, setStudentName] = useState<string>(
      () => assignedStudents[0]?.studentName || ''
    );
    const [parentName, setParentName] = useState<string>(
      () => assignedStudents[0]?.parentName || ''
    );
    const [parentEmail, setParentEmail] = useState<string>(
      () => assignedStudents[0]?.parentEmail || ''
    );
    const [parentUid, setParentUid] = useState<string>(
      () => assignedStudents[0]?.parentUid || ''
    );
    const [grade, setGrade] = useState<string>(
      () => assignedStudents[0]?.gradeLevel || ''
    );
    const [subjectsCovered, setSubjectsCovered] = useState<string>(
      () => assignedStudents[0]?.subject || ''
    );
    const [month, setMonth] = useState<string>('Second Month (Tikimt / Month 2)');
    const [totalHours, setTotalHours] = useState<string>('16');
    const [attendanceSummary, setAttendanceSummary] = useState<string>('');
    const [overallScore, setOverallScore] = useState<MonthlyReport['overallScore']>(
      'Excellent (Straight A / 90%+)'
    );
    const [progressNotes, setProgressNotes] = useState<string>('');
    const [strengths, setStrengths] = useState<string>('');
    const [improvements, setImprovements] = useState<string>('');
    const [tutorRemarks, setTutorRemarks] = useState<string>('');

    const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
    const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [lastGeneratedInfo, setLastGeneratedInfo] = useState<{
      fileName: string;
      sizeMb: string;
    } | null>(null);
    const [fieldErrors, setFieldErrors] = useState<{
      studentName?: string;
      strengths?: string;
      improvements?: string;
    }>({});
    const tempBlobUrlsRef = React.useRef<string[]>([]);

    const revokeTempBlobUrls = useCallback(() => {
      if (tempBlobUrlsRef.current.length === 0) return;
      tempBlobUrlsRef.current.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      });
      tempBlobUrlsRef.current = [];
    }, []);

    useEffect(() => {
      return () => {
        revokeTempBlobUrls();
      };
    }, [revokeTempBlobUrls]);

    // Seed initial assigned student only once if fields are still empty
    useEffect(() => {
      if (assignedStudents.length === 0) return;
      const first = assignedStudents[0];
      setStudentName((prev) => (prev.trim() ? prev : first.studentName));
      setParentEmail((prev) => (prev.trim() ? prev : first.parentEmail));
      setParentName((prev) => (prev.trim() ? prev : first.parentName || ''));
      setParentUid((prev) => (prev.trim() ? prev : first.parentUid || ''));
      setGrade((prev) => (prev.trim() ? prev : first.gradeLevel || ''));
      setSubjectsCovered((prev) => (prev.trim() ? prev : first.subject || ''));
    }, [assignedStudents]);

    const applyStudentSelection = useCallback(
      (name: string) => {
        setStudentName(name);
        const norm = name.trim().toLowerCase();
        const match = assignedStudents.find(
          (s) => s.studentName.trim().toLowerCase() === norm
        );
        if (match) {
          setParentEmail(match.parentEmail || '');
          setParentName(match.parentName || '');
          setParentUid(match.parentUid || '');
          if (match.gradeLevel) setGrade(match.gradeLevel);
          if (match.subject && !subjectsCovered.trim()) {
            setSubjectsCovered(match.subject);
          }
        } else if (!norm) {
          setParentEmail('');
          setParentName('');
          setParentUid('');
        }
      },
      [assignedStudents, subjectsCovered]
    );

    const validateRequiredFields = useCallback(() => {
      const nextErrors: {
        studentName?: string;
        strengths?: string;
        improvements?: string;
      } = {};
      if (!studentName.trim()) {
        nextErrors.studentName = tr.studentRequiredError;
      }
      if (!strengths.trim()) {
        nextErrors.strengths = tr.strengthsRequiredError;
      }
      if (!improvements.trim()) {
        nextErrors.improvements = tr.improvementsRequiredError;
      }
      setFieldErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        showToast('error', tr.requiredFieldsError);
        return false;
      }
      return true;
    }, [studentName, strengths, improvements, showToast, tr.studentRequiredError, tr.strengthsRequiredError, tr.improvementsRequiredError, tr.requiredFieldsError]);

    const collectLiveFormSnapshot = useCallback(() => {
      const cleanStudent = studentName.trim();
      const matchedStu = assignedStudents.find(
        (s) => s.studentName.trim().toLowerCase() === cleanStudent.toLowerCase()
      );
      const resolvedParentEmail = (parentEmail.trim() || matchedStu?.parentEmail || '').trim();
      const resolvedParentName = (parentName.trim() || matchedStu?.parentName || '').trim();
      const resolvedParentUid = (parentUid.trim() || matchedStu?.parentUid || '').trim();
      const resolvedGrade = (grade.trim() || matchedStu?.gradeLevel || '').trim();
      const resolvedSubjects = (subjectsCovered.trim() || matchedStu?.subject || '').trim();
      const parsedHours = Number.parseInt(totalHours, 10) || 16;
      const todayIso = new Date().toISOString().split('T')[0];

      return {
        resolvedParentUid,
        formValues: {
          subjects: resolvedSubjects,
          attendance: attendanceSummary.trim(),
          overallRating: overallScore,
          academicProgress: progressNotes.trim(),
          studentStrengths: strengths.trim(),
          areasForGrowth: improvements.trim(),
          tutorRemarks: tutorRemarks.trim(),
          totalHours: parsedHours,
        },
        metadata: {
          studentName: cleanStudent,
          parentName: resolvedParentName || undefined,
          parentEmail: resolvedParentEmail || undefined,
          tutorName,
          tutorEmail,
          grade: resolvedGrade || undefined,
          month,
          status: 'pending_admin' as const,
          submittedDate: todayIso,
        },
      };
    }, [
      studentName,
      assignedStudents,
      parentEmail,
      parentName,
      parentUid,
      grade,
      subjectsCovered,
      totalHours,
      attendanceSummary,
      overallScore,
      progressNotes,
      strengths,
      improvements,
      tutorRemarks,
      tutorName,
      tutorEmail,
      month,
    ]);

    const handlePreviewPdf = useCallback(async () => {
      if (!validateRequiredFields()) return;
      setIsGeneratingPreview(true);
      try {
        revokeTempBlobUrls();
        const { resolvedParentUid, formValues, metadata } = collectLiveFormSnapshot();
        const generated = await withTimeout(
          buildMonthlyReportPdf(formValues, metadata),
          10000,
          'PDF generation timed out'
        );
        if (!isValidPdfBytes(generated.bytes)) {
          throw new Error(tr.pdfGenerationError);
        }
        const freshBlobUrl = URL.createObjectURL(generated.blob);
        tempBlobUrlsRef.current.push(freshBlobUrl);
        setLastGeneratedInfo({
          fileName: generated.fileName,
          sizeMb: generated.sizeMb,
        });
        const previewRecord: MonthlyReport = {
          id: 'preview-' + Date.now(),
          tutorId,
          tutorName,
          tutorEmail,
          studentName: metadata.studentName,
          parentName: metadata.parentName,
          parentEmail: metadata.parentEmail || '',
          parentUid: resolvedParentUid || undefined,
          grade: metadata.grade,
          subject: formValues.subjects || undefined,
          subjectsCovered: formValues.subjects || undefined,
          month: metadata.month,
          totalHours: Number(formValues.totalHours) || 16,
          attendanceSummary: formValues.attendance || undefined,
          overallScore: formValues.overallRating,
          progressNotes: formValues.academicProgress || undefined,
          strengths: formValues.studentStrengths,
          improvements: formValues.areasForGrowth,
          tutorRemarks: formValues.tutorRemarks || undefined,
          reportPdfUrl: freshBlobUrl,
          reportPdfFileName: generated.fileName,
          reportPdfFileSizeMb: generated.sizeMb,
          reportPdfMimeType: 'application/pdf',
          pdfGeneratedAt: Date.now(),
          status: 'pending_admin',
          parentDecision: 'pending',
          submittedDate: metadata.submittedDate,
        };
        onPreviewGeneratedReport(previewRecord);
      } catch (err: any) {
        showToast('error', err?.message || tr.pdfGenerationError);
      } finally {
        setIsGeneratingPreview(false);
      }
    }, [validateRequiredFields, revokeTempBlobUrls, collectLiveFormSnapshot, tutorId, tutorName, tutorEmail, onPreviewGeneratedReport, showToast, tr.pdfGenerationError]);

    const handleDownloadPdf = useCallback(async () => {
      if (!validateRequiredFields()) return;
      setIsDownloadingPdf(true);
      try {
        revokeTempBlobUrls();
        const { formValues, metadata } = collectLiveFormSnapshot();
        const generated = await withTimeout(
          buildMonthlyReportPdf(formValues, metadata),
          10000,
          'PDF generation timed out'
        );
        if (!isValidPdfBytes(generated.bytes)) {
          throw new Error(tr.pdfGenerationError);
        }
        setLastGeneratedInfo({
          fileName: generated.fileName,
          sizeMb: generated.sizeMb,
        });
        triggerPdfBlobDownload(generated.bytes, generated.fileName);
        showToast('success', `${generated.fileName} (${generated.sizeMb})`);
      } catch (err: any) {
        showToast('error', err?.message || tr.pdfGenerationError);
      } finally {
        setIsDownloadingPdf(false);
      }
    }, [validateRequiredFields, revokeTempBlobUrls, collectLiveFormSnapshot, showToast, tr.pdfGenerationError]);

    const handleSubmit = useCallback(
      async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateRequiredFields()) return;

        const nowTs = Date.now();
        const { resolvedParentUid, formValues, metadata } = collectLiveFormSnapshot();

        setIsSubmitting(true);
        try {
          revokeTempBlobUrls();
          const fallbackFileName = buildMonthlyReportFileName(
            metadata.studentName,
            metadata.month,
            metadata.submittedDate
          );

          // 1. Build live branded PDF from submitted form with timeout guard (never blocks submission)
          let persistentPdfUrl: string | undefined = undefined;
          let resolvedFileName = fallbackFileName;
          let resolvedSizeMb: string | undefined = undefined;
          let pdfFailed = false;

          try {
            const generated = await withTimeout(
              buildMonthlyReportPdf(formValues, metadata),
              10000,
              'PDF generation timed out'
            );
            resolvedFileName = generated.fileName || fallbackFileName;
            resolvedSizeMb = generated.sizeMb;
            persistentPdfUrl = generated.dataUrl;

            // Optional server upload with short timeout guard; keeps dataUrl fallback on error/timeout
            try {
              const pdfFile = new File([generated.blob], resolvedFileName, {
                type: 'application/pdf',
              });
              const uploadRes = await withTimeout(
                uploadBinaryFileToServer(pdfFile, resolvedFileName, {
                  category: 'monthly_report_pdf',
                }),
                6000,
                'PDF upload timed out'
              );
              if (uploadRes?.url && !isStaticTemplatePdfUrl(uploadRes.url, resolvedFileName)) {
                persistentPdfUrl = uploadRes.url;
              }
            } catch {
              // Keep generated.dataUrl so syncManager can persist/externalize it
            }
          } catch {
            pdfFailed = true;
          }

          // 2. Always persist the structured report record immediately
          await Promise.resolve(
            onSubmitReport({
              tutorId,
              tutorName,
              tutorEmail,
              studentName: metadata.studentName,
              parentName: metadata.parentName,
              parentEmail: metadata.parentEmail || '',
              parentUid: resolvedParentUid || undefined,
              grade: metadata.grade,
              subject: formValues.subjects || undefined,
              subjectsCovered: formValues.subjects || undefined,
              month: metadata.month,
              totalHours: Number(formValues.totalHours) || 16,
              attendanceSummary: formValues.attendance || undefined,
              overallScore: formValues.overallRating,
              progressNotes: formValues.academicProgress || undefined,
              strengths: formValues.studentStrengths,
              improvements: formValues.areasForGrowth,
              tutorRemarks: formValues.tutorRemarks || undefined,
              reportPdfUrl: persistentPdfUrl,
              reportPdfFileName: resolvedFileName,
              reportPdfFileSizeMb: resolvedSizeMb,
              reportPdfMimeType: 'application/pdf',
              pdfGeneratedAt: nowTs,
            })
          );

          // Clear stale cached generated info & reset text inputs after successful submit
          setLastGeneratedInfo(null);
          setFieldErrors({});
          setAttendanceSummary('');
          setProgressNotes('');
          setStrengths('');
          setImprovements('');
          setTutorRemarks('');
          if (pdfFailed) {
            showToast('error', tr.pdfGenerationError, resolvedFileName);
          }
          showToast('success', tr.reportSubmittedSuccess, resolvedFileName);
          onAfterSubmitSuccess();
        } catch (err: any) {
          showToast('error', err?.message || tr.pdfGenerationError);
        } finally {
          setIsSubmitting(false);
        }
      },
      [
        validateRequiredFields,
        revokeTempBlobUrls,
        collectLiveFormSnapshot,
        tutorId,
        tutorName,
        tutorEmail,
        onSubmitReport,
        onAfterSubmitSuccess,
        showToast,
        tr.reportSubmittedSuccess,
        tr.pdfGenerationError,
      ]
    );

    const matchedSelectValue = assignedStudents.some(
      (s) => s.studentName.trim().toLowerCase() === studentName.trim().toLowerCase()
    )
      ? assignedStudents.find(
          (s) => s.studentName.trim().toLowerCase() === studentName.trim().toLowerCase()
        )!.studentName
      : '__manual__';

    const inputClass =
      'w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] placeholder:text-[#004AAD]/50 focus:outline-none focus:ring-2 focus:ring-[#004AAD]/30';
    const labelClass =
      'block text-xs font-extrabold text-[#004AAD] dark:text-white mb-1';

    return (
      <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-5">
        {/* Auto-Generated Branded PDF Info Banner (Strictly #004AAD + #FFFFFF — NO Manual File Upload) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#004AAD] border-2 border-white text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-[#004AAD] text-[10px] font-black uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>{tr.autoPdfBannerBadge}</span>
            </div>
            <h4 className="text-sm sm:text-base font-black text-white">
              {tr.autoPdfBannerTitle}
            </h4>
            <p className="text-xs text-white/95 leading-relaxed max-w-2xl">
              {tr.autoPdfBannerDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePreviewPdf}
              disabled={isGeneratingPreview || isSubmitting}
              className="px-3.5 py-2 rounded-xl bg-white text-[#004AAD] text-xs font-extrabold border-2 border-white inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/90 disabled:opacity-60"
            >
              {isGeneratingPreview ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>{tr.previewPdfBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf || isSubmitting}
              className="px-3.5 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-extrabold border-2 border-white inline-flex items-center gap-1.5 cursor-pointer hover:bg-white hover:text-[#004AAD] transition-colors disabled:opacity-60"
            >
              {isDownloadingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{tr.downloadPdfBtn}</span>
            </button>
          </div>
        </div>

        {/* Last generated confirmation chip */}
        {lastGeneratedInfo && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-[#004AAD] text-[#004AAD] text-xs font-bold">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{tr.reportPdfGeneratedNotice}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <bdi className="truncate max-w-[200px]">{lastGeneratedInfo.fileName}</bdi>
              <span className="px-2 py-0.5 rounded-full bg-[#004AAD] text-white text-[10px] font-black">
                <bdi>{lastGeneratedInfo.sizeMb}</bdi>
              </span>
            </div>
          </div>
        )}

        {/* Structured Monthly Report Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Student Selection & Name */}
          <div className="space-y-2">
            <label className={labelClass}>
              {pt.studentNameLabel} <span className="font-black">*</span>
            </label>
            {assignedStudents.length > 0 && (
              <select
                aria-label={pt.studentNameLabel}
                value={matchedSelectValue}
                onChange={(e) => {
                  if (e.target.value === '__manual__') {
                    setParentEmail('');
                    setParentName('');
                    setParentUid('');
                    return;
                  }
                  applyStudentSelection(e.target.value);
                }}
                className={inputClass}
              >
                <option value="__manual__">— {tr.manualStudentOption} —</option>
                {assignedStudents.map((stu) => (
                  <option
                    key={`${stu.studentName}-${stu.parentEmail}`}
                    value={stu.studentName}
                  >
                    {getLocalizedPersonName(stu.studentName, language)} (
                    {getLocalizedGrade(stu.gradeLevel, language)})
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              required
              value={studentName}
              onChange={(e) => {
                applyStudentSelection(e.target.value);
                if (fieldErrors.studentName && e.target.value.trim()) {
                  setFieldErrors((prev) => ({ ...prev, studentName: undefined }));
                }
              }}
              placeholder={tr.studentPlaceholder}
              aria-invalid={Boolean(fieldErrors.studentName)}
              className={inputClass}
            />
            {fieldErrors.studentName && (
              <p className="text-xs font-extrabold text-[#004AAD] bg-white border border-[#004AAD] rounded-lg px-2.5 py-1">
                {fieldErrors.studentName}
              </p>
            )}
            <span className="block text-[11px] font-semibold text-[#004AAD] dark:text-white/90">
              {assignedStudents.length > 0 ? tr.manualStudentHint : pt.parentEmailHint}
            </span>
          </div>

          {/* Parent Name & Grade Level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{tr.parentNameLabel}</label>
              <input
                type="text"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder={tr.parentNamePlaceholder}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{tr.gradeLevelLabel}</label>
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder={tr.gradeLevelPlaceholder}
                className={inputClass}
              />
            </div>
          </div>

          {/* Month/Year & Total Hours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                {pt.monthLabel} <span className="font-black">*</span>
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className={inputClass}
              >
                {ETHIOPIAN_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {getLocalizedMonth(m, language)} ({currentYear})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>
                {pt.hoursLabel} <span className="font-black">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="200"
                required
                value={totalHours}
                onChange={(e) => setTotalHours(e.target.value)}
                placeholder="16"
                dir="ltr"
                className={inputClass}
              />
            </div>
          </div>

          {/* Subjects Covered & Attendance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{tr.subjectsCoveredLabel}</label>
              <input
                type="text"
                value={subjectsCovered}
                onChange={(e) => setSubjectsCovered(e.target.value)}
                placeholder={tr.subjectsCoveredPlaceholder}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{tr.attendanceSummaryLabel}</label>
              <input
                type="text"
                value={attendanceSummary}
                onChange={(e) => setAttendanceSummary(e.target.value)}
                placeholder={tr.attendanceSummaryPlaceholder}
                className={inputClass}
              />
            </div>
          </div>

          {/* Overall Academic Score */}
          <div>
            <label className={labelClass}>
              {pt.scoreLabel} <span className="font-black">*</span>
            </label>
            <select
              value={overallScore}
              onChange={(e) =>
                setOverallScore(e.target.value as MonthlyReport['overallScore'])
              }
              className={inputClass}
            >
              {SCORE_OPTIONS.map((score) => (
                <option key={score} value={score}>
                  {getLocalizedScore(score, language)}
                </option>
              ))}
            </select>
          </div>

          {/* Progress & Scores */}
          <div>
            <label className={labelClass}>{tr.progressScoresLabel}</label>
            <textarea
              rows={2}
              value={progressNotes}
              onChange={(e) => setProgressNotes(e.target.value)}
              placeholder={tr.progressScoresPlaceholder}
              className={inputClass}
            />
          </div>

          {/* Strengths Identified (Required) */}
          <div>
            <label className={labelClass}>
              {pt.strengthsLabel} <span className="font-black">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={strengths}
              onChange={(e) => {
                setStrengths(e.target.value);
                if (fieldErrors.strengths && e.target.value.trim()) {
                  setFieldErrors((prev) => ({ ...prev, strengths: undefined }));
                }
              }}
              placeholder={tr.strengthsPlaceholder}
              aria-invalid={Boolean(fieldErrors.strengths)}
              className={inputClass}
            />
            {fieldErrors.strengths && (
              <p className="mt-1 text-xs font-extrabold text-[#004AAD] bg-white border border-[#004AAD] rounded-lg px-2.5 py-1">
                {fieldErrors.strengths}
              </p>
            )}
          </div>

          {/* Areas to Improve (Required) */}
          <div>
            <label className={labelClass}>
              {pt.improvementsLabel} <span className="font-black">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={improvements}
              onChange={(e) => {
                setImprovements(e.target.value);
                if (fieldErrors.improvements && e.target.value.trim()) {
                  setFieldErrors((prev) => ({ ...prev, improvements: undefined }));
                }
              }}
              placeholder={tr.improvementsPlaceholder}
              aria-invalid={Boolean(fieldErrors.improvements)}
              className={inputClass}
            />
            {fieldErrors.improvements && (
              <p className="mt-1 text-xs font-extrabold text-[#004AAD] bg-white border border-[#004AAD] rounded-lg px-2.5 py-1">
                {fieldErrors.improvements}
              </p>
            )}
          </div>

          {/* Tutor Remarks & Next Month Plan */}
          <div>
            <label className={labelClass}>{tr.tutorRemarksLabel}</label>
            <textarea
              rows={2}
              value={tutorRemarks}
              onChange={(e) => setTutorRemarks(e.target.value)}
              placeholder={tr.tutorRemarksPlaceholder}
              className={inputClass}
            />
          </div>

          {/* Action Row: Preview / Download / Submit */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handlePreviewPdf}
              disabled={isGeneratingPreview || isSubmitting}
              className="sm:w-auto py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold text-[#004AAD] bg-white border-2 border-[#004AAD] flex items-center justify-center gap-2 cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors disabled:opacity-60"
            >
              {isGeneratingPreview ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
              <span>{tr.previewPdfBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf || isSubmitting}
              className="sm:w-auto py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold text-[#004AAD] bg-white border-2 border-[#004AAD] flex items-center justify-center gap-2 cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors disabled:opacity-60"
            >
              {isDownloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{tr.downloadPdfBtn}</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 px-5 rounded-xl text-xs sm:text-sm font-black text-white bg-[#004AAD] border-2 border-[#004AAD] hover:opacity-95 transition-opacity shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{tr.generatingPdfBtn}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{tr.submitGenerateBtn}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }
);

MonthlyReportFormCard.displayName = 'MonthlyReportFormCard';
