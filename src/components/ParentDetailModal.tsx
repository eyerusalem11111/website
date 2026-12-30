import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Pencil,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { ParentRegistration19, SupportedLanguage } from '../types';
import { getRegisteredParentsTranslations } from '../data/registeredParentsTranslations';
import { getAdminHeaderTranslations } from '../data/adminHeaderTranslations';
import { getParentStep3Translations } from '../data/parentStep3Translations';
import {
  getLocalizedPersonName,
  getLocalizedStatusPill,
  getRtlLayoutAttrs,
} from '../data/dashboardLocalization';
import { normalizeParentExportRecord } from '../utils/parentExportNormalizer';
import {
  createFreshParentPdfBlobUrl,
  downloadParentRegistrationPdf,
  resolveParentCurriculumSummary,
  resolvePreferredContactTime,
  revokeParentPdfBlobUrl,
} from '../utils/parentDetailsPdf';
import { UserAvatar } from './UserAvatar';

export interface ParentDetailModalProps {
  isOpen: boolean;
  parent: ParentRegistration19 | null;
  rowIndex?: number;
  language: SupportedLanguage;
  onClose: () => void;
  onEdit: (parent: ParentRegistration19) => void;
  onDelete: (parent: ParentRegistration19) => void;
  onViewPdf?: (parent: ParentRegistration19, rowIndex?: number) => void;
  onToast?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const ParentDetailModal: React.FC<ParentDetailModalProps> = ({
  isOpen,
  parent,
  rowIndex,
  language,
  onClose,
  onEdit,
  onDelete,
  onViewPdf,
  onToast,
}) => {
  const tr = getRegisteredParentsTranslations(language);
  const step3Tr = getParentStep3Translations(language);
  const [showInlinePdf, setShowInlinePdf] = useState(false);
  const [pdfPreviewState, setPdfPreviewState] = useState<{ url: string; fileName: string } | null>(
    null
  );

  const norm = useMemo(
    () => (parent ? normalizeParentExportRecord(parent, rowIndex) : null),
    [parent, rowIndex]
  );

  const preferredContactTime = useMemo(
    () => (parent ? resolvePreferredContactTime(parent as any) : tr.notSpecified),
    [parent, tr.notSpecified]
  );

  const currSummary = useMemo(
    () => (parent ? resolveParentCurriculumSummary(parent as any, language) : null),
    [parent, language]
  );

  // Clean up inline PDF preview whenever parent changes or modal closes
  useEffect(() => {
    setShowInlinePdf(false);
    setPdfPreviewState(null);
    return () => {
      if (parent?.id) revokeParentPdfBlobUrl(parent.id);
    };
  }, [parent?.id, parent?.updatedAt, isOpen]);

  if (!isOpen || !parent || !norm) return null;

  const avatarUrl =
    parent.avatarUrl ||
    (parent as any).profilePictureUrl ||
    (parent as any).photoUrl ||
    '';

  const displayName = getLocalizedPersonName(norm.parentFullName, language);
  const studentDisplayName = getLocalizedPersonName(norm.studentFullName, language);
  const contactDisplay =
    preferredContactTime === 'Not specified' ? tr.notSpecified : preferredContactTime;

  const monthlyFee =
    parent.monthlyFee !== undefined && parent.monthlyFee !== null && String(parent.monthlyFee).trim() !== ''
      ? `${parent.monthlyFee} ETB`
      : parent.amountDue !== undefined && parent.amountDue !== null && String(parent.amountDue).trim() !== ''
      ? `${parent.amountDue} ETB`
      : tr.notSpecified;

  const localizeVal = (v: string) => (!v || v === 'Not specified' ? tr.notSpecified : v);

  const handleToggleInlinePdf = () => {
    if (onViewPdf && !showInlinePdf) {
      // Allow opening inline right here for quick inspection
    }
    if (showInlinePdf) {
      setShowInlinePdf(false);
      revokeParentPdfBlobUrl(parent.id);
      setPdfPreviewState(null);
      return;
    }
    const fresh = createFreshParentPdfBlobUrl(parent as any, rowIndex);
    setPdfPreviewState(fresh);
    setShowInlinePdf(true);
  };

  const handleDownloadPdf = () => {
    const res = downloadParentRegistrationPdf(parent as any, rowIndex);
    if (res.ok) {
      onToast?.('success', tr.pdfGeneratedToast);
    } else {
      onToast?.('error', tr.pdfErrorToast);
    }
  };

  const DetailField: React.FC<{ label: string; value: string; bdi?: boolean; full?: boolean }> = ({
    label,
    value,
    bdi,
    full,
  }) => (
    <div
      className={`p-2.5 rounded-xl border border-[#004AAD]/25 bg-white ${
        full ? 'sm:col-span-2' : ''
      }`}
    >
      <div className="text-[10px] font-black uppercase tracking-wide text-[#004AAD]/80">
        {label}
      </div>
      <div className="text-xs sm:text-sm font-bold text-[#004AAD] mt-0.5 break-words">
        {bdi ? <bdi>{value}</bdi> : value}
      </div>
    </div>
  );

  const modalNode = (
    <div
      {...getRtlLayoutAttrs(language)}
      className="fixed inset-0 z-[100050] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-white rounded-3xl border-2 border-[#004AAD] shadow-2xl overflow-hidden flex flex-col text-[#004AAD]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#004AAD] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black truncate">{tr.detailModalTitle}</h3>
              <p className="text-[11px] font-semibold opacity-95 truncate">
                <bdi>{norm.id}</bdi> • <bdi>{displayName}</bdi>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr.closeBtn}
            className="w-9 h-9 rounded-xl bg-white text-[#004AAD] flex items-center justify-center cursor-pointer hover:opacity-90 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Identity + Status + Preferred Contact Time Spotlight */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl border-2 border-[#004AAD] bg-white">
            <div className="flex items-center gap-4 min-w-0">
              <UserAvatar
                avatarUrl={avatarUrl}
                name={displayName}
                role="parent"
                size="accessible"
                cover
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#004AAD] text-white font-mono text-xs font-black">
                    <bdi>{norm.id}</bdi>
                  </span>
                  {Array.isArray(parent?.previousDisplayIds) && parent.previousDisplayIds.length > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD]/40 font-mono text-[10px] font-bold">
                      {getAdminHeaderTranslations(language).previousIdLabel}:{' '}
                      <bdi>{parent.previousDisplayIds[parent.previousDisplayIds.length - 1]}</bdi>
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-black border-2 border-[#004AAD] ${
                      norm.isApproved ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD]'
                    }`}
                  >
                    {getLocalizedStatusPill(parent.status || 'pending', language)}
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-black break-words">
                  <bdi>{displayName}</bdi>
                </h4>
                <p className="text-xs font-bold opacity-90">
                  {tr.studentNameLabel}: <bdi>{studentDisplayName}</bdi>
                </p>
              </div>
            </div>

            {/* Preferred Contact Time Highlight Card */}
            <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-[#004AAD] text-white md:max-w-xs w-full shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide">
                <Clock className="w-4 h-4 shrink-0" />
                <span>{tr.preferredContactTimeShort}</span>
              </div>
              <div className="text-sm font-black mt-1 break-words">
                <bdi>{contactDisplay}</bdi>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (onViewPdf) {
                  onViewPdf(parent, rowIndex);
                } else {
                  handleToggleInlinePdf();
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5 hover:opacity-90"
            >
              <Eye className="w-4 h-4" />
              <span>{!onViewPdf && showInlinePdf ? tr.closeBtn : tr.viewPdfBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3.5 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#004AAD] hover:text-white transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{tr.downloadPdfBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(parent)}
              className="px-3.5 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer inline-flex items-center gap-1.5 ms-auto hover:bg-[#004AAD] hover:text-white transition-colors"
            >
              <Pencil className="w-4 h-4" />
              <span>{tr.editParentBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(parent)}
              className="px-3.5 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#004AAD] hover:text-white transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>{tr.deleteParentBtn}</span>
            </button>
          </div>

          <p className="text-[11px] font-semibold text-[#004AAD]/90">{tr.pdfReadyNotice}</p>

          {/* Optional Inline Dynamic PDF Preview */}
          {showInlinePdf && pdfPreviewState && (
            <div className="rounded-2xl border-2 border-[#004AAD] overflow-hidden bg-white">
              <div className="px-3.5 py-2 bg-[#004AAD] text-white flex items-center justify-between text-xs font-black">
                <span className="truncate">
                  {tr.pdfPreviewTitle}: <bdi>{pdfPreviewState.fileName}</bdi>
                </span>
                <button
                  type="button"
                  onClick={handleToggleInlinePdf}
                  className="px-2 py-0.5 rounded bg-white text-[#004AAD] text-[11px] font-black cursor-pointer"
                >
                  {tr.closeBtn}
                </button>
              </div>
              <iframe
                src={pdfPreviewState.url}
                title={tr.pdfPreviewTitle}
                className="w-full h-[460px] bg-white border-0"
              />
            </div>
          )}

          {/* Section 1: Parent & Contact */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 border-b-2 border-[#004AAD] pb-1.5 font-black text-sm">
              <User className="w-4 h-4" />
              <span>{tr.sectionParentContact}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <DetailField label={tr.parentIdLabel} value={norm.id} bdi />
              <DetailField label={tr.parentNameLabel} value={displayName} bdi />
              <DetailField label={tr.primaryPhoneLabel} value={localizeVal(norm.phoneNumber1)} bdi />
              <DetailField label={tr.secondaryPhoneLabel} value={localizeVal(norm.phoneNumber2)} bdi />
              <DetailField label={tr.emailLabel} value={localizeVal(norm.email)} bdi />
              <DetailField label={tr.telegramLabel} value={localizeVal(norm.telegramUsername)} bdi />
              <DetailField label={tr.addressLabel} value={localizeVal(norm.fullLocation)} full />
              <DetailField label={tr.deliveryModeLabel} value={localizeVal(norm.deliveryMode)} full />
            </div>
          </section>

          {/* Section 2: Student & Academic */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 border-b-2 border-[#004AAD] pb-1.5 font-black text-sm">
              <GraduationCap className="w-4 h-4" />
              <span>{tr.sectionStudentAcademic}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <DetailField label={tr.studentNameLabel} value={studentDisplayName} bdi />
              <DetailField
                label={step3Tr.curriculumTrackField}
                value={
                  currSummary
                    ? /international|check-?point/i.test(currSummary.curriculumTrack)
                      ? step3Tr.intlTrackName
                      : step3Tr.nationalTrackName
                    : tr.notSpecified
                }
              />
              <DetailField
                label={step3Tr.intlCurriculumField}
                value={localizeVal(currSummary?.intlCurriculumName || 'Not specified')}
                bdi
              />
              <DetailField label={tr.gradeLabel} value={localizeVal(norm.gradeLevel)} bdi />
              <DetailField
                label={step3Tr.selectedServicesField}
                value={localizeVal(currSummary?.selectedServicesText || 'Not specified')}
                full
              />
              <DetailField
                label={step3Tr.unlistedServiceField}
                value={localizeVal(currSummary?.unlistedService || 'Not specified')}
                full
              />
              <DetailField label={tr.schoolLabel} value={localizeVal(norm.currentSchool)} />
              <DetailField label={tr.subjectsLabel} value={localizeVal(norm.requestedSubjects)} />
              <DetailField label={tr.curriculumLabel} value={localizeVal(norm.curriculumDetails)} full />
              <DetailField label={tr.specialNeedsLabel} value={localizeVal(norm.specialNeeds)} full />
            </div>
          </section>

          {/* Section 3: Schedule & Preferred Contact Time */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 border-b-2 border-[#004AAD] pb-1.5 font-black text-sm">
              <Clock className="w-4 h-4" />
              <span>{tr.sectionScheduleContact}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl border-2 border-[#004AAD] bg-[#004AAD]/5 sm:col-span-2">
                <div className="text-[10px] font-black uppercase tracking-wide text-[#004AAD]">
                  {tr.preferredContactTimeLabel}
                </div>
                <div className="text-sm font-black text-[#004AAD] mt-0.5 break-words">
                  <bdi>{contactDisplay}</bdi>
                </div>
              </div>
              <DetailField label={tr.contactMethodsLabel} value={localizeVal(norm.preferredContactMethodsDisplay)} />
              <DetailField label={tr.tutoringTimeSlotLabel} value={localizeVal(norm.preferredTimeSlots)} bdi />
              <DetailField label={tr.preferredDaysLabel} value={localizeVal(norm.preferredDays)} />
              <DetailField label={tr.sessionHoursLabel} value={localizeVal(norm.sessionHours)} bdi />
              <DetailField label={tr.yearlyCommitmentLabel} value={localizeVal(norm.yearlyCommitment)} bdi />
              <DetailField label={tr.startDateLabel} value={localizeVal(norm.startDate)} bdi />
            </div>
          </section>

          {/* Section 4: Payment & Notes */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 border-b-2 border-[#004AAD] pb-1.5 font-black text-sm">
              <CreditCard className="w-4 h-4" />
              <span>{tr.sectionPaymentNotes}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <DetailField label={tr.registeredAtLabel} value={localizeVal(norm.registrationTimestamp)} bdi />
              <DetailField label={tr.paymentMethodLabel} value={localizeVal(norm.paymentMethod)} />
              <DetailField label={tr.transactionRefLabel} value={localizeVal(norm.transactionReference)} bdi />
              <DetailField label={tr.monthlyFeeLabel} value={monthlyFee} bdi />
              <DetailField label={tr.nextDueDateLabel} value={parent.nextDueDate || tr.notSpecified} bdi />
              <DetailField
                label={tr.statusLabel}
                value={getLocalizedStatusPill(parent.status || 'pending', language)}
              />
              <DetailField label={tr.notesLabel} value={localizeVal(norm.additionalNotes)} full />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t-2 border-[#004AAD]/20 bg-white flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
          >
            {tr.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' && document.body
    ? createPortal(modalNode, document.body)
    : modalNode;
};

export default ParentDetailModal;
