import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  ParentRegistration19,
  PaymentNotificationChannel,
  PaymentNotificationRecord,
  PaymentNotificationTemplateKey,
  PaymentRecord,
  SupportedLanguage,
} from '../types';
import {
  applyPaymentTemplateVars,
  getPaymentNotificationTranslations,
} from '../data/paymentNotificationTranslations';
import { syncManager } from '../utils/syncManager';

type PaymentDueStatus = 'due_soon' | 'due_today' | 'overdue' | 'paid';
type DeskFilter = 'all' | PaymentDueStatus | 'action_required';

interface FamilyBillingRow {
  rowKey: string;
  parentUid: string;
  parentId: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  studentName: string;
  amountDue: number;
  dueDate: string;
  dueStatus: PaymentDueStatus;
  lastNotification?: PaymentNotificationRecord;
}

interface PaymentNotificationDeskProps {
  language: SupportedLanguage;
  parentRegistrations: ParentRegistration19[];
  payments: PaymentRecord[];
  paymentNotifications: PaymentNotificationRecord[];
  onNotificationSent: (record: PaymentNotificationRecord) => void;
  onUpdateAmountDue?: (parentUid: string, parentEmail: string, amountDue: number) => void;
}

function getCurrentMonthDueDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(Math.min(5, Math.max(1, now.getDate()))).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeDueDateForMonth(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-05`;
}

function formatShortDateTime(ts: number, locale: SupportedLanguage): string {
  try {
    return new Date(ts).toLocaleString(locale === 'en' ? 'en-US' : locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return new Date(ts).toISOString().slice(0, 16).replace('T', ' ');
  }
}

function buildSafeMailtoHref(email: string, subject: string, body: string): string {
  const cleanEmail = email.trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return '';
  return `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildSafeSmsHref(phone: string, body: string): string {
  const cleanPhone = phone.replace(/[^0-9+]/g, '');
  if (!cleanPhone || cleanPhone.length < 6) return '';
  return `sms:${cleanPhone}?body=${encodeURIComponent(body)}`;
}

interface SendNotificationModalProps {
  row: FamilyBillingRow;
  language: SupportedLanguage;
  onClose: () => void;
  onSent: (record: PaymentNotificationRecord) => void;
}

const SendPaymentNotificationModal: React.FC<SendNotificationModalProps> = React.memo(
  ({ row, language, onClose, onSent }) => {
    const tr = useMemo(() => getPaymentNotificationTranslations(language), [language]);
    const isRtl = language === 'ar';

    const defaultTemplate: PaymentNotificationTemplateKey =
      row.dueStatus === 'overdue'
        ? 'overdue'
        : row.dueStatus === 'due_today'
          ? 'due_today'
          : 'upcoming';

    const portalLink = 'adortutorial.com';

    const buildTemplateText = useCallback(
      (key: PaymentNotificationTemplateKey) => {
        const tpl = tr.templates[key] || tr.templates.upcoming;
        const vars = {
          parentName: row.parentName,
          studentName: row.studentName,
          amount: row.amountDue.toLocaleString(),
          dueDate: row.dueDate,
          portalLink,
        };
        return {
          subject: applyPaymentTemplateVars(tpl.subject, vars),
          body: applyPaymentTemplateVars(tpl.body, vars),
        };
      },
      [tr, row.parentName, row.studentName, row.amountDue, row.dueDate]
    );

    const initialText = useMemo(() => buildTemplateText(defaultTemplate), [buildTemplateText, defaultTemplate]);

    const [channel, setChannel] = useState<PaymentNotificationChannel>(
      row.parentEmail && row.parentPhone ? 'both' : row.parentEmail ? 'email' : 'sms'
    );
    const [templateKey, setTemplateKey] = useState<PaymentNotificationTemplateKey>(defaultTemplate);
    const [subjectDraft, setSubjectDraft] = useState<string>(initialText.subject);
    const [messageDraft, setMessageDraft] = useState<string>(initialText.body);
    const [isSending, setIsSending] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [resultInfo, setResultInfo] = useState<{
      status: 'sent' | 'queued' | 'failed';
      gatewayConfigured: boolean;
      notice?: string;
    } | null>(null);

    const handleSelectTemplate = useCallback(
      (nextKey: PaymentNotificationTemplateKey) => {
        setTemplateKey(nextKey);
        const built = buildTemplateText(nextKey);
        setSubjectDraft(built.subject);
        setMessageDraft(built.body);
        setErrorMsg('');
      },
      [buildTemplateText]
    );

    const handleSubmit = useCallback(async () => {
      const trimmedMsg = messageDraft.trim();
      if (!trimmedMsg) {
        setErrorMsg(tr.failedToastMsg);
        return;
      }
      const needsEmail = channel === 'email' || channel === 'both';
      const needsSms = channel === 'sms' || channel === 'both';
      if ((needsEmail && !row.parentEmail && !needsSms) || (needsSms && !row.parentPhone && !needsEmail) || (!row.parentEmail && !row.parentPhone)) {
        setErrorMsg(tr.missingContactWarn);
        return;
      }
      setIsSending(true);
      setErrorMsg('');
      try {
        const res = await syncManager.sendPaymentNotification({
          parentUid: row.parentUid,
          parentId: row.parentId,
          parentName: row.parentName,
          parentEmail: row.parentEmail || undefined,
          parentPhone: row.parentPhone || undefined,
          studentName: row.studentName,
          amount: row.amountDue,
          dueDate: row.dueDate,
          channel,
          templateKey,
          subject: subjectDraft.trim() || undefined,
          message: trimmedMsg,
        });
        if (!res.success || !res.notification) {
          setErrorMsg(res.error || tr.failedToastMsg);
          return;
        }
        const saved: PaymentNotificationRecord = res.notification;
        setResultInfo({
          status: saved.status,
          gatewayConfigured: saved.gatewayConfigured !== false,
          notice: res.notice || saved.notice,
        });
        onSent(saved);
      } catch {
        setErrorMsg(tr.failedToastMsg);
      } finally {
        setIsSending(false);
      }
    }, [messageDraft, channel, row, templateKey, subjectDraft, tr, onSent]);

    const mailtoHref = useMemo(
      () => buildSafeMailtoHref(row.parentEmail, subjectDraft, messageDraft),
      [row.parentEmail, subjectDraft, messageDraft]
    );
    const smsHref = useMemo(
      () => buildSafeSmsHref(row.parentPhone, messageDraft),
      [row.parentPhone, messageDraft]
    );

    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-[10050] flex items-center justify-center bg-[#004AAD]/80 p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={tr.modalTitle}
      >
        <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border-2 border-[#004AAD] bg-white text-[#004AAD] shadow-2xl">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b-2 border-[#004AAD] bg-[#004AAD] px-5 py-4 text-white">
            <div className="min-w-0">
              <h4 className="text-base sm:text-lg font-extrabold leading-snug">{tr.modalTitle}</h4>
              <p className="text-xs text-white/90 mt-0.5">{tr.modalSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr.closeBtn}
              className="rounded-lg border border-white bg-[#004AAD] p-1.5 text-white hover:bg-white hover:text-[#004AAD] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Recipient summary */}
            <div className="rounded-xl border-2 border-[#004AAD] bg-white p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-bold uppercase tracking-wide block">{tr.colFamily}</span>
                <span className="font-extrabold text-sm">{row.parentName}</span>
                {row.studentName ? (
                  <span className="block mt-0.5">
                    {tr.colStudent}: <strong>{row.studentName}</strong>
                  </span>
                ) : null}
              </div>
              <div className="sm:text-end">
                <span className="font-bold uppercase tracking-wide block">{tr.colAmountDue}</span>
                <span className="font-extrabold text-sm">
                  <bdi>{row.amountDue.toLocaleString()}</bdi> ETB
                </span>
                <span className="block mt-0.5">
                  {tr.colDueDate}: <bdi>{row.dueDate}</bdi>
                </span>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-[#004AAD]/25 flex flex-wrap gap-x-4 gap-y-1">
                {row.parentEmail ? (
                  <span className="inline-flex items-center gap-1 break-all">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <bdi>{row.parentEmail}</bdi>
                  </span>
                ) : null}
                {row.parentPhone ? (
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <bdi>{row.parentPhone}</bdi>
                  </span>
                ) : null}
              </div>
            </div>

            {/* Channel selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold uppercase tracking-wide block">{tr.channelLabel}</label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['email', tr.channelEmail],
                  ['sms', tr.channelSms],
                  ['both', tr.channelBoth],
                ] as const).map(([val, label]) => {
                  const active = channel === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setChannel(val)}
                      className={`rounded-xl border-2 px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#004AAD] text-white border-[#004AAD]'
                          : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Template selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold uppercase tracking-wide block">{tr.templateLabel}</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {([
                  ['upcoming', tr.tplUpcomingTitle],
                  ['due_today', tr.tplDueTodayTitle],
                  ['overdue', tr.tplOverdueTitle],
                ] as const).map(([val, label]) => {
                  const active = templateKey === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSelectTemplate(val)}
                      className={`rounded-xl border-2 px-2.5 py-2 text-xs font-bold leading-snug text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#004AAD] text-white border-[#004AAD]'
                          : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Email subject */}
            {(channel === 'email' || channel === 'both') && (
              <div className="space-y-1">
                <label className="text-xs font-extrabold uppercase tracking-wide block">{tr.subjectLabel}</label>
                <input
                  type="text"
                  value={subjectDraft}
                  onChange={(e) => setSubjectDraft(e.target.value)}
                  maxLength={240}
                  className="w-full rounded-xl border-2 border-[#004AAD] bg-white px-3 py-2 text-sm font-medium text-[#004AAD] focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
                />
              </div>
            )}

            {/* Editable Message Draft (local state — zero parent re-render lag) */}
            <div className="space-y-1">
              <label className="text-xs font-extrabold uppercase tracking-wide block">{tr.messageLabel}</label>
              <textarea
                rows={4}
                value={messageDraft}
                onChange={(e) => setMessageDraft(e.target.value)}
                maxLength={2000}
                className="w-full rounded-xl border-2 border-[#004AAD] bg-white px-3 py-2.5 text-sm font-medium text-[#004AAD] focus:outline-none focus:ring-2 focus:ring-[#004AAD] resize-y"
              />
            </div>

            {/* Error or Result Notice */}
            {errorMsg ? (
              <div className="rounded-xl border-2 border-[#004AAD] bg-white px-3 py-2.5 text-xs font-bold text-[#004AAD]">
                {errorMsg}
              </div>
            ) : null}

            {resultInfo ? (
              <div className="rounded-xl border-2 border-[#004AAD] bg-[#004AAD] px-3.5 py-3 text-xs font-bold text-white space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {resultInfo.status === 'sent'
                      ? tr.sentToastMsg
                      : resultInfo.status === 'queued'
                        ? tr.queuedToastMsg
                        : tr.failedToastMsg}
                  </span>
                </div>
                {!resultInfo.gatewayConfigured ? (
                  <p className="text-[11px] font-semibold border border-white rounded-lg px-2.5 py-1.5">
                    {tr.gatewayNotConfigured}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Fallback mailto:/sms: links (always safely available when gateway is absent or admin wants native app) */}
            {(mailtoHref || smsHref) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {mailtoHref && (channel === 'email' || channel === 'both') ? (
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#004AAD] bg-white px-3 py-1.5 text-xs font-bold text-[#004AAD] hover:bg-[#004AAD] hover:text-white transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {tr.openEmailFallback}
                  </a>
                ) : null}
                {smsHref && (channel === 'sms' || channel === 'both') ? (
                  <a
                    href={smsHref}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#004AAD] bg-white px-3 py-1.5 text-xs font-bold text-[#004AAD] hover:bg-[#004AAD] hover:text-white transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {tr.openSmsFallback}
                  </a>
                ) : null}
              </div>
            )}

            {/* Footer buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#004AAD]/25">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border-2 border-[#004AAD] bg-white px-4 py-2 text-xs font-extrabold text-[#004AAD] hover:bg-[#004AAD] hover:text-white transition-colors cursor-pointer"
              >
                {resultInfo ? tr.closeBtn : tr.cancelBtn}
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#004AAD] bg-[#004AAD] px-4 py-2 text-xs font-extrabold text-white hover:bg-white hover:text-[#004AAD] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {isSending ? tr.sendingBtn : tr.sendNotificationBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

SendPaymentNotificationModal.displayName = 'SendPaymentNotificationModal';

interface AmountDueInputProps {
  rowKey: string;
  parentUid: string;
  parentEmail: string;
  initialAmount: number;
  ariaLabel: string;
  onDraftChange: (rowKey: string, val: number) => void;
  onCommit: (rowKey: string, parentUid: string, parentEmail: string, nextAmount: number) => void;
}

const AmountDueInput: React.FC<AmountDueInputProps> = React.memo(
  ({ rowKey, parentUid, parentEmail, initialAmount, ariaLabel, onDraftChange, onCommit }) => {
    const [draft, setDraft] = useState<string>(String(initialAmount));
    const focusedRef = useRef(false);

    useEffect(() => {
      if (!focusedRef.current) {
        setDraft(String(initialAmount));
      }
    }, [initialAmount]);

    const commitValue = useCallback(() => {
      const parsed = Number(draft);
      const cleanAmt = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : 0;
      setDraft(String(cleanAmt));
      onDraftChange(rowKey, cleanAmt);
      onCommit(rowKey, parentUid, parentEmail, cleanAmt);
    }, [draft, rowKey, parentUid, parentEmail, onDraftChange, onCommit]);

    return (
      <div className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#004AAD] bg-white px-2 py-1 focus-within:ring-2 focus-within:ring-[#004AAD]">
        <input
          type="number"
          min="0"
          step="1"
          inputMode="decimal"
          aria-label={ariaLabel}
          value={draft}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            const parsed = Number(raw);
            if (raw !== '' && Number.isFinite(parsed) && parsed >= 0) {
              onDraftChange(rowKey, Math.round(parsed * 100) / 100);
            }
          }}
          onBlur={() => {
            focusedRef.current = false;
            commitValue();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur();
            }
          }}
          className="w-20 bg-white text-xs font-extrabold text-[#004AAD] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="text-[11px] font-extrabold text-[#004AAD] shrink-0">
          <bdi>ETB</bdi>
        </span>
      </div>
    );
  }
);

AmountDueInput.displayName = 'AmountDueInput';

const PaymentNotificationDesk: React.FC<PaymentNotificationDeskProps> = React.memo(
  ({ language, parentRegistrations, payments, paymentNotifications, onNotificationSent, onUpdateAmountDue }) => {
    const tr = useMemo(() => getPaymentNotificationTranslations(language), [language]);
    const isRtl = language === 'ar';

    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<DeskFilter>('all');
    const [selectedRow, setSelectedRow] = useState<FamilyBillingRow | null>(null);
    const [amountOverrides, setAmountOverrides] = useState<Record<string, number>>({});
    const pendingAmountsRef = useRef<Record<string, number>>({});

    const handleDraftAmountChange = useCallback((rowKey: string, val: number) => {
      pendingAmountsRef.current[rowKey] = val;
    }, []);

    const handleCommitAmountDue = useCallback(
      (rowKey: string, parentUid: string, parentEmail: string, nextAmount: number) => {
        pendingAmountsRef.current[rowKey] = nextAmount;
        setAmountOverrides((prev) => (prev[rowKey] === nextAmount ? prev : { ...prev, [rowKey]: nextAmount }));
        if (onUpdateAmountDue) {
          onUpdateAmountDue(parentUid, parentEmail, nextAmount);
        }
      },
      [onUpdateAmountDue]
    );

    const handleOpenSendModal = useCallback((row: FamilyBillingRow) => {
      const liveAmt = pendingAmountsRef.current[row.rowKey] ?? amountOverrides[row.rowKey] ?? row.amountDue;
      setSelectedRow({ ...row, amountDue: liveAmt });
    }, [amountOverrides]);

    const rows = useMemo<FamilyBillingRow[]>(() => {
      const now = new Date();
      const todayDay = now.getDate();
      const defaultDueDate = computeDueDateForMonth(now) || getCurrentMonthDueDateStr();
      const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const currentMonthShort = now.toLocaleString('en-US', { month: 'long' }).toLowerCase();

      const notifByKey = new Map<string, PaymentNotificationRecord>();
      for (const n of paymentNotifications || []) {
        if (!n) continue;
        const keys = [
          String(n.parentUid || '').trim().toLowerCase(),
          String(n.parentId || '').trim().toLowerCase(),
          String(n.parentEmail || '').trim().toLowerCase(),
        ].filter(Boolean);
        for (const k of keys) {
          const prev = notifByKey.get(k);
          if (!prev || (n.sentAt || 0) > (prev.sentAt || 0)) {
            notifByKey.set(k, n);
          }
        }
      }

      const seen = new Set<string>();
      const out: FamilyBillingRow[] = [];

      for (const reg of parentRegistrations || []) {
        if (!reg) continue;
        const regAny = reg as any;
        const pid = String(reg.id || '').trim();
        const email = String(reg.email || '').trim().toLowerCase();
        const phone = String(reg.phoneNumber1 || reg.phoneNumber2 || regAny.phone || '').trim();
        const parentName = String(reg.parentFullName || regAny.parentName || '').trim() || 'Parent';
        const studentName = String(reg.studentFullName || regAny.studentName || '').trim() || 'Student';
        const dedupeKey = email || pid.toLowerCase();
        if (!dedupeKey || seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const parentPayments = (payments || []).filter((p) => {
          if (!p) return false;
          const pPid = String(p.parentId || '').trim().toLowerCase();
          const pEmail = String(p.parentEmail || '').trim().toLowerCase();
          if (pid && pPid === pid.toLowerCase()) return true;
          if (email && pEmail && pEmail === email) return true;
          return false;
        });

        const approvedThisMonth = parentPayments.some((p) => {
          if (p.status !== 'approved') return false;
          const monthStr = String(p.month || '').toLowerCase();
          const dateStr = String(p.date || '');
          return (
            dateStr.startsWith(currentMonthPrefix) ||
            monthStr.includes(currentMonthShort)
          );
        });

        const latestPayment = parentPayments
          .slice()
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];

        const amountDue = Number(
          typeof regAny.amountDue === 'number' && Number.isFinite(regAny.amountDue)
            ? regAny.amountDue
            : typeof regAny.monthlyFee === 'number' && Number.isFinite(regAny.monthlyFee)
              ? regAny.monthlyFee
              : typeof regAny.tuitionFee === 'number' && Number.isFinite(regAny.tuitionFee)
                ? regAny.tuitionFee
                : latestPayment?.amount ?? 0
        );
        const dueDate = String(regAny.nextDueDate || regAny.paymentDueDate || defaultDueDate).trim();

        let dueStatus: PaymentDueStatus = 'due_soon';
        if (approvedThisMonth) {
          dueStatus = 'paid';
        } else if (dueDate) {
          const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}`;
          if (dueDate < todayIso) {
            dueStatus = 'overdue';
          } else if (dueDate === todayIso) {
            dueStatus = 'due_today';
          } else {
            dueStatus = 'due_soon';
          }
        }

        const lastNotification =
          (pid && notifByKey.get(pid.toLowerCase())) ||
          (email && notifByKey.get(email)) ||
          undefined;

        out.push({
          rowKey: dedupeKey,
          parentUid: pid || email,
          parentId: pid || email,
          parentName,
          parentEmail: email,
          parentPhone: phone,
          studentName,
          amountDue: Number.isFinite(amountDue) && amountDue >= 0 ? amountDue : 0,
          dueDate,
          dueStatus,
          lastNotification,
        });
      }

      // Include families present in payments but missing from registrations
      for (const p of payments || []) {
        if (!p) continue;
        const pid = String(p.parentId || '').trim();
        const email = String(p.parentEmail || '').trim().toLowerCase();
        const dedupeKey = email || pid.toLowerCase();
        if (!dedupeKey || seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const lastNotification =
          (pid && notifByKey.get(pid.toLowerCase())) ||
          (email && notifByKey.get(email)) ||
          undefined;

        out.push({
          rowKey: dedupeKey,
          parentUid: pid || email,
          parentId: pid || email,
          parentName: String(p.parentName || '').trim() || 'Parent',
          parentEmail: email,
          parentPhone: '',
          studentName: String(p.studentName || '').trim() || 'Student',
          amountDue: Number.isFinite(Number(p.amount)) ? Number(p.amount) : 0,
          dueDate: String(p.date || defaultDueDate).slice(0, 10),
          dueStatus: p.status === 'approved' ? 'paid' : 'due_today',
          lastNotification,
        });
      }

      const rank: Record<PaymentDueStatus, number> = {
        overdue: 0,
        due_today: 1,
        due_soon: 2,
        paid: 3,
      };
      return out.sort((a, b) => rank[a.dueStatus] - rank[b.dueStatus] || a.parentName.localeCompare(b.parentName));
    }, [parentRegistrations, payments, paymentNotifications]);

    const filteredRows = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      return rows.filter((r) => {
        if (activeFilter === 'action_required') {
          if (r.dueStatus !== 'due_today' && r.dueStatus !== 'overdue') return false;
        } else if (activeFilter !== 'all' && r.dueStatus !== activeFilter) {
          return false;
        }
        if (!q) return true;
        return (
          r.parentName.toLowerCase().includes(q) ||
          r.studentName.toLowerCase().includes(q) ||
          r.parentEmail.toLowerCase().includes(q) ||
          r.parentPhone.toLowerCase().includes(q)
        );
      });
    }, [rows, activeFilter, searchQuery]);

    const counts = useMemo(() => {
      let dueSoon = 0;
      let dueToday = 0;
      let overdue = 0;
      let paid = 0;
      for (const r of rows) {
        if (r.dueStatus === 'due_soon') dueSoon++;
        else if (r.dueStatus === 'due_today') dueToday++;
        else if (r.dueStatus === 'overdue') overdue++;
        else paid++;
      }
      return {
        all: rows.length,
        dueSoon,
        dueToday,
        overdue,
        paid,
        actionRequired: dueToday + overdue,
      };
    }, [rows]);

    const getStatusLabel = (st: PaymentDueStatus): string => {
      if (st === 'overdue') return tr.statusOverdue;
      if (st === 'due_today') return tr.statusDueToday;
      if (st === 'paid') return tr.statusPaid;
      return tr.statusDueSoon;
    };

    const getChannelLabel = (ch: PaymentNotificationChannel): string => {
      if (ch === 'email') return tr.channelEmail;
      if (ch === 'sms') return tr.channelSms;
      return tr.channelBoth;
    };

    return (
      <section
        dir={isRtl ? 'rtl' : 'ltr'}
        className="rounded-2xl border-2 border-[#004AAD] bg-white p-4 sm:p-5 space-y-4 text-[#004AAD]"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#004AAD] pb-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="rounded-xl bg-[#004AAD] p-2 text-white shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-base font-extrabold text-[#004AAD] leading-snug">{tr.deskTitle}</h4>
              <p className="text-xs text-[#004AAD] mt-0.5">{tr.deskSubtitle}</p>
            </div>
          </div>
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-[#004AAD] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr.searchPlaceholder}
              className="w-full rounded-xl border-2 border-[#004AAD] bg-white ps-8 pe-3 py-1.5 text-xs font-medium text-[#004AAD] placeholder:text-[#004AAD]/60 focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {([
            ['all', tr.filterAll, counts.all],
            ['action_required', tr.filterActionRequired, counts.actionRequired],
            ['due_soon', tr.filterDueSoon, counts.dueSoon],
            ['due_today', tr.filterDueToday, counts.dueToday],
            ['overdue', tr.filterOverdue, counts.overdue],
            ['paid', tr.filterPaid, counts.paid],
          ] as const).map(([key, label, count]) => {
            const active = activeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
                className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#004AAD] text-white border-[#004AAD]'
                    : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'
                }`}
              >
                {label} (<bdi>{count}</bdi>)
              </button>
            );
          })}
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-2.5">
          {filteredRows.length === 0 ? (
            <div className="rounded-xl border-2 border-[#004AAD] bg-white p-4 text-center text-xs font-bold">
              {tr.emptyRows}
            </div>
          ) : (
            filteredRows.map((row) => (
              <div
                key={row.rowKey}
                className="rounded-xl border-2 border-[#004AAD] bg-white p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 text-sm font-extrabold leading-snug break-words">
                    <bdi>{row.parentName}</bdi>
                    <span className="font-normal opacity-75 px-1">/</span>
                    <span className="font-semibold"><bdi>{row.studentName}</bdi></span>
                  </div>
                  <span
                    className={`rounded-lg border px-2 py-0.5 text-[11px] font-extrabold shrink-0 whitespace-nowrap ${
                      row.dueStatus === 'paid'
                        ? 'bg-white text-[#004AAD] border-[#004AAD]'
                        : 'bg-[#004AAD] text-white border-[#004AAD]'
                    }`}
                  >
                    {getStatusLabel(row.dueStatus)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-y border-[#004AAD]/25 py-2">
                  <div className="space-y-1">
                    <span className="font-bold block">{tr.colAmountDue}</span>
                    <AmountDueInput
                      rowKey={row.rowKey}
                      parentUid={row.parentUid}
                      parentEmail={row.parentEmail}
                      initialAmount={amountOverrides[row.rowKey] ?? row.amountDue}
                      ariaLabel={`${tr.colAmountDue} ${row.parentName}`}
                      onDraftChange={handleDraftAmountChange}
                      onCommit={handleCommitAmountDue}
                    />
                  </div>
                  <div className="text-end">
                    <span className="font-bold block">{tr.colDueDate}</span>
                    <strong>
                      <bdi>{row.dueDate}</bdi>
                    </strong>
                  </div>
                </div>
                <div className="text-[11px] space-y-0.5">
                  {row.parentEmail ? (
                    <div className="break-all">
                      <bdi>{row.parentEmail}</bdi>
                    </div>
                  ) : null}
                  {row.parentPhone ? (
                    <div>
                      <bdi>{row.parentPhone}</bdi>
                    </div>
                  ) : null}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-[11px] font-semibold inline-flex items-center gap-1 min-w-0">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    {row.lastNotification ? (
                      <span className="truncate">
                        {tr.lastSentPrefix}: <bdi>{formatShortDateTime(row.lastNotification.sentAt, language)}</bdi> ({getChannelLabel(row.lastNotification.channel)})
                      </span>
                    ) : (
                      <span>{tr.neverSent}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenSendModal(row)}
                    className="inline-flex items-center gap-1 rounded-xl border-2 border-[#004AAD] bg-[#004AAD] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-white hover:text-[#004AAD] transition-colors shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {tr.sendBtn}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto rounded-xl border-2 border-[#004AAD]">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="bg-[#004AAD] text-white font-extrabold border-b-2 border-[#004AAD]">
                <th className="px-3 py-2.5 text-start whitespace-nowrap">{tr.colParentStudent}</th>
                <th className="px-3 py-2.5 text-start whitespace-nowrap">{tr.colAmountDue}</th>
                <th className="px-3 py-2.5 text-start whitespace-nowrap">{tr.colDueDate}</th>
                <th className="px-3 py-2.5 text-start whitespace-nowrap">{tr.colContact}</th>
                <th className="px-3 py-2.5 text-start whitespace-nowrap">{tr.colStatus}</th>
                <th className="px-3 py-2.5 text-start whitespace-nowrap">{tr.colLastSent}</th>
                <th className="px-3 py-2.5 text-end whitespace-nowrap">{tr.colAction}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center font-bold">
                    {tr.emptyRows}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.rowKey} className="border-t border-[#004AAD]/25 bg-white hover:bg-[#004AAD]/5">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="font-extrabold text-[#004AAD]">
                        <bdi>{row.parentName}</bdi>
                      </span>
                      <span className="px-1.5 text-[#004AAD]/70 font-normal">/</span>
                      <span className="font-semibold text-[#004AAD]">
                        <bdi>{row.studentName}</bdi>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <AmountDueInput
                        rowKey={row.rowKey}
                        parentUid={row.parentUid}
                        parentEmail={row.parentEmail}
                        initialAmount={amountOverrides[row.rowKey] ?? row.amountDue}
                        ariaLabel={`${tr.colAmountDue} ${row.parentName}`}
                        onDraftChange={handleDraftAmountChange}
                        onCommit={handleCommitAmountDue}
                      />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <bdi>{row.dueDate}</bdi>
                    </td>
                    <td className="px-3 py-2.5">
                      {row.parentEmail ? (
                        <div className="break-all">
                          <bdi>{row.parentEmail}</bdi>
                        </div>
                      ) : null}
                      {row.parentPhone ? (
                        <div className="font-semibold">
                          <bdi>{row.parentPhone}</bdi>
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-extrabold ${
                          row.dueStatus === 'paid'
                            ? 'bg-white text-[#004AAD] border-[#004AAD]'
                            : 'bg-[#004AAD] text-white border-[#004AAD]'
                        }`}
                      >
                        {getStatusLabel(row.dueStatus)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {row.lastNotification ? (
                        <div className="space-y-0.5">
                          <span className="inline-block rounded-lg border border-[#004AAD] bg-white px-2 py-0.5 text-[10px] font-extrabold">
                            <bdi>{formatShortDateTime(row.lastNotification.sentAt, language)}</bdi>
                          </span>
                          <div className="text-[10px] font-bold">
                            {getChannelLabel(row.lastNotification.channel)} ·{' '}
                            {row.lastNotification.status === 'sent'
                              ? tr.deliverySent
                              : row.lastNotification.status === 'queued'
                                ? tr.deliveryQueued
                                : tr.deliveryFailed}
                          </div>
                        </div>
                      ) : (
                        <span className="font-semibold">{tr.neverSent}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-end whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenSendModal(row)}
                        className="inline-flex items-center gap-1 rounded-xl border-2 border-[#004AAD] bg-[#004AAD] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-white hover:text-[#004AAD] transition-colors cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {tr.sendBtn}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Send Modal */}
        {selectedRow ? (
          <SendPaymentNotificationModal
            row={selectedRow}
            language={language}
            onClose={() => setSelectedRow(null)}
            onSent={onNotificationSent}
          />
        ) : null}
      </section>
    );
  }
);

PaymentNotificationDesk.displayName = 'PaymentNotificationDesk';

export default PaymentNotificationDesk;
