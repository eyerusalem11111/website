import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  PhoneOff,
  RefreshCw,
  Save,
  ShieldCheck,
  UserCheck,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import type {
  SupportedLanguage,
  TutorInterviewStatus,
  TutorProfile,
  TutorRegistration21,
} from '../types';
import { getAdminInterviewModalTranslations } from '../data/adminInterviewModalTranslations';
import {
  getLocalizedPersonName,
  getRtlLayoutAttrs,
} from '../data/dashboardLocalization';
import { getDisplayTutorId } from '../utils/idGenerator';
import { copyTextToClipboard } from '../utils/seoAndRouting';
import { resolveTutorPhones } from '../utils/tutorDetailsPdf';
import {
  buildDeterministicInterviewRoomId,
  buildUniqueInterviewRoomId,
  formatInterviewScheduledAt,
  getConfiguredMeteredBaseUrl,
  loadAdminInterviewMeta,
  normalizeTutorInterviewStatus,
  resolveInterviewMeetingConfig,
  resolveTutorInterviewFields,
  sanitizeInterviewCustomUrl,
  sanitizeInterviewRoomId,
  saveAdminInterviewMeta,
  toDateTimeLocalInputValue,
  type InterviewMeetingProvider,
} from '../utils/tutorInterview';
import { UserAvatar } from './UserAvatar';
import {
  InterviewStatusBadge,
  TutorInterviewRoomPanel,
} from './TutorInterviewRoomModal';

export interface AdminTutorInterviewModalProps {
  tutor: TutorProfile;
  regRecord?: TutorRegistration21 | null;
  rowIndex?: number;
  language: SupportedLanguage;
  adminId?: string;
  adminName?: string;
  adminEmail?: string;
  onClose: () => void;
  onUpdateTutorInterview: (payload: {
    tutorId: string;
    email?: string;
    interviewRoomId?: string;
    interviewCustomUrl?: string;
    interviewStatus?: TutorInterviewStatus;
    interviewScheduledAt?: string;
    interviewNotes?: string;
    roleHint?: 'admin' | 'tutor';
  }) => Promise<boolean>;
  onNotify?: (
    type: 'success' | 'error' | 'info' | 'warning',
    message: string,
    title?: string
  ) => void;
}

const OUTCOME_OPTIONS: Array<{
  value: TutorInterviewStatus;
  icon: React.FC<{ className?: string }>;
}> = [
  { value: 'scheduled', icon: Clock },
  { value: 'completed', icon: CheckCircle2 },
  { value: 'passed', icon: UserCheck },
  { value: 'reschedule', icon: RefreshCw },
  { value: 'no_show', icon: XCircle },
];

function splitDateTime(raw?: string): { date: string; time: string } {
  const local = toDateTimeLocalInputValue(raw);
  if (local && local.includes('T')) {
    const [d, t] = local.split('T');
    return { date: d || '', time: (t || '').slice(0, 5) };
  }
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { date: s, time: '' };
  return { date: '', time: '' };
}

export const AdminTutorInterviewModal: React.FC<AdminTutorInterviewModalProps> = ({
  tutor,
  regRecord,
  rowIndex,
  language,
  adminId,
  adminName,
  adminEmail,
  onClose,
  onUpdateTutorInterview,
  onNotify,
}) => {
  const tr = useMemo(() => getAdminInterviewModalTranslations(language), [language]);
  const tutorUid = String(tutor.uid || regRecord?.uid || tutor.id || regRecord?.id || tutor.email || '').trim();
  const shortId = getDisplayTutorId({ ...regRecord, ...tutor }, rowIndex);
  const displayName = getLocalizedPersonName(
    tutor.name || regRecord?.fullName || 'Tutor',
    language
  );
  const phones = useMemo(
    () => resolveTutorPhones(tutor as any, regRecord as any),
    [tutor, regRecord]
  );
  const avatarUrl =
    tutor.avatarUrl ||
    tutor.profilePictureUrl ||
    tutor.profilePhotoUrl ||
    tutor.photoUrl ||
    tutor.avatar ||
    regRecord?.profilePictureUrl ||
    (regRecord as any)?.avatarUrl ||
    '';

  const hasMeteredEnvHost = Boolean(getConfiguredMeteredBaseUrl());

  const resolvedState = useMemo(
    () => resolveTutorInterviewFields(tutor, regRecord, null),
    [tutor, regRecord]
  );
  const cachedMeta = useMemo(() => loadAdminInterviewMeta(tutorUid), [tutorUid]);

  const initialRoomId = useMemo(() => {
    const existing =
      sanitizeInterviewRoomId(resolvedState.interviewRoomId) ||
      sanitizeInterviewRoomId(cachedMeta?.roomId);
    return existing || buildDeterministicInterviewRoomId(tutorUid || tutor.id);
  }, [resolvedState.interviewRoomId, cachedMeta?.roomId, tutorUid, tutor.id]);

  const initialCustomUrl = useMemo(
    () => cachedMeta?.customUrl ?? resolvedState.interviewCustomUrl ?? '',
    [cachedMeta?.customUrl, resolvedState.interviewCustomUrl]
  );

  const initialProvider: InterviewMeetingProvider = useMemo(() => {
    if (cachedMeta?.provider === 'custom_url' || cachedMeta?.provider === 'portal_webrtc') {
      return cachedMeta.provider;
    }
    return sanitizeInterviewCustomUrl(initialCustomUrl) ? 'custom_url' : 'portal_webrtc';
  }, [cachedMeta?.provider, initialCustomUrl]);

  const initialParts = useMemo(() => {
    if (cachedMeta?.date || cachedMeta?.time) {
      return { date: cachedMeta.date || '', time: cachedMeta.time || '' };
    }
    return splitDateTime(resolvedState.interviewScheduledAt);
  }, [cachedMeta?.date, cachedMeta?.time, resolvedState.interviewScheduledAt]);

  const [roomId, setRoomId] = useState<string>(initialRoomId);
  const [provider, setProvider] = useState<InterviewMeetingProvider>(initialProvider);
  const [customUrl, setCustomUrl] = useState<string>(initialCustomUrl);
  const [dateVal, setDateVal] = useState<string>(initialParts.date);
  const [timeVal, setTimeVal] = useState<string>(initialParts.time);
  const [interviewerName, setInterviewerName] = useState<string>(
    cachedMeta?.interviewerName || adminName || ''
  );
  const [notes, setNotes] = useState<string>(
    cachedMeta?.notes ?? resolvedState.interviewNotes ?? ''
  );
  const [status, setStatus] = useState<TutorInterviewStatus>(() => {
    const raw =
      cachedMeta?.status ||
      (resolvedState.interviewStatus !== 'not_scheduled'
        ? resolvedState.interviewStatus
        : 'scheduled');
    return normalizeTutorInterviewStatus(raw);
  });

  const [saving, setSaving] = useState<boolean>(false);
  const [statusUpdating, setStatusUpdating] = useState<TutorInterviewStatus | null>(null);
  const [copiedKey, setCopiedKey] = useState<'room' | 'link' | null>(null);
  const [launchError, setLaunchError] = useState<string>('');
  // In-app full-screen live room state — never leaves or redirects adortutorial.com
  const [isLiveRoomOpen, setIsLiveRoomOpen] = useState<boolean>(false);
  const [activeRoomId, setActiveRoomId] = useState<string>('');
  const [isCustomFrameOpen, setIsCustomFrameOpen] = useState<boolean>(false);
  const openedTutorRef = React.useRef<{ uid: string; id: string; email: string }>({
    uid: String(tutor.uid || regRecord?.uid || '').trim(),
    id: String(tutor.id || regRecord?.id || '').trim(),
    email: String(tutor.email || regRecord?.email || '').trim().toLowerCase(),
  });

  // Sync roomId from persisted tutor record only when room is not actively locked in a call
  useEffect(() => {
    const persisted = sanitizeInterviewRoomId(resolvedState.interviewRoomId);
    if (persisted && persisted !== roomId && !isLiveRoomOpen) {
      setRoomId(persisted);
    }
  }, [resolvedState.interviewRoomId, roomId, isLiveRoomOpen]);

  // Re-sync local inputs ONLY when switching to a genuinely different tutor record
  useEffect(() => {
    const curUid = String(tutor.uid || regRecord?.uid || '').trim();
    const curId = String(tutor.id || regRecord?.id || '').trim();
    const curEmail = String(tutor.email || regRecord?.email || '').trim().toLowerCase();
    const prev = openedTutorRef.current;
    const isSameTutor =
      Boolean(curUid && prev.uid && curUid === prev.uid) ||
      Boolean(curEmail && prev.email && curEmail === prev.email) ||
      Boolean(curId && prev.id && curId === prev.id);
    openedTutorRef.current = { uid: curUid || prev.uid, id: curId || prev.id, email: curEmail || prev.email };
    if (isSameTutor) {
      return;
    }

    const meta = loadAdminInterviewMeta(tutorUid);
    const nextRoom =
      sanitizeInterviewRoomId(resolvedState.interviewRoomId) ||
      sanitizeInterviewRoomId(meta?.roomId) ||
      buildDeterministicInterviewRoomId(tutorUid || tutor.id);
    const nextCustom = meta?.customUrl ?? resolvedState.interviewCustomUrl ?? '';
    const nextProvider: InterviewMeetingProvider =
      meta?.provider === 'custom_url' || meta?.provider === 'portal_webrtc'
        ? meta.provider
        : sanitizeInterviewCustomUrl(nextCustom)
        ? 'custom_url'
        : 'portal_webrtc';

    setRoomId(nextRoom);
    setCustomUrl(nextCustom);
    setProvider(nextProvider);
    const parts =
      meta?.date || meta?.time
        ? { date: meta.date || '', time: meta.time || '' }
        : splitDateTime(resolvedState.interviewScheduledAt);
    setDateVal(parts.date);
    setTimeVal(parts.time);
    setInterviewerName(meta?.interviewerName || adminName || '');
    setNotes(meta?.notes ?? resolvedState.interviewNotes ?? '');
    setStatus(
      normalizeTutorInterviewStatus(
        meta?.status ||
          (resolvedState.interviewStatus !== 'not_scheduled'
            ? resolvedState.interviewStatus
            : 'scheduled')
      )
    );
    setLaunchError('');
    setIsLiveRoomOpen(false);
    setActiveRoomId('');
    setIsCustomFrameOpen(false);
  }, [tutorUid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard Escape close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isLiveRoomOpen) {
          setIsLiveRoomOpen(false);
          setActiveRoomId('');
        } else if (isCustomFrameOpen) {
          setIsCustomFrameOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isLiveRoomOpen, isCustomFrameOpen]);

  const meetingConfig = useMemo(
    () =>
      resolveInterviewMeetingConfig({
        roomId,
        tutorId: tutor.id || shortId,
        customUrl,
        provider,
      }),
    [roomId, tutor.id, shortId, customUrl, provider]
  );

  // Copy Invite Link always shares the working internal portal link when in Portal WebRTC mode
  const liveRoomUrl = meetingConfig.url;

  const combineScheduledAt = useCallback((d: string, t: string): string => {
    const cleanD = d.trim();
    const cleanT = t.trim();
    if (cleanD && cleanT) return `${cleanD}T${cleanT}`;
    if (cleanD) return `${cleanD}T09:00`;
    return '';
  }, []);

  const persistInterview = useCallback(
    async (overrides?: {
      nextRoomId?: string;
      nextProvider?: InterviewMeetingProvider;
      nextStatus?: TutorInterviewStatus;
      nextCustomUrl?: string;
      nextDate?: string;
      nextTime?: string;
      nextInterviewer?: string;
      nextNotes?: string;
      toastMsg?: string;
    }): Promise<boolean> => {
      const targetRoom = sanitizeInterviewRoomId(overrides?.nextRoomId ?? roomId) || roomId;
      const targetProvider = overrides?.nextProvider ?? provider;
      const targetStatus = overrides?.nextStatus ?? status;
      const rawCustom =
        overrides?.nextCustomUrl !== undefined ? overrides.nextCustomUrl : customUrl;
      const targetCustom = sanitizeInterviewCustomUrl(rawCustom);
      const targetDate = overrides?.nextDate !== undefined ? overrides.nextDate : dateVal;
      const targetTime = overrides?.nextTime !== undefined ? overrides.nextTime : timeVal;
      const targetInterviewer =
        overrides?.nextInterviewer !== undefined
          ? overrides.nextInterviewer
          : interviewerName;
      const targetNotes = overrides?.nextNotes !== undefined ? overrides.nextNotes : notes;
      const scheduledAt = combineScheduledAt(targetDate, targetTime);
      const resolvedCfg = resolveInterviewMeetingConfig({
        roomId: targetRoom,
        tutorId: tutor.id || shortId,
        customUrl: targetCustom,
        provider: targetProvider,
      });

      saveAdminInterviewMeta({
        tutorUid,
        roomId: targetRoom,
        provider: targetProvider,
        customUrl: targetCustom,
        meetingUrl: resolvedCfg.url || '',
        date: targetDate,
        time: targetTime,
        interviewerName: targetInterviewer,
        notes: targetNotes,
        status: targetStatus,
        updatedAt: Date.now(),
      });

      const ok = await onUpdateTutorInterview({
        tutorId: tutor.id,
        email: tutor.email || regRecord?.email,
        interviewRoomId: targetRoom,
        interviewCustomUrl: targetProvider === 'custom_url' ? targetCustom : '',
        interviewStatus: targetStatus,
        interviewScheduledAt: scheduledAt,
        interviewNotes: targetInterviewer.trim()
          ? `[Interviewer: ${targetInterviewer.trim()}]${targetNotes.trim() ? ` ${targetNotes.trim()}` : ''}`
          : targetNotes.trim(),
        roleHint: 'admin',
      });

      if (ok) {
        onNotify?.('success', overrides?.toastMsg || tr.savedSlotToast);
      } else {
        onNotify?.('error', tr.saveErrorToast);
      }
      return ok;
    },
    [
      combineScheduledAt,
      customUrl,
      dateVal,
      interviewerName,
      notes,
      onNotify,
      onUpdateTutorInterview,
      provider,
      regRecord?.email,
      roomId,
      shortId,
      status,
      timeVal,
      tr.saveErrorToast,
      tr.savedSlotToast,
      tutor.email,
      tutor.id,
      tutorUid,
    ]
  );

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setLaunchError('');
    try {
      await persistInterview({ toastMsg: tr.savedSlotToast });
    } finally {
      setSaving(false);
    }
  };

  const handleOutcomeSelect = async (nextStatus: TutorInterviewStatus) => {
    setStatus(nextStatus);
    setStatusUpdating(nextStatus);
    try {
      await persistInterview({
        nextStatus,
        toastMsg: tr.outcomeUpdatedToast,
      });
    } finally {
      setStatusUpdating(null);
    }
  };

  const handleProviderChange = (nextProvider: InterviewMeetingProvider) => {
    setProvider(nextProvider);
    setLaunchError('');
  };

  const handleCopy = async (kind: 'room' | 'link', text: string) => {
    if (!text) {
      setLaunchError(tr.invalidUrlNotice);
      return;
    }
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(kind);
      onNotify?.('success', tr.copiedToast);
      setTimeout(() => setCopiedKey((cur) => (cur === kind ? null : cur)), 2200);
    }
  };

  // Launches the in-app live tutoring/WebRTC room directly inside adortutorial.com
  const handleStartLiveInterview = () => {
    setLaunchError('');

    if (provider === 'custom_url' && meetingConfig.hasInvalidCustomInput) {
      setLaunchError(tr.invalidUrlNotice);
      onNotify?.('warning', tr.invalidUrlNotice);
      return;
    }

    const targetRoom =
      sanitizeInterviewRoomId(resolvedState.interviewRoomId) ||
      sanitizeInterviewRoomId(roomId) ||
      buildDeterministicInterviewRoomId(tutorUid || tutor.id);

    // Ensure canonical persisted room ID is saved once if not yet on record
    if (
      sanitizeInterviewRoomId(resolvedState.interviewRoomId) !== targetRoom ||
      (provider === 'custom_url' && liveRoomUrl !== resolvedState.interviewCustomUrl)
    ) {
      void persistInterview({
        nextRoomId: targetRoom,
        nextProvider: provider,
        toastMsg: tr.roomReadyBadge,
      });
    }

    if (provider === 'custom_url' && !meetingConfig.isPortalRoom && meetingConfig.isValid && liveRoomUrl) {
      setIsCustomFrameOpen(true);
    } else {
      setActiveRoomId(targetRoom);
      setIsLiveRoomOpen(true);
    }
  };

  const handleRegenerateRoom = async () => {
    const fresh = buildUniqueInterviewRoomId(tutorUid || tutor.id);
    setRoomId(fresh);
    if (isLiveRoomOpen) {
      setActiveRoomId(fresh);
    }
    setLaunchError('');
    await persistInterview({ nextRoomId: fresh, toastMsg: tr.roomReadyBadge });
  };

  const getOutcomeLabel = (val: TutorInterviewStatus): string => {
    switch (val) {
      case 'scheduled':
        return tr.statusScheduled;
      case 'completed':
        return tr.statusCompleted;
      case 'passed':
        return tr.statusPassed;
      case 'reschedule':
        return tr.statusReschedule;
      case 'no_show':
        return tr.statusNoShow;
      default:
        return tr.statusScheduled;
    }
  };

  const formattedSlot = useMemo(() => {
    const combined = combineScheduledAt(dateVal, timeVal);
    return combined ? formatInterviewScheduledAt(combined, language) : '';
  }, [combineScheduledAt, dateVal, timeVal, language]);

  const modalNode = (
    <div
      {...getRtlLayoutAttrs(language)}
      role="dialog"
      aria-modal="true"
      aria-label={tr.modalTitle}
      className="fixed inset-0 z-[100080] flex items-center justify-center p-2.5 sm:p-5 bg-[#004AAD]/80 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] bg-white text-[#004AAD] rounded-2xl border-2 border-[#004AAD] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <header className="px-4 sm:px-6 py-3.5 bg-[#004AAD] text-white border-b-2 border-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="rounded-2xl border-2 border-white overflow-hidden bg-white shrink-0">
              <UserAvatar
                avatarUrl={avatarUrl}
                name={displayName}
                role="tutor"
                size="sm"
                cover
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black truncate">{tr.modalTitle}</h3>
                <InterviewStatusBadge status={status} language={language} compact />
              </div>
              <p className="text-[11px] sm:text-xs font-semibold opacity-95 truncate mt-0.5">
                <bdi>{shortId}</bdi> • <bdi>{displayName}</bdi>
                {phones.primary ? (
                  <>
                    {' • '}
                    <bdi>{phones.primary}</bdi>
                  </>
                ) : null}
                {(tutor.email || regRecord?.email) ? (
                  <>
                    {' • '}
                    <bdi>{tutor.email || regRecord?.email}</bdi>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr.closeBtn}
            className="px-3 py-1.5 rounded-xl bg-[#004AAD] text-white border-2 border-white text-xs font-black inline-flex items-center gap-1 cursor-pointer hover:bg-white hover:text-[#004AAD] transition-colors shrink-0"
          >
            <X className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{tr.closeBtn}</span>
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 bg-white">
          <p className="text-xs font-semibold text-[#004AAD]/90">{tr.modalSubtitle}</p>

          {/* 1. Provider Selection, Room Code & In-App Live Launcher Card */}
          <section className="rounded-xl border-2 border-[#004AAD] overflow-hidden bg-white">
            <div className="px-4 py-2.5 bg-[#004AAD] text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <Video className="w-4 h-4 shrink-0" />
                <span className="text-xs sm:text-sm font-black">{tr.providerLabel}</span>
                <span className="px-2 py-0.5 rounded-md bg-white text-[#004AAD] text-[10px] font-black inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span>
                    {hasMeteredEnvHost || meetingConfig.usesMeteredBase
                      ? tr.meteredActiveBadge
                      : tr.roomReadyBadge}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleRegenerateRoom}
                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] text-[10px] font-black inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span>{tr.regenerateRoomBtn}</span>
              </button>
            </div>

            <div className="p-4 space-y-3 bg-white">
              {/* Meeting Provider Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleProviderChange('portal_webrtc')}
                  className={`px-3 py-2.5 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    provider === 'portal_webrtc'
                      ? 'bg-[#004AAD] text-white border-[#004AAD]'
                      : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD]/10'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{tr.providerPortalOption}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleProviderChange('custom_url')}
                  className={`px-3 py-2.5 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    provider === 'custom_url'
                      ? 'bg-[#004AAD] text-white border-[#004AAD]'
                      : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD]/10'
                  }`}
                >
                  <Link2 className="w-4 h-4 shrink-0" />
                  <span>{tr.providerCustomOption}</span>
                </button>
              </div>

              {/* Room Code + Internal Portal Invite Link Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border-2 border-[#004AAD] p-3 bg-white space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#004AAD]">
                    {tr.roomCodeLabel}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs sm:text-sm font-black text-[#004AAD] break-all">
                      <bdi>{roomId}</bdi>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy('room', roomId)}
                      className="px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border-2 border-[#004AAD] text-[11px] font-black inline-flex items-center gap-1 cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors shrink-0"
                    >
                      {copiedKey === 'room' ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{tr.copyRoomCodeBtn}</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#004AAD] p-3 bg-white space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#004AAD] flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr.inviteLinkLabel}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#004AAD] truncate flex-1">
                      <bdi>{liveRoomUrl || '—'}</bdi>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy('link', liveRoomUrl)}
                      className="px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border-2 border-[#004AAD] text-[11px] font-black inline-flex items-center gap-1 cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors shrink-0"
                    >
                      {copiedKey === 'link' ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{tr.copyInviteLinkBtn}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Per-Tutor Editable Custom Meeting Link */}
              <div>
                <label className="block text-[11px] font-black text-[#004AAD] mb-1">
                  {tr.customUrlLabel}
                </label>
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setCustomUrl(nextVal);
                    setLaunchError('');
                    if (nextVal.trim() && provider !== 'custom_url') {
                      setProvider('custom_url');
                    }
                  }}
                  placeholder={tr.customUrlPlaceholder}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#004AAD]/40"
                />
              </div>

              {/* Safe Validation Error Notice */}
              {launchError && (
                <div
                  role="alert"
                  className="rounded-xl border-2 border-[#004AAD] bg-white p-3 flex items-start gap-2 text-[#004AAD]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="text-xs font-bold">{launchError}</p>
                </div>
              )}

              {/* Primary In-App Room Launcher Row */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleStartLiveInterview}
                  className="px-4 py-2.5 rounded-xl bg-[#004AAD] text-white border-2 border-[#004AAD] text-xs sm:text-sm font-black inline-flex items-center gap-2 cursor-pointer hover:bg-white hover:text-[#004AAD] transition-colors shadow-sm"
                >
                  <Video className="w-4 h-4 shrink-0" />
                  <span>{tr.embedToggleShow}</span>
                </button>
                {formattedSlot ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <bdi>{formattedSlot}</bdi>
                  </span>
                ) : null}
              </div>

              <p className="text-[11px] font-semibold text-[#004AAD]/85">
                {tr.externalHostNote}
              </p>
            </div>
          </section>

          {/* 2. Interview Outcome / Status Selector */}
          <section className="rounded-xl border-2 border-[#004AAD] overflow-hidden bg-white">
            <h4 className="px-4 py-2 bg-[#004AAD] text-white text-xs sm:text-sm font-black uppercase tracking-wide">
              {tr.outcomeSectionTitle}
            </h4>
            <div className="p-3.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 bg-white">
              {OUTCOME_OPTIONS.map(({ value, icon: Icon }) => {
                const isSelected = status === value;
                const isBusy = statusUpdating === value;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={statusUpdating !== null}
                    onClick={() => void handleOutcomeSelect(value)}
                    className={`px-3 py-2.5 rounded-xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 ${
                      isSelected
                        ? 'bg-[#004AAD] text-white border-[#004AAD]'
                        : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD]/10'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{getOutcomeLabel(value)}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Schedule / Update Slot Form */}
          <section className="rounded-xl border-2 border-[#004AAD] overflow-hidden bg-white">
            <h4 className="px-4 py-2 bg-[#004AAD] text-white text-xs sm:text-sm font-black uppercase tracking-wide">
              {tr.scheduleSectionTitle}
            </h4>
            <form onSubmit={(e) => void handleSaveSchedule(e)} className="p-4 space-y-3 bg-white">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-black text-[#004AAD] mb-1">
                    {tr.dateLabel}
                  </label>
                  <input
                    type="date"
                    value={dateVal}
                    onChange={(e) => setDateVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#004AAD]/40"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-[#004AAD] mb-1">
                    {tr.timeLabel}
                  </label>
                  <input
                    type="time"
                    value={timeVal}
                    onChange={(e) => setTimeVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#004AAD]/40"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-[#004AAD] mb-1">
                    {tr.interviewerLabel}
                  </label>
                  <input
                    type="text"
                    value={interviewerName}
                    onChange={(e) => setInterviewerName(e.target.value)}
                    placeholder={tr.interviewerPlaceholder}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#004AAD]/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-[#004AAD] mb-1">
                  {tr.notesLabel}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={tr.notesPlaceholder}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#004AAD]/40 resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer hover:bg-[#004AAD]/10"
                >
                  {tr.returnToAdminBtn}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 hover:opacity-95"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Save className="w-4 h-4 shrink-0" />
                  )}
                  <span>{saving ? tr.savingBtn : tr.saveSlotBtn}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      {/* Full-Screen In-App Dedicated WebRTC Live Interview Room (matches Tutor's room exactly) */}
      {isLiveRoomOpen && (activeRoomId || roomId) && (
        <TutorInterviewRoomPanel
          tutorId={tutorUid || tutor.id || shortId}
          displayId={shortId}
          tutorName={displayName}
          tutorEmail={tutor.email || regRecord?.email}
          viewerRole="admin"
          viewerName={interviewerName.trim() || adminName || 'Ador Coordinator'}
          roomId={activeRoomId || roomId}
          customUrl={meetingConfig.isPortalRoom ? '' : liveRoomUrl}
          interviewStatus={status}
          scheduledAt={combineScheduledAt(dateVal, timeVal)}
          language={language}
          mode="modal"
          onClose={() => {
            setIsLiveRoomOpen(false);
            setActiveRoomId('');
          }}
        />
      )}

      {/* Full-Screen In-App Custom Meeting Host Overlay (when Admin explicitly selects Custom URL) */}
      {isCustomFrameOpen &&
        liveRoomUrl &&
        createPortal(
          <div
            {...getRtlLayoutAttrs(language)}
            role="dialog"
            aria-modal="true"
            aria-label={tr.modalTitle}
            className="fixed inset-0 z-[100100] bg-[#004AAD] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#004AAD] text-white border-b-2 border-white flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-black truncate">
                  {tr.modalTitle} • <bdi>{shortId}</bdi> • <bdi>{displayName}</bdi>
                </h3>
                <p className="text-[11px] font-mono opacity-90 truncate">
                  <bdi>{roomId}</bdi>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={liveRoomUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-white text-[#004AAD] text-xs font-black inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{tr.openExternalBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsCustomFrameOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-white text-[#004AAD] text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  <span>{tr.endInterviewBtn}</span>
                </button>
              </div>
            </div>
            <iframe
              src={liveRoomUrl}
              title={`${tr.modalTitle} — ${shortId}`}
              allow="camera; microphone; display-capture; fullscreen; clipboard-write"
              className="flex-1 w-full border-0 bg-white block"
            />
          </div>,
          document.body
        )}
    </div>
  );

  return typeof document !== 'undefined' && document.body
    ? createPortal(modalNode, document.body)
    : modalNode;
};

export default AdminTutorInterviewModal;
