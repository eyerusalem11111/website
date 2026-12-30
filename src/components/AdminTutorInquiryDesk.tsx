import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Clock,
  Mail,
  Send,
  Trash2,
  Copy,
  Check,
  Eye,
  X,
  Users,
  MessageSquare,
} from 'lucide-react';
import type { ParentMessageQuery, SupportedLanguage } from '../types';
import { getInquiryDeskTranslations } from '../data/inquiryDeskTranslations';
import { getAdminTutorInquiryTranslations } from '../data/adminTutorInquiryTranslations';
import { getLocalizedPersonName, getRtlLayoutAttrs } from '../data/dashboardLocalization';
import { getDeskLocalization } from '../data/deskLocalization';
import {
  ADMIN_DESK_TO_SLUG,
  copyTextToClipboard,
  getDeskDisplayLabel,
} from '../utils/seoAndRouting';
import { DeskCopyLinkButton } from './DeskContextMenu';

export interface AdminTutorInquiryDeskProps {
  inquiries: ParentMessageQuery[];
  language: SupportedLanguage;
  copiedDeskSlug: string | null;
  onCopyDeskLink: () => void;
  deskContextHandlers: Record<string, any>;
  replyDraftByInquiryId: Record<string, string>;
  onChangeReplyDraft: (inqId: string, value: string) => void;
  onSendReply: (inqId: string) => void;
  onSetStatus: (inqId: string, nextStatus: 'new' | 'contacted' | 'resolved') => void;
  onDeleteInquiry: (inq: ParentMessageQuery) => void;
  formatTimestamp: (raw?: string) => string;
}

type AdminTutorStatusFilter = 'all' | 'open' | 'in_review' | 'resolved';

const getBucket = (inq: ParentMessageQuery): 'open' | 'in_review' | 'resolved' => {
  if (inq.status === 'resolved') return 'resolved';
  const hasReply =
    Boolean(inq.adminReply) ||
    (Array.isArray(inq.responseHistory) && inq.responseHistory.length > 0);
  if (inq.status === 'contacted' || hasReply) return 'in_review';
  return 'open';
};

export const AdminTutorInquiryDesk: React.FC<AdminTutorInquiryDeskProps> = React.memo(
  ({
    inquiries,
    language,
    copiedDeskSlug,
    onCopyDeskLink,
    deskContextHandlers,
    replyDraftByInquiryId,
    onChangeReplyDraft,
    onSendReply,
    onSetStatus,
    onDeleteInquiry,
    formatTimestamp,
  }) => {
    const langKey = (language as SupportedLanguage) || 'en';
    const isRtl = langKey === 'ar';
    const inqTr = useMemo(() => getInquiryDeskTranslations(langKey), [langKey]);
    const admInqTr = useMemo(() => getAdminTutorInquiryTranslations(langKey), [langKey]);
    const deskT = useMemo(() => getDeskLocalization(langKey), [langKey]);

    const [statusFilter, setStatusFilter] = useState<AdminTutorStatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [copiedInqId, setCopiedInqId] = useState<string | null>(null);
    const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(null);
    const copiedTimerRef = React.useRef<number | null>(null);

    useEffect(() => {
      return () => {
        if (copiedTimerRef.current !== null && typeof window !== 'undefined') {
          window.clearTimeout(copiedTimerRef.current);
        }
      };
    }, []);

    const selectedInquiry = useMemo(
      () => (selectedInquiryId ? inquiries.find((i) => i.id === selectedInquiryId) || null : null),
      [inquiries, selectedInquiryId]
    );

    const statusCounts = useMemo(() => {
      let open = 0;
      let inReview = 0;
      let resolved = 0;
      for (const i of inquiries) {
        const b = getBucket(i);
        if (b === 'resolved') resolved++;
        else if (b === 'in_review') inReview++;
        else open++;
      }
      return { all: inquiries.length, open, inReview, resolved };
    }, [inquiries]);

    const filteredInquiries = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      return inquiries
        .filter((i) => {
          if (statusFilter !== 'all' && getBucket(i) !== statusFilter) return false;
          if (!q) return true;
          return (
            (i.tutorName && i.tutorName.toLowerCase().includes(q)) ||
            (i.parentName && i.parentName.toLowerCase().includes(q)) ||
            (i.tutorId && i.tutorId.toLowerCase().includes(q)) ||
            (i.tutorUid && i.tutorUid.toLowerCase().includes(q)) ||
            (i.tutorEmail && i.tutorEmail.toLowerCase().includes(q)) ||
            (i.parentEmail && i.parentEmail.toLowerCase().includes(q)) ||
            (i.studentName && i.studentName.toLowerCase().includes(q)) ||
            (i.subjectOrGrade && i.subjectOrGrade.toLowerCase().includes(q)) ||
            (i.subject && i.subject.toLowerCase().includes(q)) ||
            (i.message && i.message.toLowerCase().includes(q))
          );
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
    }, [inquiries, statusFilter, searchQuery]);

    const handleCopyDetails = useCallback(
      async (inq: ParentMessageQuery) => {
        const senderName = inq.tutorName || inq.parentName || '';
        const senderEmail = inq.tutorEmail || inq.parentEmail || '';
        const senderPhone = inq.tutorPhone || inq.parentPhone || inq.phone || '';
        const details = [
          `${admInqTr.detailsModalTitle}`,
          `${inqTr.idLabel}: ${inq.id}`,
          `${admInqTr.tutorNameLabel}: ${senderName} (${inq.tutorUid || inq.tutorId || '—'})`,
          `${inqTr.tutorContactLabel} ${senderEmail}${senderPhone ? ` • ${senderPhone}` : ''}`,
          inq.studentName ? `${admInqTr.linkedCourseLabel}: ${inq.studentName}` : '',
          `Topic: ${inq.subject || 'Inquiry'}`,
          `${admInqTr.messageLabel}: ${inq.message}`,
        ]
          .filter(Boolean)
          .join('\n');
        const ok = await copyTextToClipboard(details);
        if (ok) {
          setCopiedInqId(inq.id);
          if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
          copiedTimerRef.current = window.setTimeout(() => {
            setCopiedInqId((prev) => (prev === inq.id ? null : prev));
            copiedTimerRef.current = null;
          }, 1800);
        }
      },
      [admInqTr, inqTr]
    );

    const statusBadgeLabel = (bucket: 'open' | 'in_review' | 'resolved') => {
      if (bucket === 'resolved') return inqTr.statusResolved;
      if (bucket === 'in_review') return inqTr.statusInReview;
      return inqTr.statusOpen;
    };

    const getResponses = (inq: ParentMessageQuery) =>
      Array.isArray(inq.responseHistory) && inq.responseHistory.length > 0
        ? inq.responseHistory
        : inq.adminReply
        ? [
            {
              id: `reply-${inq.id}`,
              message: inq.adminReply,
              respondedAt: inq.respondedAt || '',
              respondedBy: inq.respondedBy || 'Ador Administration',
            },
          ]
        : [];

    const deskLabel = getDeskDisplayLabel('admin', 'tutor_inquiries');

    return (
      <div
        {...getRtlLayoutAttrs(langKey)}
        data-desk-panel={ADMIN_DESK_TO_SLUG.tutor_inquiries}
        data-desk-label={deskLabel}
        {...deskContextHandlers}
        className="bg-white rounded-2xl p-5 sm:p-6 border border-[#004AAD] shadow-sm space-y-5 text-[#004AAD]"
      >
        {/* Header Row mirroring Admin Parent Inquiry Desk */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#004AAD] text-white border border-[#004AAD]">
                {admInqTr.badgeHelpdesk}
              </span>
              <span className="text-xs text-[#004AAD] font-medium">
                {admInqTr.badgeDirect}
              </span>
            </div>
            <h3 className="text-lg font-bold text-[#004AAD] mt-1 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>{admInqTr.headerTitle}</span>
            </h3>
            <p className="text-xs text-[#004AAD]">{admInqTr.headerDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-[#004AAD]">{admInqTr.filterLabel}</span>
            {(
              [
                { id: 'all', label: inqTr.filterAll, count: statusCounts.all },
                { id: 'open', label: inqTr.filterOpen, count: statusCounts.open },
                { id: 'in_review', label: inqTr.filterInReview, count: statusCounts.inReview },
                { id: 'resolved', label: inqTr.filterResolved, count: statusCounts.resolved },
              ] as const
            ).map((flt) => {
              const active = statusFilter === flt.id;
              return (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setStatusFilter(flt.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
                    active
                      ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-2xs'
                      : 'bg-white text-[#004AAD] border-[#004AAD]'
                  }`}
                >
                  <span>{flt.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      active ? 'bg-white text-[#004AAD]' : 'bg-[#004AAD] text-white'
                    }`}
                  >
                    <bdi>{flt.count}</bdi>
                  </span>
                </button>
              );
            })}
            <DeskCopyLinkButton
              isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.tutor_inquiries}
              onCopy={onCopyDeskLink}
              deskLabel={deskLabel}
            />
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#004AAD] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={admInqTr.searchPlaceholder}
            className="w-full ps-9 pe-4 py-2 rounded-xl border border-[#004AAD] text-xs sm:text-sm text-[#004AAD] bg-white focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
          />
        </div>

        {/* 2-Column Tutor Inquiries Grid */}
        {filteredInquiries.length === 0 ? (
          <div className="p-8 rounded-2xl border-2 border-dashed border-[#004AAD]/40 text-center text-xs sm:text-sm font-bold text-[#004AAD]">
            {admInqTr.emptyState}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0 max-w-full">
            {filteredInquiries.map((inq) => {
              const bucket = getBucket(inq);
              const responses = getResponses(inq);
              const senderName = inq.tutorName || inq.parentName || 'Tutor';
              const senderEmail = inq.tutorEmail || inq.parentEmail || '';
              const senderPhone = inq.tutorPhone || inq.parentPhone || inq.phone || '';
              const tutorCode = inq.tutorUid || inq.tutorId || '';
              const isCopied = copiedInqId === inq.id;

              return (
                <div
                  key={inq.id}
                  className="rounded-2xl p-4 sm:p-5 border-2 border-[#004AAD] bg-white shadow-xs text-[#004AAD] flex flex-col justify-between min-w-0 max-w-full overflow-hidden"
                >
                  <div className="space-y-3 min-w-0">
                    {/* Top Meta Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#004AAD]">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#004AAD] text-white border border-[#004AAD] shrink-0">
                          {inqTr.tutorSourceBadge}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-[#004AAD] border border-[#004AAD] break-words max-w-full">
                          {inq.subject || 'Inquiry'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-black text-[#004AAD] bg-white px-2 py-0.5 rounded-md border border-[#004AAD] shrink-0">
                        <Clock className="w-3.5 h-3.5 text-[#004AAD]" />
                        <span>
                          <bdi>{formatTimestamp(inq.date || inq.submittedAt)}</bdi>
                        </span>
                      </div>
                    </div>

                    {/* Tutor Identity & Context */}
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-[#004AAD] text-sm break-words">
                          {getLocalizedPersonName(senderName, langKey)}
                          {tutorCode && (
                            <span className="ms-1.5 text-xs font-extrabold opacity-85">
                              (<bdi>{tutorCode}</bdi>)
                            </span>
                          )}
                        </h4>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                            bucket === 'resolved'
                              ? 'bg-white text-[#004AAD] border-[#004AAD]'
                              : 'bg-[#004AAD] text-white border-[#004AAD]'
                          }`}
                        >
                          {statusBadgeLabel(bucket)}
                        </span>
                      </div>

                      <p className="text-xs text-[#004AAD] break-all">
                        {inqTr.tutorContactLabel}{' '}
                        <strong>
                          <bdi>{senderEmail || '—'}</bdi>
                        </strong>
                        {senderPhone && (
                          <span>
                            {' '}
                            &bull; <bdi>{senderPhone}</bdi>
                          </span>
                        )}
                      </p>

                      {(inq.studentName || inq.subjectOrGrade) && (
                        <div className="inline-flex flex-wrap items-center gap-1.5 px-2 py-0.5 rounded-lg border border-[#004AAD]/40 text-[11px] font-bold">
                          <Users className="w-3 h-3 shrink-0" />
                          {inq.studentName && (
                            <span>{getLocalizedPersonName(inq.studentName, langKey)}</span>
                          )}
                          {inq.linkedParentName && (
                            <span>
                              &bull; {inqTr.linkedParentLabel}:{' '}
                              {getLocalizedPersonName(inq.linkedParentName, langKey)}
                            </span>
                          )}
                          {inq.subjectOrGrade && inq.subjectOrGrade !== inq.subject && (
                            <span>
                              &bull; <bdi>{inq.subjectOrGrade}</bdi>
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Message Body */}
                    <div className="p-3.5 bg-white rounded-xl border border-[#004AAD] text-xs text-[#004AAD] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                      {inq.message}
                    </div>

                    {/* Live Admin Response Thread */}
                    {responses.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <span className="text-[11px] font-black uppercase tracking-wider text-[#004AAD] block">
                          {inqTr.adminResponsePlural} (<bdi>{responses.length}</bdi>)
                        </span>
                        {responses.map((resp) => (
                          <div
                            key={resp.id}
                            className="p-3 rounded-xl bg-[#004AAD] text-white border border-[#004AAD] text-xs space-y-1"
                          >
                            <p className="font-semibold leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                              {resp.message}
                            </p>
                            <p className="text-[10px] font-bold opacity-90">
                              {resp.respondedBy || 'Ador Administration'}
                              {resp.respondedAt ? (
                                <>
                                  {' '}
                                  &bull; <bdi>{new Date(resp.respondedAt).toLocaleString()}</bdi>
                                </>
                              ) : null}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Admin Reply Composer */}
                    <div className="space-y-2 pt-2 border-t border-[#004AAD]/30">
                      <label className="text-[11px] font-black uppercase tracking-wider text-[#004AAD] block">
                        {inqTr.replyToTutorLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={replyDraftByInquiryId[inq.id] || ''}
                        onChange={(e) => onChangeReplyDraft(inq.id, e.target.value)}
                        placeholder={inqTr.replyToTutorPlaceholder}
                        className="w-full p-2.5 rounded-xl border border-[#004AAD] text-xs text-[#004AAD] bg-white focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onSendReply(inq.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#004AAD] text-white border border-[#004AAD] text-xs font-black cursor-pointer hover:opacity-95"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{admInqTr.sendReplyBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="mt-4 pt-3 border-t border-[#004AAD] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedInquiryId(inq.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{admInqTr.detailsBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyDetails(inq)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer"
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopied ? admInqTr.copiedBtn : admInqTr.copyDetailsBtn}</span>
                      </button>
                      {senderEmail && (
                        <a
                          href={`mailto:${senderEmail}?subject=${encodeURIComponent(
                            'Ador Tutorial Center: ' + (inq.subject || 'Inquiry')
                          )}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>{inqTr.emailTutorBtn}</span>
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        aria-label={admInqTr.statusLabel}
                        value={inq.status}
                        onChange={(e) =>
                          onSetStatus(
                            inq.id,
                            e.target.value as 'new' | 'contacted' | 'resolved'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#004AAD] bg-[#004AAD] text-white text-xs font-bold cursor-pointer"
                      >
                        <option value="new">{inqTr.statusOpen}</option>
                        <option value="contacted">{inqTr.statusInReview}</option>
                        <option value="resolved">{inqTr.statusResolved}</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteInquiry(inq)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#004AAD] bg-white border border-[#004AAD] flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deskT.deleteBtn}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tutor Inquiry Detail Modal */}
        {selectedInquiry &&
          createPortal(
            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#004AAD]/80 backdrop-blur-sm overflow-hidden"
            >
              <div className="w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-2xl bg-white border-2 border-[#004AAD] shadow-2xl overflow-hidden text-[#004AAD]">
                {/* Modal Header */}
                <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 bg-[#004AAD] text-white border-b border-white shrink-0">
                  <div className="min-w-0">
                    <h4 className="text-sm sm:text-base font-extrabold truncate">
                      {admInqTr.detailsModalTitle}
                    </h4>
                    <p className="text-[11px] font-bold opacity-90">
                      {inqTr.idLabel}: <bdi>{selectedInquiry.id}</bdi>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedInquiryId(null)}
                    aria-label={admInqTr.closeBtn}
                    className="w-8 h-8 rounded-full bg-[#004AAD] text-white border border-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl border border-[#004AAD] bg-white">
                      <span className="text-[10px] font-black uppercase tracking-wider block">
                        {admInqTr.tutorNameLabel}
                      </span>
                      <strong className="text-sm block mt-0.5">
                        {getLocalizedPersonName(
                          selectedInquiry.tutorName || selectedInquiry.parentName || 'Tutor',
                          langKey
                        )}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl border border-[#004AAD] bg-white">
                      <span className="text-[10px] font-black uppercase tracking-wider block">
                        {admInqTr.tutorUidLabel}
                      </span>
                      <strong className="text-sm block mt-0.5">
                        <bdi>{selectedInquiry.tutorUid || selectedInquiry.tutorId || '—'}</bdi>
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl border border-[#004AAD] bg-white">
                      <span className="text-[10px] font-black uppercase tracking-wider block">
                        {inqTr.tutorContactLabel}
                      </span>
                      <strong className="text-xs break-all block mt-0.5">
                        <bdi>
                          {selectedInquiry.tutorEmail || selectedInquiry.parentEmail || '—'}
                        </bdi>
                      </strong>
                      {(selectedInquiry.tutorPhone || selectedInquiry.phone) && (
                        <span className="text-xs block">
                          <bdi>{selectedInquiry.tutorPhone || selectedInquiry.phone}</bdi>
                        </span>
                      )}
                    </div>
                    <div className="p-3 rounded-xl border border-[#004AAD] bg-white">
                      <span className="text-[10px] font-black uppercase tracking-wider block">
                        {admInqTr.linkedCourseLabel}
                      </span>
                      <strong className="text-xs block mt-0.5">
                        {selectedInquiry.studentName
                          ? getLocalizedPersonName(selectedInquiry.studentName, langKey)
                          : '—'}
                        {selectedInquiry.subjectOrGrade ? (
                          <>
                            {' '}
                            (<bdi>{selectedInquiry.subjectOrGrade}</bdi>)
                          </>
                        ) : null}
                      </strong>
                    </div>
                  </div>

                  {/* Full Message */}
                  <div className="rounded-xl border border-[#004AAD] overflow-hidden">
                    <div className="bg-[#004AAD] text-white px-3.5 py-2 text-[11px] font-black uppercase tracking-wider">
                      {selectedInquiry.subject || admInqTr.messageLabel}
                    </div>
                    <div className="p-3.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line break-words">
                      {selectedInquiry.message}
                    </div>
                  </div>

                  {/* Responses */}
                  {getResponses(selectedInquiry).length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-black uppercase tracking-wider block">
                        {inqTr.adminResponsePlural} (
                        <bdi>{getResponses(selectedInquiry).length}</bdi>)
                      </span>
                      {getResponses(selectedInquiry).map((resp) => (
                        <div
                          key={resp.id}
                          className="p-3 rounded-xl bg-[#004AAD] text-white border border-[#004AAD] text-xs space-y-1"
                        >
                          <p className="font-semibold whitespace-pre-line break-words">
                            {resp.message}
                          </p>
                          <p className="text-[10px] font-bold opacity-90">
                            {resp.respondedBy || 'Ador Administration'}
                            {resp.respondedAt ? (
                              <>
                                {' '}
                                &bull; <bdi>{new Date(resp.respondedAt).toLocaleString()}</bdi>
                              </>
                            ) : null}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Status Controls */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#004AAD]/30">
                    <span className="text-xs font-black uppercase tracking-wider">
                      {admInqTr.statusLabel}:
                    </span>
                    {(
                      [
                        { status: 'new', label: inqTr.statusOpen },
                        { status: 'contacted', label: inqTr.statusInReview },
                        { status: 'resolved', label: inqTr.statusResolved },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.status}
                        type="button"
                        onClick={() => onSetStatus(selectedInquiry.id, opt.status)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          selectedInquiry.status === opt.status
                            ? 'bg-[#004AAD] text-white border-[#004AAD]'
                            : 'bg-white text-[#004AAD] border-[#004AAD]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Modal Reply Box */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-wider block">
                      {inqTr.replyToTutorLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={replyDraftByInquiryId[selectedInquiry.id] || ''}
                      onChange={(e) => onChangeReplyDraft(selectedInquiry.id, e.target.value)}
                      placeholder={inqTr.replyToTutorPlaceholder}
                      className="w-full p-2.5 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD] focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyDetails(selectedInquiry)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold cursor-pointer"
                      >
                        {copiedInqId === selectedInquiry.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedInqId === selectedInquiry.id
                            ? admInqTr.copiedBtn
                            : admInqTr.copyDetailsBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendReply(selectedInquiry.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#004AAD] text-white border border-[#004AAD] text-xs font-black cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{admInqTr.sendReplyBtn}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="px-4 sm:px-5 py-3 bg-[#004AAD] text-white border-t border-white flex items-center justify-end shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedInquiryId(null)}
                    className="px-4 py-1.5 rounded-lg bg-white text-[#004AAD] text-xs font-bold border border-white cursor-pointer"
                  >
                    {admInqTr.closeBtn}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }
);

AdminTutorInquiryDesk.displayName = 'AdminTutorInquiryDesk';
