import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  Loader2,
  Video,
  X,
} from 'lucide-react';
import type { SupportedLanguage, TutorProfile, TutorRegistration21 } from '../types';
import { getRegisteredTutorsTableTranslations } from '../data/registeredTutorsTableTranslations';
import { getAdminHeaderTranslations } from '../data/adminHeaderTranslations';
import { getAdminInterviewModalTranslations } from '../data/adminInterviewModalTranslations';
import { getRtlLayoutAttrs } from '../data/dashboardLocalization';
import { getDisplayTutorId } from '../utils/idGenerator';
import {
  downloadDocumentOrImageFile,
  resolveVaultDataUrlAsync,
} from '../utils/documentVaultDb';
import {
  buildTutorCvSummaryPdfBytes,
  collectAllTutorFiles,
  resolveTutorAssessmentDisplay,
  triggerSafeBlobDownload,
} from '../utils/tutorCvAndFiles';
import {
  createFreshTutorPdfBlobUrl,
  downloadTutorRegistrationPdf,
  resolveTutorPhones,
} from '../utils/tutorDetailsPdf';

export interface TutorCvModalProps {
  tutor: TutorProfile;
  regRecord?: TutorRegistration21 | null;
  language: SupportedLanguage;
  onClose: () => void;
  onPreviewDocument: (docInfo: {
    tutorId: string;
    tutorEmail?: string;
    tutorName: string;
    title: string;
    docType: string;
    docField: string;
    fileName: string;
    mimeType?: string;
    fileSize?: number;
    url: string;
  }) => void;
  onViewRegistrationPdf?: (tutor: TutorProfile, regRecord?: TutorRegistration21 | null) => void;
  onOpenInterview?: (tutor: TutorProfile, regRecord?: TutorRegistration21 | null) => void;
  onDownloadDoc: (url: string, fileName: string, meta?: any) => void;
  onNotify?: (
    type: 'success' | 'error' | 'info' | 'warning',
    message: string,
    title?: string
  ) => void;
}

export const TutorCvModal: React.FC<TutorCvModalProps> = React.memo(
  ({
    tutor,
    regRecord,
    language,
    onClose,
    onPreviewDocument,
    onViewRegistrationPdf,
    onOpenInterview,
    onNotify,
  }) => {
    const tr = useMemo(() => getRegisteredTutorsTableTranslations(language), [language]);
    const interviewTr = useMemo(() => getAdminInterviewModalTranslations(language), [language]);
    const langKey = language || 'en';

    const rawCvUrl = useMemo(
      () =>
        (
          regRecord?.cvResumeUrl ||
          tutor.cvResumeUrl ||
          (tutor as any).cvDocFile ||
          (tutor as any).cvUrl ||
          (tutor as any).resumeUrl ||
          ''
        ).trim(),
      [regRecord?.cvResumeUrl, tutor]
    );

    const coverText = useMemo(
      () =>
        (
          regRecord?.coverLetterText ||
          tutor.coverLetterText ||
          tutor.bio ||
          ''
        ).trim(),
      [regRecord?.coverLetterText, tutor.bio, tutor.coverLetterText]
    );

    const fileName =
      regRecord?.documentMeta?.cvResumeUrl?.name ||
      tutor.documentMeta?.cvResumeUrl?.name ||
      `${(tutor.name || tutor.id || 'Tutor').replace(/[^a-zA-Z0-9_-]+/g, '_')}_CV.pdf`;

    const assessment = useMemo(
      () => resolveTutorAssessmentDisplay(tutor, regRecord),
      [tutor, regRecord]
    );

    const allFiles = useMemo(
      () => collectAllTutorFiles(tutor, regRecord),
      [tutor, regRecord]
    );

    const tutorPhones = useMemo(
      () => resolveTutorPhones(tutor as any, regRecord as any),
      [tutor, regRecord]
    );

    const [resolvedCvUrl, setResolvedCvUrl] = useState<string>(() =>
      rawCvUrl && !rawCvUrl.startsWith('vault://') ? rawCvUrl : ''
    );
    const [resolving, setResolving] = useState<boolean>(false);
    const [busyAction, setBusyAction] = useState<'view' | 'download' | 'summary' | 'regPdfView' | 'regPdfDownload' | null>(null);
    const [statusMessage, setStatusMessage] = useState<{
      type: 'info' | 'error' | 'success';
      text: string;
    } | null>(null);

    const generatedPreviewUrlRef = useRef<string | null>(null);

    // Resolve vault:// / IndexedDB CV document cleanly on open
    useEffect(() => {
      let cancelled = false;
      const shouldResolve =
        !rawCvUrl || rawCvUrl.startsWith('vault://') || rawCvUrl.startsWith('blob:');
      if (!shouldResolve) {
        setResolvedCvUrl(rawCvUrl);
        return;
      }
      setResolving(true);
      resolveVaultDataUrlAsync(rawCvUrl, tutor.id, 'cvResumeUrl', tutor.email)
        .then((hit) => {
          if (cancelled) return;
          if (hit?.dataUrl && !hit.dataUrl.startsWith('vault://')) {
            setResolvedCvUrl(hit.dataUrl);
            setStatusMessage({ type: 'success', text: tr.fileReadyNotice });
          } else {
            setResolvedCvUrl('');
          }
        })
        .catch(() => {
          if (!cancelled) setResolvedCvUrl('');
        })
        .finally(() => {
          if (!cancelled) setResolving(false);
        });
      return () => {
        cancelled = true;
      };
    }, [rawCvUrl, tutor.id, tutor.email, tr.fileReadyNotice]);

    useEffect(() => {
      return () => {
        if (generatedPreviewUrlRef.current) {
          const urlToRevoke = generatedPreviewUrlRef.current;
          window.setTimeout(() => {
            try {
              URL.revokeObjectURL(urlToRevoke);
            } catch {
              // ignore
            }
          }, 5000);
        }
      };
    }, []);

    const buildFallbackPdfBytes = () =>
      buildTutorCvSummaryPdfBytes({
        tutorId: tutor.id,
        tutorName: tutor.name,
        phone: tutor.phone || regRecord?.phoneNumber,
        email: tutor.email || regRecord?.email,
        education:
          tutor.education ||
          (regRecord
            ? `${regRecord.qualificationTier || ''} ${regRecord.fieldOfStudy || ''}`.trim()
            : ''),
        assessmentText: assessment.taken
          ? `${assessment.score} / ${assessment.maxScore} (${assessment.pct}% - ${
              assessment.passed ? 'Passed' : 'Needs Review'
            })`
          : tr.assessmentNotTaken,
        coverText,
      });

    const handleViewCv = async () => {
      setBusyAction('view');
      setStatusMessage(null);
      try {
        let targetUrl = resolvedCvUrl;
        if (!targetUrl && (rawCvUrl.startsWith('vault://') || !rawCvUrl)) {
          const hit = await resolveVaultDataUrlAsync(
            rawCvUrl,
            tutor.id,
            'cvResumeUrl',
            tutor.email
          );
          if (hit?.dataUrl && !hit.dataUrl.startsWith('vault://')) {
            targetUrl = hit.dataUrl;
            setResolvedCvUrl(hit.dataUrl);
          }
        }

        if (targetUrl) {
          onPreviewDocument({
            tutorId: tutor.id,
            tutorEmail: tutor.email,
            tutorName: tutor.name,
            title: `${tutor.name} — ${tr.cvDocumentLabel}`,
            docType: tr.cvDocumentLabel,
            docField: 'cvResumeUrl',
            fileName,
            mimeType: 'application/pdf',
            url: targetUrl,
          });
          setStatusMessage({ type: 'success', text: tr.fileReadyNotice });
          return;
        }

        // Clean generated PDF summary fallback so View NEVER no-ops
        const bytes = buildFallbackPdfBytes();
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        generatedPreviewUrlRef.current = blobUrl;
        onPreviewDocument({
          tutorId: tutor.id,
          tutorEmail: tutor.email,
          tutorName: tutor.name,
          title: `${tutor.name} — ${tr.cvSummaryFallbackLabel}`,
          docType: tr.cvSummaryFallbackLabel,
          docField: 'cvResumeUrl',
          fileName,
          mimeType: 'application/pdf',
          url: blobUrl,
        });
        setStatusMessage({ type: 'info', text: tr.fileMissingNotice });
      } catch {
        setStatusMessage({ type: 'error', text: tr.fileErrorNotice });
        onNotify?.('error', tr.fileErrorNotice, tr.cvDocumentLabel);
      } finally {
        setBusyAction(null);
      }
    };

    const handleDownloadCv = async () => {
      setBusyAction('download');
      setStatusMessage(null);
      try {
        if (resolvedCvUrl || rawCvUrl) {
          const ok = await downloadDocumentOrImageFile({
            url: resolvedCvUrl || rawCvUrl,
            fileName,
            title: `${tutor.name} — Curriculum Vitae`,
            holderName: tutor.name,
            docType: 'Curriculum Vitae (CV / Resume)',
            ownerId: tutor.id,
            docField: 'cvResumeUrl',
            ownerEmail: tutor.email,
            preferPdf: true,
          });
          if (ok) {
            setStatusMessage({ type: 'success', text: tr.fileReadyNotice });
            onNotify?.('success', `${fileName} downloaded.`, tr.cvDocumentLabel);
            return;
          }
        }

        // Always produce a real downloadable PDF summary from the saved Step 4 record
        const bytes = buildFallbackPdfBytes();
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        const saved = triggerSafeBlobDownload(blob, fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
        if (saved) {
          setStatusMessage({ type: 'info', text: tr.fileMissingNotice });
          onNotify?.('info', tr.fileMissingNotice, tr.cvDocumentLabel);
        } else {
          setStatusMessage({ type: 'error', text: tr.fileErrorNotice });
          onNotify?.('error', tr.fileErrorNotice, tr.cvDocumentLabel);
        }
      } catch {
        setStatusMessage({ type: 'error', text: tr.fileErrorNotice });
        onNotify?.('error', tr.fileErrorNotice, tr.cvDocumentLabel);
      } finally {
        setBusyAction(null);
      }
    };

    const handleDownloadSummaryPdf = () => {
      setBusyAction('summary');
      try {
        const bytes = buildFallbackPdfBytes();
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        const displayIdForFile = getDisplayTutorId({
          id: tutor.id,
          displayId: tutor.displayId || regRecord?.displayId,
          code: tutor.code || regRecord?.code,
        });
        const summaryName = `Ador-CV-Summary-${(displayIdForFile || 'tutor').replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
        const ok = triggerSafeBlobDownload(blob, summaryName);
        if (ok) {
          onNotify?.('success', `${summaryName} downloaded.`, tr.cvDocumentLabel);
        } else {
          setStatusMessage({ type: 'error', text: tr.fileErrorNotice });
        }
      } finally {
        setBusyAction(null);
      }
    };

    const handleViewRegistrationPdf = () => {
      if (onViewRegistrationPdf) {
        onViewRegistrationPdf(tutor, regRecord);
        return;
      }
      setBusyAction('regPdfView');
      try {
        const fresh = createFreshTutorPdfBlobUrl(tutor, regRecord);
        generatedPreviewUrlRef.current = fresh.url;
        onPreviewDocument({
          tutorId: tutor.id,
          tutorEmail: tutor.email,
          tutorName: tutor.name,
          title: `${tutor.name} — ${tr.tutorRegPdfTitle}`,
          docType: tr.tutorRegPdfTitle,
          docField: 'registrationPdf',
          fileName: fresh.fileName,
          mimeType: 'application/pdf',
          url: fresh.url,
        });
      } catch {
        setStatusMessage({ type: 'error', text: tr.tutorRegPdfErrorToast });
        onNotify?.('error', tr.tutorRegPdfErrorToast, tr.tutorRegPdfTitle);
      } finally {
        setBusyAction(null);
      }
    };

    const handleDownloadRegistrationPdf = () => {
      setBusyAction('regPdfDownload');
      try {
        const res = downloadTutorRegistrationPdf(tutor, regRecord);
        if (res.ok) {
          onNotify?.('success', tr.tutorRegPdfDownloadedToast, tr.tutorRegPdfTitle);
        } else {
          setStatusMessage({ type: 'error', text: tr.tutorRegPdfErrorToast });
          onNotify?.('error', tr.tutorRegPdfErrorToast, tr.tutorRegPdfTitle);
        }
      } finally {
        setBusyAction(null);
      }
    };

    const hasBinaryCv = Boolean(resolvedCvUrl);

    const modalContent = (
      <div
        {...getRtlLayoutAttrs(langKey)}
        className="fixed inset-0 z-[100050] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-2xl border-2 border-[#004AAD] w-full max-w-3xl p-4 sm:p-6 shadow-2xl text-[#004AAD] space-y-4 relative max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b-2 border-[#004AAD]/20 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Award className="w-5 h-5 text-[#004AAD] shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-[#004AAD] break-words">
                  {tr.fullCvTitle} — <bdi>{tutor.name}</bdi>
                </h3>
                <p className="text-[11px] font-bold opacity-85">
                  {(() => {
                    const displayId = getDisplayTutorId({
                      id: tutor.id,
                      displayId: tutor.displayId || regRecord?.displayId,
                      code: tutor.code || regRecord?.code,
                    });
                    const prevIds = Array.from(
                      new Set([
                        ...(Array.isArray(tutor.previousDisplayIds) ? tutor.previousDisplayIds : []),
                        ...(Array.isArray(regRecord?.previousDisplayIds) ? regRecord.previousDisplayIds : []),
                      ])
                    ).filter((x) => Boolean(x) && x !== displayId);
                    const hdrTr = getAdminHeaderTranslations(langKey);
                    return (
                      <>
                        <bdi>{displayId}</bdi>
                        {prevIds.length > 0 && (
                          <span className="opacity-75">
                            {' '}
                            ({hdrTr.previousIdLabel}: <bdi>{prevIds[prevIds.length - 1]}</bdi>)
                          </span>
                        )}
                      </>
                    );
                  })()}
                  {tutor.email ? (
                    <>
                      {' '}
                      &bull; <bdi>{tutor.email}</bdi>
                    </>
                  ) : null}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-bold text-[#004AAD]">
                  <span>
                    <span className="opacity-80">{tr.primaryPhoneLabel}:</span>{' '}
                    <bdi>{tutorPhones.primary || tr.notProvided}</bdi>
                  </span>
                  <span>
                    <span className="opacity-80">{tr.secondaryPhoneLabel}:</span>{' '}
                    <bdi>{tutorPhones.secondary || tr.notProvided}</bdi>
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr.closeModal}
              className="p-1.5 rounded-full text-[#004AAD] hover:bg-[#004AAD] hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary CV Document Row with WORKING View & Download */}
          <div className="p-3.5 rounded-xl border-2 border-[#004AAD] bg-white space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#004AAD] shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-xs text-[#004AAD] block truncate">
                    {tr.cvDocumentLabel}: <bdi>{fileName}</bdi>
                  </span>
                  <span className="text-[11px] font-medium opacity-80">
                    {resolving
                      ? tr.openingBtn
                      : hasBinaryCv
                        ? tr.fileReadyNotice
                        : tr.cvSummaryFallbackLabel}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleViewCv}
                  className="px-3 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'view' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>{busyAction === 'view' ? tr.openingBtn : tr.viewBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleDownloadCv}
                  className="px-3 py-1.5 rounded-lg bg-white text-[#004AAD] border-2 border-[#004AAD] hover:bg-[#004AAD] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                >
                  {busyAction === 'download' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{busyAction === 'download' ? tr.downloadingBtn : tr.downloadBtn}</span>
                </button>
              </div>
            </div>

            {statusMessage && (
              <div
                className={`px-3 py-2 rounded-lg text-[11px] font-bold flex items-center gap-2 border ${
                  statusMessage.type === 'error'
                    ? 'bg-white text-[#004AAD] border-2 border-[#004AAD]'
                    : 'bg-[#004AAD]/5 text-[#004AAD] border-[#004AAD]/40'
                }`}
              >
                {statusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {!hasBinaryCv && !resolving && !statusMessage && (
              <p className="text-[11px] font-medium text-[#004AAD] bg-[#004AAD]/5 px-3 py-2 rounded-lg border border-[#004AAD]/30">
                {tr.fileMissingNotice}
              </p>
            )}
          </div>

          {/* PAIRED LAYOUT: Cover Letter & Bio Statement + 15-Question Assessment Score */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
            {/* Cover Letter & Bio Statement (2/3 width on desktop) */}
            <div className="md:col-span-2 flex flex-col">
              <span className="font-black uppercase tracking-wider text-[11px] text-[#004AAD] block mb-1.5">
                {tr.coverLetterLabel}:
              </span>
              <div className="flex-1 p-4 rounded-xl border border-[#004AAD] bg-white text-xs text-[#004AAD] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere] max-h-[42vh] overflow-y-auto">
                {coverText ? (
                  <bdi>{coverText}</bdi>
                ) : (
                  <span className="italic opacity-80">{tr.noCvProvided}</span>
                )}
              </div>
            </div>

            {/* 15-Question Assessment Score Card (1/3 width right next to description) */}
            <div className="flex flex-col">
              <span className="font-black uppercase tracking-wider text-[11px] text-[#004AAD] block mb-1.5">
                {tr.assessmentScoreLabel}:
              </span>
              <div className="flex-1 p-4 rounded-xl border-2 border-[#004AAD] bg-white flex flex-col items-center justify-center text-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-[#004AAD] text-white flex items-center justify-center">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                {assessment.taken ? (
                  <>
                    <div className="text-2xl font-black text-[#004AAD] leading-none">
                      <bdi>
                        {assessment.score} / {assessment.maxScore}
                      </bdi>
                    </div>
                    <div className="text-sm font-extrabold text-[#004AAD]">
                      <bdi>{assessment.pct}%</bdi>
                    </div>
                    <span
                      className={`px-3 py-0.5 rounded-full text-[11px] font-black border ${
                        assessment.passed
                          ? 'bg-[#004AAD] text-white border-[#004AAD]'
                          : 'bg-white text-[#004AAD] border-[#004AAD]'
                      }`}
                    >
                      {assessment.passed ? tr.assessmentPassed : tr.assessmentReview}
                    </span>
                    {assessment.trackKey && (
                      <span className="text-[10px] font-bold opacity-85">
                        <bdi>{assessment.trackKey}</bdi>
                      </span>
                    )}
                    {assessment.completedAt && (
                      <span className="text-[10px] font-medium opacity-80">
                        {tr.assessmentCompletedLabel}: <bdi>{assessment.completedAt}</bdi>
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-black text-[#004AAD]">
                      <bdi>{tr.assessmentNotTaken}</bdi>
                    </div>
                    <p className="text-[11px] font-medium opacity-80">
                      {tr.assessmentScoreLabel}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Additional Uploaded Tutor Files & Certificates */}
          {allFiles.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#004AAD]/20">
              <span className="font-black uppercase tracking-wider text-[11px] text-[#004AAD] block">
                {tr.uploadedFilesTitle} (<bdi>{allFiles.length}</bdi>)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {allFiles.map((f) => (
                  <div
                    key={f.id}
                    className="p-2.5 rounded-xl border border-[#004AAD] bg-white flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{f.label}</div>
                      <div className="text-[10px] opacity-80 truncate">
                        <bdi>{f.fileName}</bdi>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          let url = f.url;
                          if (!url || url.startsWith('vault://')) {
                            const hit = await resolveVaultDataUrlAsync(
                              url,
                              tutor.id,
                              f.field,
                              tutor.email
                            );
                            if (hit?.dataUrl) url = hit.dataUrl;
                          }
                          if (!url) {
                            onNotify?.('warning', tr.fileErrorNotice, f.label);
                            return;
                          }
                          onPreviewDocument({
                            tutorId: tutor.id,
                            tutorEmail: tutor.email,
                            tutorName: tutor.name,
                            title: `${tutor.name} — ${f.label}`,
                            docType: f.label,
                            docField: f.field,
                            fileName: f.fileName,
                            mimeType: f.mimeType,
                            fileSize: f.size,
                            url,
                          });
                        }}
                        className="px-2 py-1 rounded-lg bg-[#004AAD] text-white text-[10px] font-bold cursor-pointer"
                      >
                        {tr.viewBtn}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await downloadDocumentOrImageFile({
                            url: f.url,
                            fileName: f.fileName,
                            title: f.label,
                            holderName: tutor.name,
                            docType: f.label,
                            ownerId: tutor.id,
                            docField: f.field,
                            ownerEmail: tutor.email,
                          });
                          if (!ok) {
                            onNotify?.('error', tr.fileErrorNotice, f.label);
                          }
                        }}
                        className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[10px] font-bold cursor-pointer"
                      >
                        {tr.downloadBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer with Registration Detail PDF View/Download */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#004AAD]/20">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleViewRegistrationPdf}
                className="px-3.5 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{tr.viewRegPdfBtn}</span>
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleDownloadRegistrationPdf}
                className="px-3.5 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr.downloadRegPdfBtn}</span>
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleDownloadSummaryPdf}
                className="px-3 py-2 rounded-xl bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr.downloadSummaryPdfBtn}</span>
              </button>
              {onOpenInterview && (
                <button
                  type="button"
                  onClick={() => onOpenInterview(tutor, regRecord)}
                  className="px-3.5 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{interviewTr.interviewBtn}</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer hover:opacity-95"
            >
              {tr.closeModal}
            </button>
          </div>
        </div>
      </div>
    );

    return typeof document !== 'undefined' && document.body
      ? createPortal(modalContent, document.body)
      : modalContent;
  }
);

TutorCvModal.displayName = 'TutorCvModal';
