import React from 'react';
const { useState, useEffect, useMemo } = React;
import {
  TutorProfile,
  CurrentUser,
  SupportedLanguage,
  TutorInterviewStatus,
  TutorRegistration21,
} from '../types';
import { AdorLogo } from './AdorLogo';
import {
  ShieldAlert,
  Send,
  ExternalLink,
  Clock,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Phone,
  Mail,
  Video,
  Lock,
  Calendar,
  AlertCircle,
  BookOpen,
  Award,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from 'lucide-react';
import { getCachedVaultRecord, normalizeServerUploadUrl, resolveVaultDataUrlAsync } from '../utils/documentVaultDb';
import { syncManager } from '../utils/syncManager';
import { safeStorage } from '../utils/safeStorage';
import { pickProfilePhotoFromRecord } from '../utils/profilePhoto';
import { getInterviewTranslations } from '../data/interviewTranslations';
import {
  buildDeterministicInterviewRoomId,
  formatInterviewScheduledAt,
  resolveTutorInterviewFields,
  sanitizeInterviewRoomId,
} from '../utils/tutorInterview';
import { getDisplayTutorId } from '../utils/idGenerator';
import { getRtlLayoutAttrs } from '../data/dashboardLocalization';
import { getPendingApprovalTranslations } from '../data/pendingApprovalTranslations';
import { InterviewStatusBadge, TutorInterviewRoomPanel } from './TutorInterviewRoomModal';
import { TutorMembershipFeeCard } from './TutorMembershipFeeCard';
import { 
  normalizeTutorTrackKey, 
  getStoredAssessmentResult, 
  saveAssessmentResultToStorage, 
  TutorAssessmentResult, 
  TutorAssessmentQuestion 
} from '../utils/tutorAssessment';
function getLocaleBadgeInfo(locale: string = 'en'): { code: string; label: string; dir: 'ltr' | 'rtl' } {
  const clean = (locale || 'en').toLowerCase().trim();
  if (clean.startsWith('om')) return { code: 'ET', label: 'ET · Afaan Oromoo', dir: 'ltr' };
  if (clean.startsWith('ti')) return { code: 'ET', label: 'ET · ትግርኛ', dir: 'ltr' };
  if (clean.startsWith('so')) return { code: 'SO', label: 'SO · Soomaali', dir: 'ltr' };
  if (clean.startsWith('ar')) return { code: 'SA', label: 'SA · العربية', dir: 'rtl' };
  if (clean.startsWith('fr')) return { code: 'FR', label: 'FR · Français', dir: 'ltr' };
  if (clean.startsWith('es')) return { code: 'ES', label: 'ES · Español', dir: 'ltr' };
  if (clean.startsWith('de')) return { code: 'DE', label: 'DE · Deutsch', dir: 'ltr' };
  if (clean.startsWith('zh')) return { code: 'CN', label: 'CN · 中文', dir: 'ltr' };
  if (clean.startsWith('sw')) return { code: 'TZ', label: 'TZ · Kiswahili', dir: 'ltr' };
  if (clean.startsWith('am')) return { code: 'ET', label: 'ET · አማርኛ', dir: 'ltr' };
  return { code: 'EN', label: 'EN · English', dir: 'ltr' };
}

interface TutorPendingApprovalScreenProps {
  tutor?: TutorProfile;
  currentUser: CurrentUser;
  tutorRegistrations?: TutorRegistration21[];
  onSignOut: () => void;
  onCheckStatus?: () => void;
  onUpdateTutorInterview?: (payload: {
    tutorId: string;
    email?: string;
    interviewRoomId?: string;
    interviewCustomUrl?: string;
    interviewStatus?: TutorInterviewStatus;
    interviewScheduledAt?: string;
    interviewNotes?: string;
    roleHint?: 'admin' | 'tutor';
  }) => Promise<boolean> | boolean | void;
  onSubmitMembershipFee?: (
    tutorId: string,
    method: string,
    reference: string,
    receiptUrl: string
  ) => Promise<boolean | void> | void;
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
  language?: SupportedLanguage;
}

export const TutorPendingApprovalScreen: React.FC<TutorPendingApprovalScreenProps> = ({
  tutor,
  currentUser,
  tutorRegistrations = [],
  onSignOut,
  onCheckStatus,
  onUpdateTutorInterview,
  onSubmitMembershipFee,
  onViewReceipt,
  showToast,
  language = 'en',
}) => {
  const [isChecking, setIsChecking] = useState(false);
  const [cacheBustTs] = useState(() => Date.now());
  const [asyncVaultAvatar, setAsyncVaultAvatar] = useState<string>('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [isRoomOpen, setIsRoomOpen] = useState(false);
  const [activeRoomId, setActiveRoomId] = useState('');
  const [isPreparingRoom, setIsPreparingRoom] = useState(false);
  const [localRoomId, setLocalRoomId] = useState('');

  const tutorEmailKey = (tutor?.email || currentUser.email || '').trim().toLowerCase();
  const tutorIdKey = tutor?.id || currentUser.id || '';

  const matchingReg = useMemo(() => {
    return (
      tutorRegistrations.find((r) => {
        const regEmail = String(r.email || '').trim().toLowerCase();
        if (tutorEmailKey && regEmail) return regEmail === tutorEmailKey;
        return Boolean(tutorIdKey && r.id === tutorIdKey);
      }) || null
    );
  }, [tutorRegistrations, tutorEmailKey, tutorIdKey]);

  const trackInfo = useMemo(() => {
    const regAny = matchingReg as any;
    return normalizeTutorTrackKey(
      regAny?.internationalCurriculum || regAny?.tutorProgramSubscription?.join(' ') || tutor?.specialties?.join(' '),
      regAny?.nationalCurriculumGrade || regAny?.internationalGrades || regAny?.studentGradeLevel?.join(' ') || tutor?.education
    );
  }, [matchingReg, tutor]);

  const [assessmentResult, setAssessmentResult] = useState<TutorAssessmentResult | null>(() =>
    getStoredAssessmentResult(tutorIdKey, tutorEmailKey)
  );
  const [isTakingAssessment, setIsTakingAssessment] = useState(false);
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, number>>({});
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [showAssessmentReviewModal, setShowAssessmentReviewModal] = useState(false);
  const [assessmentQuestions, setAssessmentQuestions] = useState<TutorAssessmentQuestion[]>([]);

  useEffect(() => {
    import('../data/tutorAssessmentBanks').then((m) => {
      setAssessmentQuestions(m.getAssessmentQuestionsForTrack(trackInfo.trackKey, matchingReg || tutor, language, tutorIdKey));
    }).catch(() => {});
  }, [trackInfo.trackKey, matchingReg, tutor, language, tutorIdKey]);

  const handleAssessmentSubmit = () => {
    let score = 0;
    assessmentQuestions.forEach((q) => {
      if (assessmentAnswers[q.id] === q.correctIndex) {
        score += 1;
      }
    });
    const badgeInfo = getLocaleBadgeInfo(language);
    const result: TutorAssessmentResult = {
      tutorId: tutorIdKey || 'AT001',
      tutorEmail: tutorEmailKey,
      curriculum: trackInfo.curriculumName,
      gradeOrYear: trackInfo.gradeLabel,
      trackKey: trackInfo.trackKey,
      score,
      maxScore: 15,
      answers: assessmentAnswers,
      completedAt: new Date().toLocaleString(),
      status: 'completed',
      departmentName: trackInfo.departmentName,
      lowestGradeLabel: trackInfo.lowestGradeLabel,
      languageLabel: trackInfo.languageLabel,
      locale: language,
      regionCode: badgeInfo.label,
      fallbackUsed: language !== 'en' && language !== 'am',
    };
    saveAssessmentResultToStorage(result);
    setAssessmentResult(result);
    setIsTakingAssessment(false);

    try {
      const assessmentPayload = {
        assessment: result,
        assessmentScore: score,
        assessmentTotal: 15,
        assessmentLocale: language,
        assessmentCompletedAt: result.completedAt,
        assessmentAnswers: assessmentAnswers,
      };
      const cleanEmail = (tutorEmailKey || '').trim().toLowerCase();
      const targetId = tutorIdKey;

      const rawTutors = safeStorage.getItem('ador_tutors');
      if (rawTutors) {
        const parsed = JSON.parse(rawTutors);
        if (Array.isArray(parsed)) {
          const updated = parsed.map((t: any) => {
            const tEm = String(t.email || '').trim().toLowerCase();
            const match = (cleanEmail && tEm === cleanEmail) || (targetId && t.id === targetId);
            if (match) {
              return { ...t, ...assessmentPayload };
            }
            return t;
          });
          safeStorage.setItem('ador_tutors', JSON.stringify(updated));
          syncManager.broadcast('ador_tutors', updated, false);
        }
      }

      const rawRegs = safeStorage.getItem('ador_tutor_registrations');
      if (rawRegs) {
        const parsed = JSON.parse(rawRegs);
        if (Array.isArray(parsed)) {
          const updated = parsed.map((r: any) => {
            const rEm = String(r.email || '').trim().toLowerCase();
            const match = (cleanEmail && rEm === cleanEmail) || (targetId && r.id === targetId);
            if (match) {
              return { ...r, ...assessmentPayload };
            }
            return r;
          });
          safeStorage.setItem('ador_tutor_registrations', JSON.stringify(updated));
          syncManager.broadcast('ador_tutor_registrations', updated, false);
        }
      }

      syncManager.commitStateMutationToServer({
        tutors: [{ id: targetId, email: tutorEmailKey, ...assessmentPayload }],
        tutorRegistrations: [{ id: targetId, email: tutorEmailKey, ...assessmentPayload }],
      }).catch(() => {});
    } catch {}

    if (showToast) {
      showToast('success', `Assessment submitted! Score: ${score} / 15`, 'Tutor Assessment Complete');
    }
  };

  const tutorImmutableKey = String((tutor as any)?.uid || (matchingReg as any)?.uid || tutorEmailKey || tutorIdKey).trim();

  // Strict per-tutor room isolation when account changes (never on displayId shift)
  useEffect(() => {
    setIsRoomOpen(false);
    setActiveRoomId('');
    setLocalRoomId('');
  }, [tutorImmutableKey]);

  useEffect(() => {
    syncManager.pullUnifiedStateFromServer(true).catch(() => {});
  }, []);

  useEffect(() => {
    setAvatarLoadError(false);
    let cancelled = false;
    resolveVaultDataUrlAsync(undefined, tutorIdKey, 'profilePhotoUrl', tutorEmailKey)
      .then((rec) => {
        if (!cancelled && rec?.dataUrl) {
          setAsyncVaultAvatar(rec.dataUrl);
          return;
        }
        return resolveVaultDataUrlAsync(undefined, tutorIdKey, 'profilePictureUrl', tutorEmailKey).then((rec2) => {
          if (!cancelled && rec2?.dataUrl) {
            setAsyncVaultAvatar(rec2.dataUrl);
          }
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tutorIdKey, tutorEmailKey, (tutor as any)?.profilePhotoUrl, (tutor as any)?.profilePictureUrl, tutor?.avatarUrl]);



  const interviewState = useMemo(
    () => resolveTutorInterviewFields(tutor, matchingReg, currentUser),
    [tutor, matchingReg, currentUser]
  );

  const persistedRoomId = sanitizeInterviewRoomId(interviewState.interviewRoomId);
  const effectiveRoomId = useMemo(
    () =>
      persistedRoomId ||
      sanitizeInterviewRoomId(localRoomId) ||
      buildDeterministicInterviewRoomId((tutor as any)?.uid || (matchingReg as any)?.uid || (tutor as any)?.id || tutorIdKey),
    [persistedRoomId, localRoomId, tutor, matchingReg, tutorIdKey]
  );

  useEffect(() => {
    if (persistedRoomId) {
      if (persistedRoomId !== localRoomId) {
        setLocalRoomId(persistedRoomId);
      }
      if (!isRoomOpen && !activeRoomId) {
        setActiveRoomId(persistedRoomId);
      }
    }
  }, [persistedRoomId, localRoomId, isRoomOpen, activeRoomId]);

  const interviewStatus = interviewState.interviewStatus;
  const isInterviewPassed = interviewStatus === 'passed';
  const formattedSchedule = formatInterviewScheduledAt(interviewState.interviewScheduledAt, language);
  const interviewTr = useMemo(() => getInterviewTranslations(language), [language]);

  const handleRefresh = () => {
    setIsChecking(true);
    syncManager.pullUnifiedStateFromServer(true).catch(() => {});
    if (onCheckStatus) {
      onCheckStatus();
    }
    setIsChecking(false);
  };

  const handleJoinInterviewClick = async () => {
    const targetRoom =
      persistedRoomId ||
      sanitizeInterviewRoomId(localRoomId) ||
      buildDeterministicInterviewRoomId((tutor as any)?.uid || (matchingReg as any)?.uid || tutorIdKey);
    if (!persistedRoomId) {
      setLocalRoomId(targetRoom);
      if (onUpdateTutorInterview) {
        setIsPreparingRoom(true);
        try {
          await onUpdateTutorInterview({
            tutorId: tutorIdKey,
            email: tutorEmailKey,
            interviewRoomId: targetRoom,
            roleHint: 'tutor',
          });
        } finally {
          setIsPreparingRoom(false);
        }
      }
    }
    setActiveRoomId(targetRoom);
    setIsRoomOpen(true);
  };

  const tutorName = tutor?.name || currentUser.name || 'Ador Tutor Applicant';
  const tutorEmail = tutor?.email || currentUser.email || '';
  const tutorPhone = tutor?.phone || currentUser.phone || '';
  const tutorEducation = tutor?.education || 'Qualifications Under Evaluation';
  const displayTutorCode = getDisplayTutorId({
    id: tutorIdKey || 'AT001',
    displayId: tutor?.displayId || (currentUser as any)?.displayId,
    code: tutor?.code || (currentUser as any)?.code,
  });

  const isDeclined = tutor?.membershipStatus === 'declined' || currentUser.status === 'declined';
  const isReceiptSubmitted =
    !isDeclined &&
    (tutor?.membership500Status === 'RECEIPT_SUBMITTED' ||
      tutor?.membershipStatus === 'pending_verification' ||
      currentUser.membership500Status === 'RECEIPT_SUBMITTED');
  const isFeeVerified =
    !isDeclined &&
    (tutor?.membership500Status === 'VERIFIED' ||
      tutor?.membershipStatus === 'verified' ||
      currentUser.membership500Status === 'VERIFIED');

  const effectiveTutorForFeeCard: TutorProfile = useMemo(() => {
    return (
      tutor || {
        id: tutorIdKey || 'AT001',
        name: tutorName,
        phone: tutorPhone,
        email: tutorEmail,
        avatarUrl: currentUser.avatarUrl || '',
        education: tutorEducation,
        specialties: matchingReg?.tutorTeachingPreferences || ['General Tutoring'],
        rating: 5.0,
        studentsCount: 0,
        totalHours: 0,
        hourlyRate: 350,
        status: 'active',
        bio: 'Ador Tutorial Center tutor applicant.',
        profileStatus: 'PENDING_VERIFICATION',
        membership500Status: isFeeVerified ? 'VERIFIED' : isReceiptSubmitted ? 'RECEIPT_SUBMITTED' : 'UNPAID',
        membershipStatus: isFeeVerified ? 'verified' : isReceiptSubmitted ? 'pending_verification' : 'unpaid',
      }
    );
  }, [tutor, tutorIdKey, tutorName, tutorPhone, tutorEmail, currentUser.avatarUrl, tutorEducation, matchingReg, isFeeVerified, isReceiptSubmitted]);

  const i18n = getPendingApprovalTranslations(language);

  return (
    <div {...getRtlLayoutAttrs(language)} lang={language} className="min-h-[85vh] bg-white py-6 pb-24 sm:py-10 sm:pb-14 px-2 sm:px-6 flex items-center justify-center text-[#004AAD] box-border">
      <div className="w-full max-w-3xl min-w-0 box-border bg-white rounded-2xl sm:rounded-3xl shadow-2xl border-2 border-[#004AAD] overflow-hidden text-[#004AAD]">

        {/* Top Header Banner — Strictly #004AAD & Solid White */}
        <div className="p-6 sm:p-8 text-center relative text-white bg-[#004AAD] border-b-2 border-white">
          <div className="flex justify-center mb-4">
            <AdorLogo variant="badge" />
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider border-2 border-[#004AAD] mb-3 bg-white text-[#004AAD] shadow-xs">
            {isDeclined ? (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-[#004AAD]" />
                <span>{i18n.badgeDeclined}</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 animate-pulse text-[#004AAD]" />
                <span>{i18n.badgePending}</span>
              </>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mb-2">
            {isDeclined ? i18n.titleDeclined : i18n.titlePending}
          </h1>
          <p className="text-xs sm:text-sm text-white font-medium max-w-lg mx-auto leading-relaxed">
            {isDeclined ? i18n.subtitleDeclined : i18n.subtitlePending}
          </p>
        </div>

        {/* Core Body Content — Pure Solid White with Crisp #004AAD Borders & Text */}
        <div className="p-3 sm:p-8 space-y-5 sm:space-y-6 bg-white text-[#004AAD] min-w-0 box-border">

          {/* 1. ONLINE TUTOR INTERVIEW CARD (Before Full Dashboard & Before 500 ETB Fee) */}
          {!isDeclined && (
            <div className="w-full max-w-full min-w-0 box-border rounded-2xl sm:rounded-3xl border-2 border-[#004AAD] bg-white overflow-hidden shadow-lg">
              <div className="bg-[#004AAD] text-white px-3.5 py-3.5 sm:px-5 sm:py-4 border-b-2 border-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white text-[#004AAD] flex items-center justify-center shrink-0 shadow-xs">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base sm:text-lg font-black text-white">
                        {interviewTr.onlineInterviewTitle}
                      </h2>
                      <InterviewStatusBadge status={interviewStatus} language={language} />
                    </div>
                    <p className="text-xs text-white/90 font-medium mt-0.5 leading-relaxed">
                      {interviewTr.onlineInterviewSubtitle}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] font-mono text-xs font-black shrink-0 self-start sm:self-center">
                  <bdi>{displayTutorCode}</bdi>
                </span>
              </div>

              <div className="p-2.5 sm:p-5 space-y-3.5 sm:space-y-4 bg-white text-[#004AAD] min-w-0 box-border">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-white space-y-1">
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#004AAD]/80 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>{interviewTr.scheduledDateTimeLabel}</span>
                    </span>
                    <p className="text-sm font-black text-[#004AAD]">
                      {formattedSchedule || interviewTr.notScheduledYet}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-white flex flex-col justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#004AAD]/80 flex items-center justify-between gap-2">
                      <span>{interviewTr.statusLabel}</span>
                      {effectiveRoomId && (
                        <span className="font-mono text-[10px] font-bold truncate max-w-[170px]">
                          {effectiveRoomId}
                        </span>
                      )}
                    </span>
                    <div>
                      <InterviewStatusBadge status={interviewStatus} language={language} />
                    </div>
                  </div>
                </div>

                {interviewStatus === 'needs_follow_up' && (
                  <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-white text-xs font-bold text-[#004AAD] flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{interviewTr.interviewFollowUpNotice}</span>
                  </div>
                )}

                {interviewStatus === 'failed' && (
                  <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-[#004AAD] text-xs font-bold text-white flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{interviewTr.interviewFailedNotice}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-xs font-semibold text-[#004AAD]/90 leading-relaxed flex-1">
                    {interviewTr.waitingRoomHint}
                  </p>
                  {!isRoomOpen && (
                    <button
                      type="button"
                      onClick={handleJoinInterviewClick}
                      disabled={isPreparingRoom}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs sm:text-sm font-black shadow-md transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                    >
                      <Video className="w-4 h-4 shrink-0" />
                      <span>{interviewTr.joinInterviewBtn}</span>
                    </button>
                  )}
                </div>

                {isRoomOpen && (activeRoomId || effectiveRoomId) && (
                  <div className="pt-2">
                    <TutorInterviewRoomPanel
                      mode="inline"
                      viewerRole="tutor"
                      tutorId={(tutor as any)?.uid || tutorIdKey || displayTutorCode}
                      displayId={displayTutorCode}
                      tutorName={tutorName}
                      tutorEmail={tutorEmailKey}
                      viewerName={tutorName}
                      roomId={activeRoomId || effectiveRoomId}
                      customUrl={interviewState.interviewCustomUrl}
                      interviewStatus={interviewStatus}
                      scheduledAt={interviewState.interviewScheduledAt}
                      language={language}
                      onClose={() => {
                        setIsRoomOpen(false);
                        setActiveRoomId('');
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 1.5. CURRICULUM & GRADE TUTOR ASSESSMENT CARD (15 Points) */}
          {!isDeclined && (
            <div className="w-full max-w-full min-w-0 box-border rounded-2xl sm:rounded-3xl border-2 border-[#004AAD] bg-white overflow-hidden shadow-lg">
              <div className="bg-[#004AAD] text-white px-3.5 py-3.5 sm:px-5 sm:py-4 border-b-2 border-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white text-[#004AAD] flex items-center justify-center shrink-0 shadow-xs">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-white">
                      {i18n.assessmentHeaderTitle}
                    </h2>
                    <p className="text-xs text-white/90 font-medium mt-0.5 leading-relaxed">
                      Dept: {trackInfo.departmentName} &bull; Lowest Grade: {trackInfo.lowestGradeLabel} &bull; Lang: {trackInfo.languageLabel} (15 Questions, 1 Point Each)
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] font-mono text-xs font-black shrink-0 self-start sm:self-center flex items-center gap-1.5">
                  {assessmentResult ? <bdi>{assessmentResult.score} / 15</bdi> : i18n.assessmentPendingPts}
                  {assessmentResult?.regionCode && (
                    <span className="px-1.5 py-0.5 rounded bg-[#004AAD]/10 text-[10px] font-bold text-[#004AAD]">{assessmentResult.regionCode}</span>
                  )}
                </span>
              </div>

              <div className="p-4 sm:p-5 space-y-4 bg-white text-[#004AAD] min-w-0 box-border">
                {assessmentResult ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl border-2 border-[#004AAD] bg-white space-y-2 text-center">
                      <span className="inline-block px-3 py-1 rounded-full bg-[#004AAD] text-white text-xs font-black uppercase tracking-wider">
                        {assessmentResult.score >= 11 ? '✓ Assessment Passed (≥ 70%)' : 'Assessment Completed'}
                      </span>
                      <p className="text-2xl font-black text-[#004AAD]">
                        <bdi>{assessmentResult.score}</bdi> <span className="text-sm font-bold text-[#004AAD]/80"><bdi>/ 15</bdi></span>
                      </p>
                      <p className="text-xs text-[#004AAD]/90 font-medium">
                        Passing threshold: 11/15 (70%) &bull; Completed at: {assessmentResult.completedAt} &bull; Dept: {assessmentResult.departmentName || trackInfo.departmentName} &bull; Grade: {assessmentResult.lowestGradeLabel || trackInfo.lowestGradeLabel} &bull; Lang: {assessmentResult.regionCode || assessmentResult.languageLabel || trackInfo.languageLabel}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setShowAssessmentReviewModal(true)}
                        className="px-4 py-2.5 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs font-black transition-colors cursor-pointer flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Review Questions & Answers</span>
                      </button>
                      <p className="text-[11px] font-semibold text-[#004AAD]/80">
                        Assessment result is permanently locked and visible to Ador Administration.
                      </p>
                    </div>
                  </div>
                ) : isTakingAssessment ? (
                  <div className="space-y-4">
                    {(() => {
                      const q = assessmentQuestions[currentQIndex];
                      if (!q) return null;
                      return (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-xs font-black text-[#004AAD]">
                            <span>Question {currentQIndex + 1} of 15</span>
                            <span className="px-2.5 py-0.5 rounded-md bg-[#004AAD] text-white">
                              1 Point
                            </span>
                          </div>

                          <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="p-4 rounded-2xl border-2 border-[#004AAD] bg-white space-y-3">
                            <p className="text-sm font-bold text-[#004AAD] leading-relaxed text-start">
                              <bdi style={{ unicodeBidi: 'isolate' }}>{q.question}</bdi>
                            </p>
                            <div className="space-y-2 pt-1">
                              {q.options.map((opt, oIdx) => {
                                const isSelected = assessmentAnswers[q.id] === oIdx;
                                return (
                                  <label
                                    key={oIdx}
                                    dir={language === 'ar' ? 'rtl' : 'ltr'}
                                    className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all text-start ${
                                      isSelected
                                        ? 'border-[#004AAD] bg-[#004AAD] text-white font-bold'
                                        : 'border-[#004AAD]/40 bg-white text-[#004AAD] hover:border-[#004AAD]'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`question_${q.id}`}
                                      checked={isSelected}
                                      onChange={() =>
                                        setAssessmentAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                                      }
                                      className="mt-0.5 accent-[#004AAD] shrink-0"
                                    />
                                    <span className="text-xs sm:text-sm leading-snug"><bdi style={{ unicodeBidi: 'isolate' }}>{opt}</bdi></span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2">
                            <button
                              type="button"
                              onClick={() => setCurrentQIndex((prev) => Math.max(0, prev - 1))}
                              disabled={currentQIndex === 0}
                              className="px-4 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] hover:bg-[#004AAD] hover:text-white text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                            >
                              <ChevronLeft className="w-4 h-4" />
                              <span>Previous</span>
                            </button>

                            {currentQIndex < assessmentQuestions.length - 1 ? (
                              <button
                                type="button"
                                onClick={() => setCurrentQIndex((prev) => Math.min(assessmentQuestions.length - 1, prev + 1))}
                                className="px-5 py-2 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs font-bold cursor-pointer flex items-center gap-1"
                              >
                                <span>Next</span>
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={handleAssessmentSubmit}
                                className="px-6 py-2.5 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs font-black shadow-md cursor-pointer flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Submit Assessment (15 Pts)</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="space-y-3 text-center sm:text-left">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="font-black text-[#004AAD] text-sm sm:text-base">
                          Curriculum & Subject Competency Test
                        </h3>
                        <p className="text-xs text-[#004AAD]/90 leading-relaxed max-w-xl">
                          Complete this 15-question assessment tailored to your registered curriculum ({trackInfo.curriculumName}) and grade level ({trackInfo.gradeLabel}). Each question is worth 1 point.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsTakingAssessment(true);
                          setCurrentQIndex(0);
                        }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs sm:text-sm font-black shadow-md transition-colors cursor-pointer shrink-0"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Start 15-Point Assessment</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Assessment Review Modal */}
          {showAssessmentReviewModal && assessmentResult && (
            <div className="fixed inset-0 z-50 bg-[#004AAD]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
              <div className="bg-white rounded-3xl border-2 border-[#004AAD] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-8 space-y-6 text-[#004AAD] shadow-2xl">
                <div className="flex items-center justify-between pb-3 border-b-2 border-[#004AAD]">
                  <div>
                    <h3 className="text-lg font-black text-[#004AAD]">Assessment Review & Breakdown</h3>
                    <p className="text-xs font-bold text-[#004AAD]/80">
                      Score: {assessmentResult.score} / 15 &bull; Track: {assessmentResult.curriculum}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAssessmentReviewModal(false)}
                    className="p-2 rounded-full bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  {assessmentQuestions.map((q, idx) => {
                    const tutorAns = assessmentResult.answers[q.id];
                    const isCorrect = tutorAns === q.correctIndex;
                    return (
                      <div key={q.id} className="p-4 rounded-2xl border-2 border-[#004AAD] bg-white space-y-2">
                        <div className="flex items-center justify-between text-xs font-black text-[#004AAD]">
                          <span>Q{idx + 1}. {q.question}</span>
                          <span className={`px-2 py-0.5 rounded font-bold ${isCorrect ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD] border border-[#004AAD]'}`}>
                            {isCorrect ? '+1 Point' : '0 Points'}
                          </span>
                        </div>
                        <div className="text-xs space-y-1 pt-1">
                          <p className="font-semibold">
                            Tutor Answer: <span className="font-bold">{tutorAns !== undefined ? q.options[tutorAns] : 'Not Answered'}</span>
                          </p>
                          {!isCorrect && (
                            <p className="font-semibold text-[#004AAD]">
                              Correct Answer: <span className="font-bold">{q.options[q.correctIndex]}</span>
                            </p>
                          )}
                          <p className="text-[11px] italic text-[#004AAD]/80 pt-1">
                            Explanation: {q.explanation}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-3 border-t-2 border-[#004AAD]">
                  <button
                    type="button"
                    onClick={() => setShowAssessmentReviewModal(false)}
                    className="px-5 py-2 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer"
                  >
                    Close Review
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. GATED 500 ETB MEMBERSHIP FEE STEP (Locked until interviewStatus === 'passed') */}
          {!isDeclined && (
            isInterviewPassed || isReceiptSubmitted || isFeeVerified ? (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-[#004AAD] text-white border-2 border-[#004AAD] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-white shrink-0 mt-0.5" />
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#004AAD] text-[10px] font-black uppercase tracking-wider mb-1">
                        {interviewTr.feeGatePassedBadge}
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">
                        {interviewTr.feeGatePassedMessage}
                      </p>
                    </div>
                  </div>
                </div>

                <TutorMembershipFeeCard
                  tutor={effectiveTutorForFeeCard}
                  tutorRegistrations={tutorRegistrations}
                  language={language}
                  onSubmitMembershipFee={onSubmitMembershipFee}
                  onViewReceipt={onViewReceipt}
                  showToast={showToast}
                  showHeaderNotice={false}
                />
              </div>
            ) : (
              <div className="p-5 sm:p-6 rounded-3xl border-2 border-[#004AAD] bg-white text-[#004AAD] shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-[#004AAD] text-white flex items-center justify-center shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#004AAD] text-[10px] font-black uppercase tracking-wider">
                        {interviewTr.feeGateLockedTitle}
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-[#004AAD] leading-relaxed pt-1">
                        {interviewTr.feeGateLockedMessage}
                      </p>
                    </div>
                  </div>
                  {!isRoomOpen && (
                    <button
                      type="button"
                      onClick={handleJoinInterviewClick}
                      disabled={isPreparingRoom}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004AAD] text-white border-2 border-[#004AAD] hover:bg-white hover:text-[#004AAD] text-xs font-black transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      <Video className="w-4 h-4 shrink-0" />
                      <span>{interviewTr.joinInterviewBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            )
          )}

          {/* Official Rule Notice Box — Pure White Card with #004AAD Border & Text */}
          <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs space-y-2 shadow-xs">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#004AAD]" />
              <div className="space-y-1">
                <strong className="text-sm font-black text-[#004AAD] block">
                  {i18n.ruleTitle}
                </strong>
                <p className="leading-relaxed font-medium text-[#004AAD]">
                  {i18n.ruleDesc}
                </p>
              </div>
            </div>
          </div>

          {/* HIGH-PRIORITY ACTION: Direct link to Telegram Admin Support */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#004AAD] text-white border-2 border-white shadow-lg text-center space-y-4">
            <div className="space-y-1">
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#004AAD] text-[10px] font-black uppercase tracking-wider inline-block">
                {i18n.expeditedBadge}
              </span>
              <h3 className="text-lg sm:text-xl font-black text-white pt-1">
                {i18n.confirmTelegramTitle}
              </h3>
              <p className="text-xs text-white font-medium max-w-md mx-auto leading-relaxed">
                {i18n.confirmTelegramDesc}
              </p>
            </div>

            <div className="pt-1">
              {(() => {
                const cleanTutorName = (tutorName || 'Tutor Applicant').trim();
                const greetingText = `Greeting Ador Tutorial Center Coordinator, I am ${cleanTutorName}. I would like to discuss the Terms and Conditions.`;
                const telegramHref = `https://t.me/adortutors?text=${encodeURIComponent(greetingText)}`;
                const handleOpenCoordinatorTelegram = () => {
                  if (typeof window !== 'undefined') {
                    (window as any).__adorExternalHandoffAt = Date.now();
                  }
                };
                return (
                  <>
                    <a
                      id="ador-confirm-telegram-btn"
                      href={telegramHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleOpenCoordinatorTelegram}
                      className="ador-white-cta-btn inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#004AAD] font-bold border border-[#004AAD] text-xs sm:text-sm shadow-md transition-all cursor-pointer no-underline"
                    >
                      <Send className="w-4 h-4 text-[#004AAD] shrink-0" />
                      <span className="text-[#004AAD] font-bold">{i18n.openTelegramBtn}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#004AAD] shrink-0" />
                    </a>
                    <p className="text-[11px] text-white font-mono mt-2">
                      Official Coordinator:{' '}
                      <a
                        href={telegramHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleOpenCoordinatorTelegram}
                        className="underline text-white hover:opacity-90 cursor-pointer"
                      >
                        https://t.me/adortutors
                      </a>
                    </p>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Applicant Profile Information Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white border-2 border-[#004AAD] text-[#004AAD] space-y-5 shadow-xs">
            <div className="flex flex-col items-center justify-center text-center gap-3">
              {(() => {
                const primaryPhoto = pickProfilePhotoFromRecord(tutor) || pickProfilePhotoFromRecord(currentUser);
                const vaultPhotoRec = !primaryPhoto
                  ? getCachedVaultRecord(tutorIdKey, 'profilePhotoUrl', tutorEmailKey) ||
                    getCachedVaultRecord(tutorIdKey, 'profilePictureUrl', tutorEmailKey) ||
                    getCachedVaultRecord(tutorIdKey, 'avatarUrl', tutorEmailKey)
                  : null;
                const rawCandidates = [
                  primaryPhoto,
                  vaultPhotoRec?.dataUrl,
                  asyncVaultAvatar,
                  tutorIdKey ? localStorage.getItem(`ador_tutor_avatar_${tutorIdKey}`) : null,
                  tutorEmailKey ? localStorage.getItem(`ador_tutor_avatar_${tutorEmailKey}`) : null,
                ];
                const validAvatarRaw = !avatarLoadError
                  ? rawCandidates.find(
                      (c) =>
                        typeof c === 'string' &&
                        c.trim().length > 0 &&
                        !c.includes('unsplash.com') &&
                        !c.startsWith('vault://') &&
                        !c.startsWith('/uploads/') &&
                        !c.startsWith('data:image/svg+xml')
                    )
                  : undefined;
                if (validAvatarRaw) {
                  const normalizedUrl = normalizeServerUploadUrl(validAvatarRaw.trim());
                  const finalAvatarSrc =
                    normalizedUrl.startsWith('data:') || normalizedUrl.startsWith('blob:')
                      ? normalizedUrl
                      : `${normalizedUrl.split('?')[0]}?v=${(tutor as any)?.updatedAt || cacheBustTs}`;
                  return (
                    <img
                      key={finalAvatarSrc}
                      src={finalAvatarSrc}
                      alt={`Profile photo of ${tutorName}`}
                      onError={() => setAvatarLoadError(true)}
                      className="w-24 h-24 rounded-2xl border-2 border-[#004AAD] ring-2 ring-[#004AAD] object-contain bg-white shadow-lg shrink-0"
                    />
                  );
                }
                return (
                  <div className="w-20 h-20 rounded-full border-2 border-white ring-2 ring-[#004AAD] bg-[#004AAD] text-white flex items-center justify-center text-xl font-black shadow-lg shrink-0">
                    {tutorName
                      .trim()
                      .split(/\s+/)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase() || 'AT'}
                  </div>
                );
              })()}

              <span
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold border-2 border-[#004AAD] shadow-sm ${
                  isDeclined ? 'bg-white text-[#004AAD]' : 'bg-[#004AAD] text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{isDeclined ? i18n.statusDeclined : i18n.statusPending}</span>
              </span>

              <div className="w-full space-y-1.5 pt-1">
                <h4 className="text-base sm:text-lg font-black text-[#004AAD] leading-snug break-words">
                  {tutorName}
                </h4>
                <div className="flex flex-col items-center justify-center gap-1.5 text-xs text-[#004AAD] font-semibold leading-relaxed">
                  {tutorPhone && (
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#004AAD] shrink-0" />
                      <span>Phone: {tutorPhone}</span>
                    </span>
                  )}
                  {tutorEmail && (
                    <span className="inline-flex items-center justify-center gap-1.5 break-all">
                      <Mail className="w-3.5 h-3.5 text-[#004AAD] shrink-0" />
                      <span>{tutorEmail}</span>
                    </span>
                  )}
                  <span className="text-[11px] font-bold text-[#004AAD]">
                    Registration ID: <bdi>{displayTutorCode}</bdi>
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-t-2 border-[#004AAD] pt-4 text-center sm:text-left">
              <div>
                <span className="text-[#004AAD] font-bold block text-[11px] uppercase tracking-wider">{i18n.qualLabel}</span>
                <strong className="text-[#004AAD] font-black">{tutorEducation}</strong>
              </div>
              <div>
                <span className="text-[#004AAD] font-bold block text-[11px] uppercase tracking-wider">{i18n.assignedStatusLabel}</span>
                <strong className="text-[#004AAD] font-black">
                  {i18n.awaitingText}
                </strong>
              </div>
            </div>
          </div>

          {/* Action Footer Buttons — Pure White & #004AAD */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              onClick={handleRefresh}
              disabled={isChecking}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border-2 border-[#004AAD] bg-[#004AAD] hover:bg-white text-white hover:text-[#004AAD] text-xs font-extrabold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
              <span>{isChecking ? i18n.checkingStatus : i18n.checkStatusBtn}</span>
            </button>

            <button
              onClick={onSignOut}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white hover:bg-[#004AAD] text-[#004AAD] hover:text-white border-2 border-[#004AAD] text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{i18n.signOutBtn}</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};

