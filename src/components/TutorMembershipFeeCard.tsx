import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Clock, Copy, Eye, ShieldCheck, Upload } from 'lucide-react';
import { SupportedLanguage, TutorProfile, TutorRegistration21 } from '../types';
import { getPortalTranslations } from '../data/portalTranslations';
import { getDashboardCardTranslations } from '../data/dashboardCardTranslations';
import { getLocalizedStatusPill } from '../data/dashboardLocalization';
import { getLocalizedOfficialPaymentAccounts } from '../data/curriculumTaxonomy';
import { getDeskLocalization } from '../data/deskLocalization';
import { saveFileRecordToVault, uploadBinaryFileToServer } from '../utils/documentVaultDb';
import {
  closePreparedTelegramWindow,
  getTutorRegistrationFeeTelegramAppUrl,
  getTutorRegistrationFeeTelegramUrl,
  openAdorTutorsFeeTelegram,
  prepareAdorFeeTelegramWindow,
  resolveSafeTutorDisplayName,
} from '../utils/telegramRedirect';

interface TutorMembershipFeeCardProps {
  tutor: TutorProfile;
  tutorRegistrations?: TutorRegistration21[];
  language?: SupportedLanguage;
  onSubmitMembershipFee?: (
    tutorId: string,
    method: string,
    reference: string,
    receiptUrl: string
  ) => Promise<boolean | void> | void;
  onUpdateMembership?: (payload: {
    method: string;
    reference: string;
    receiptUrl: string;
  }) => Promise<boolean | void> | void;
  onViewReceipt?: (
    url: string,
    meta?: {
      payerOrStudent?: string;
      amount?: number | string;
      method?: string;
      reference?: string;
      monthOrPurpose?: string;
      status?: string;
    }
  ) => void;
  showToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  showHeaderNotice?: boolean;
}

export const TutorMembershipFeeCard: React.FC<TutorMembershipFeeCardProps> = ({
  tutor,
  tutorRegistrations = [],
  language = 'en',
  onSubmitMembershipFee,
  onUpdateMembership,
  onViewReceipt,
  showToast,
  showHeaderNotice = true,
}) => {
  const langKey = (language as SupportedLanguage) || 'en';
  const pt = useMemo(() => getPortalTranslations(langKey).tutor, [langKey]);
  const cardTr = useMemo(() => getDashboardCardTranslations(langKey), [langKey]);
  const deskT = useMemo(() => getDeskLocalization(langKey), [langKey]);
  const officialPaymentAccounts = useMemo(() => getLocalizedOfficialPaymentAccounts(langKey), [langKey]);

  const [membershipMethod, setMembershipMethod] = useState('Commercial Bank of Ethiopia (CBE)');
  const [membershipRef, setMembershipRef] = useState('');
  const [membershipReceiptUrl, setMembershipReceiptUrl] = useState<string | null>(null);
  const [isSubmittingMembership, setIsSubmittingMembership] = useState(false);
  const [feeTelegramNotice, setFeeTelegramNotice] = useState<{
    url: string;
    appUrl: string;
    tutorName: string;
    opened: boolean;
  } | null>(null);
  const inFlightMembershipUploadRef = useRef<Promise<string | null> | null>(null);

  const normalizedTutorEmail = (tutor.email || '').trim().toLowerCase();
  const resolvedFeeTutorName = useMemo(() => {
    const regMatch = tutorRegistrations.find(
      (r) =>
        r.id === tutor.id ||
        (normalizedTutorEmail && (r.email || '').trim().toLowerCase() === normalizedTutorEmail)
    );
    return resolveSafeTutorDisplayName(regMatch?.fullName || tutor.name);
  }, [tutor.id, tutor.name, normalizedTutorEmail, tutorRegistrations]);

  const isReceiptSubmitted = tutor.membership500Status
    ? tutor.membership500Status === 'RECEIPT_SUBMITTED'
    : tutor.membershipStatus === 'pending_verification';

  const notify = (type: 'success' | 'error' | 'info', msg: string, title?: string) => {
    if (showToast) {
      showToast(type, msg, title);
    }
  };

  const handleMembershipFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadPromise = new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const previewDataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (previewDataUrl) {
          setMembershipReceiptUrl(previewDataUrl);
        }
        uploadBinaryFileToServer(file, file.name || `receipt_500etb_${Date.now()}.jpg`, {
          category: 'membershipReceiptUrl',
        })
          .then((uploaded) => {
            const finalUrl =
              uploaded?.url && !uploaded.url.startsWith('blob:') ? uploaded.url : previewDataUrl || null;
            if (uploaded?.url && !uploaded.url.startsWith('blob:')) {
              setMembershipReceiptUrl(uploaded.url);
              saveFileRecordToVault(
                tutor.id,
                'membershipReceiptUrl',
                {
                  name: file.name || '500_ETB_Membership_Receipt.jpg',
                  type: file.type || 'image/jpeg',
                  size: file.size || 0,
                  dataUrl: uploaded.url,
                  uploadedAt: new Date().toISOString(),
                  tutorId: tutor.id,
                  tutorEmail: tutor.email,
                  docField: 'membershipReceiptUrl',
                },
                tutor.email
              );
            }
            notify('success', `500 ETB receipt "${file.name}" uploaded to server!`);
            resolve(finalUrl);
          })
          .catch(() => {
            if (previewDataUrl) {
              notify('success', '500 ETB receipt screenshot loaded!');
            }
            resolve(previewDataUrl || null);
          });
      };
      reader.onerror = () => {
        notify('error', 'Failed to read receipt file.');
        resolve(null);
      };
      reader.readAsDataURL(file);
    });

    inFlightMembershipUploadRef.current = uploadPromise;
    void uploadPromise.finally(() => {
      if (inFlightMembershipUploadRef.current === uploadPromise) {
        inFlightMembershipUploadRef.current = null;
      }
    });
  };

  const handleMembershipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingMembership) return;

    if (!membershipReceiptUrl && !inFlightMembershipUploadRef.current) {
      notify('error', 'Please attach your 500 ETB CBE payment receipt screenshot.');
      return;
    }

    const preparedTelegramTab = prepareAdorFeeTelegramWindow();

    setIsSubmittingMembership(true);
    try {
      let resolvedReceiptUrl = membershipReceiptUrl;
      if (inFlightMembershipUploadRef.current) {
        const uploadedUrl = await inFlightMembershipUploadRef.current;
        if (uploadedUrl) {
          resolvedReceiptUrl = uploadedUrl;
          setMembershipReceiptUrl(uploadedUrl);
        }
      }

      if (!resolvedReceiptUrl) {
        closePreparedTelegramWindow(preparedTelegramTab);
        notify('error', 'Please attach your 500 ETB CBE payment receipt screenshot.');
        return;
      }

      const ref = membershipRef.trim() || 'TXN-MB-' + Math.floor(100000 + Math.random() * 900000);
      let persistResult: boolean | void = true;
      if (onSubmitMembershipFee) {
        persistResult = await Promise.resolve(
          onSubmitMembershipFee(tutor.id, membershipMethod, ref, resolvedReceiptUrl)
        );
      } else if (onUpdateMembership) {
        persistResult = await Promise.resolve(
          onUpdateMembership({
            method: membershipMethod,
            reference: ref,
            receiptUrl: resolvedReceiptUrl,
          })
        );
      }

      if (persistResult === false) {
        closePreparedTelegramWindow(preparedTelegramTab);
        return;
      }

      const redirectResult = openAdorTutorsFeeTelegram(resolvedFeeTutorName, preparedTelegramTab);
      setFeeTelegramNotice({
        url: redirectResult.url,
        appUrl: redirectResult.appUrl,
        tutorName: resolvedFeeTutorName,
        opened: redirectResult.opened || redirectResult.redirectedSameTab,
      });

      notify(
        'success',
        cardTr.feeSubmittedOpeningTelegram || 'Fee submitted — opening Telegram (@adortutors)...',
        'Verification Pending'
      );
    } catch (err: any) {
      closePreparedTelegramWindow(preparedTelegramTab);
      notify('error', err?.message || 'Failed to submit membership receipt to the server.', 'Submission Failed');
    } finally {
      setIsSubmittingMembership(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#004AAD] rounded-3xl p-5 sm:p-8 border-2 border-[#004AAD] dark:border-white shadow-xl space-y-6 text-[#004AAD] dark:text-white">
      <div className="flex flex-col lg:flex-row items-start justify-between gap-6 pb-6 border-b-2 border-[#004AAD] dark:border-white">
        <div className="space-y-3 flex-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-xs font-black uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>{pt.membershipDeskTitle}</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-[#004AAD] dark:text-white">
            {pt.membershipDeskTitle} — 500 ETB
          </h3>
          <p className="text-xs sm:text-sm text-[#004AAD] dark:text-white leading-relaxed font-medium">
            {pt.membershipDeskSubtitle}
          </p>

          {/* Multichannel Payment Instructions Cards (CBE, Telebirr, BOA) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {officialPaymentAccounts.map((acct, idx) => (
              <div
                key={acct.id}
                className={`p-3.5 rounded-2xl border-2 space-y-2 ${
                  idx === 1 ? 'bg-white text-[#004AAD] border-[#004AAD]' : 'bg-[#004AAD] text-white border-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-xs uppercase tracking-wider">{acct.provider}</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      idx === 1 ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD]'
                    }`}
                  >
                    {acct.shortCode}
                  </span>
                </div>
                <div
                  className={`p-2.5 rounded-xl flex items-center justify-between gap-1.5 ${
                    idx === 1 ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-black uppercase break-words">{acct.accountHolder}</p>
                    <p className="font-mono text-xs font-black break-all">{acct.accountNumber}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(acct.accountNumber.replace(/\s+/g, ''));
                      notify('success', `${acct.shortCode}: ${acct.accountNumber}`);
                    }}
                    className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 active:opacity-75 ${
                      idx === 1 ? 'bg-white text-[#004AAD]' : 'bg-[#004AAD] text-white'
                    }`}
                  >
                    <Copy className="w-3 h-3" />
                    <span>{deskT.viewBtn}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {(isReceiptSubmitted || feeTelegramNotice) &&
            (() => {
              const telegramUrl = feeTelegramNotice?.url || getTutorRegistrationFeeTelegramUrl(resolvedFeeTutorName);
              const telegramAppUrl =
                feeTelegramNotice?.appUrl || getTutorRegistrationFeeTelegramAppUrl(resolvedFeeTutorName);
              return (
                <div className="p-4 rounded-2xl bg-[#004AAD] text-white border-2 border-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-white shrink-0 mt-0.5 animate-spin" />
                    <div>
                      <p className="text-sm font-black text-white">
                        {feeTelegramNotice
                          ? cardTr.feeSubmittedOpeningTelegram || 'Fee submitted — opening Telegram (@adortutors)...'
                          : `${pt.pendingTutor} — ${getLocalizedStatusPill('Pending Verification', language)}`}
                      </p>
                      <p className="text-xs text-white mt-0.5">
                        {pt.membershipRefLabel}:{' '}
                        <strong>{tutor.membershipReference || getLocalizedStatusPill('Submitted', language)}</strong>
                      </p>
                      <p className="text-[11px] text-white/90 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>{cardTr.telegramFeeHelperNote || 'If Telegram did not open automatically:'}</span>
                        <a
                          id="ador-fee-telegram-fallback-btn"
                          href={telegramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            if (typeof window !== 'undefined') {
                              (window as any).__adorExternalHandoffAt = Date.now();
                            }
                          }}
                          className="underline font-black text-white hover:text-white/80 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{cardTr.openAdorTelegramBtn || 'Open Telegram (@adortutors)'}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                        <span aria-hidden="true">·</span>
                        <a
                          href={telegramAppUrl}
                          onClick={() => {
                            if (typeof window !== 'undefined') {
                              (window as any).__adorExternalHandoffAt = Date.now();
                            }
                          }}
                          className="underline font-bold text-white/95 hover:text-white cursor-pointer"
                        >
                          {cardTr.openTelegramAppBtn || 'Open in Telegram App'}
                        </a>
                      </p>
                    </div>
                  </div>
                  {tutor.membershipReceiptUrl && onViewReceipt && (
                    <button
                      type="button"
                      onClick={() =>
                        onViewReceipt(tutor.membershipReceiptUrl!, {
                          payerOrStudent: resolvedFeeTutorName,
                          amount: '500 ETB',
                          method: tutor.membershipMethod || 'Commercial Bank of Ethiopia (CBE)',
                          reference: tutor.membershipReference || 'TXN-500',
                          monthOrPurpose: pt.membershipDeskTitle,
                          status: getLocalizedStatusPill('Pending Verification', language),
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-white text-[#004AAD] text-xs font-black border border-[#004AAD] shrink-0 flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
                    >
                      <Eye className="w-4 h-4 text-[#004AAD]" />
                      <span>{deskT.viewBtn}</span>
                    </button>
                  )}
                </div>
              );
            })()}
        </div>

        {/* Mandatory 500 ETB Submission Form */}
        <div className="w-full lg:w-96 bg-white dark:bg-[#004AAD] rounded-2xl p-5 sm:p-6 border-2 border-[#004AAD] dark:border-white shadow-md shrink-0 text-[#004AAD] dark:text-white">
          <h4 className="text-base font-black text-[#004AAD] dark:text-white mb-4 flex items-center gap-2 pb-2 border-b border-[#004AAD] dark:border-white">
            <Upload className="w-4 h-4 text-[#004AAD] dark:text-white" />
            <span>{cardTr.uploadReceiptFormTitle || pt.membershipSubmitBtn}</span>
          </h4>

          <form onSubmit={handleMembershipSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-[#004AAD] dark:text-white mb-1">
                {pt.membershipMethodLabel} <span className="font-bold ml-1">*</span>
              </label>
              <select
                value={membershipMethod}
                onChange={(e) => setMembershipMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white font-bold focus:outline-none"
              >
                {officialPaymentAccounts.map((acct) => (
                  <option
                    key={acct.id}
                    value={
                      acct.shortCode === 'CBE'
                        ? 'Commercial Bank of Ethiopia (CBE)'
                        : acct.shortCode === 'Telebirr'
                        ? 'Telebirr'
                        : 'Bank of Abyssinia (BOA)'
                    }
                  >
                    {acct.provider} ({acct.accountNumber} — {acct.accountHolder})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#004AAD] dark:text-white mb-1">
                {pt.membershipRefLabel} <span className="font-bold ml-1">*</span>
              </label>
              <input
                type="text"
                required
                value={membershipRef}
                onChange={(e) => setMembershipRef(e.target.value)}
                placeholder="FT25123ABC456"
                className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white placeholder:text-[#004AAD]/70 dark:placeholder:text-white/70 font-semibold focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-[#004AAD] dark:text-white mb-1">
                {cardTr.paymentScreenshotLabel || pt.membershipReceiptBtn} <span className="font-bold ml-1">*</span>
              </label>
              {membershipReceiptUrl ? (
                <div className="p-3 bg-white dark:bg-[#004AAD] rounded-xl border-2 border-[#004AAD] dark:border-white flex items-center justify-between text-[#004AAD] dark:text-white">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> {cardTr.receiptAttached || pt.membershipReceiptBtn}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMembershipReceiptUrl(null)}
                    className="px-2.5 py-1 rounded-lg bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-[11px] font-bold cursor-pointer"
                  >
                    {deskT.replaceBtn || deskT.updateBtn}
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center justify-center p-4 border-2 border-dashed border-[#004AAD] dark:border-white rounded-xl bg-white dark:bg-[#004AAD] hover:bg-[#004AAD] hover:text-white dark:hover:bg-white dark:hover:text-[#004AAD] transition-colors text-[#004AAD] dark:text-white group">
                  <Upload className="w-6 h-6 mb-1.5" />
                  <span className="text-xs font-black">{cardTr.dropzoneUploadText || pt.membershipReceiptBtn}</span>
                  <span className="text-[11px] mt-0.5">{cardTr.dropzoneHintText || 'PNG, JPG'}</span>
                  <input type="file" accept="image/*" onChange={handleMembershipFileUpload} className="hidden" />
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmittingMembership}
              className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-black text-white dark:text-[#004AAD] bg-[#004AAD] dark:bg-white border-2 border-[#004AAD] dark:border-white transition-all shadow-md cursor-pointer disabled:opacity-70"
            >
              {isSubmittingMembership
                ? cardTr.feeSubmittedOpeningTelegram || 'Submitting...'
                : cardTr.submitReceiptBtn || pt.membershipSubmitBtn}
            </button>
          </form>
        </div>
      </div>

      {showHeaderNotice && (
        <div className="p-4 rounded-2xl bg-[#004AAD] text-white border-2 border-white flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-white shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-white">{pt.membershipDeskSubtitle}</span>
          </div>
        </div>
      )}
    </div>
  );
};
