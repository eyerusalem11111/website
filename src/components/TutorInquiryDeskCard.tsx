import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  Send,
  Mail,
  Phone,
  ArrowUpRight,
  MessageSquare,
  Copy,
  Check,
  Users,
} from 'lucide-react';
import type { SupportedLanguage, TutorProfile, ParentMessageQuery } from '../types';
import type { MonthlyReportStudentOption } from './MonthlyReportFormCard';
import { getDashboardCardTranslations } from '../data/dashboardCardTranslations';
import { PORTAL_EXTRA_TRANSLATIONS } from '../data/portalExtraTranslations';
import { getInquiryDeskTranslations } from '../data/inquiryDeskTranslations';
import {
  getLocalizedPersonName,
  getLocalizedGrade,
  getRtlLayoutAttrs,
} from '../data/dashboardLocalization';
import {
  copyTextToClipboard,
  getDeskDisplayLabel,
  TUTOR_DESK_TO_SLUG,
} from '../utils/seoAndRouting';
import { DeskCopyLinkButton } from './DeskContextMenu';
import { syncManager } from '../utils/syncManager';
import {
  safeStorage,
  getPersistedDeletedIds,
  isRecordDeletedByMap,
  normalizeOwnerUid,
} from '../utils/safeStorage';
import { normalizeSequentialId } from '../utils/idGenerator';

export interface TutorInquiryDeskCardProps {
  tutor: TutorProfile;
  assignedStudents: MonthlyReportStudentOption[];
  inquiries: ParentMessageQuery[];
  onInquiriesUpdated: (updated: ParentMessageQuery[]) => void;
  language: SupportedLanguage;
  copiedDeskSlug: string | null;
  onCopyDeskLink: () => void;
  deskContextHandlers: Record<string, any>;
  showToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

type StatusFilter = 'all' | 'open' | 'in_review' | 'resolved';

const getInquiryStatusBucket = (inq: ParentMessageQuery): 'open' | 'in_review' | 'resolved' => {
  if (inq.status === 'resolved') return 'resolved';
  const hasReply =
    Boolean(inq.adminReply) ||
    (Array.isArray(inq.responseHistory) && inq.responseHistory.length > 0);
  if (hasReply || inq.status === 'contacted') return 'in_review';
  return 'open';
};

export const TutorInquiryDeskCard: React.FC<TutorInquiryDeskCardProps> = React.memo(
  ({
    tutor,
    assignedStudents,
    inquiries,
    onInquiriesUpdated,
    language,
    copiedDeskSlug,
    onCopyDeskLink,
    deskContextHandlers,
    showToast,
  }) => {
    const langKey = (language as SupportedLanguage) || 'en';
    const cardTr = useMemo(() => getDashboardCardTranslations(langKey), [langKey]);
    const extraTr = useMemo(() => PORTAL_EXTRA_TRANSLATIONS[langKey], [langKey]);
    const inqTr = useMemo(() => getInquiryDeskTranslations(langKey), [langKey]);

    const [inquirySubject, setInquirySubject] = useState<string>('Monthly Payout & Receipt Inquiry');
    const [customInquiryText, setCustomInquiryText] = useState<string>('');
    const [selectedStudentKey, setSelectedStudentKey] = useState<string>('');
    const [inquiryMessage, setInquiryMessage] = useState<string>('');
    const [inquirySent, setInquirySent] = useState<boolean>(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [copiedInqId, setCopiedInqId] = useState<string | null>(null);
    const copiedTimerRef = React.useRef<number | null>(null);

    useEffect(() => {
      return () => {
        if (copiedTimerRef.current !== null && typeof window !== 'undefined') {
          window.clearTimeout(copiedTimerRef.current);
        }
      };
    }, []);

    const normalizedTutorUid = useMemo(
      () => normalizeOwnerUid(tutor.id) || String(tutor.id || '').trim().toLowerCase(),
      [tutor.id]
    );
    const normalizedTutorCode = useMemo(
      () => (normalizeSequentialId(tutor.id, 'AT') || '').trim().toLowerCase(),
      [tutor.id]
    );
    const normalizedTutorEmail = useMemo(
      () => String(tutor.email || '').trim().toLowerCase(),
      [tutor.email]
    );

    // Strict tutor-scoped inquiry filtering so cross-account or parent inquiries never leak
    const myTutorInquiries = useMemo(() => {
      const deletedMap = getPersistedDeletedIds();
      return (inquiries || [])
        .filter((inq) => {
          if (!inq || isRecordDeletedByMap(inq, deletedMap)) return false;
          if (inq.sourceRole !== 'tutor') return false;

          const recUid = String(inq.tutorUid || inq.senderUid || '').trim().toLowerCase();
          const recTid = String(inq.tutorId || '').trim().toLowerCase();
          const recNormTid = (normalizeSequentialId(inq.tutorId, 'AT') || '').trim().toLowerCase();
          const recEmail = String(inq.tutorEmail || inq.email || '').trim().toLowerCase();

          // If record has explicit tutorUid and active tutor has id, require match
          if (recUid && normalizedTutorUid) {
            if (recUid === normalizedTutorUid) return true;
            if (normalizedTutorCode && (recUid === normalizedTutorCode || recNormTid === normalizedTutorCode)) {
              return true;
            }
            return false;
          }
          if (recTid && (recTid === normalizedTutorUid || (normalizedTutorCode && recNormTid === normalizedTutorCode))) {
            return true;
          }
          if (!recUid && !recTid && normalizedTutorEmail && recEmail) {
            return recEmail === normalizedTutorEmail;
          }
          return false;
        })
        .slice()
        .sort((a, b) => {
          const ta = Math.max(
            Number(a.updatedAt || 0),
            Date.parse(a.respondedAt || a.submittedAt || a.date || '') || 0
          );
          const tb = Math.max(
            Number(b.updatedAt || 0),
            Date.parse(b.respondedAt || b.submittedAt || b.date || '') || 0
          );
          return tb - ta;
        });
    }, [inquiries, normalizedTutorUid, normalizedTutorCode, normalizedTutorEmail]);

    const statusCounts = useMemo(() => {
      let open = 0;
      let inReview = 0;
      let resolved = 0;
      for (const inq of myTutorInquiries) {
        const bucket = getInquiryStatusBucket(inq);
        if (bucket === 'resolved') resolved++;
        else if (bucket === 'in_review') inReview++;
        else open++;
      }
      return { all: myTutorInquiries.length, open, inReview, resolved };
    }, [myTutorInquiries]);

    const visibleInquiries = useMemo(() => {
      if (statusFilter === 'all') return myTutorInquiries;
      return myTutorInquiries.filter((inq) => getInquiryStatusBucket(inq) === statusFilter);
    }, [myTutorInquiries, statusFilter]);

    const handleCopyMessage = useCallback(async (inq: ParentMessageQuery) => {
      const ok = await copyTextToClipboard(`${inq.subject || 'Inquiry'}\n${inq.message}`);
      if (ok) {
        setCopiedInqId(inq.id);
        if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = window.setTimeout(() => {
          setCopiedInqId((prev) => (prev === inq.id ? null : prev));
          copiedTimerRef.current = null;
        }, 1800);
      }
    }, []);

    const handleSendInquiry = useCallback(
      async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !inquiryMessage.trim()) return;
        const finalSubject =
          inquirySubject === 'Custom'
            ? customInquiryText.trim() || 'Custom Inquiry'
            : inquirySubject;

        const linkedStudent = selectedStudentKey
          ? assignedStudents.find(
              (s) => `${s.studentName}::${s.parentEmail}` === selectedStudentKey
            )
          : undefined;

        setIsSubmitting(true);
        try {
          const existing =
            safeStorage.getItem('ador_parent_inquiries') ||
            localStorage.getItem('ador_parent_inquiries');
          const list = existing ? JSON.parse(existing) : [];
          const nowTs = Date.now();
          const newInquiry: ParentMessageQuery = {
            id: 'inq-t-' + nowTs,
            sourceRole: 'tutor',
            senderUid: tutor.id || '',
            tutorUid: tutor.id || '',
            tutorId: tutor.id || '',
            tutorName: tutor.name || 'Tutor User',
            tutorEmail: tutor.email || '',
            tutorPhone: tutor.phone || '',
            parentName: tutor.name || 'Tutor User',
            parentEmail: tutor.email || '',
            parentPhone: tutor.phone || '',
            phone: tutor.phone || '',
            email: tutor.email || '',
            studentName: linkedStudent?.studentName || undefined,
            linkedParentName: linkedStudent?.parentName || undefined,
            linkedParentEmail: linkedStudent?.parentEmail || undefined,
            subjectOrGrade: linkedStudent?.gradeLevel || finalSubject,
            date: new Date().toISOString().split('T')[0],
            submittedAt: new Date().toISOString(),
            subject: finalSubject,
            message: inquiryMessage.trim(),
            status: 'new',
            updatedAt: nowTs,
          };
          const updated = [newInquiry, ...(Array.isArray(list) ? list : [])];
          await syncManager.commitStateMutationToServer({ parentInquiries: updated });
          safeStorage.setItem('ador_parent_inquiries', JSON.stringify(updated));
          onInquiriesUpdated(updated);
          syncManager.broadcast('ador_parent_inquiries', updated, false);
          window.dispatchEvent(new Event('ador_inquiries_updated'));

          setInquirySent(true);
          showToast(
            'success',
            `${cardTr.inquiryDispatchedBtn || inqTr.dispatchedNotice} [${finalSubject}]`,
            inqTr.sentToastTitle
          );
          window.setTimeout(() => {
            setInquiryMessage('');
            setCustomInquiryText('');
            setSelectedStudentKey('');
            setInquirySent(false);
          }, 2500);
        } catch (err: any) {
          showToast('error', err?.message || inqTr.sendFailedMsg, inqTr.sendFailedTitle);
        } finally {
          setIsSubmitting(false);
        }
      },
      [
        isSubmitting,
        inquiryMessage,
        inquirySubject,
        customInquiryText,
        selectedStudentKey,
        assignedStudents,
        tutor,
        onInquiriesUpdated,
        showToast,
        cardTr.inquiryDispatchedBtn,
        inqTr.dispatchedNotice,
        inqTr.sentToastTitle,
        inqTr.sendFailedMsg,
        inqTr.sendFailedTitle,
      ]
    );

    const statusBadgeText = (bucket: 'open' | 'in_review' | 'resolved') => {
      if (bucket === 'resolved') return inqTr.statusResolved;
      if (bucket === 'in_review') return inqTr.statusInReview;
      return inqTr.statusOpen;
    };

    const statusBadgeClasses = (bucket: 'open' | 'in_review' | 'resolved') => {
      if (bucket === 'resolved') {
        return 'bg-white text-[#004AAD] border-[#004AAD] dark:bg-[#004AAD] dark:text-white dark:border-white';
      }
      return 'bg-[#004AAD] text-white border-[#004AAD] dark:bg-white dark:text-[#004AAD] dark:border-white';
    };

    const deskLabel = getDeskDisplayLabel('tutor', 'support');

    return (
      <div
        {...getRtlLayoutAttrs(langKey)}
        data-desk-panel={TUTOR_DESK_TO_SLUG.support}
        data-desk-label={deskLabel}
        {...deskContextHandlers}
        className="space-y-6 pb-24 sm:pb-12 w-full max-w-full min-w-0 overflow-x-hidden"
      >
        {/* Unified Top Header Card */}
        <div className="bg-white dark:bg-[#004AAD] rounded-2xl px-5 py-4 border-2 border-[#004AAD] dark:border-white shadow-xs flex flex-wrap items-center justify-between gap-3 text-[#004AAD] dark:text-white">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-[#004AAD] dark:text-white">
              {cardTr.inquiriesAndGuidance || deskLabel}
            </h3>
            <p className="text-xs text-[#004AAD] dark:text-white">
              {cardTr.coordinationDeskSubtitle ||
                'Need to reschedule a tutorial session, request a subject adjustment, or reach an academic advisor?'}
            </p>
          </div>
          <DeskCopyLinkButton
            isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.support}
            onCopy={onCopyDeskLink}
            deskLabel={deskLabel}
          />
        </div>

        {/* 2-Column Mirror of Parent Inquiry Desk: Coordination Contacts + Message Composer */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-w-0 max-w-full">
          {/* Left: Coordination Desk Direct Channels */}
          <div className="md:col-span-6 space-y-6 min-w-0 max-w-full">
            <div className="bg-white dark:bg-[#004AAD] rounded-2xl p-4 sm:p-6 border-2 border-[#004AAD] dark:border-white shadow-sm text-[#004AAD] dark:text-white min-w-0 max-w-full overflow-hidden">
              <h3 className="text-lg font-bold text-[#004AAD] dark:text-white mb-2 break-words">
                {cardTr.coordinationDeskTitle || 'Ador Tutorial Center Coordination Desk'}
              </h3>
              <p className="text-xs text-[#004AAD] dark:text-white mb-6 break-words">
                {cardTr.coordinationDeskSubtitle ||
                  'Need to reschedule a tutorial session, request a subject adjustment, or reach an academic advisor?'}
              </p>

              <div className="space-y-4 min-w-0 max-w-full">
                <a
                  href="https://t.me/adortutors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-white dark:bg-[#004AAD] rounded-xl border border-[#004AAD] dark:border-white transition-colors group cursor-pointer text-[#004AAD] dark:text-white min-w-0 max-w-full"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white flex items-center justify-center shrink-0">
                      <Send className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs block break-words">
                        {cardTr.telegramChannelLabel || 'Official Telegram Coordinator'}
                      </span>
                      <span className="text-sm font-bold block break-words">
                        <bdi>@adortutors</bdi>
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold underline inline-flex items-center gap-1 shrink-0 ms-auto">
                    <span>{cardTr.openChannelBtn || 'Contact Coordinator'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </span>
                </a>

                <a
                  href="mailto:info@adortutorial.com"
                  className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-white dark:bg-[#004AAD] rounded-xl border border-[#004AAD] dark:border-white transition-colors group cursor-pointer text-[#004AAD] dark:text-white min-w-0 max-w-full"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs block break-words">
                        {cardTr.emailSupportLabel || 'Email Support (Click to compose)'}
                      </span>
                      <span className="text-sm font-bold block break-all">
                        <bdi>info@adortutorial.com</bdi>
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold underline inline-flex items-center gap-1 shrink-0 ms-auto">
                    <span>{cardTr.sendEmailBtn || 'Send Email'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </span>
                </a>

                <a
                  href="tel:+251912629431"
                  className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-white dark:bg-[#004AAD] rounded-xl border border-[#004AAD] dark:border-white transition-colors group cursor-pointer text-[#004AAD] dark:text-white min-w-0 max-w-full"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs block break-words">
                        {cardTr.callHotlineLabel || 'Call Hotline'}
                      </span>
                      <span className="text-sm font-bold block break-words">
                        <bdi>+251 912 629 431</bdi>
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold underline inline-flex items-center gap-1 shrink-0 ms-auto">
                    <span>{cardTr.callNowBtn || 'Call Now'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </span>
                </a>

                <a
                  href="tel:+251961173718"
                  className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-white dark:bg-[#004AAD] rounded-xl border border-[#004AAD] dark:border-white transition-colors group cursor-pointer text-[#004AAD] dark:text-white min-w-0 max-w-full"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs block break-words">
                        {cardTr.callDirectLabel || 'Call Direct'}
                      </span>
                      <span className="text-sm font-bold block break-words">
                        <bdi>+251 961 173 718</bdi>
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold underline inline-flex items-center gap-1 shrink-0 ms-auto">
                    <span>{cardTr.callNowBtn || 'Call Now'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Right: Inquiry Composer Form */}
          <div className="md:col-span-6 min-w-0 max-w-full">
            <div className="bg-white dark:bg-[#004AAD] rounded-2xl p-4 sm:p-6 border-2 border-[#004AAD] dark:border-white shadow-sm text-[#004AAD] dark:text-white min-w-0 max-w-full overflow-hidden">
              <h3 className="text-lg font-bold text-[#004AAD] dark:text-white mb-1">
                {cardTr.inquiryFormTitle || 'Quick Message to Coordinator'}
              </h3>
              <p className="text-xs text-[#004AAD] dark:text-white mb-4">
                {cardTr.inquiryFormDesc || 'Send a direct message to Ador administration.'}
              </p>

              <form onSubmit={handleSendInquiry} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#004AAD] dark:text-white mb-1.5">
                    {cardTr.inquiryTopicLabel || 'Inquiry Topic'}
                  </label>
                  <select
                    value={inquirySubject}
                    onChange={(e) => setInquirySubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border-2 border-[#004AAD] dark:border-white text-sm text-[#004AAD] dark:text-white bg-white dark:bg-[#004AAD] focus:outline-none"
                  >
                    <option value="Monthly Payout & Receipt Inquiry">{inqTr.topicPayouts}</option>
                    <option value="Student Placement / Assignment Update">{inqTr.topicPlacement}</option>
                    <option value="Session Rescheduling / Availability">{inqTr.topicSchedule}</option>
                    <option value="Attendance & Monthly Report Guidance">{inqTr.topicReports}</option>
                    <option value="Online Classroom & Technical Support">{inqTr.topicSupport}</option>
                    <option value="Curriculum Progress">{extraTr.topicCurriculum}</option>
                    <option value="Homework Feedback">{extraTr.topicHomework}</option>
                    <option value="Urgent Coordinator Escalation">{inqTr.topicUrgent}</option>
                    <option value="Custom">{extraTr.customInquiryOption}</option>
                  </select>

                  {inquirySubject === 'Custom' && (
                    <div className="mt-2.5 animate-fade-in">
                      <label className="block text-xs font-semibold text-[#004AAD] dark:text-white mb-1">
                        {extraTr.customInquiryLabel} <span>*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={customInquiryText}
                        onChange={(e) => setCustomInquiryText(e.target.value)}
                        placeholder={extraTr.customInquiryPlaceholder}
                        className="w-full px-3.5 py-2 rounded-xl border-2 border-[#004AAD] dark:border-white text-sm text-[#004AAD] dark:text-white bg-white dark:bg-[#004AAD] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {assignedStudents.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#004AAD] dark:text-white mb-1.5">
                      {inqTr.linkedStudentLabel}
                    </label>
                    <select
                      value={selectedStudentKey}
                      onChange={(e) => setSelectedStudentKey(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border-2 border-[#004AAD] dark:border-white text-sm text-[#004AAD] dark:text-white bg-white dark:bg-[#004AAD] focus:outline-none"
                    >
                      <option value="">{inqTr.linkedStudentNone}</option>
                      {assignedStudents.map((stu) => {
                        const key = `${stu.studentName}::${stu.parentEmail}`;
                        return (
                          <option key={key} value={key}>
                            {getLocalizedPersonName(stu.studentName, langKey)}
                            {stu.gradeLevel ? ` (${getLocalizedGrade(stu.gradeLevel, langKey)})` : ''}
                            {stu.parentName ? ` — ${getLocalizedPersonName(stu.parentName, langKey)}` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#004AAD] dark:text-white mb-1.5">
                    {cardTr.inquiryDetailsLabel || 'Message Details'}
                  </label>
                  <textarea
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    required
                    placeholder={cardTr.inquiryPlaceholder || 'Describe your request or schedule update...'}
                    rows={4}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#004AAD] dark:border-white text-sm text-[#004AAD] dark:text-white bg-white dark:bg-[#004AAD] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={inquirySent || isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white dark:text-[#004AAD] bg-[#004AAD] dark:bg-white border-2 border-[#004AAD] dark:border-white transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {inquirySent
                    ? cardTr.inquiryDispatchedBtn || 'Message Dispatched!'
                    : cardTr.inquirySendBtn || 'Send Inquiry to Coordination Desk'}
                </button>
              </form>

              {inquirySent && (
                <div className="mt-4 p-4 rounded-xl bg-white border-2 border-[#004AAD] text-[#004AAD] space-y-2 animate-fade-in">
                  <p className="font-black text-xs uppercase tracking-wider">
                    {cardTr.inquiryDispatchedBtn || 'Message Dispatched!'}
                  </p>
                  <div className="space-y-1 text-xs font-semibold">
                    <p className="font-bold">{inqTr.dispatchedContactHeading}</p>
                    <p>
                      {cardTr.callHotlineLabel || 'Hotline'}: <bdi>+251 912 629 431</bdi> /{' '}
                      <bdi>+251 961 173 718</bdi>
                    </p>
                    <p>
                      <bdi>info@adortutorial.com</bdi>
                    </p>
                    <p>{inqTr.addressValue}</p>
                    <p>
                      <bdi>@adortutors</bdi> (<bdi>https://t.me/adortutors</bdi>)
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Full-Width Thread: Sent Inquiries & Live Admin Responses */}
        <div className="bg-white dark:bg-[#004AAD] rounded-2xl p-4 sm:p-6 border-2 border-[#004AAD] dark:border-white shadow-sm text-[#004AAD] dark:text-white space-y-4 min-w-0 max-w-full overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#004AAD] dark:border-white pb-3">
            <div className="min-w-0">
              <h4 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>{inqTr.threadTitle}</span>
              </h4>
              <p className="text-xs opacity-90">{inqTr.threadSubtitle}</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-black bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] border border-[#004AAD] dark:border-white shrink-0">
              <bdi>{myTutorInquiries.length}</bdi>
            </span>
          </div>

          {/* Status Filter Pills: All / Open / In Review / Resolved */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: inqTr.filterAll, count: statusCounts.all },
                { id: 'open', label: inqTr.filterOpen, count: statusCounts.open },
                { id: 'in_review', label: inqTr.filterInReview, count: statusCounts.inReview },
                { id: 'resolved', label: inqTr.filterResolved, count: statusCounts.resolved },
              ] as const
            ).map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1 rounded-full text-xs font-extrabold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#004AAD] text-white border-[#004AAD] dark:bg-white dark:text-[#004AAD] dark:border-white'
                      : 'bg-white text-[#004AAD] border-[#004AAD] dark:bg-[#004AAD] dark:text-white dark:border-white'
                  }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      active
                        ? 'bg-white text-[#004AAD] dark:bg-[#004AAD] dark:text-white'
                        : 'bg-[#004AAD] text-white dark:bg-white dark:text-[#004AAD]'
                    }`}
                  >
                    <bdi>{f.count}</bdi>
                  </span>
                </button>
              );
            })}
          </div>

          {visibleInquiries.length === 0 ? (
            <div className="p-6 rounded-xl border-2 border-dashed border-[#004AAD]/40 dark:border-white/40 text-center text-xs font-bold">
              {inqTr.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0 max-w-full">
              {visibleInquiries.map((inq) => {
                const responses =
                  Array.isArray(inq.responseHistory) && inq.responseHistory.length > 0
                    ? inq.responseHistory
                    : inq.adminReply
                    ? [
                        {
                          id: `reply-main-${inq.id}`,
                          message: inq.adminReply,
                          respondedAt: inq.respondedAt || '',
                          respondedBy: inq.respondedBy || 'Ador Administration',
                        },
                      ]
                    : [];
                const bucket = getInquiryStatusBucket(inq);
                const sentDate =
                  inq.date ||
                  (inq.submittedAt ? new Date(inq.submittedAt).toLocaleDateString() : '');
                const isCopied = copiedInqId === inq.id;

                return (
                  <div
                    key={inq.id}
                    className="p-4 rounded-2xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white space-y-3 min-w-0 max-w-full overflow-hidden"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#004AAD]/30 dark:border-white/30">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-xs font-black break-words max-w-full">
                        {inq.subject || 'Inquiry'}
                      </span>
                      <span
                        className={`text-[11px] font-black px-2 py-0.5 rounded-full border ${statusBadgeClasses(
                          bucket
                        )}`}
                      >
                        {statusBadgeText(bucket)}
                      </span>
                    </div>

                    {inq.studentName && (
                      <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#004AAD]/40 dark:border-white/40 text-[11px] font-bold">
                        <Users className="w-3 h-3 shrink-0" />
                        <span>{getLocalizedPersonName(inq.studentName, langKey)}</span>
                        {inq.linkedParentName && (
                          <span>
                            • {inqTr.linkedParentLabel}:{' '}
                            {getLocalizedPersonName(inq.linkedParentName, langKey)}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-xs leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                      {inq.message}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold opacity-90">
                      <span>
                        {inqTr.sentLabel}: <bdi>{sentDate}</bdi> • {inqTr.idLabel}:{' '}
                        <bdi>{inq.id}</bdi>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(inq)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white text-[10px] font-black cursor-pointer hover:opacity-90"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 shrink-0" />
                            <span>{inqTr.copiedBtn}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 shrink-0" />
                            <span>{inqTr.copyMessageBtn}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {responses.length > 0 ? (
                      <div className="space-y-2 pt-2 border-t border-[#004AAD]/30 dark:border-white/30">
                        <span className="text-[11px] font-black uppercase tracking-wider block">
                          {responses.length > 1
                            ? `${inqTr.adminResponsePlural} (`
                            : inqTr.adminResponseSingle}
                          {responses.length > 1 ? (
                            <>
                              <bdi>{responses.length}</bdi>)
                            </>
                          ) : null}
                        </span>
                        {responses.map((resp) => (
                          <div
                            key={resp.id}
                            className="p-3 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] border border-[#004AAD] dark:border-white space-y-1 text-xs"
                          >
                            <p className="font-semibold leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                              {resp.message}
                            </p>
                            <p className="text-[10px] font-bold opacity-90">
                              {resp.respondedBy || 'Ador Administration'}
                              {resp.respondedAt ? (
                                <>
                                  {' '}
                                  • <bdi>{new Date(resp.respondedAt).toLocaleString()}</bdi>
                                </>
                              ) : null}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-xl border border-dashed border-[#004AAD]/50 dark:border-white/50 text-[11px] font-bold">
                        {inqTr.awaitingReply}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }
);

TutorInquiryDeskCard.displayName = 'TutorInquiryDeskCard';
