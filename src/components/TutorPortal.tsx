import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  TutorProfile, 
  TutoringJob, 
  JobApplication, 
  MonthlyReport, 
  TutorMonthlyPayout, 
  SupportedLanguage,
  TutorRegistration21,
  TutorInterviewStatus,
  OnlineTutoringAssignment,
  ParentMessageQuery,
} from '../types';
import { getInterviewTranslations } from '../data/interviewTranslations';
import {
  buildDeterministicInterviewRoomId,
  formatInterviewScheduledAt,
  resolveTutorInterviewFields,
  sanitizeInterviewRoomId,
} from '../utils/tutorInterview';
import { InterviewStatusBadge, TutorInterviewRoomPanel } from './TutorInterviewRoomModal';
import { TutorMembershipFeeCard } from './TutorMembershipFeeCard';
import { createReceiptPlaceholder } from '../data/initialData';
import { getPortalTranslations } from '../data/portalTranslations';
import { getDashboardCardTranslations } from '../data/dashboardCardTranslations';
import { PORTAL_EXTRA_TRANSLATIONS } from '../data/portalExtraTranslations';
import { 
  getLocalizedPersonName, 
  getLocalizedTutorEducation, 
  getLocalizedLocation, 
  getLocalizedSubject, 
  getLocalizedSchedule, 
  getLocalizedGrade, 
  getLocalizedRate,
  getLocalizedJobCardNotice,
  getLocalizedDate,
  getLocalizedMonth,
  getLocalizedScore,
  getLocalizedCurriculum,
  getLocalizedStatusPill,
  getLocalizedGenderPreference,
  getLocalizedDeliveryMode,
  getRtlLayoutAttrs,
} from '../data/dashboardLocalization';
import { getDeskLocalization } from '../data/deskLocalization';
import { getLocalizedOfficialPaymentAccounts } from '../data/curriculumTaxonomy';
import { getLocalizedJob, getJobCardTranslations, getPerCompanyScale } from '../data/localizedJobs';
import { getLocalizedAgreementCardTexts } from '../data/agreementCardLocalization';
import { downloadSignedContractFileLazy as downloadSignedContractFile } from '../utils/contractAssetHelpers';
import type { SignedAgreementPayload } from './TutorEmploymentAgreementModal';
const TutorEmploymentAgreementModal = React.lazy(() => import('./TutorEmploymentAgreementModal').then(m => ({ default: m.TutorEmploymentAgreementModal })));
import type { TutorProfileUpdatePayload } from './TutorProfileUpdateModal';
const TutorProfileUpdateModal = React.lazy(() => import('./TutorProfileUpdateModal').then(m => ({ default: m.TutorProfileUpdateModal })));
const AcademicQualificationDesk = React.lazy(() => import('./AcademicQualificationDesk').then(m => ({ default: m.AcademicQualificationDesk })));
import { WelcomeBanner } from './WelcomeBanner';
import { syncManager, clearSessionOnServer } from '../utils/syncManager';
import {
  safeStorage,
  wipeUserScopedSessionState,
  verifyActiveSnapshotOwner,
  normalizeOwnerUid,
  readOwnerScopedSnapshot,
  writeOwnerScopedSnapshot,
  getPersistedDeletedIds,
  isRecordDeletedByMap,
} from '../utils/safeStorage';
import { compressFileToDataUrl } from '../utils/imageCompressor';
import { getCachedVaultRecord, resolveVaultDataUrlAsync, saveFileRecordToVault, uploadBinaryFileToServer, createSessionPreviewUrl } from '../utils/documentVaultDb';
import {
  prepareAdorFeeTelegramWindow,
  closePreparedTelegramWindow,
  openAdorTutorsFeeTelegram,
  getTutorRegistrationFeeTelegramUrl,
  getTutorRegistrationFeeTelegramAppUrl,
  resolveSafeTutorDisplayName,
} from '../utils/telegramRedirect';
import { formatShortJobId, formatShortTutorId, getDisplayTutorId, normalizeSequentialId } from '../utils/idGenerator';
import {
  applyProfilePhotoToRecord,
  pickProfilePhotoFromRecord,
  processProfilePhotoUpload,
} from '../utils/profilePhoto';
import { 
  Briefcase, 
  FileEdit, 
  ClipboardList, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Upload, 
  Search, 
  DollarSign, 
  MapPin, 
  BookOpen, 
  Award, 
  Eye, 
  ArrowUpRight,
  ShieldCheck,
  Send,
  Calendar,
  AlertCircle,
  Camera,
  KeyRound,
  FileCheck2,
  Printer,
  Download,
  FileText,
  Copy,
  Users,
  GraduationCap,
  Video,
  Lock,
  ShieldAlert,
  MessageSquare,
} from 'lucide-react';
import {
  buildCanonicalDeskShareUrl,
  copyTextToClipboard,
  getDeskDisplayLabel,
  pushDeepLinkState,
  resolveSitePath,
  scrollToDashboardDesk,
  TUTOR_DESK_TO_SLUG,
  TutorDeskTab,
} from '../utils/seoAndRouting';
import {
  DeskContextPopup,
  DeskCopyLinkButton,
  DrawerDeskCopyButton,
  useDeskContextMenu,
} from './DeskContextMenu';
import type { AssignedStudentOption } from './DailyAttendanceSection';
import { MonthlyReportFormCard, type MonthlyReportStudentOption } from './MonthlyReportFormCard';
import { TutorInquiryDeskCard } from './TutorInquiryDeskCard';
import { getMonthlyReportTranslations } from '../data/monthlyReportTranslations';
import { getInquiryDeskTranslations } from '../data/inquiryDeskTranslations';
import {
  downloadMonthlyReportFromRecord,
} from '../utils/monthlyReportPdfGenerator';
const DailyAttendanceSection = React.lazy(() => import('./DailyAttendanceSection').then(m => ({ default: m.DailyAttendanceSection })));
const MonthlyReportPdfModal = React.lazy(() => import('./MonthlyReportPdfModal').then(m => ({ default: m.MonthlyReportPdfModal })));
const ChangePasswordModal = React.lazy(() => import('./ChangePasswordModal').then(m => ({ default: m.ChangePasswordModal })));
import { DashboardSkeleton } from './DashboardSkeleton';
import { UserAvatar } from './UserAvatar';

interface TutorPortalProps {
  tutor?: TutorProfile;
  tutors?: TutorProfile[];
  jobs: TutoringJob[];
  applications: JobApplication[];
  reports: MonthlyReport[];
  payouts?: TutorMonthlyPayout[];
  language?: SupportedLanguage;
  onUpdateMembership?: (data: { method: string; reference: string; receiptUrl: string }) => Promise<boolean | void> | void;
  onSubmitMembershipFee?: (tutorId: string, method: string, reference: string, receiptUrl: string) => Promise<boolean | void> | void;
  onApplyJob: (
    jobId: string,
    coverNote: string,
    fallbackJob?: TutoringJob
  ) =>
    | Promise<{ ok?: boolean; alreadyApplied?: boolean; toasted?: boolean; application?: JobApplication } | void>
    | { ok?: boolean; alreadyApplied?: boolean; toasted?: boolean; application?: JobApplication }
    | void;
  onSubmitServiceFee: (applicationId: string, choice: '60_percent_first_month' | '23_percent_monthly', method: string, reference: string, receiptUrl: string, payoutPhone?: string, abyssiniaAccount?: string) => Promise<void> | void;
  onSubmitReport: (report: Omit<MonthlyReport, 'id' | 'status' | 'parentDecision' | 'submittedDate'>) => void;
  onViewReceipt: (receiptUrl: string, details: any) => void;
  showToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  onUpdateCurrentUser?: (updates: { avatarUrl?: string; name?: string }) => void;
  t?: any;
  activeDesk?: TutorDeskTab;
  onDeskChange?: (desk: TutorDeskTab) => void;
  tutorRegistrations?: TutorRegistration21[];
  onUpdateTutorProfile?: (tutorId: string, payload: TutorProfileUpdatePayload) => Promise<void> | void;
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
  onSignOut?: () => void;
  onlineTutoringAssignments?: OnlineTutoringAssignment[];
  onOpenOnlineTutoringRoom?: (assignment: OnlineTutoringAssignment) => void;
}

const HERO_LABELS: Record<SupportedLanguage, {
  emailLabel: string;
  phoneLabel: string;
  subjectsLabel: string;
  gradesLabel: string;
  specialtiesLabel: string;
  deliveryLabel: string;
  availabilityLabel: string;
  ratingLabel: string;
  studentsLabel: string;
  hoursLabel: string;
}> = {
  en: { emailLabel: 'Email', phoneLabel: 'Phone', subjectsLabel: 'Qualified Subjects', gradesLabel: 'Grade Levels', specialtiesLabel: 'Specialties', deliveryLabel: 'Delivery Mode', availabilityLabel: 'Availability', ratingLabel: 'Rating', studentsLabel: 'Active Students', hoursLabel: 'Total Hours' },
  am: { emailLabel: 'ኢሜይል', phoneLabel: 'ስልክ ቁጥር', subjectsLabel: 'የተመረጡ ትምህርቶች', gradesLabel: 'የክፍል ደረጃዎች', specialtiesLabel: 'ልዩ ሙያዎች', deliveryLabel: 'የማስተማሪያ ዘዴ', availabilityLabel: 'የጊዜ ሰሌዳ', ratingLabel: 'ደረጃ', studentsLabel: 'ንቁ ተማሪዎች', hoursLabel: 'ጠቅላላ ሰዓታት' },
  om: { emailLabel: 'Imeelii', phoneLabel: 'Lakkoofsa Bilbilaa', subjectsLabel: 'Gosa Barnootaa', gradesLabel: 'Sadarkaa Daree', specialtiesLabel: 'Dandeettii Addaa', deliveryLabel: 'Haala Kennaa', availabilityLabel: 'Yeroo Argamuu', ratingLabel: 'Sadarkaa', studentsLabel: 'Barattoota Qindaa', hoursLabel: 'Saatii Walii Galaa' },
  ti: { emailLabel: 'ኢሜይል', phoneLabel: 'ቁፅሪ ስልኪ', subjectsLabel: 'ዝተመረፁ ትምህርትታት', gradesLabel: 'ደረጃ ክፍሊ', specialtiesLabel: 'ፍሉይ ክእለት', deliveryLabel: 'ናይ ምምሃር ዘዴ', availabilityLabel: 'ናይ ሰዓት መደብ', ratingLabel: 'ደረጃ', studentsLabel: 'ተማሃሮ', hoursLabel: 'ጠቅላላ ሰዓታት' },
  so: { emailLabel: 'Iimaylka', phoneLabel: 'Teleefanka', subjectsLabel: 'Maaddooyinka', gradesLabel: 'Heerarka Fasalka', specialtiesLabel: 'Takhasuska', deliveryLabel: 'Qaabka Waxbaridda', availabilityLabel: 'Waqtiga Diyaar ahaanshaha', ratingLabel: 'Qiimeynta', studentsLabel: 'Ardayda Furan', hoursLabel: 'Saacadaha Guud' },
  ar: { emailLabel: 'البريد الإلكتروني', phoneLabel: 'رقم الهاتف', subjectsLabel: 'المواد المؤهلة', gradesLabel: 'مستويات الصفوف', specialtiesLabel: 'التخصصات', deliveryLabel: 'طريقة التدريس', availabilityLabel: 'التوافر', ratingLabel: 'التقييم', studentsLabel: 'الطلاب النشطون', hoursLabel: 'إجمالي الساعات' },
  fr: { emailLabel: 'Courriel', phoneLabel: 'Téléphone', subjectsLabel: 'Matières qualifiées', gradesLabel: 'Niveaux scolaires', specialtiesLabel: 'Spécialités', deliveryLabel: "Mode d'enseignement", availabilityLabel: 'Disponibilité', ratingLabel: 'Évaluation', studentsLabel: 'Étudiants actifs', hoursLabel: 'Heures totales' },
  es: { emailLabel: 'Correo electrónico', phoneLabel: 'Teléfono', subjectsLabel: 'Materias calificadas', gradesLabel: 'Niveles de grado', specialtiesLabel: 'Especialidades', deliveryLabel: 'Modo de enseñanza', availabilityLabel: 'Disponibilidad', ratingLabel: 'Calificación', studentsLabel: 'Estudiantes activos', hoursLabel: 'Horas totales' },
  de: { emailLabel: 'E-Mail', phoneLabel: 'Telefon', subjectsLabel: 'Qualifizierte Fächer', gradesLabel: 'Klassenstufen', specialtiesLabel: 'Spezialgebiete', deliveryLabel: 'Unterrichtsart', availabilityLabel: 'Verfügbarkeit', ratingLabel: 'Bewertung', studentsLabel: 'Aktive Schüler', hoursLabel: 'Gesamtstunden' },
  zh: { emailLabel: '电子邮箱', phoneLabel: '电话号码', subjectsLabel: '合格科目', gradesLabel: '年级级别', specialtiesLabel: '专业特长', deliveryLabel: '授课方式', availabilityLabel: '可用时间', ratingLabel: '评分', studentsLabel: '活跃学生', hoursLabel: '总学时' },
  sw: { emailLabel: 'Barua pepe', phoneLabel: 'Nambari ya simu', subjectsLabel: 'Masomo yaliyohitimu', gradesLabel: 'Viwango vya Darasa', specialtiesLabel: 'Ujuzi maalum', deliveryLabel: 'Njia ya Kufundisha', availabilityLabel: 'Upatikanaji', ratingLabel: 'Ukadiriaji', studentsLabel: 'Wanafunzi hai', hoursLabel: 'Jumla ya Saa' }
};

export const TutorPortal: React.FC<TutorPortalProps> = ({
  tutor: propTutor,
  tutors,
  jobs,
  applications,
  reports,
  payouts = [],
  language = 'en',
  onUpdateMembership,
  onSubmitMembershipFee,
  onApplyJob,
  onSubmitServiceFee,
  onSubmitReport,
  onViewReceipt,
  showToast,
  onUpdateCurrentUser,
  activeDesk,
  onDeskChange,
  tutorRegistrations = [],
  onUpdateTutorProfile,
  onUpdateTutorInterview,
  onSignOut,
  onlineTutoringAssignments = [],
  onOpenOnlineTutoringRoom,
}) => {
  const isAm = language === 'am';

  const myActiveAssignments = useMemo(() => {
    if (!Array.isArray(onlineTutoringAssignments)) return [];
    const myId = String(propTutor?.id || '').trim().toLowerCase();
    const myNormId = (normalizeSequentialId(propTutor?.id, 'AT') || '').trim().toLowerCase();
    const myEmail = (propTutor?.email || '').trim().toLowerCase();

    return onlineTutoringAssignments.filter(a => {
      if (!a || String(a.status || '').trim().toLowerCase() !== 'active') return false;
      const aTid = String(a.tutorId || '').trim().toLowerCase();
      const aNormTid = (normalizeSequentialId(a.tutorId, 'AT') || '').trim().toLowerCase();
      const aEmail = String(a.tutorEmail || '').trim().toLowerCase();

      return (
        (aTid && aTid === myId) ||
        (aNormTid && aNormTid === myNormId) ||
        (myEmail && aEmail && aEmail === myEmail)
      );
    });
  }, [onlineTutoringAssignments, propTutor]);
  // Strictly bind to the authenticated tutor profile prop; never fall back to tutors[0]
  const tutor: TutorProfile = propTutor || {
    id: 'AT001',
    name: 'Authenticated Tutor',
    email: '',
    phone: '',
    avatarUrl: '',
    education: 'Accredited Educator',
    specialties: ['General Tutoring'],
    rating: 5.0,
    studentsCount: 0,
    totalHours: 0,
    hourlyRate: 350,
    status: 'active',
    bio: 'Dedicated educator providing high-quality tutorial instruction.',
    membershipStatus: 'unpaid',
    verifiedBadges: [],
  };

  const langKey = (language as SupportedLanguage) || 'en';
  const pt = useMemo(() => getPortalTranslations(langKey).tutor, [langKey]);
  const cardTr = useMemo(() => getDashboardCardTranslations(langKey), [langKey]);
  const extraTr = useMemo(() => PORTAL_EXTRA_TRANSLATIONS[langKey], [langKey]);
  const deskT = useMemo(() => getDeskLocalization(langKey), [langKey]);
  const inqTr = useMemo(() => getInquiryDeskTranslations(langKey), [langKey]);
  const officialPaymentAccounts = useMemo(() => getLocalizedOfficialPaymentAccounts(langKey), [langKey]);

  const [internalActiveTab, setInternalActiveTab] = useState<TutorDeskTab>(activeDesk || 'jobs');
  const activeTab = activeDesk ?? internalActiveTab;
  const [copiedDeskSlug, setCopiedDeskSlug] = useState<string | null>(null);
  const copiedDeskTimerRef = React.useRef<number | null>(null);

  const [tutorInquiries, setTutorInquiries] = useState<ParentMessageQuery[]>(() => {
    try {
      const deletedMap = getPersistedDeletedIds();
      const saved =
        safeStorage.getItem('ador_parent_inquiries') ||
        localStorage.getItem('ador_parent_inquiries');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.filter((q: any) => q && !isRecordDeletedByMap(q, deletedMap))
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const refreshInquiries = () => {
      try {
        const deletedMap = getPersistedDeletedIds();
        const saved =
          safeStorage.getItem('ador_parent_inquiries') ||
          localStorage.getItem('ador_parent_inquiries');
        const parsed = saved ? JSON.parse(saved) : [];
        if (Array.isArray(parsed)) {
          setTutorInquiries(parsed.filter((q: any) => q && !isRecordDeletedByMap(q, deletedMap)));
        }
      } catch {
        // ignore parse errors
      }
    };
    const unsub = syncManager.subscribe((event) => {
      const deletedMap = getPersistedDeletedIds();
      if (event.key === 'ador_parent_inquiries' && Array.isArray(event.value)) {
        setTutorInquiries(
          event.value.filter((q: any) => q && !isRecordDeletedByMap(q, deletedMap))
        );
      } else if (event.key === '*') {
        refreshInquiries();
      }
    });
    window.addEventListener('storage', refreshInquiries);
    window.addEventListener('ador_storage_updated', refreshInquiries);
    window.addEventListener('ador_inquiries_updated', refreshInquiries);
    return () => {
      unsub();
      window.removeEventListener('storage', refreshInquiries);
      window.removeEventListener('ador_storage_updated', refreshInquiries);
      window.removeEventListener('ador_inquiries_updated', refreshInquiries);
    };
  }, []);

  const repliedTutorInquiriesCount = useMemo(() => {
    const myUid = normalizeOwnerUid(tutor.id) || String(tutor.id || '').trim().toLowerCase();
    const myCode = (normalizeSequentialId(tutor.id, 'AT') || '').trim().toLowerCase();
    const myEmail = String(tutor.email || '').trim().toLowerCase();
    return tutorInquiries.reduce((acc, inq) => {
      if (!inq || inq.sourceRole !== 'tutor') return acc;
      const recUid = String(inq.tutorUid || inq.senderUid || '').trim().toLowerCase();
      const recTid = String(inq.tutorId || '').trim().toLowerCase();
      const recCode = (normalizeSequentialId(inq.tutorId, 'AT') || '').trim().toLowerCase();
      const recEmail = String(inq.tutorEmail || inq.email || '').trim().toLowerCase();
      const owned =
        (recUid && myUid && (recUid === myUid || (myCode && (recUid === myCode || recCode === myCode)))) ||
        (!recUid && recTid && (recTid === myUid || (myCode && recCode === myCode))) ||
        (!recUid && !recTid && myEmail && recEmail && recEmail === myEmail);
      if (!owned) return acc;
      const hasReply =
        Boolean(inq.adminReply) ||
        (Array.isArray(inq.responseHistory) && inq.responseHistory.length > 0);
      return acc + (hasReply ? 1 : 0);
    }, 0);
  }, [tutorInquiries, tutor.id, tutor.email]);

  const markDeskCopied = React.useCallback((slug: string) => {
    setCopiedDeskSlug(slug);
    if (copiedDeskTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(copiedDeskTimerRef.current);
    }
    if (typeof window !== 'undefined') {
      copiedDeskTimerRef.current = window.setTimeout(() => {
        setCopiedDeskSlug((prev) => (prev === slug ? null : prev));
        copiedDeskTimerRef.current = null;
      }, 2200);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (copiedDeskTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(copiedDeskTimerRef.current);
      }
    };
  }, []);

  const {
    deskContextMenu,
    menuCoords,
    menuRef,
    closeMenu,
    handleCopyDeskLinkFromMenu,
    handleJumpToDeskHeader,
    handleShareDeskLinkFromMenu,
    handleJumpToTopFromMenu,
    deskContextHandlers,
  } = useDeskContextMenu({
    role: 'tutor',
    showToast,
    onDeskCopied: markDeskCopied,
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const pendingDrawerNavRef = React.useRef<{ tab: TutorDeskTab; slug: string; scrollToPanel: boolean } | null>(null);

  const focusAndScrollDeskPanel = React.useCallback((slug: string) => {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !slug) return;
    scrollToDashboardDesk(slug, { highlight: true, behavior: 'smooth', maxWaitMs: 2500 });
    window.setTimeout(() => {
      const el = document.querySelector(`[data-desk-panel="${slug}"]`) as HTMLElement | null;
      if (el) {
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        try {
          el.focus({ preventScroll: true });
        } catch {
          // ignore focus restrictions
        }
      }
    }, 180);
  }, []);

  useEffect(() => {
    if (activeDesk && activeDesk !== internalActiveTab) {
      setInternalActiveTab(activeDesk);
    }
  }, [activeDesk]);

  const selectDesk = React.useCallback(
    (tab: TutorDeskTab, options?: { fromDrawer?: boolean; scrollToPanel?: boolean }) => {
      const slug = TUTOR_DESK_TO_SLUG[tab];
      const shouldScroll = Boolean(options?.fromDrawer || options?.scrollToPanel);

      if (options?.fromDrawer || isDrawerOpen) {
        pendingDrawerNavRef.current = { tab, slug, scrollToPanel: shouldScroll };
      }

      setInternalActiveTab(tab);
      onDeskChange?.(tab);
      pushDeepLinkState(
        {
          dashboard: 'tutor',
          desk: slug,
        },
        true
      );

      if (options?.fromDrawer || isDrawerOpen) {
        if (typeof window !== 'undefined') {
          window.requestAnimationFrame(() => {
            setIsDrawerOpen(false);
            if (tab === activeTab) {
              pendingDrawerNavRef.current = null;
              if (shouldScroll) {
                focusAndScrollDeskPanel(slug);
              }
            }
          });
        } else {
          setIsDrawerOpen(false);
        }
      } else if (shouldScroll) {
        focusAndScrollDeskPanel(slug);
      }
    },
    [onDeskChange, isDrawerOpen, activeTab, focusAndScrollDeskPanel]
  );

  useEffect(() => {
    const pending = pendingDrawerNavRef.current;
    if (!pending) return;
    if (activeTab === pending.tab) {
      pendingDrawerNavRef.current = null;
      setIsDrawerOpen(false);
      if (pending.scrollToPanel) {
        focusAndScrollDeskPanel(pending.slug);
      }
    }
  }, [activeTab, focusAndScrollDeskPanel]);

  const setActiveTab = React.useCallback(
    (tab: TutorDeskTab) => {
      selectDesk(tab);
    },
    [selectDesk]
  );

  const handleCopyTutorDeskLink = async (targetTab: TutorDeskTab = activeTab) => {
    const slug = TUTOR_DESK_TO_SLUG[targetTab];
    const url = buildCanonicalDeskShareUrl('tutor', targetTab);
    await copyTextToClipboard(url);
    pushDeepLinkState({
      dashboard: 'tutor',
      desk: slug,
    }, true);
    markDeskCopied(slug);
    showToast('success', 'Desk link copied', 'Desk Link Copied');
  };

  // Resignation Desk State (Requirement 4)
  const [resignPlacementName, setResignPlacementName] = useState('');
  const [resignReason, setResignReason] = useState('');
  const [syncTick, setSyncTick] = useState(0);
  const [myResignations, setMyResignations] = useState<any[]>(() => {
    if (!verifyActiveSnapshotOwner(propTutor?.id)) return [];
    try {
      const saved = safeStorage.getItem('ador_tutor_resignations') || localStorage.getItem('ador_tutor_resignations');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Pending 1-Click Job Application from Public Website Dual-Flow Modal (Requirement 2)
  const [pendingApplyJobId, setPendingApplyJobId] = useState<string>(() => {
    if (!verifyActiveSnapshotOwner(propTutor?.id)) return '';
    try {
      return localStorage.getItem('ador_pending_apply_job_id') || '';
    } catch {
      return '';
    }
  });

  // Reset component-local tutor caches on bfcache restore or identity mismatch
  useEffect(() => {
    const expectedUid = normalizeOwnerUid(propTutor?.id);
    const clearLocalTutorCaches = () => {
      setMyResignations([]);
      setPendingApplyJobId('');
      setSignedAgreements({});
      setSyncedSignedContracts([]);
    };
    if (!expectedUid || !verifyActiveSnapshotOwner(expectedUid)) {
      clearLocalTutorCaches();
    }
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted && (!expectedUid || !verifyActiveSnapshotOwner(expectedUid))) {
        clearLocalTutorCaches();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [propTutor?.id]);

  const normalizedTutorEmail = (tutor.email || '').trim().toLowerCase();

  // Profile Picture & Password Management — Bound directly to centralized tutor record across all photo aliases
  const lastLocalAvatarRef = React.useRef<{ url: string; ts: number }>({ url: '', ts: 0 });
  const resolveTutorAvatarSync = React.useCallback((): string => {
    return pickProfilePhotoFromRecord(tutor);
  }, [tutor]);

  const [tutorAvatar, setTutorAvatar] = useState<string>(() => resolveTutorAvatarSync());

  useEffect(() => {
    const refreshFromStorage = () => {
      setSyncTick((v) => v + 1);
      try {
        const pendingId = localStorage.getItem('ador_pending_apply_job_id') || '';
        setPendingApplyJobId(prev => (prev === pendingId ? prev : pendingId));
      } catch {}
      try {
        const saved = safeStorage.getItem('ador_tutor_resignations') || localStorage.getItem('ador_tutor_resignations');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setMyResignations(parsed);
        }
      } catch {}
    };
    const unsub = syncManager.subscribe((event) => {
      if (event.key === 'ador_tutor_resignations' && Array.isArray(event.value)) {
        setMyResignations(event.value);
        setSyncTick((v) => v + 1);
      } else if (
        event.key === 'ador_parent_tutoring_requests' ||
        event.key === 'ador_daily_attendance_logs' ||
        event.key === 'ador_applications' ||
        event.key === '*'
      ) {
        refreshFromStorage();
      }
    });
    window.addEventListener('storage', refreshFromStorage);
    window.addEventListener('ador_storage_updated', refreshFromStorage);
    window.addEventListener('ador_attendance_updated', refreshFromStorage);
    return () => {
      unsub();
      window.removeEventListener('storage', refreshFromStorage);
      window.removeEventListener('ador_storage_updated', refreshFromStorage);
      window.removeEventListener('ador_attendance_updated', refreshFromStorage);
    };
  }, []);

  const activeTutorIdRef = React.useRef<string>(tutor.id);
  useEffect(() => {
    const switchedAccount = activeTutorIdRef.current !== tutor.id;
    if (switchedAccount) {
      activeTutorIdRef.current = tutor.id;
      lastLocalAvatarRef.current = { url: '', ts: 0 };
      setTutorAvatar(resolveTutorAvatarSync());
      return;
    }
    const propUpdatedAt = Number((tutor as any)?.updatedAt || 0);
    if (lastLocalAvatarRef.current.url && lastLocalAvatarRef.current.ts > propUpdatedAt) {
      return;
    }
    const syncCandidate = resolveTutorAvatarSync();
    if (syncCandidate !== tutorAvatar) {
      setTutorAvatar(syncCandidate);
    }
  }, [
    tutor.id,
    tutor.avatarUrl,
    (tutor as any)?.profilePictureUrl,
    (tutor as any)?.profilePhotoUrl,
    (tutor as any)?.photoUrl,
    (tutor as any)?.updatedAt,
    tutorAvatar,
    resolveTutorAvatarSync,
  ]);

  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isProfileUpdateOpen, setIsProfileUpdateOpen] = useState(false);
  const [selectedReportForPdf, setSelectedReportForPdf] = useState<MonthlyReport | null>(null);

  const currentTutorRegistration = useMemo(() => {
    const emailNorm = String(tutor.email || '').trim().toLowerCase();
    return (
      tutorRegistrations.find((r) => {
        if (!r) return false;
        const rEmail = String(r.email || '').trim().toLowerCase();
        if (emailNorm) return rEmail === emailNorm;
        return r.id === tutor.id;
      }) || null
    );
  }, [tutorRegistrations, tutor.id, tutor.email]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const persistTutorPhotoState = React.useCallback(
    async (photoUrl: string, nowTs: number, commitServer: boolean) => {
      try {
        let updatedList: any[] | undefined;
        let updatedRegs: any[] | undefined;
        let mutatedTutor: any = null;
        let mutatedReg: any = null;
        const matchesTutor = (rec: any) => {
          if (!rec) return false;
          const recEm = String(rec.email || '').trim().toLowerCase();
          if (normalizedTutorEmail && recEm) return recEm === normalizedTutorEmail;
          return rec.id === tutor.id;
        };

        const rawTutors = safeStorage.getItem('ador_tutors');
        const list = rawTutors ? JSON.parse(rawTutors) : [];
        if (Array.isArray(list)) {
          let foundInList = false;
          updatedList = list.map((t: any) => {
            if (matchesTutor(t)) {
              foundInList = true;
              mutatedTutor = applyProfilePhotoToRecord(t, photoUrl, nowTs);
              return mutatedTutor;
            }
            return t;
          });
          if (!foundInList) {
            mutatedTutor = applyProfilePhotoToRecord(tutor as any, photoUrl, nowTs);
            updatedList.unshift(mutatedTutor);
          }
          safeStorage.setItem('ador_tutors', JSON.stringify(updatedList));
          syncManager.broadcast('ador_tutors', updatedList, false);
        }

        const rawRegs = safeStorage.getItem('ador_tutor_registrations');
        if (rawRegs) {
          const regList = JSON.parse(rawRegs);
          if (Array.isArray(regList)) {
            updatedRegs = regList.map((r: any) => {
              if (matchesTutor(r)) {
                mutatedReg = applyProfilePhotoToRecord(r, photoUrl, nowTs);
                return mutatedReg;
              }
              return r;
            });
            safeStorage.setItem('ador_tutor_registrations', JSON.stringify(updatedRegs));
            syncManager.broadcast('ador_tutor_registrations', updatedRegs, false);
          }
        }

        const rawPending = safeStorage.getItem('ador_pending_registrations_v1');
        if (rawPending) {
          const pendingList = JSON.parse(rawPending);
          if (Array.isArray(pendingList)) {
            const nextPending = pendingList.map((p: any) =>
              matchesTutor(p) ? applyProfilePhotoToRecord(p, photoUrl, nowTs) : p
            );
            safeStorage.setItem('ador_pending_registrations_v1', JSON.stringify(nextPending));
          }
        }

        if (commitServer && (mutatedTutor || mutatedReg)) {
          await syncManager
            .commitStateMutationToServer({
              ...(mutatedTutor ? { tutors: [mutatedTutor] } : {}),
              ...(mutatedReg ? { tutorRegistrations: [mutatedReg] } : {}),
            })
            .catch(() => {});
        }
      } catch {}

      if (onUpdateCurrentUser) {
        onUpdateCurrentUser({ avatarUrl: photoUrl });
      }
    },
    [tutor, normalizedTutorEmail, onUpdateCurrentUser]
  );

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const uploaded = await processProfilePhotoUpload(file, {
      role: 'tutor',
      entityId: tutor.id,
      email: normalizedTutorEmail,
      previousUrl: tutorAvatar,
      maxDim: 400,
      quality: 0.75,
      onPreviewReady: (previewUrl, ts) => {
        lastLocalAvatarRef.current = { url: previewUrl, ts };
        setTutorAvatar(previewUrl);
        void persistTutorPhotoState(previewUrl, ts, false);
      },
    });
    if (!uploaded) return;

    lastLocalAvatarRef.current = { url: uploaded.finalUrl, ts: uploaded.updatedAt };
    setTutorAvatar(uploaded.finalUrl);
    await persistTutorPhotoState(uploaded.finalUrl, uploaded.updatedAt, true);
    showToast('success', cardTr.photoUpdatedSuccess || (isAm ? 'የመምህር መለያ ፎቶ በተሳካ ሁኔታ ተዘምኗል!' : 'Tutor profile photo updated successfully!'));
  };

  // 500 ETB Membership form state (Requirement 7: CBE 1000164108035 only)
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

  const resolvedFeeTutorName = useMemo(() => {
    const regMatch = tutorRegistrations.find(
      (r) =>
        r.id === tutor.id ||
        (normalizedTutorEmail && (r.email || '').trim().toLowerCase() === normalizedTutorEmail)
    );
    return resolveSafeTutorDisplayName(regMatch?.fullName || tutor.name);
  }, [tutor.id, tutor.name, normalizedTutorEmail, tutorRegistrations]);

  // Service Fee Submission form states per application
  const [selectedChoices, setSelectedChoices] = useState<Record<string, '60_percent_first_month' | '23_percent_monthly'>>({});
  const [serviceFeeMethods, setServiceFeeMethods] = useState<Record<string, string>>({});
  const [serviceFeeRefs, setServiceFeeRefs] = useState<Record<string, string>>({});
  const [serviceFeeReceipts, setServiceFeeReceipts] = useState<Record<string, string>>({});
  const [serviceFeePhones, setServiceFeePhones] = useState<Record<string, string>>({});
  const [serviceFeeBoas, setServiceFeeBoas] = useState<Record<string, string>>({});

  // 6-Page Tutor Employment Agreement Sign-Off tracking per application
  const [signedAgreements, setSignedAgreements] = useState<Record<string, SignedAgreementPayload>>({});
  const [syncedSignedContracts, setSyncedSignedContracts] = useState<SignedAgreementPayload[]>(() => {
    if (!verifyActiveSnapshotOwner(propTutor?.id)) return [];
    try {
      const raw = safeStorage.getItem('ador_signed_contracts') || localStorage.getItem('ador_signed_contracts');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [activeAgreementModal, setActiveAgreementModal] = useState<{
    appId: string;
    jobTitle: string;
    chosenOption: '60_percent_first_month' | '23_percent_monthly';
    monthlySalary?: number;
    readOnly?: boolean;
  } | null>(null);

  useEffect(() => {
    const refreshSyncedContracts = () => {
      try {
        const raw = safeStorage.getItem('ador_signed_contracts') || localStorage.getItem('ador_signed_contracts');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSyncedSignedContracts(parsed);
        }
      } catch {}
    };
    const unsubscribe = syncManager.subscribe((state: any) => {
      if (state && Array.isArray(state.signedContracts)) {
        setSyncedSignedContracts(state.signedContracts);
      }
    });
    window.addEventListener('ador_storage_updated', refreshSyncedContracts);
    window.addEventListener('storage', refreshSyncedContracts);
    return () => {
      unsubscribe();
      window.removeEventListener('ador_storage_updated', refreshSyncedContracts);
      window.removeEventListener('storage', refreshSyncedContracts);
    };
  }, []);

  useEffect(() => {
    try {
      const loaded: Record<string, SignedAgreementPayload> = {};
      const cleanTutorId = String(tutor.id || '').trim().toLowerCase();
      const cleanTutorEmail = String(tutor.email || '').trim().toLowerCase();

      applications.forEach((app) => {
        const serverAgreement = (app as any)?.signedAgreement as SignedAgreementPayload | undefined;
        const matchedSynced = syncedSignedContracts.find((sc) => {
          if (!sc || typeof sc !== 'object') return false;
          const cAppId = String(sc.applicationId || '').trim().toLowerCase();
          const cJobId = String(sc.jobId || '').trim().toLowerCase();
          const cTutorId = String(sc.tutorId || '').trim().toLowerCase();
          const cEmail = String(sc.email || '').trim().toLowerCase();
          const appIdLower = String(app.id || '').trim().toLowerCase();
          const jobIdLower = String(app.jobId || '').trim().toLowerCase();
          if (appIdLower && cAppId && cAppId === appIdLower) return true;
          const matchesTutor =
            (cleanTutorId && cTutorId === cleanTutorId) ||
            (cleanTutorEmail && cEmail === cleanTutorEmail);
          if (matchesTutor && ((appIdLower && cJobId === appIdLower) || (jobIdLower && cJobId === jobIdLower))) {
            return true;
          }
          return false;
        });

        let localStored: SignedAgreementPayload | undefined;
        if (verifyActiveSnapshotOwner(tutor.id)) {
          const env = readOwnerScopedSnapshot<SignedAgreementPayload>(
            tutor.id,
            'tutor',
            language,
            `signed_agreement_${app.id}`
          );
          if (env?.data) {
            localStored = env.data;
          }
        }

        if (serverAgreement || matchedSynced || localStored) {
          const candidates = [localStored, matchedSynced, serverAgreement].filter(
            (c): c is SignedAgreementPayload => Boolean(c && typeof c === 'object')
          );
          const newest = candidates.sort((a, b) => Number(b.signedTimestamp || 0) - Number(a.signedTimestamp || 0))[0];
          const snapshotOwner =
            [serverAgreement, matchedSynced, localStored].find(
              (c) => c && typeof c === 'object' && c.signedContractSnapshot
            ) || newest;
          const merged: SignedAgreementPayload = {
            ...newest,
            applicationId: newest.applicationId || app.id,
            jobTitle: newest.jobTitle || app.jobTitle,
            monthlySalary:
              serverAgreement?.monthlySalary ||
              matchedSynced?.monthlySalary ||
              localStored?.monthlySalary ||
              newest.monthlySalary,
            language:
              snapshotOwner?.signedContractSnapshot?.language ||
              serverAgreement?.language ||
              matchedSynced?.language ||
              localStored?.language ||
              newest.language,
            viewFormat:
              snapshotOwner?.signedContractSnapshot?.viewFormat ||
              serverAgreement?.viewFormat ||
              matchedSynced?.viewFormat ||
              localStored?.viewFormat ||
              newest.viewFormat,
            signatureMode:
              snapshotOwner?.signedContractSnapshot?.signatureMode ||
              serverAgreement?.signatureMode ||
              matchedSynced?.signatureMode ||
              localStored?.signatureMode ||
              newest.signatureMode,
            typedSignature:
              snapshotOwner?.signedContractSnapshot?.typedSignature ||
              serverAgreement?.typedSignature ||
              matchedSynced?.typedSignature ||
              localStored?.typedSignature ||
              newest.typedSignature,
            signedContractSnapshot:
              snapshotOwner?.signedContractSnapshot ||
              newest.signedContractSnapshot,
            signedContractHtml:
              serverAgreement?.signedContractHtml ||
              matchedSynced?.signedContractHtml ||
              localStored?.signedContractHtml ||
              newest.signedContractHtml,
            signatureDataUrl:
              serverAgreement?.signatureDataUrl ||
              matchedSynced?.signatureDataUrl ||
              localStored?.signatureDataUrl ||
              newest.signatureDataUrl ||
              '',
            contractPdfUrl:
              serverAgreement?.contractPdfUrl ||
              matchedSynced?.contractPdfUrl ||
              localStored?.contractPdfUrl ||
              newest.contractPdfUrl,
            contractPdfFileName:
              serverAgreement?.contractPdfFileName ||
              matchedSynced?.contractPdfFileName ||
              localStored?.contractPdfFileName ||
              newest.contractPdfFileName,
            contractStatus:
              app.serviceFeeStatus === 'approved'
                ? 'approved'
                : app.serviceFeeStatus === 'rejected'
                  ? 'rejected'
                  : serverAgreement?.contractStatus ||
                    matchedSynced?.contractStatus ||
                    localStored?.contractStatus ||
                    'pending_review',
          };
          loaded[app.id] = merged;
          if ((serverAgreement || matchedSynced) && verifyActiveSnapshotOwner(tutor.id)) {
            try {
              writeOwnerScopedSnapshot(
                tutor.id,
                'tutor',
                language,
                merged,
                `signed_agreement_${app.id}`
              );
            } catch {}
          }
        }
      });
      const loadedJson = JSON.stringify(loaded);
      setSignedAgreements((prev) => (JSON.stringify(prev) === loadedJson ? prev : loaded));
    } catch (e) {
      console.warn('Error loading signed agreements', e);
    }
  }, [applications, tutor.id, tutor.email, syncedSignedContracts]);

  const getMergedSignedContract = (app: JobApplication): SignedAgreementPayload | null => {
    const fromState = signedAgreements[app.id];
    const fromApp = (app as any)?.signedAgreement as SignedAgreementPayload | undefined;
    if (!fromState && !fromApp) return null;
    const raw = fromState || fromApp!;
    const fallback = fromApp && fromState ? fromApp : undefined;
    return {
      ...fallback,
      ...raw,
      applicationId: raw.applicationId || fallback?.applicationId || app.id,
      jobTitle: raw.jobTitle || fallback?.jobTitle || app.jobTitle,
      monthlySalary: raw.monthlySalary || fallback?.monthlySalary,
      language:
        raw.signedContractSnapshot?.language ||
        fallback?.signedContractSnapshot?.language ||
        raw.language ||
        fallback?.language,
      viewFormat:
        raw.signedContractSnapshot?.viewFormat ||
        fallback?.signedContractSnapshot?.viewFormat ||
        raw.viewFormat ||
        fallback?.viewFormat,
      signatureMode:
        raw.signedContractSnapshot?.signatureMode ||
        fallback?.signedContractSnapshot?.signatureMode ||
        raw.signatureMode ||
        fallback?.signatureMode,
      typedSignature:
        raw.signedContractSnapshot?.typedSignature ||
        fallback?.signedContractSnapshot?.typedSignature ||
        raw.typedSignature ||
        fallback?.typedSignature,
      signedContractSnapshot: raw.signedContractSnapshot || fallback?.signedContractSnapshot,
      signedContractHtml: raw.signedContractHtml || fallback?.signedContractHtml,
      signatureDataUrl: raw.signatureDataUrl || fallback?.signatureDataUrl || '',
      contractPdfUrl: raw.contractPdfUrl || fallback?.contractPdfUrl,
      contractPdfFileName: raw.contractPdfFileName || fallback?.contractPdfFileName,
      contractStatus:
        app.serviceFeeStatus === 'approved'
          ? 'approved'
          : app.serviceFeeStatus === 'rejected'
            ? 'rejected'
            : raw.contractStatus || fallback?.contractStatus || 'pending_review',
    };
  };

  // Job Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterLocation, setFilterLocation] = useState('all');
  const [filterGrade, setFilterGrade] = useState('all');
  const [filterCurriculum, setFilterCurriculum] = useState('all');

  // Unified Job-Application Matching Helper (handles exact ID, normalized JOB### ID, and title fallback)
  const doesAppMatchJob = React.useCallback(
    (app: Partial<JobApplication>, job: Partial<TutoringJob>): boolean => {
      const rawAppJobId = String(app.jobId || '').trim();
      const rawJobId = String(job.id || '').trim();
      if (rawAppJobId && rawJobId && rawAppJobId.toUpperCase() === rawJobId.toUpperCase()) {
        return true;
      }
      const normAppJobId = normalizeSequentialId(rawAppJobId, 'JOB');
      const normJobId = normalizeSequentialId(rawJobId, 'JOB');
      if (normAppJobId && normJobId && normAppJobId === normJobId) {
        return true;
      }
      const appTitle = String(app.jobTitle || '').trim().toLowerCase();
      const jobTitle = String(job.title || '').trim().toLowerCase();
      if (appTitle && jobTitle && appTitle === jobTitle) {
        return true;
      }
      return false;
    },
    []
  );

  const findJobForApplication = React.useCallback(
    (app: Partial<JobApplication>): TutoringJob | undefined => {
      const rawAppJobId = String(app.jobId || '').trim().toUpperCase();
      const normAppJobId = normalizeSequentialId(app.jobId, 'JOB');
      const exactMatch = jobs.find(j => {
        const jId = String(j.id || '').trim().toUpperCase();
        if (rawAppJobId && jId === rawAppJobId) return true;
        const normJId = normalizeSequentialId(j.id, 'JOB');
        return Boolean(normAppJobId && normJId && normAppJobId === normJId);
      });
      if (exactMatch) return exactMatch;
      const appTitle = String(app.jobTitle || '').trim().toLowerCase();
      if (appTitle) {
        return jobs.find(j => String(j.title || '').trim().toLowerCase() === appTitle);
      }
      return undefined;
    },
    [jobs]
  );

  // Helper to resolve exact placement fee from job monthlyEstimate or rate
  const resolveJobPlacementFee = (job?: Partial<TutoringJob>, appJobTitle?: string): number => {
    if (job && typeof job.monthlyEstimate === 'number' && job.monthlyEstimate > 0) {
      return job.monthlyEstimate;
    }
    if (job?.rate) {
      const numericMatch = String(job.rate).replace(/,/g, '').match(/(\d{3,6})/);
      if (numericMatch) {
        const val = parseInt(numericMatch[1], 10);
        if (val > 1000) return val;
        if (val > 0) return val * 16; // hourly rate * 16 hours/month
      }
    }
    if (appJobTitle) {
      const matchedJob = jobs.find(
        j => j.title && j.title.toLowerCase().trim() === appJobTitle.toLowerCase().trim()
      );
      if (matchedJob?.monthlyEstimate && matchedJob.monthlyEstimate > 0) {
        return matchedJob.monthlyEstimate;
      }
    }
    return 8000;
  };

  const mrTr = getMonthlyReportTranslations(language);

  const handleDownloadTutorHistoryPdf = React.useCallback(
    async (report: MonthlyReport) => {
      try {
        const res = await downloadMonthlyReportFromRecord(report);
        showToast('success', `${res.fileName} (${res.sizeMb})`);
      } catch (err: any) {
        showToast('error', err?.message || mrTr.pdfGenerationError);
      }
    },
    [showToast, mrTr.pdfGenerationError]
  );

  function aSafeLower(val?: string) {
    return (val || '').toLowerCase().trim();
  }

  // Strict multi-tenant ownership predicate: matches case-insensitively across normalized AT### IDs and emails
  const isRecordOwnedByTutor = React.useCallback(
    (recordId?: string, recordEmail?: string, recordName?: string): boolean => {
      const myEmail = aSafeLower(tutor.email);
      const recEmail = aSafeLower(recordEmail);
      // If both record and active tutor have an email address, they MUST match strictly
      if (myEmail && recEmail) {
        return myEmail === recEmail;
      }
      const normalizeTutorKey = (raw?: string): string => {
        const clean = String(raw || '').trim().toLowerCase();
        if (!clean) return '';
        const digits = clean.match(/^(?:at[-_]?|tutor[-_]?)(\d+)$/i)?.[1];
        return digits ? `at${digits.padStart(3, '0')}` : clean;
      };
      const myId = normalizeTutorKey(tutor.id);
      const recId = normalizeTutorKey(recordId);
      if (myId && recId) {
        return myId === recId;
      }
      const myName = aSafeLower(tutor.name);
      const recName = aSafeLower(recordName);
      if (!recId && !recEmail && myName && recName) {
        return myName === recName;
      }
      return false;
    },
    [tutor.id, tutor.email, tutor.name]
  );

  // Applications matching strictly isolated to the authenticated tutor
  const myApplications = useMemo(() => {
    return (applications || []).filter(a =>
      isRecordOwnedByTutor(a.tutorId, a.tutorEmail, a.tutorName)
    );
  }, [applications, isRecordOwnedByTutor]);

  const acceptedApps = useMemo(() => {
    return myApplications.filter(a => a.status === 'approved');
  }, [myApplications]);

  const pendingApps = useMemo(() => {
    return myApplications.filter(a => a.status === 'pending');
  }, [myApplications]);

  const myReports = useMemo(() => {
    return (reports || []).filter(r =>
      isRecordOwnedByTutor(r.tutorId, (r as any).tutorEmail, r.tutorName)
    );
  }, [reports, isRecordOwnedByTutor]);

  const myPayouts = useMemo(() => {
    return (payouts || []).filter(p =>
      isRecordOwnedByTutor(p.tutorId, p.tutorEmail, p.tutorName)
    );
  }, [payouts, isRecordOwnedByTutor]);

  // Requirement 5: Dynamic Student & Parent Email Scoping strictly from tutor's official assigned placements
  const assignedStudents = useMemo<MonthlyReportStudentOption[]>(() => {
    const list: MonthlyReportStudentOption[] = [];
    const seen = new Set<string>();

    const addPlacement = (
      studentName: string,
      gradeLevel: string,
      parentEmail: string,
      subject?: string,
      jobId?: string,
      parentName?: string,
      parentUid?: string
    ) => {
      const key = `${studentName.toLowerCase().trim()}|${parentEmail.toLowerCase().trim()}`;
      if (!seen.has(key) && studentName.trim()) {
        seen.add(key);
        list.push({
          studentName: studentName.trim(),
          gradeLevel: gradeLevel || 'Assigned Grade',
          parentEmail: parentEmail.trim(),
          subject,
          jobId,
          parentName: parentName?.trim() || undefined,
          parentUid: parentUid?.trim() || undefined,
        });
      }
    };

    // 1. From approved job applications
    acceptedApps.forEach(app => {
      const matchedJob = findJobForApplication(app);
      const pEmail = (matchedJob as any)?.parentEmail || (app as any)?.parentEmail || '';
      const pName = (matchedJob as any)?.parentName || (app as any)?.parentName || '';
      const pUid = (matchedJob as any)?.parentUid || (matchedJob as any)?.parentId || (app as any)?.parentUid || (app as any)?.parentId || '';
      const sName = (matchedJob as any)?.studentName || app.jobTitle || 'Assigned Student Placement';
      addPlacement(sName, matchedJob?.grade || 'Assigned Grade', pEmail, matchedJob?.subject || 'Tutoring', String(app.jobId), pName, pUid);
    });

    // 2. From Parent Tutor Requests assigned to this tutor
    try {
      const rawReqs = safeStorage.getItem('ador_parent_tutoring_requests');
      if (rawReqs) {
        const parsedReqs = JSON.parse(rawReqs);
        if (Array.isArray(parsedReqs)) {
          parsedReqs.forEach((req: any) => {
            const isAssignedToMe = isRecordOwnedByTutor(
              req.assignedTutorId,
              req.assignedTutorEmail,
              req.assignedTutorName
            );
            if (isAssignedToMe && req.studentName) {
              addPlacement(
                req.studentName,
                req.gradeLevel || 'Assigned Grade',
                req.parentEmail || '',
                req.subjects || 'Academic Tutoring',
                req.id,
                req.parentName || req.parentFullName || '',
                req.parentUid || req.parentId || ''
              );
            }
          });
        }
      }
    } catch {}

    return list;
  }, [acceptedApps, jobs, isRecordOwnedByTutor, syncTick]);

  useEffect(() => {
    if (assignedStudents.length > 0 && !resignPlacementName) {
      const first = assignedStudents[0];
      setResignPlacementName(`${first.studentName} (${first.gradeLevel})`);
    }
  }, [assignedStudents, resignPlacementName]);

  const handleResignationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPlacement = resignPlacementName.trim() || (assignedStudents[0] ? `${assignedStudents[0].studentName} (${assignedStudents[0].gradeLevel})` : '');
    if (!targetPlacement) {
      showToast('error', 'Please select the active student placement you are resigning from.', 'Placement Required');
      return;
    }
    if (!resignReason.trim() || resignReason.trim().length < 10) {
      showToast('error', 'Please enter a detailed Reason for Resignation (at least 10 characters).', 'Mandatory Reason Required');
      return;
    }

    const newResignation = {
      id: `resign-${Date.now()}`,
      tutorId: tutor.id,
      tutorName: tutor.name,
      tutorEmail: tutor.email,
      tutorPhone: tutor.phone,
      placementName: targetPlacement,
      reason: resignReason.trim(),
      resignedAt: new Date().toISOString(),
      status: 'submitted',
    };

    try {
      const existing = localStorage.getItem('ador_tutor_resignations');
      const list = existing ? JSON.parse(existing) : [];
      const updated = [newResignation, ...list];
      await syncManager.commitStateMutationToServer({ tutorResignations: updated });
      safeStorage.setItem('ador_tutor_resignations', JSON.stringify(updated));
      setMyResignations(updated);
      syncManager.broadcast('ador_tutor_resignations', updated, false);
      window.dispatchEvent(new CustomEvent('ador_tutor_resignation_submitted', { detail: newResignation }));
      setResignReason('');
      showToast('success', 'Your formal resignation notice has been recorded and dispatched to the Admin "Resigned Tutors Desk".', 'Resignation Recorded');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save resignation notice to the database.', 'Database Save Failed');
    }
  };

  // Daily & Monthly Missing Submission Detection (scoped strictly to the authenticated tutor)
  const hasDailyAttendanceToday = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const saved = safeStorage.getItem('ador_daily_attendance_logs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.some(
            (l: any) =>
              l &&
              l.date === today &&
              isRecordOwnedByTutor(l.tutorId, l.tutorEmail, l.tutorName)
          );
        }
      }
    } catch (e) {}
    return false;
  }, [isRecordOwnedByTutor, syncTick]);

  const hasMonthlyReportSubmitted = useMemo(() => {
    return myReports.length > 0;
  }, [myReports]);

  // Send notification ONLY when tutor has an approved job placement (acceptedApps.length > 0) and has not submitted today's daily or monthly report
  useEffect(() => {
    if (acceptedApps.length === 0 || tutor.membershipStatus !== 'verified') return;
    const timer = setTimeout(() => {
      if (!hasDailyAttendanceToday && !hasMonthlyReportSubmitted) {
        showToast('info', extraTr.missingBothNotification, 'Action Required');
      } else if (!hasDailyAttendanceToday) {
        showToast('info', extraTr.missingDailyNotification, 'Daily Attendance Pending');
      } else if (!hasMonthlyReportSubmitted) {
        showToast('info', extraTr.missingMonthlyNotification, 'Monthly Report Due');
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [acceptedApps.length, hasDailyAttendanceToday, hasMonthlyReportSubmitted, tutor.membershipStatus]);

  // Handle membership fee receipt file upload via FileReader and server storage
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
            showToast('success', `500 ETB receipt "${file.name}" uploaded to server!`);
            resolve(finalUrl);
          })
          .catch(() => {
            if (previewDataUrl) {
              showToast('success', '500 ETB receipt screenshot loaded!');
            }
            resolve(previewDataUrl || null);
          });
      };
      reader.onerror = () => {
        showToast('error', 'Failed to read receipt file.');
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
      showToast('error', 'Please attach your 500 ETB CBE payment receipt screenshot.');
      return;
    }

    // Authorize target tab synchronously inside submit gesture so browsers never block
    // automatic Telegram redirect once backend persistence completes.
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
        showToast('error', 'Please attach your 500 ETB CBE payment receipt screenshot.');
        return;
      }

      const ref = membershipRef.trim() || ('TXN-MB-' + Math.floor(100000 + Math.random() * 900000));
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

      // Redirect automatically to @adortutors on Telegram immediately after persistence succeeds
      const redirectResult = openAdorTutorsFeeTelegram(resolvedFeeTutorName, preparedTelegramTab);
      setFeeTelegramNotice({
        url: redirectResult.url,
        appUrl: redirectResult.appUrl,
        tutorName: resolvedFeeTutorName,
        opened: redirectResult.opened || redirectResult.redirectedSameTab,
      });

      showToast(
        'success',
        cardTr.feeSubmittedOpeningTelegram || 'Fee submitted — opening Telegram (@adortutors)...',
        'Verification Pending'
      );
    } catch (err: any) {
      closePreparedTelegramWindow(preparedTelegramTab);
      showToast('error', err?.message || 'Failed to submit membership receipt to the server.', 'Submission Failed');
    } finally {
      setIsSubmittingMembership(false);
    }
  };

  // Handle service fee receipt file upload via FileReader and server storage
  const handleServiceFeeFileUpload = (appId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const previewDataUrl = typeof reader.result === 'string' ? reader.result : '';
      setServiceFeeReceipts((prev) => ({ ...prev, [appId]: previewDataUrl }));
      uploadBinaryFileToServer(file, file.name || `service_fee_receipt_${appId}_${Date.now()}.jpg`, {
        category: 'serviceFeeReceiptUrl',
      })
        .then((uploaded) => {
          if (uploaded?.url && !uploaded.url.startsWith('blob:')) {
            setServiceFeeReceipts((prev) => ({ ...prev, [appId]: uploaded.url }));
          }
          showToast('success', `Service Fee payment receipt "${file.name}" attached!`);
        })
        .catch(() => {
          showToast('success', 'Service Fee payment receipt attached!');
        });
    };
    reader.onerror = () => {
      showToast('error', 'Failed to read receipt file.');
    };
    reader.readAsDataURL(file);
  };

  const handleServiceFeeSubmit = (appId: string, defaultEstimate: number) => {
    const targetApp = applications.find(a => a.id === appId);
    const choice = selectedChoices[appId] || targetApp?.serviceFeeChoice;
    if (choice !== '60_percent_first_month' && choice !== '23_percent_monthly') {
      showToast(
        'error',
        'Please select either Option 1 (60% First Month) or Option 2 (23% Monthly) before submitting.',
        'Payment Model Required'
      );
      return;
    }
    const is23 = choice === '23_percent_monthly';
    const method = serviceFeeMethods[appId] || targetApp?.serviceFeeMethod || 'Commercial Bank of Ethiopia (CBE)';
    const ref = (serviceFeeRefs[appId] || targetApp?.serviceFeeReference || '').trim();
    const receipt = serviceFeeReceipts[appId] || targetApp?.serviceFeeReceiptUrl || '';
    const phone = (serviceFeePhones[appId] || targetApp?.payoutPhone || '').trim();
    const boa = (serviceFeeBoas[appId] || targetApp?.abyssiniaAccount || '').trim();

    // REQUIREMENT: Must read and sign the 6-page revised employment agreement matching the chosen 60% or 23% tier
    const signedData = (targetApp ? getMergedSignedContract(targetApp) : null) || signedAgreements[appId];
    const isRejectedExisting = targetApp?.serviceFeeStatus === 'rejected' || signedData?.contractStatus === 'rejected';
    const hasValidSignedArtifact = Boolean(
      signedData &&
      (signedData.signatureDataUrl || signedData.contractPdfUrl) &&
      (!signedData.choiceKey || signedData.choiceKey === choice)
    );
    const submitCardTexts = getLocalizedAgreementCardTexts(language as SupportedLanguage, {
      isSigned: hasValidSignedArtifact && !isRejectedExisting,
      chosenOption: choice,
    });

    if (!hasValidSignedArtifact || isRejectedExisting) {
      showToast(
        'error',
        submitCardTexts.agreementRequiredToast,
        'Agreement Required'
      );
      setActiveAgreementModal({
        appId,
        jobTitle: targetApp?.jobTitle || 'Tutoring Placement',
        chosenOption: choice,
        monthlySalary: defaultEstimate,
      });
      return;
    }

    if (!is23) {
      if (!ref) {
        showToast('error', submitCardTexts.refRequiredToast, 'Reference Required');
        return;
      }
      if (!receipt) {
        showToast('error', submitCardTexts.receiptRequiredToast, 'Receipt Required');
        return;
      }
    }

    const exactAmount = is23 
      ? Math.round(defaultEstimate * 0.23) 
      : Math.round(defaultEstimate * 0.60);

    Promise.resolve(onSubmitServiceFee(appId, choice, method, ref, receipt, phone, boa))
      .then(() => {
        showToast('success', is23 ? `23% monthly placement and Signed Agreement submitted for Ador Admin verification!` : `Placement payment proof (${exactAmount.toLocaleString()} ETB) and Signed Agreement submitted for Ador Admin verification!`, 'Submitted Successfully');
      })
      .catch((err: any) => {
        showToast('error', err?.message || 'Failed to submit placement data to the server.', 'Submission Failed');
      });
  };

  const handleApplyClick = (job: TutoringJob) => {
    Promise.resolve(
      onApplyJob(
        job.id,
        `Direct application by ${tutor.name} for ${job.title} (${job.subject}, ${job.grade}). Available immediately.`,
        job
      )
    )
      .then((res: any) => {
        if (res && (res.alreadyApplied || res.ok === false || res.toasted)) {
          return;
        }
        showToast('success', `Applied for "${job.title}" successfully! Status: Under Admin Review.`);
      })
      .catch((err: any) => {
        showToast('error', err?.message || 'Failed to submit job application to the server.', 'Application Failed');
      });
  };

  // Filtered jobs — Keep jobs active until Admin explicitly deletes or toggles status to 'assigned' / 'closed' (Requirement 6)
  const filteredJobs = useMemo(() => {
    const seenIds = new Set<string>();
    return jobs.filter(j => {
      if (!j || !j.id || seenIds.has(String(j.id))) return false;
      seenIds.add(String(j.id));
      const normJobStatus = j.status ? String(j.status).trim().toLowerCase() : 'open';
      if (j.isClosed === true || !['published', 'open', 'active'].includes(normJobStatus)) return false;

      const locJob = getLocalizedJob(j, language);
      const q = searchQuery.trim().toLowerCase();
      const combinedText = `${j.title} ${j.subject} ${j.grade} ${j.location} ${j.description || ''} ${j.curriculum || ''} ${locJob.title} ${locJob.subject} ${locJob.grade} ${locJob.location} ${locJob.description || ''}`.toLowerCase();
      const matchesSearch = !q || combinedText.includes(q);

      const subj = filterSubject.toLowerCase();
      const matchesSubject =
        subj === 'all' ||
        j.subject.toLowerCase().includes(subj) ||
        j.title.toLowerCase().includes(subj) ||
        (j.description || '').toLowerCase().includes(subj);

      const loc = filterLocation.toLowerCase();
      const matchesLocation =
        loc === 'all' ||
        j.location.toLowerCase().includes(loc) ||
        locJob.location.toLowerCase().includes(loc);

      const grd = filterGrade.toLowerCase();
      const matchesGrade =
        grd === 'all' ||
        j.grade.toLowerCase().includes(grd) ||
        j.title.toLowerCase().includes(grd) ||
        (grd === 'kg' && (j.grade.toLowerCase().includes('kg') || j.grade.toLowerCase().includes('early'))) ||
        (grd === 'primary' && /grade\s*[1-6]\b/i.test(j.grade)) ||
        (grd === 'middle' && /grade\s*[7-8]\b/i.test(j.grade)) ||
        (grd === 'high' && /grade\s*(9|10|11|12)\b/i.test(j.grade));

      const curr = filterCurriculum.toLowerCase();
      const inferredCurr = (
        j.curriculum ||
        (combinedText.includes('igcse') || combinedText.includes('cambridge') || combinedText.includes('british')
          ? 'Cambridge IGCSE'
          : combinedText.includes('ib ') || combinedText.includes('baccalaureate')
          ? 'International Baccalaureate (IB)'
          : 'Ethiopian National Curriculum')
      ).toLowerCase();

      const matchesCurriculum =
        curr === 'all' ||
        (curr.includes('ethiopian') || curr.includes('national')
          ? inferredCurr.includes('ethiopian') ||
            inferredCurr.includes('national') ||
            combinedText.includes('ethiopian') ||
            combinedText.includes('national') ||
            combinedText.includes('ministry') ||
            (!inferredCurr.includes('cambridge') && !inferredCurr.includes('igcse') && !inferredCurr.includes('baccalaureate'))
          : inferredCurr.includes(curr) || combinedText.includes(curr));

      return matchesSearch && matchesSubject && matchesLocation && matchesGrade && matchesCurriculum;
    });
  }, [jobs, applications, searchQuery, filterSubject, filterLocation, filterGrade, filterCurriculum, language]);

  const isProfileApproved =
    tutor.profileStatus
      ? tutor.profileStatus === 'PROFILE_APPROVED'
      : tutor.accreditationStatus === 'approved' || tutor.membershipStatus === 'verified';
  const isReceiptSubmitted =
    tutor.membership500Status
      ? tutor.membership500Status === 'RECEIPT_SUBMITTED'
      : tutor.membershipStatus === 'pending_verification';
  const isMembershipVerified =
    isProfileApproved &&
    (tutor.membership500Status
      ? tutor.membership500Status === 'VERIFIED'
      : tutor.membershipStatus === 'verified' && Boolean(tutor.membershipReceiptUrl));

  const matchingTutorReg = useMemo(
    () =>
      tutorRegistrations.find(
        (r) =>
          (Boolean((tutor as any)?.uid) && (r as any).uid && (r as any).uid === (tutor as any).uid) ||
          r.id === tutor.id ||
          (normalizedTutorEmail && (r.email || '').trim().toLowerCase() === normalizedTutorEmail)
      ) || null,
    [tutorRegistrations, tutor.id, tutor, normalizedTutorEmail]
  );

  const tutorImmutableKey = String((tutor as any)?.uid || (matchingTutorReg as any)?.uid || normalizedTutorEmail || tutor.id || '').trim();
  const [isInterviewRoomOpen, setIsInterviewRoomOpen] = useState(false);
  const [activeInterviewRoomId, setActiveInterviewRoomId] = useState('');
  const [isPreparingInterviewRoom, setIsPreparingInterviewRoom] = useState(false);
  const [localInterviewRoomId, setLocalInterviewRoomId] = useState('');

  useEffect(() => {
    setIsInterviewRoomOpen(false);
    setActiveInterviewRoomId('');
    setLocalInterviewRoomId('');
  }, [tutorImmutableKey]);

  const interviewState = useMemo(
    () => resolveTutorInterviewFields(tutor, matchingTutorReg, null),
    [tutor, matchingTutorReg]
  );
  const persistedInterviewRoomId = sanitizeInterviewRoomId(interviewState.interviewRoomId);
  const effectiveInterviewRoomId = useMemo(
    () =>
      persistedInterviewRoomId ||
      sanitizeInterviewRoomId(localInterviewRoomId) ||
      buildDeterministicInterviewRoomId((tutor as any).uid || (matchingTutorReg as any)?.uid || tutor.id),
    [persistedInterviewRoomId, localInterviewRoomId, tutor, matchingTutorReg]
  );

  useEffect(() => {
    if (persistedInterviewRoomId) {
      if (persistedInterviewRoomId !== localInterviewRoomId) {
        setLocalInterviewRoomId(persistedInterviewRoomId);
      }
      if (!isInterviewRoomOpen && !activeInterviewRoomId) {
        setActiveInterviewRoomId(persistedInterviewRoomId);
      }
    }
  }, [persistedInterviewRoomId, localInterviewRoomId, isInterviewRoomOpen, activeInterviewRoomId]);

  const interviewStatus = interviewState.interviewStatus;
  const isInterviewPassed = interviewStatus === 'passed';
  const formattedInterviewSchedule = formatInterviewScheduledAt(interviewState.interviewScheduledAt, langKey);
  const interviewTr = useMemo(() => getInterviewTranslations(langKey), [langKey]);

  const handleJoinInterviewFromPortal = async () => {
    const targetRoom =
      persistedInterviewRoomId ||
      sanitizeInterviewRoomId(localInterviewRoomId) ||
      buildDeterministicInterviewRoomId((tutor as any).uid || (matchingTutorReg as any)?.uid || tutor.id);
    if (!persistedInterviewRoomId) {
      setLocalInterviewRoomId(targetRoom);
      if (onUpdateTutorInterview) {
        setIsPreparingInterviewRoom(true);
        try {
          await onUpdateTutorInterview({
            tutorId: tutor.id,
            email: normalizedTutorEmail,
            interviewRoomId: targetRoom,
            roleHint: 'tutor',
          });
        } finally {
          setIsPreparingInterviewRoom(false);
        }
      }
    }
    setActiveInterviewRoomId(targetRoom);
    setIsInterviewRoomOpen(true);
  };

  const heroLabels = HERO_LABELS[language as SupportedLanguage] || HERO_LABELS['en'];

  const tutorSubjects = useMemo(() => {
    const s = tutor.subjects || (tutor as any).qualifiedSubjects || (tutor as any).teachingSubjects || [];
    return Array.isArray(s) ? s.filter(Boolean) : [String(s)].filter(Boolean);
  }, [tutor]);

  const tutorGrades = useMemo(() => {
    const g = (tutor as any).grades || (tutor as any).gradeLevels || (tutor as any).teachingGrades || (tutor as any).tutorTeachingPreferences || [];
    return Array.isArray(g) ? g.filter(Boolean) : [String(g)].filter(Boolean);
  }, [tutor]);

  const tutorSpecialties = useMemo(() => {
    const sp = (tutor as any).specialties || [];
    return Array.isArray(sp) ? sp.filter(Boolean) : [String(sp)].filter(Boolean);
  }, [tutor]);

  const tutorLanguages = useMemo(() => {
    const l = (tutor as any).languages || (tutor as any).spokenLanguages || [];
    return Array.isArray(l) ? l.filter(Boolean) : [String(l)].filter(Boolean);
  }, [tutor]);

  const tutorEducation = tutor.education || 
    ((tutor as any).qualificationTier && (tutor as any).fieldOfStudy 
      ? `${(tutor as any).qualificationTier} in ${(tutor as any).fieldOfStudy}` 
      : (tutor as any).qualificationTier || (tutor as any).fieldOfStudy || 'Accredited Educator');

  const tutorDeliveryModeRaw = (tutor as any).jobSitePreference || (tutor as any).deliveryMode || (tutor as any).preferredMode || '';
  const tutorDeliveryMode = Array.isArray(tutorDeliveryModeRaw) ? tutorDeliveryModeRaw.join(', ') : String(tutorDeliveryModeRaw || '');
  const tutorEmail = tutor.email || (tutor as any).tutorEmail || '';
  const tutorPhone = tutor.phone || (tutor as any).tutorPhone || '';

  return (
    <div {...getRtlLayoutAttrs(language)} className="space-y-8 animate-fade-in pb-24 sm:pb-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Slide-out Navigation Drawer Modal (Portaled to document.body to prevent ancestor overflow/transform clipping) */}
      {isDrawerOpen && (() => {
        const jobAlertCount = acceptedApps.filter(a => a.serviceFeeStatus !== 'approved').length + pendingApps.length;
        const drawerNode = (
          <div
            id="tutor-dashboard-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Tutor Dashboard Navigation Menu"
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="ador-context-ignore fixed inset-0 z-[100000] flex justify-start"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="fixed inset-0 bg-[#004AAD]/40 backdrop-blur-xs transition-opacity"
              onClick={(e) => {
                e.stopPropagation();
                setIsDrawerOpen(false);
              }}
            />
            <div
              onClick={(e) => e.stopPropagation()}
              className="ador-context-ignore ador-drawer-slide-in-start relative z-10 w-full max-w-sm bg-white text-[#004AAD] shadow-2xl border-e-2 border-[#004AAD] h-full flex flex-col p-6 overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#004AAD]/20 mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#004AAD] text-white flex items-center justify-center font-extrabold">≡</div>
                  <h3 className="text-lg font-extrabold text-[#004AAD]">Ador Navigation Hub</h3>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDrawerOpen(false);
                  }}
                  className="p-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] hover:bg-[#004AAD] hover:text-white transition-all cursor-pointer font-bold"
                  aria-label="Close Navigation Drawer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG.jobs}
                    aria-current={activeTab === 'jobs' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('jobs', { fromDrawer: true });
                    }}
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'jobs' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">{pt.tabJobs}</span>
                    {jobAlertCount > 0 && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ml-1.5 ${activeTab === 'jobs' ? 'bg-white text-[#004AAD] border-white' : 'bg-[#004AAD] text-white border-[#004AAD]'}`}>
                        {jobAlertCount}
                      </span>
                    )}
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'jobs'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.jobs}
                    onCopy={() => handleCopyTutorDeskLink('jobs')}
                    deskLabel={getDeskDisplayLabel('tutor', 'jobs')}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG['daily-attendance']}
                    aria-current={activeTab === 'daily-attendance' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('daily-attendance', { fromDrawer: true });
                    }}
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'daily-attendance' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">{cardTr.tabDailyAttendance || 'Daily Attendance Submission'}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ml-1.5 ${activeTab === 'daily-attendance' ? 'bg-white text-[#004AAD] border-white' : 'bg-[#004AAD] text-white border-[#004AAD]'}`}>
                      &le; 2MB
                    </span>
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'daily-attendance'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG['daily-attendance']}
                    onCopy={() => handleCopyTutorDeskLink('daily-attendance')}
                    deskLabel={getDeskDisplayLabel('tutor', 'daily-attendance')}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG['submit-report']}
                    aria-current={activeTab === 'submit-report' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('submit-report', { fromDrawer: true });
                    }}
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'submit-report' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">{pt.tabSubmitReport} (PDF)</span>
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'submit-report'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG['submit-report']}
                    onCopy={() => handleCopyTutorDeskLink('submit-report')}
                    deskLabel={getDeskDisplayLabel('tutor', 'submit-report')}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG.history}
                    aria-current={activeTab === 'history' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('history', { fromDrawer: true });
                    }}
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'history' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">{pt.tabReportHistory}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ml-1.5 ${activeTab === 'history' ? 'bg-white text-[#004AAD] border-white' : 'bg-[#004AAD] text-white border-[#004AAD]'}`}>
                      {myReports.length}
                    </span>
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'history'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.history}
                    onCopy={() => handleCopyTutorDeskLink('history')}
                    deskLabel={getDeskDisplayLabel('tutor', 'history')}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG.payouts}
                    aria-current={activeTab === 'payouts' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('payouts', { fromDrawer: true });
                    }}
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'payouts' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">{pt.tabPayouts}</span>
                    {myPayouts.length > 0 && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ml-1.5 ${activeTab === 'payouts' ? 'bg-white text-[#004AAD] border-white' : 'bg-[#004AAD] text-white border-[#004AAD]'}`}>
                        {myPayouts.length}
                      </span>
                    )}
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'payouts'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.payouts}
                    onCopy={() => handleCopyTutorDeskLink('payouts')}
                    deskLabel={getDeskDisplayLabel('tutor', 'payouts')}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG.qualifications}
                    aria-current={activeTab === 'qualifications' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('qualifications', { fromDrawer: true });
                    }}
                    title="Recent Highest Academic Qualification Documents"
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'qualifications' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">Recent Highest Academic Qualification Documents</span>
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'qualifications'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.qualifications}
                    onCopy={() => handleCopyTutorDeskLink('qualifications')}
                    deskLabel={getDeskDisplayLabel('tutor', 'qualifications')}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG.resignation}
                    aria-current={activeTab === 'resignation' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('resignation', { fromDrawer: true });
                    }}
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'resignation' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">{deskT.tabResignedTutors}</span>
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'resignation'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.resignation}
                    onCopy={() => handleCopyTutorDeskLink('resignation')}
                    deskLabel={getDeskDisplayLabel('tutor', 'resignation')}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={TUTOR_DESK_TO_SLUG.support}
                    aria-current={activeTab === 'support' ? 'page' : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectDesk('support', { fromDrawer: true });
                    }}
                    className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'support' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                  >
                    <span className="truncate">{cardTr.inquiriesAndGuidance || getDeskDisplayLabel('tutor', 'support')}</span>
                    {repliedTutorInquiriesCount > 0 && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ms-1.5 ${activeTab === 'support' ? 'bg-white text-[#004AAD] border-white' : 'bg-[#004AAD] text-white border-[#004AAD]'}`}>
                        <bdi>{repliedTutorInquiriesCount}</bdi>
                      </span>
                    )}
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={activeTab === 'support'}
                    isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.support}
                    onCopy={() => handleCopyTutorDeskLink('support')}
                    deskLabel={getDeskDisplayLabel('tutor', 'support')}
                  />
                </div>

                {myActiveAssignments.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-desk-nav={TUTOR_DESK_TO_SLUG.online_tutoring}
                      aria-current={activeTab === 'online_tutoring' ? 'page' : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        selectDesk('online_tutoring', { fromDrawer: true });
                      }}
                      className={`flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${activeTab === 'online_tutoring' ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md' : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'}`}
                    >
                      <span className="truncate">Online Tutoring Desk</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ml-1.5 ${activeTab === 'online_tutoring' ? 'bg-white text-[#004AAD] border-white' : 'bg-[#004AAD] text-white border-[#004AAD]'}`}>
                        {myActiveAssignments.length}
                      </span>
                    </button>
                    <DrawerDeskCopyButton
                      isActiveRow={activeTab === 'online_tutoring'}
                      isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.online_tutoring}
                      onCopy={() => handleCopyTutorDeskLink('online_tutoring')}
                      deskLabel={getDeskDisplayLabel('tutor', 'online_tutoring')}
                    />
                  </div>
                )}

                <div className="pt-4 mt-4 border-t border-[#004AAD] space-y-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDrawerOpen(false);
                      setIsProfileUpdateOpen(true);
                    }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-xs font-extrabold text-white bg-[#004AAD] border border-[#004AAD] hover:opacity-95 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <span>Update Profile &amp; Docs</span>
                    <FileEdit className="w-3.5 h-3.5 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDrawerOpen(false);
                      if (onSignOut) {
                        onSignOut();
                      } else {
                        clearSessionOnServer().catch(() => {});
                        wipeUserScopedSessionState({
                          userId: tutor?.id,
                          role: 'tutor',
                          email: tutor?.email,
                        });
                        try {
                          sessionStorage.setItem('ador_exited_portal', 'true');
                          sessionStorage.removeItem('ador_exited_to_website');
                          if ((window as any).ADOR_WP_CONFIG) {
                            (window as any).ADOR_WP_CONFIG.initialView = 'website';
                            (window as any).ADOR_WP_CONFIG.initialGatewayRoute = '';
                          }
                          window.history.replaceState({ view: 'website', exitedPortal: true }, '', resolveSitePath('/'));
                        } catch {}
                        window.location.replace(resolveSitePath('/'));
                      }
                    }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#004AAD] bg-white border border-[#004AAD] hover:bg-[#004AAD] hover:text-white transition-all cursor-pointer flex items-center justify-between"
                  >
                    <span>Logout / Return to Website</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
        return typeof document !== 'undefined' && document.body
          ? createPortal(drawerNode, document.body)
          : drawerNode;
      })()}

      {/* Personalized Dual-Mode Welcome Banner */}
      <WelcomeBanner
        role="tutor"
        uid={tutor?.id || tutor?.email || 'guest'}
        name={getLocalizedPersonName(tutor?.name || 'Educator', language)}
        language={language}
      />

      {/* 1. TUTOR PROFILE SUMMARY BANNER (#004AAD Standardized Header) */}
      <div className="bg-[#004AAD] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border-2 border-white space-y-6">
        {/* Top Dashboard Header Row with Top-Left Hamburger Trigger */}
        <div className="flex items-center justify-start gap-3 pb-4 border-b border-white/20 relative z-10">
          <button
            type="button"
            onClick={() => setIsDrawerOpen((prev) => !prev)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0 ${
              isDrawerOpen
                ? 'bg-[#004AAD] text-white border-white'
                : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-white/95'
            }`}
            aria-label="Toggle dashboard navigation menu"
            aria-expanded={isDrawerOpen}
            aria-controls="tutor-dashboard-navigation-drawer"
          >
            <span className="text-base leading-none font-black" aria-hidden="true">≡</span>
            <span>Menu</span>
          </button>
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="w-2.5 h-2.5 rounded-full bg-white shrink-0" />
            <span className="font-extrabold text-white text-xs sm:text-sm truncate">
              {pt.portalTitle || 'Certified Educator Workspace'}
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-5">
            <div className="relative group shrink-0 flex items-center justify-center self-stretch">
              <UserAvatar
                avatarUrl={tutorAvatar}
                name={getLocalizedPersonName(tutor.name, language)}
                role="tutor"
                size="xl"
              />
              <label
                htmlFor="tutor-avatar-upload"
                className="absolute inset-0 rounded-2xl bg-[#004AAD]/90 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity text-white text-xs font-bold z-10"
                title="Change Profile Picture"
              >
                <Camera className="w-6 h-6 mb-1 text-white" />
                <span>Upload Photo</span>
              </label>
              <input
                id="tutor-avatar-upload"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>
            <div className="space-y-1.5 flex flex-col justify-center">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-white">{getLocalizedPersonName(tutor.name, language)}</h2>
                <span className="px-2.5 py-0.5 rounded-lg bg-white text-[#004AAD] font-mono text-xs font-black border border-white">
                  ID: <bdi>{getDisplayTutorId(tutor)}</bdi>
                </span>
                {isMembershipVerified ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-[#004AAD] border border-[#004AAD] shadow-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#004AAD]" /> {pt.verifiedTutor}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-[#004AAD] border border-white">
                    <Clock className="w-3.5 h-3.5 text-[#004AAD]" /> {isReceiptSubmitted ? pt.pendingTutor : pt.unpaidTutor}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm font-semibold text-white/90">{tutorEducation}</p>
              
              <div className="flex items-center gap-4 text-xs font-semibold text-white/95 pt-1 flex-wrap">
                {tutorEmail && (
                  <span className="flex items-center gap-1.5">
                    <span className="opacity-75">{heroLabels.emailLabel}:</span> {tutorEmail}
                  </span>
                )}
                {tutorPhone && (
                  <span className="flex items-center gap-1.5">
                    <span className="opacity-75">{heroLabels.phoneLabel}:</span> {tutorPhone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end justify-between border-t lg:border-t-0 pt-4 lg:pt-0 border-white/20 gap-3">
            <div>
              <span className="text-xs text-white/80 font-semibold block sm:text-right">{cardTr.rateLabel || pt.rateLabel}</span>
              <span className="text-base sm:text-lg font-black text-white block sm:text-right">
                {cardTr.perCompanyScale || 'Per Company Scale'}
              </span>
            </div>

            {/* Quick Actions: Update Profile, Change Password & Change Photo (Strict #004AAD & White Buttons) */}
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={() => setIsProfileUpdateOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-white/90 text-[#004AAD] text-xs font-bold transition-all border border-white flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <FileEdit className="w-3.5 h-3.5 text-[#004AAD]" />
                <span>Update Profile &amp; Docs</span>
              </button>
              <button
                type="button"
                onClick={() => setIsChangePasswordOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-white/90 text-[#004AAD] text-xs font-bold transition-all border border-white flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#004AAD]" />
                <span>{cardTr.changePassword || 'Change Password'}</span>
              </button>
              <label
                htmlFor="tutor-avatar-upload-btn"
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-white/90 text-[#004AAD] text-xs font-bold transition-all border border-white flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#004AAD]" />
                <span>{cardTr.changePhoto || 'Change Photo'}</span>
              </label>
              <input
                id="tutor-avatar-upload-btn"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>
          </div>
        </div>

        {/* Grade Levels Highlight & Bottom-Right Specialties */}
        <div className="pt-4 border-t border-white/20 text-xs space-y-3">
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/20 space-y-1">
            <span className="font-bold text-white/80 uppercase tracking-wider block text-[10px]">{heroLabels.gradesLabel}</span>
            <div className="font-black text-white flex flex-wrap gap-1">
              {tutorGrades.length > 0 ? tutorGrades.join(', ') : '—'}
            </div>
          </div>

          {tutorSpecialties.length > 0 && (
            <div className="flex items-center justify-end pt-2 border-t border-white/10 text-xs text-white/90">
              <div className="font-semibold text-white/90 text-right">
                {heroLabels.specialtiesLabel}: <span className="font-bold text-white">{tutorSpecialties.join(', ')}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. PRE-MEMBERSHIP GATE: ONLINE INTERVIEW + GATED 500 ETB MEMBERSHIP FEE DESK */}
      {!isMembershipVerified ? (
        <div className="space-y-6">
          {/* Online Tutor Interview Card */}
          <div className="w-full max-w-full min-w-0 box-border rounded-2xl sm:rounded-3xl border-2 border-[#004AAD] bg-white overflow-hidden shadow-xl text-[#004AAD]">
            <div className="bg-[#004AAD] text-white px-3.5 py-3.5 sm:px-5 sm:py-4 border-b-2 border-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white text-[#004AAD] flex items-center justify-center shrink-0 shadow-xs">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-white">
                      {interviewTr.onlineInterviewTitle}
                    </h3>
                    <InterviewStatusBadge status={interviewStatus} language={langKey} />
                  </div>
                  <p className="text-xs text-white/90 font-medium mt-0.5 leading-relaxed">
                    {interviewTr.onlineInterviewSubtitle}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] font-mono text-xs font-black shrink-0 self-start sm:self-center">
                <bdi>{getDisplayTutorId(tutor)}</bdi>
              </span>
            </div>

            <div className="p-2.5 sm:p-6 space-y-4 bg-white text-[#004AAD] min-w-0 box-border">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-white space-y-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#004AAD]/80 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>{interviewTr.scheduledDateTimeLabel}</span>
                  </span>
                  <p className="text-sm font-black text-[#004AAD]">
                    {formattedInterviewSchedule || interviewTr.notScheduledYet}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-white flex flex-col justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#004AAD]/80 flex items-center justify-between gap-2">
                    <span>{interviewTr.statusLabel}</span>
                    {effectiveInterviewRoomId && (
                      <span className="font-mono text-[10px] font-bold truncate max-w-[180px]">
                        {effectiveInterviewRoomId}
                      </span>
                    )}
                  </span>
                  <div>
                    <InterviewStatusBadge status={interviewStatus} language={langKey} />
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
                {!isInterviewRoomOpen && (
                  <button
                    type="button"
                    onClick={handleJoinInterviewFromPortal}
                    disabled={isPreparingInterviewRoom}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs sm:text-sm font-black shadow-md transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    <Video className="w-4 h-4 shrink-0" />
                    <span>{interviewTr.joinInterviewBtn}</span>
                  </button>
                )}
              </div>

              {isInterviewRoomOpen && (activeInterviewRoomId || effectiveInterviewRoomId) && (
                <div className="pt-2">
                  <TutorInterviewRoomPanel
                    mode="inline"
                    viewerRole="tutor"
                    tutorId={(tutor as any).uid || tutor.id}
                    displayId={getDisplayTutorId(tutor)}
                    tutorName={resolvedFeeTutorName}
                    tutorEmail={tutor.email}
                    viewerName={resolvedFeeTutorName}
                    roomId={activeInterviewRoomId || effectiveInterviewRoomId}
                    customUrl={interviewState.interviewCustomUrl}
                    interviewStatus={interviewStatus}
                    scheduledAt={interviewState.interviewScheduledAt}
                    language={langKey}
                    onClose={() => {
                      setIsInterviewRoomOpen(false);
                      setActiveInterviewRoomId('');
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* 500 ETB Membership Fee Desk — Locked until Interview Status === 'passed' (or existing legacy receipt submitted) */}
          {isInterviewPassed || isReceiptSubmitted ? (
            <div className="space-y-3">
              {isInterviewPassed && (
                <div className="p-4 rounded-2xl bg-[#004AAD] text-white border-2 border-[#004AAD] flex items-start gap-3 shadow-md">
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
              )}
              <TutorMembershipFeeCard
                tutor={tutor}
                tutorRegistrations={tutorRegistrations}
                language={langKey}
                onSubmitMembershipFee={onSubmitMembershipFee}
                onUpdateMembership={onUpdateMembership}
                onViewReceipt={onViewReceipt}
                showToast={showToast}
                showHeaderNotice
              />
            </div>
          ) : (
            <div className="p-6 rounded-3xl border-2 border-[#004AAD] bg-white text-[#004AAD] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              {!isInterviewRoomOpen && (
                <button
                  type="button"
                  onClick={handleJoinInterviewFromPortal}
                  disabled={isPreparingInterviewRoom}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004AAD] text-white border-2 border-[#004AAD] hover:bg-white hover:text-[#004AAD] text-xs font-black transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <Video className="w-4 h-4 shrink-0" />
                  <span>{interviewTr.joinInterviewBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <>

      {/* 2.5 REPORT & ATTENDANCE SUBMISSION NOTIFICATION BANNER — Displayed ONLY if acceptedApps.length > 0 */}
      {acceptedApps.length > 0 && (!hasDailyAttendanceToday || !hasMonthlyReportSubmitted) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#004AAD] border-2 border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in shadow-md">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] shrink-0 mt-0.5 shadow-xs">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-[#004AAD] dark:text-white block">
                Daily &amp; Monthly Reporting Notification
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#004AAD] dark:text-white mt-0.5 leading-relaxed">
                {!hasDailyAttendanceToday && !hasMonthlyReportSubmitted
                  ? (extraTr.missingBothNotification || 'Submissions Required: You have not yet submitted your daily attendance or monthly evaluation report today. Prompt submission ensures timely disbursement.')
                  : !hasDailyAttendanceToday
                  ? (extraTr.missingDailyNotification || 'Daily Attendance Pending: You have not submitted your daily session attendance & screenshot proof for today yet.')
                  : (extraTr.missingMonthlyNotification || 'Monthly Report Pending: Your formal academic evaluation report is due for this cycle.')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
            {!hasDailyAttendanceToday && (
              <button
                type="button"
                onClick={() => selectDesk('daily-attendance', { scrollToPanel: true })}
                className="px-3.5 py-2 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] border border-[#004AAD] dark:border-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                {extraTr.submitDailyBtn || 'Submit Daily Attendance'}
              </button>
            )}
            {!hasMonthlyReportSubmitted && (
              <button
                type="button"
                onClick={() => selectDesk('submit-report', { scrollToPanel: true })}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#004AAD] border-2 border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                {extraTr.submitMonthlyBtn || 'Submit Monthly Report'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation Tabs - Clean typography, brand Blue & White */}
      <div className="flex flex-wrap items-center justify-between border-b-2 border-[#004AAD] dark:border-white gap-2 sm:gap-4 pb-1 w-full max-w-full min-w-0">
        <div className="flex flex-wrap gap-2 sm:gap-4 min-w-0 max-w-full">
        <button
          id="tutor-tab-jobs"
          type="button"
          aria-current={activeTab === 'jobs' ? 'page' : undefined}
          onClick={() => selectDesk('jobs')}
          className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'jobs'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <span>{pt.tabJobs}</span>
          {acceptedApps.filter(a => a.serviceFeeStatus !== 'approved').length > 0 && (
            <span className="px-2 py-0.5 text-xs rounded-full bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] font-extrabold animate-pulse">
              {extraTr.placementActionRequired || 'Placement Action Required'}
            </span>
          )}
          {pendingApps.length > 0 && (
            <span className="px-2 py-0.5 text-xs rounded-full bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white font-bold border border-[#004AAD] dark:border-white">
              {pendingApps.length} {pt.pendingTutor || 'Under Review'}
            </span>
          )}
        </button>

        {/* Daily Attendance Submission Tab */}
        <button
          id="tutor-tab-attendance"
          type="button"
          aria-current={activeTab === 'daily-attendance' ? 'page' : undefined}
          onClick={() => selectDesk('daily-attendance')}
          className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'daily-attendance'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-[#004AAD] dark:text-white" />
          <span>{cardTr.tabDailyAttendance || 'Daily Attendance Submission'}</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white font-bold border border-[#004AAD] dark:border-white">
            &le; 2MB
          </span>
        </button>

        <button
          id="tutor-tab-report"
          type="button"
          aria-current={activeTab === 'submit-report' ? 'page' : undefined}
          onClick={() => selectDesk('submit-report')}
          className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'submit-report'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <span>{pt.tabSubmitReport} (PDF)</span>
        </button>

        <button
          id="tutor-tab-history"
          type="button"
          aria-current={activeTab === 'history' ? 'page' : undefined}
          onClick={() => selectDesk('history')}
          className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'history'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <span>{pt.tabReportHistory}</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white font-bold border border-[#004AAD] dark:border-white">
            {myReports.length}
          </span>
        </button>

        {/* Payouts & Receipts Tab */}
        <button
          id="tutor-tab-payouts"
          type="button"
          aria-current={activeTab === 'payouts' ? 'page' : undefined}
          onClick={() => selectDesk('payouts')}
          className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'payouts'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <span>{pt.tabPayouts}</span>
          {myPayouts.length > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white font-bold border border-[#004AAD] dark:border-white">
              {myPayouts.length}
            </span>
          )}
        </button>

        {/* Recent Highest Academic Qualification Documents Desk Tab */}
        <button
          id="tutor-tab-qualifications"
          type="button"
          aria-current={activeTab === 'qualifications' ? 'page' : undefined}
          title="Recent Highest Academic Qualification Documents"
          onClick={() => selectDesk('qualifications')}
          className={`pb-4 px-2 sm:px-4 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer min-w-0 max-w-full ${
            activeTab === 'qualifications'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-[#004AAD] dark:text-white shrink-0" />
          <span className="truncate max-w-[210px] sm:max-w-[320px] lg:max-w-none">Recent Highest Academic Qualification Documents</span>
        </button>

        {/* Resign from Placement Tab (Requirement 4) */}
        <button
          id="tutor-tab-resignation"
          type="button"
          aria-current={activeTab === 'resignation' ? 'page' : undefined}
          onClick={() => selectDesk('resignation')}
          className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'resignation'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <AlertCircle className="w-4 h-4 text-[#004AAD] dark:text-white" />
          <span>{deskT.tabResignedTutors}</span>
        </button>

        <button
          id="tutor-tab-support"
          type="button"
          aria-current={activeTab === 'support' ? 'page' : undefined}
          onClick={() => selectDesk('support')}
          className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'support'
              ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
              : 'border-transparent text-[#004AAD] dark:text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4 text-[#004AAD] dark:text-white shrink-0" />
          <span>{cardTr.inquiriesAndGuidance || getDeskDisplayLabel('tutor', 'support')}</span>
          {repliedTutorInquiriesCount > 0 && (
            <span className="px-2 py-0.5 text-xs rounded-full bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] font-extrabold">
              <bdi>{repliedTutorInquiriesCount}</bdi>
            </span>
          )}
        </button>

        {myActiveAssignments.length > 0 && (
          <button
            id="tutor-tab-online-tutoring"
            type="button"
            aria-current={activeTab === 'online_tutoring' ? 'page' : undefined}
            onClick={() => selectDesk('online_tutoring')}
            className={`pb-4 px-2 sm:px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'online_tutoring'
                ? 'border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
                : 'border-transparent text-[#004AAD] dark:text-white'
            }`}
          >
            <Video className="w-4 h-4 shrink-0" />
            <span>Online Tutoring Desk</span>
            <span className="px-2 py-0.5 text-xs rounded-full bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] font-extrabold animate-pulse">
              {myActiveAssignments.length}
            </span>
          </button>
        )}
        </div>

        <DeskCopyLinkButton
          isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG[activeTab]}
          onCopy={() => handleCopyTutorDeskLink(activeTab)}
          deskLabel={getDeskDisplayLabel('tutor', activeTab)}
          className="mb-2"
        />
      </div>

      {/* Pending 1-Click Job Application Banner from Public Website Dual-Flow Modal */}
      {pendingApplyJobId && (() => {
        const targetJob = jobs.find(j => String(j.id) === String(pendingApplyJobId));
        if (!targetJob) return null;
        const alreadyApplied = myApplications.some(a => String(a.jobId) === String(targetJob.id));
        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#004AAD] text-white border-2 border-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#004AAD] text-[10px] font-black uppercase tracking-wider mb-1">
                Selected Job Placement Ready
              </span>
              <h4 className="text-base font-black text-white">
                {targetJob.title} ({targetJob.grade} • {targetJob.location})
              </h4>
              <p className="text-xs text-white/95">
                Subject: {targetJob.subject} • Schedule: {targetJob.schedule}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {alreadyApplied ? (
                <span className="px-4 py-2 rounded-xl bg-white text-[#004AAD] text-xs font-black">
                  ✓ Application Already Submitted
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    handleApplyClick(targetJob);
                    try {
                      localStorage.removeItem('ador_pending_apply_job_id');
                      localStorage.removeItem('ador_pending_apply_job_title');
                    } catch {}
                    setPendingApplyJobId('');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-white text-[#004AAD] text-xs font-black uppercase tracking-wider cursor-pointer active:opacity-75 shadow-sm"
                >
                  Confirm 1-Click Application Now
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('ador_pending_apply_job_id');
                    localStorage.removeItem('ador_pending_apply_job_title');
                  } catch {}
                  setPendingApplyJobId('');
                }}
                className="px-3 py-2 rounded-xl bg-[#004AAD] text-white border border-white text-xs font-bold cursor-pointer active:opacity-75"
              >
                Dismiss
              </button>
            </div>
          </div>
        );
      })()}

      {/* TAB 1: TUTORING JOBS & SERVICE FEE FLOW */}
      {activeTab === 'jobs' && (
        <div
          data-desk-panel={TUTOR_DESK_TO_SLUG.jobs}
          data-desk-label={getDeskDisplayLabel('tutor', 'jobs')}
          {...deskContextHandlers}
          className="space-y-8"
        >
          <div className="bg-white dark:bg-[#004AAD] rounded-2xl px-5 py-4 border-2 border-[#004AAD] dark:border-white shadow-xs flex flex-wrap items-center justify-between gap-3 text-[#004AAD] dark:text-white">
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-[#004AAD] dark:text-white">
                {pt.jobBoardTitle || pt.tabJobs}
              </h3>
              <p className="text-xs text-[#004AAD] dark:text-white">
                {pt.jobBoardSubtitle}
              </p>
            </div>
            <DeskCopyLinkButton
              isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.jobs}
              onCopy={() => handleCopyTutorDeskLink('jobs')}
              deskLabel={getDeskDisplayLabel('tutor', 'jobs')}
            />
          </div>

          {/* SECTION 1: MY ACTIVE APPLICATIONS & STATUS BOARD */}
          {myApplications.length > 0 && (
            <div className="bg-white dark:bg-[#004AAD] rounded-2xl p-5 sm:p-6 border-2 border-[#004AAD] dark:border-white space-y-4 shadow-xs text-[#004AAD] dark:text-white">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#004AAD] dark:text-white">
                    {cardTr.myApplicationsTitle} ({myApplications.length})
                  </h3>
                  <p className="text-xs text-[#004AAD] dark:text-white">
                    {cardTr.myApplicationsSubtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {myApplications.map((app) => {
                  const job = findJobForApplication(app);
                  const locJob = job ? getLocalizedJob(job, language) : null;
                  const isApproved = app.status === 'approved';
                  const isPending = app.status === 'pending';
                  const isDeclined = app.status === 'declined';

                  return (
                    <div 
                      key={app.id} 
                      className="p-4 rounded-xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] shadow-xs transition-all text-[#004AAD] dark:text-white"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-[#004AAD] dark:text-white text-sm sm:text-base">
                              {locJob ? locJob.title : app.jobTitle}
                            </h4>
                            {(locJob || job) && (
                              <span className="text-[11px] font-semibold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white px-2 py-0.5 rounded-full">
                                {locJob ? locJob.grade : job?.grade}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#004AAD] dark:text-white flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 shrink-0" /> {getLocalizedJobCardNotice('appliedDatePrefix', language)} <strong>{getLocalizedDate(app.appliedDate, language)}</strong></span>
                            {(locJob?.location || job?.location) && <span className="inline-flex items-center gap-1">&bull; <MapPin className="w-3.5 h-3.5 shrink-0" /> {locJob ? locJob.location : job?.location}</span>}
                          </p>
                        </div>

                        {/* Status Badges */}
                        <div className="flex items-center gap-2">
                          {isPending && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                              <Clock className="w-3.5 h-3.5 animate-spin" />
                              <span>{pt.statusAppliedReview}</span>
                            </span>
                          )}
                          {isApproved && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] border border-[#004AAD] dark:border-white">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{pt.statusPlacementApproved}</span>
                            </span>
                          )}
                          {isDeclined && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{pt.statusDeclined}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Explanation Helper */}
                      {isPending && (
                        <div className="mt-3 p-3 rounded-xl bg-white dark:bg-[#004AAD] border border-[#004AAD] dark:border-white text-xs text-[#004AAD] dark:text-white flex items-start gap-2.5">
                          <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>
                            {getLocalizedJobCardNotice('applicationReceivedNotice', language)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* SECTION 2: ACCEPTED PLACEMENTS & SERVICE FEE FEE SELECTION (Option 1: 60% vs Option 2: 23%) */}
          {acceptedApps.length > 0 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-[#004AAD] dark:text-white">
                  {cardTr.acceptedPlacementsTitle}
                </h3>
                <p className="text-xs text-[#004AAD] dark:text-white">
                  {cardTr.acceptedPlacementsSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {acceptedApps.map((app) => {
                  const matchedJob = findJobForApplication(app);
                  const estMonthly = resolveJobPlacementFee(matchedJob, app.jobTitle);
                  const job: TutoringJob = matchedJob || {
                    id: app.jobId || app.id,
                    title: app.jobTitle,
                    subject: 'Academic Tutoring',
                    grade: 'Assigned Grade',
                    location: 'Addis Ababa',
                    schedule: 'Per Agreement',
                    rate: `${estMonthly.toLocaleString()} ETB / month`,
                    monthlyEstimate: estMonthly,
                    postedDate: app.appliedDate,
                    description: app.jobTitle,
                    status: 'open',
                  };
                  const locJob = getLocalizedJob(job, language);

                  const downpayment60 = Math.round(estMonthly * 0.60);
                  const monthly23 = Math.round(estMonthly * 0.23);

                  const currentChoice: '60_percent_first_month' | '23_percent_monthly' | undefined =
                    selectedChoices[app.id] || app.serviceFeeChoice;
                  const isVerified = app.serviceFeeStatus === 'approved';
                  const mergedSignedForCard = getMergedSignedContract(app);
                  const isContractRejected =
                    app.serviceFeeStatus === 'rejected' ||
                    mergedSignedForCard?.contractStatus === 'rejected';
                  const effectiveCardChoice = currentChoice || mergedSignedForCard?.choiceKey;
                  const hasSignedArtifact = Boolean(
                    mergedSignedForCard &&
                    (mergedSignedForCard.signatureDataUrl || mergedSignedForCard.contractPdfUrl) &&
                    !isContractRejected &&
                    (!mergedSignedForCard.choiceKey || !effectiveCardChoice || mergedSignedForCard.choiceKey === effectiveCardChoice)
                  );
                  const has60PaymentProof = Boolean(
                    (app.serviceFeeReceiptUrl || '').trim() &&
                    (app.serviceFeeReference || '').trim()
                  );
                  const isPendingAdmin =
                    app.serviceFeeStatus === 'pending_verification' &&
                    hasSignedArtifact &&
                    (effectiveCardChoice !== '60_percent_first_month' || has60PaymentProof);

                  return (
                    <div key={app.id} className="bg-white dark:bg-[#004AAD] rounded-2xl p-4 sm:p-6 border-2 border-[#004AAD] dark:border-white shadow-md text-[#004AAD] dark:text-white min-w-0 max-w-full overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b-2 border-[#004AAD] dark:border-white gap-3 min-w-0">
                        <div className="min-w-0 flex-1">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white uppercase tracking-wide max-w-full whitespace-normal text-left">
                            {pt.statusPlacementApproved}
                          </span>
                          <h4 className="text-base sm:text-lg font-bold text-[#004AAD] dark:text-white mt-1 break-words">{locJob.title || app.jobTitle}</h4>
                          <p className="text-xs text-[#004AAD] dark:text-white break-words">
                            <strong>Placement Monthly Tutoring Fee: {estMonthly.toLocaleString()} ETB / month</strong> &bull; 60% Option: <strong>{downpayment60.toLocaleString()} ETB</strong> &bull; 23% Option: <strong>{monthly23.toLocaleString()} ETB/mo</strong>
                          </p>
                        </div>

                        {isVerified && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white max-w-full whitespace-normal text-left leading-tight self-start sm:self-auto">
                            <CheckCircle2 className="w-4 h-4 shrink-0" /> <span>{pt.contractActiveTitle}</span>
                          </span>
                        )}
                        {isPendingAdmin && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white animate-pulse max-w-full whitespace-normal text-left leading-tight self-start sm:self-auto">
                            <Clock className="w-4 h-4 shrink-0" /> <span>{pt.receiptUnderReviewTitle}</span>
                          </span>
                        )}
                      </div>

                      {isVerified ? (
                        <div className="mt-4 p-4 bg-white dark:bg-[#004AAD] rounded-xl border-2 border-[#004AAD] dark:border-white text-xs sm:text-sm text-[#004AAD] dark:text-white flex flex-col gap-3">
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold">{pt.contractActiveTitle}</p>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-[#004AAD] text-white dark:bg-white dark:text-[#004AAD]">
                                  Contract Approved
                                </span>
                              </div>
                              <p className="text-xs mt-1">
                                {pt.contractActiveDesc} Selected Model:{' '}
                                <strong>
                                  {app.serviceFeeChoice === '60_percent_first_month'
                                    ? `${pt.option60Title} (${downpayment60.toLocaleString()} ETB)`
                                    : app.serviceFeeChoice === '23_percent_monthly'
                                      ? `${pt.option23Title} (${monthly23.toLocaleString()} ETB/mo)`
                                      : 'Not specified'}
                                </strong>
                                .
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#004AAD]/20 dark:border-white/20">
                            {(() => {
                              const mergedSigned = getMergedSignedContract(app);
                              const hasSignedArtifact = Boolean(
                                mergedSigned && (mergedSigned.signatureDataUrl || mergedSigned.contractPdfUrl)
                              );
                              if (!mergedSigned || !hasSignedArtifact) {
                                return (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold">
                                    Contract Status: Not Yet Signed
                                  </span>
                                );
                              }
                              return (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveAgreementModal({
                                        appId: app.id,
                                        jobTitle: app.jobTitle,
                                        chosenOption:
                                          mergedSigned.choiceKey ||
                                          app.serviceFeeChoice ||
                                          '23_percent_monthly',
                                        monthlySalary: estMonthly,
                                        readOnly: true,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#004AAD] text-white dark:bg-white dark:text-[#004AAD] text-xs font-bold cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" /> View Signed Contract
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadSignedContractFile({
                                        ...mergedSigned,
                                        monthlySalary: mergedSigned.monthlySalary || estMonthly,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] dark:bg-[#004AAD] dark:text-white dark:border-white text-xs font-bold cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" /> Download Signed Contract PDF
                                  </button>
                                </>
                              );
                            })()}
                            {app.serviceFeeReceiptUrl && (
                              <button
                                type="button"
                                onClick={() => onViewReceipt(app.serviceFeeReceiptUrl!, {
                                  payerOrStudent: getLocalizedPersonName(tutor.name, language),
                                  amount: app.serviceFeeChoice === '60_percent_first_month' ? downpayment60 : monthly23,
                                  monthOrPurpose: 'Tutoring Placement Service Fee',
                                  status: 'Approved',
                                })}
                                className="inline-flex items-center gap-1 text-xs font-bold underline cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" /> {pt.viewApprovedReceiptBtn}
                              </button>
                            )}
                          </div>
                        </div>
                      ) : isPendingAdmin ? (
                        <div className="mt-4 p-4 bg-white dark:bg-[#004AAD] rounded-xl border-2 border-[#004AAD] dark:border-white text-xs sm:text-sm text-[#004AAD] dark:text-white flex flex-col gap-3">
                          <div className="flex items-start gap-3">
                            <Clock className="w-5 h-5 shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold">{pt.receiptUnderReviewTitle}</p>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-[#004AAD] text-white dark:bg-white dark:text-[#004AAD]">
                                  Pending Admin Review
                                </span>
                              </div>
                              <p className="text-xs mt-1">
                                {pt.receiptUnderReviewDesc} Chosen Model:{' '}
                                <strong>
                                  {app.serviceFeeChoice === '60_percent_first_month'
                                    ? `${pt.option60Title} (${downpayment60.toLocaleString()} ETB)`
                                    : app.serviceFeeChoice === '23_percent_monthly'
                                      ? `${pt.option23Title} (${monthly23.toLocaleString()} ETB/mo)`
                                      : 'Not specified'}
                                </strong>
                                . Ador Executive Admin will review your signed contract shortly.
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#004AAD]/20 dark:border-white/20">
                            {(() => {
                              const mergedSigned = getMergedSignedContract(app);
                              const hasSignedArtifact = Boolean(
                                mergedSigned && (mergedSigned.signatureDataUrl || mergedSigned.contractPdfUrl)
                              );
                              if (!mergedSigned || !hasSignedArtifact) {
                                return (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold">
                                    Contract Status: Not Yet Signed
                                  </span>
                                );
                              }
                              return (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveAgreementModal({
                                        appId: app.id,
                                        jobTitle: app.jobTitle,
                                        chosenOption:
                                          mergedSigned.choiceKey ||
                                          app.serviceFeeChoice ||
                                          '23_percent_monthly',
                                        monthlySalary: estMonthly,
                                        readOnly: true,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#004AAD] text-white dark:bg-white dark:text-[#004AAD] text-xs font-bold cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" /> View Signed Contract
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadSignedContractFile({
                                        ...mergedSigned,
                                        monthlySalary: mergedSigned.monthlySalary || estMonthly,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] dark:bg-[#004AAD] dark:text-white dark:border-white text-xs font-bold cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" /> Download Signed Contract PDF
                                  </button>
                                </>
                              );
                            })()}
                            {app.serviceFeeReceiptUrl && (
                              <button
                                type="button"
                                onClick={() => onViewReceipt(app.serviceFeeReceiptUrl!, {
                                  payerOrStudent: getLocalizedPersonName(tutor.name, language),
                                  amount: app.serviceFeeChoice === '60_percent_first_month' ? downpayment60 : monthly23,
                                  method: app.serviceFeeMethod,
                                  reference: app.serviceFeeReference,
                                  monthOrPurpose: 'Tutoring Placement Service Fee',
                                  status: 'Pending Verification',
                                })}
                                className="inline-flex items-center gap-1 text-xs font-bold underline cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" /> {pt.viewUploadedReceiptBtn}
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        /* Interactive 60% vs 23% Choice Form */
                        <div className="mt-5 space-y-4">
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#004AAD] dark:text-white" data-i18n="selectFeeModelTitle">
                            {pt.selectFeeModelTitle} (Based on {estMonthly.toLocaleString()} ETB Monthly Placement Fee)
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Option 1: 60% Downpayment */}
                            <div
                              role="radio"
                              aria-checked={currentChoice === '60_percent_first_month'}
                              tabIndex={0}
                              onClick={() => setSelectedChoices(prev => ({ ...prev, [app.id]: '60_percent_first_month' }))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedChoices(prev => ({ ...prev, [app.id]: '60_percent_first_month' }));
                                }
                              }}
                              className={`cursor-pointer rounded-2xl p-4 border-2 transition-all block ${
                                currentChoice === '60_percent_first_month'
                                  ? 'bg-[#004AAD] dark:bg-white border-white dark:border-[#004AAD] text-white dark:text-[#004AAD] shadow-md'
                                  : 'bg-white dark:bg-[#004AAD] border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name={`choice-${app.id}`}
                                    checked={currentChoice === '60_percent_first_month'}
                                    onChange={() => setSelectedChoices(prev => ({ ...prev, [app.id]: '60_percent_first_month' }))}
                                    className="accent-[#004AAD]"
                                  />
                                  <h5
                                    className="text-sm font-bold"
                                    data-i18n="option60Title"
                                  >
                                    {pt.option60Title}
                                  </h5>
                                </div>
                                <span
                                  className={`text-xs font-bold px-2 py-0.5 rounded border ${
                                    currentChoice === '60_percent_first_month'
                                      ? 'bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border-[#004AAD] dark:border-white'
                                      : 'bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] border-white dark:border-[#004AAD]'
                                  }`}
                                  data-i18n="option60Badge"
                                >
                                  {pt.option60Badge}
                                </span>
                              </div>
                              <p
                                className="text-xs mt-2 leading-relaxed"
                                data-i18n="option60Desc"
                              >
                                {pt.option60Desc}
                              </p>
                              <div
                                className={`mt-3 pt-2 border-t flex items-baseline justify-between ${
                                  currentChoice === '60_percent_first_month'
                                    ? 'border-white dark:border-[#004AAD]'
                                    : 'border-[#004AAD] dark:border-white'
                                }`}
                              >
                                <span
                                  className="text-xs font-semibold"
                                  data-i18n="requiredAmount"
                                >
                                  60% of {estMonthly.toLocaleString()} ETB:
                                </span>
                                <span className="text-sm font-extrabold">
                                  {downpayment60.toLocaleString()} ETB
                                </span>
                              </div>
                            </div>

                            {/* Option 2: 23% Monthly */}
                            <div
                              role="radio"
                              aria-checked={currentChoice === '23_percent_monthly'}
                              tabIndex={0}
                              onClick={() => setSelectedChoices(prev => ({ ...prev, [app.id]: '23_percent_monthly' }))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedChoices(prev => ({ ...prev, [app.id]: '23_percent_monthly' }));
                                }
                              }}
                              className={`cursor-pointer rounded-2xl p-4 border-2 transition-all block ${
                                currentChoice === '23_percent_monthly'
                                  ? 'bg-[#004AAD] dark:bg-white border-white dark:border-[#004AAD] text-white dark:text-[#004AAD] shadow-md'
                                  : 'bg-white dark:bg-[#004AAD] border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name={`choice-${app.id}`}
                                    checked={currentChoice === '23_percent_monthly'}
                                    onChange={() => setSelectedChoices(prev => ({ ...prev, [app.id]: '23_percent_monthly' }))}
                                    className="accent-[#004AAD]"
                                  />
                                  <h5
                                    className="text-sm font-bold"
                                    data-i18n="option23Title"
                                  >
                                    {pt.option23Title}
                                  </h5>
                                </div>
                                <span
                                  className={`text-xs font-bold px-2 py-0.5 rounded border ${
                                    currentChoice === '23_percent_monthly'
                                      ? 'bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border-[#004AAD] dark:border-white'
                                      : 'bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] border-white dark:border-[#004AAD]'
                                  }`}
                                  data-i18n="option23Badge"
                                >
                                  {pt.option23Badge}
                                </span>
                              </div>
                              <p
                                className="text-xs mt-2 leading-relaxed"
                                data-i18n="option23Desc"
                              >
                                {pt.option23Desc}
                              </p>
                              <div
                                className={`mt-3 pt-2 border-t flex items-baseline justify-between ${
                                  currentChoice === '23_percent_monthly'
                                    ? 'border-white dark:border-[#004AAD]'
                                    : 'border-[#004AAD] dark:border-white'
                                }`}
                              >
                                <span
                                  className="text-xs font-semibold"
                                  data-i18n="monthlyAmount"
                                >
                                  23% of {estMonthly.toLocaleString()} ETB:
                                </span>
                                <span className="text-sm font-extrabold">
                                  {monthly23.toLocaleString()} ETB / mo
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* MANDATORY REQUIREMENT: Read and Sign the 6-Page Employment Agreement for BOTH 60% and 23% options */}
                          {!currentChoice ? (
                            <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white text-xs sm:text-sm font-semibold">
                              Selected Payment Model: <strong>Not specified</strong>. Please select either <strong>Option 1 (60% First Month)</strong> or <strong>Option 2 (23% Monthly)</strong> above to review your 6-page Employment Agreement and proceed.
                            </div>
                          ) : (
                            <>
                              {(() => {
                                const signed = getMergedSignedContract(app);
                                const isRejectedContract =
                                  app.serviceFeeStatus === 'rejected' || signed?.contractStatus === 'rejected';
                                const hasSignedArtifact = Boolean(
                                  signed && (signed.signatureDataUrl || signed.contractPdfUrl)
                                );
                                const has60ReceiptReady = Boolean(
                                  (app.serviceFeeReceiptUrl || serviceFeeReceipts[app.id] || '').trim() &&
                                  (app.serviceFeeReference || serviceFeeRefs[app.id] || '').trim()
                                );
                                const isSignedForCurrentOption =
                                  hasSignedArtifact &&
                                  !isRejectedContract &&
                                  (!signed?.choiceKey || signed.choiceKey === currentChoice);
                                const cardTexts = getLocalizedAgreementCardTexts(language as SupportedLanguage, {
                                  isSigned: isSignedForCurrentOption,
                                  chosenOption: currentChoice,
                                  agreementNo: signed?.agreementNo,
                                  fullName: signed?.fullName,
                                  signedDate: signed?.signedDate,
                                  cbeAccountNo: signed?.cbeAccountNo,
                                  cbeAccountHolderName: signed?.cbeAccountHolderName,
                                  telebirrPhone: signed?.telebirrPhone,
                                  abyssiniaAccount: signed?.abyssiniaAccount,
                                });
                                return (
                                  <div className="ador-agreement-notice-card p-3.5 sm:p-5 rounded-2xl border-2 border-white bg-[#004AAD] text-white shadow-md transition-all space-y-3 min-w-0 max-w-full overflow-hidden">
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 min-w-0">
                                      <div className="space-y-1.5 min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                                          <span className="p-1.5 rounded-lg bg-[#004AAD] border border-white text-white shrink-0">
                                            <FileText className="w-4 h-4 text-white" />
                                          </span>
                                          <h5 className="text-white font-bold text-sm break-words min-w-0" data-i18n="agreementCardTitle">
                                            {cardTexts.cardTitle}
                                          </h5>
                                          {isRejectedContract && (
                                            <span className="px-2 py-0.5 rounded-md bg-white text-[#004AAD] text-[10px] font-black uppercase max-w-full whitespace-normal text-left">
                                              Rejected — Please Re-sign
                                            </span>
                                          )}
                                          {!isRejectedContract && isSignedForCurrentOption && signed && (
                                            <span className="px-2 py-0.5 rounded-md bg-white text-[#004AAD] text-[10px] font-black uppercase max-w-full whitespace-normal text-left">
                                              {app.serviceFeeStatus === 'approved' || signed.contractStatus === 'approved'
                                                ? 'Approved'
                                                : currentChoice === '60_percent_first_month' && !has60ReceiptReady
                                                  ? 'Contract Signed — Upload Payment Receipt Below'
                                                  : 'Pending Review'}
                                            </span>
                                          )}
                                          {!isSignedForCurrentOption && !isRejectedContract && (
                                            <span className="px-2 py-0.5 rounded-md bg-white text-[#004AAD] text-[10px] font-black uppercase max-w-full whitespace-normal text-left">
                                              Not Yet Signed
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-white text-xs leading-relaxed break-words" data-i18n="agreementCardDesc">
                                          {cardTexts.cardDesc}
                                        </p>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0 max-w-full">
                                        <button
                                          type="button"
                                          onClick={() => setActiveAgreementModal({
                                            appId: app.id,
                                            jobTitle: app.jobTitle,
                                            chosenOption: currentChoice,
                                            monthlySalary: estMonthly,
                                            readOnly: isSignedForCurrentOption && signed?.choiceKey === currentChoice,
                                          })}
                                          className="ador-agreement-cta-btn px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer bg-white text-[#004AAD] border border-[#004AAD] max-w-full whitespace-normal text-center leading-tight"
                                          data-i18n="agreementCardBtn"
                                        >
                                          {isSignedForCurrentOption && signed?.choiceKey === currentChoice ? (
                                            <>
                                              <Eye className="w-3.5 h-3.5 text-[#004AAD] shrink-0" />
                                              <span>{cardTexts.btnText}</span>
                                            </>
                                          ) : (
                                            <>
                                              <FileText className="w-3.5 h-3.5 text-[#004AAD] shrink-0" />
                                              <span>
                                                {isRejectedContract
                                                  ? 'Re-Sign Contract'
                                                  : currentChoice === '60_percent_first_month'
                                                    ? 'Sign 60% Contract'
                                                    : 'Sign 23% Contract'}
                                              </span>
                                            </>
                                          )}
                                        </button>
                                        {hasSignedArtifact && signed && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              downloadSignedContractFile({
                                                ...signed,
                                                monthlySalary: signed.monthlySalary || estMonthly,
                                              })
                                            }
                                            className="px-3 py-2.5 rounded-xl text-xs font-extrabold bg-[#004AAD] text-white border border-white hover:bg-white hover:text-[#004AAD] transition inline-flex items-center justify-center gap-1.5 cursor-pointer max-w-full whitespace-normal text-center leading-tight"
                                          >
                                            <Download className="w-3.5 h-3.5 shrink-0" />
                                            <span>Download Signed PDF</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()}

                              {/* DEDICATED 23% / 60% SERVICE FEE PAYMENT PROOF SUBMISSION DESK (Strict Two-Tone Light & Dark Mode) */}
                              {(() => {
                                const signedDeskRecord = getMergedSignedContract(app);
                                const isSigned =
                                  Boolean(
                                    signedDeskRecord &&
                                      (signedDeskRecord.signatureDataUrl || signedDeskRecord.contractPdfUrl) &&
                                      (!signedDeskRecord.choiceKey || signedDeskRecord.choiceKey === currentChoice)
                                  ) &&
                                  app.serviceFeeStatus !== 'rejected' &&
                                  signedDeskRecord?.contractStatus !== 'rejected';
                                const formCardTexts = getLocalizedAgreementCardTexts(language as SupportedLanguage, {
                                  isSigned,
                                  chosenOption: currentChoice,
                                });
                                const is23Tier = currentChoice === '23_percent_monthly';

                            if (is23Tier) {
                              return (
                                <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-[#004AAD] border-2 border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white space-y-4 shadow-xs min-w-0 max-w-full overflow-hidden">
                                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#004AAD] dark:border-white pb-3 min-w-0">
                                    <div className="min-w-0 flex-1">
                                      <span className="inline-block px-2.5 py-0.5 rounded bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-[10px] font-black uppercase tracking-wider mb-1 max-w-full whitespace-normal break-words text-left">
                                        23% CONTRACT TIER DESK • {isSigned ? 'AGREEMENT SIGNED ✓' : 'SIGN AGREEMENT FIRST'}
                                      </span>
                                      <h5 className="text-sm sm:text-base font-black text-[#004AAD] dark:text-white break-words">
                                        {language === 'am' ? 'የ23% ወርሃዊ የአገልግሎት ክፍያ ስምምነት ማረጋገጫ' : language === 'om' ? 'Mirkaneessa Waliigaltee Kaffaltii Tajaajilaa Ji’aa 23%' : '23% Monthly Tier Placement Confirmation'}
                                      </h5>
                                      <p className="text-xs text-[#004AAD] dark:text-white mt-0.5 font-medium break-words">
                                        {language === 'am' 
                                          ? `የ23% ወርሃዊ ክፍያ አማራጭን መርጠዋል (${monthly23.toLocaleString()} ETB / በወር)። ከላይ ያለውን የ6-ገጽ ስምምነት ከፈረሙ በኋላ ማረጋገጫዎን ማስገባት ይችላሉ (ምንም የክፍያ ደረሰኝ ፎቶ አያስፈልግም)።` 
                                          : language === 'om' 
                                          ? `Filannoo kaffaltii ji’aa 23% (${monthly23.toLocaleString()} ETB / ji’aan) filattaniittu. Waliigaltee fuula 6 mallatteessitanii booda mirkaneessuu dandeessu (suuraa nagahee hin barbaachisu).` 
                                          : `You selected the 23% monthly payment tier (${monthly23.toLocaleString()} ETB / month). After signing the 6-page contract above, submit your placement acceptance below (no payment screenshot required).`}
                                      </p>
                                    </div>
                                    <div className="px-3 py-1.5 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-xs font-black shrink-0 border border-[#004AAD] dark:border-white">
                                      {monthly23.toLocaleString()} ETB / mo
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleServiceFeeSubmit(app.id, estMonthly)}
                                    className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black text-white dark:text-[#004AAD] bg-[#004AAD] dark:bg-white border-2 border-[#004AAD] dark:border-white transition-colors shadow-sm cursor-pointer whitespace-normal text-center leading-snug"
                                  >
                                    {language === 'am' ? 'የ23% ወርሃዊ ቅጥር ስምምነት አረጋግጦ መላክ' : language === 'om' ? 'Mirkaneessi Waliigaltee Ji’aa 23% Erguu' : 'Submit 23% Monthly Placement Acceptance'}
                                  </button>
                                </div>
                              );
                            }

                            const deskTitle = language === 'am'
                              ? 'የ60% የመጀመሪያ ወር የአገልግሎት ክፍያ ክፍያ ማረጋገጫ ማስገቢያ ዴስክ'
                              : language === 'om'
                              ? 'Deeskii Galmee Ragaa Kaffaltii Kaffaltii Tajaajilaa Ji’a Duraa 60%'
                              : '60% First-Month Service Fee Payment Proof Submission Desk';
                            const deskSub = language === 'am'
                              ? `የ60% የመጀመሪያ ወር የአገልግሎት ክፍያ አማራጭን መርጠዋል (${downpayment60.toLocaleString()} ETB ከ ${estMonthly.toLocaleString()} ETB ክፍያ)። የክፍያ ደረሰኝ ፎቶ ከታች ያያይዙ።`
                              : language === 'om'
                              ? `Filannoo kaffaltii tajaajilaa ji’a duraa 60% filattaniittu (${downpayment60.toLocaleString()} ETB). Suuraa nagahee kaffaltii armaan gaditti maxxansaa.`
                              : `You elected the 60% first-month service fee tier (${downpayment60.toLocaleString()} ETB based on ${estMonthly.toLocaleString()} ETB placement fee). Upload your CBE payment screenshot and transaction reference below.`;

                            return (
                              <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-[#004AAD] border-2 border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white space-y-4 shadow-xs min-w-0 max-w-full overflow-hidden">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#004AAD] dark:border-white pb-3 min-w-0">
                                  <div className="min-w-0 flex-1">
                                    <span className="inline-block px-2.5 py-0.5 rounded bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-[10px] font-black uppercase tracking-wider mb-1 max-w-full whitespace-normal break-words text-left">
                                      60% CONTRACT TIER DESK • {isSigned ? 'STEP 2: AGREEMENT SIGNED ✓ — UPLOAD PAYMENT RECEIPT' : 'STEP 1: SIGN AGREEMENT ABOVE • STEP 2: UPLOAD PAYMENT RECEIPT'}
                                    </span>
                                    <h5 className="text-sm sm:text-base font-black text-[#004AAD] dark:text-white break-words">
                                      {deskTitle}
                                    </h5>
                                    <p className="text-xs text-[#004AAD] dark:text-white mt-0.5 font-medium break-words">
                                      {deskSub}
                                    </p>
                                  </div>
                                  <div className="px-3 py-1.5 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-xs font-black shrink-0 border border-[#004AAD] dark:border-white">
                                    {downpayment60.toLocaleString()} ETB
                                  </div>
                                </div>

                                <div className="p-3 bg-white dark:bg-[#004AAD] rounded-xl border-2 border-[#004AAD] dark:border-white text-xs flex flex-wrap items-center justify-between gap-2 text-[#004AAD] dark:text-white min-w-0">
                                  <span className="min-w-0 break-words">
                                    <strong data-i18n="bankTransferNoticeLabel">{formCardTexts.bankTransferNoticeLabel}</strong> <span data-i18n="bankAccountText">{formCardTexts.bankAccountText}</span>
                                  </span>
                                  <span className="text-[11px] font-bold break-words" data-i18n="bankTransferHint">
                                    {formCardTexts.bankTransferHint}
                                  </span>
                                </div>

                                {/* Inputs & Screenshot */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 min-w-0">
                                  <div className="min-w-0">
                                    <label className="block text-xs font-bold uppercase tracking-wider text-[#004AAD] dark:text-white mb-1" data-i18n="paymentMethodLabel">
                                      {formCardTexts.paymentMethodLabel} <span className="font-bold ml-1">*</span>
                                    </label>
                                    <select
                                      value={serviceFeeMethods[app.id] || 'Commercial Bank of Ethiopia (CBE)'}
                                      onChange={(e) => setServiceFeeMethods(prev => ({ ...prev, [app.id]: e.target.value }))}
                                      className="w-full min-w-0 px-3 py-2 text-xs rounded-xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white font-semibold focus:outline-none"
                                    >
                                      <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE: 1000164108035 — Frehiwot Sisay)</option>
                                      <option value="Telebirr">Telebirr (+251 961 173 718 — Frehiwot Sisay)</option>
                                      <option value="Bank of Abyssinia (BOA)">Bank of Abyssinia (247891072 — Frehiwot Sisay)</option>
                                    </select>
                                  </div>

                                  <div className="min-w-0">
                                    <label className="block text-xs font-bold uppercase tracking-wider text-[#004AAD] dark:text-white mb-1" data-i18n="txRefLabel">
                                      {formCardTexts.txRefLabel} <span className="font-bold ml-1">*</span>
                                    </label>
                                    <input
                                      type="text"
                                      value={serviceFeeRefs[app.id] || ''}
                                      onChange={(e) => setServiceFeeRefs(prev => ({ ...prev, [app.id]: e.target.value }))}
                                      placeholder={formCardTexts.txRefPlaceholder}
                                      className="w-full min-w-0 px-3 py-2 text-xs rounded-xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white placeholder:text-[#004AAD]/70 dark:placeholder:text-white/70 focus:outline-none"
                                    />
                                  </div>
                                </div>

                                {/* Receipt Screenshot Upload */}
                                <div className="min-w-0">
                                  <label className="block text-xs font-bold uppercase tracking-wider text-[#004AAD] dark:text-white mb-1.5" data-i18n="receiptScreenshotLabel">
                                    {formCardTexts.receiptScreenshotLabel} <span className="font-bold ml-1">*</span>
                                  </label>

                                  {serviceFeeReceipts[app.id] ? (
                                    <div className="flex flex-wrap items-center gap-2 p-2.5 bg-white dark:bg-[#004AAD] rounded-xl border-2 border-[#004AAD] dark:border-white text-[#004AAD] dark:text-white min-w-0">
                                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                                      <span className="text-xs font-bold flex-1 min-w-0 break-words" data-i18n="receiptAttachedText">
                                        {formCardTexts.receiptAttachedText}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setServiceFeeReceipts(prev => ({ ...prev, [app.id]: '' }))}
                                        title="Detach receipt image"
                                        className="ador-detach-btn px-2.5 py-1 rounded-lg bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border-[1.5px] border-[#004AAD] dark:border-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                                        data-i18n="changeImageText"
                                      >
                                        {formCardTexts.changeImageText}
                                      </button>
                                    </div>
                                  ) : (
                                    <label className="cursor-pointer flex flex-wrap items-center justify-center text-center gap-2 p-3.5 rounded-xl border-2 border-dashed border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] hover:bg-[#004AAD] hover:text-white dark:hover:bg-white dark:hover:text-[#004AAD] transition-colors text-[#004AAD] dark:text-white group">
                                      <Upload className="w-4 h-4 shrink-0" />
                                      <span className="text-xs font-bold break-words" data-i18n="attachScreenshotText">{formCardTexts.attachScreenshotText}</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleServiceFeeFileUpload(app.id, e)}
                                        className="hidden"
                                      />
                                    </label>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleServiceFeeSubmit(app.id, estMonthly)}
                                  className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black text-white dark:text-[#004AAD] bg-[#004AAD] dark:bg-white border-2 border-[#004AAD] dark:border-white transition-colors shadow-sm cursor-pointer whitespace-normal text-center leading-snug"
                                  data-i18n="submitProofBtnText"
                                >
                                  {formCardTexts.submitProofBtnText}
                                </button>
                              </div>
                            );
                          })()}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 3: AVAILABLE TUTORING JOBS BOARD (#004AAD Primary Theme/Background Color) */}
          <div className="bg-[#004AAD] text-white rounded-2xl p-4 sm:p-6 border-2 border-white shadow-xl space-y-6 min-w-0 max-w-full overflow-hidden">
            {(() => {
              const jobLabels = getJobCardTranslations(language);
              return (
                <>
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-white">{pt.jobBoardTitle} ({filteredJobs.length})</h3>
                      <p className="text-xs text-white">
                        {pt.jobBoardSubtitle}
                      </p>
                    </div>

                    {/* Search & Multi-Criteria Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 w-full lg:w-auto">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#004AAD]" />
                        <input
                          type="text"
                          placeholder={jobLabels.searchPlaceholder || pt.searchPlaceholder}
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#004AAD] bg-white text-[#004AAD] placeholder:text-[#004AAD]/70 font-semibold focus:ring-2 focus:ring-white focus:outline-none"
                        />
                      </div>

                      <select
                        value={filterSubject}
                        onChange={(e) => setFilterSubject(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-xl border border-[#004AAD] bg-white text-[#004AAD] font-semibold focus:outline-none"
                      >
                        <option value="all">{jobLabels.allSubjects}</option>
                        <option value="math">{getLocalizedSubject('Mathematics', language)}</option>
                        <option value="physics">{getLocalizedSubject('Physics', language)}</option>
                        <option value="chemistry">{getLocalizedSubject('Chemistry', language)}</option>
                        <option value="biology">{getLocalizedSubject('Biology', language)}</option>
                        <option value="english">{getLocalizedSubject('English', language)}</option>
                        <option value="science">{getLocalizedSubject('General Science', language)}</option>
                        <option value="coding">{getLocalizedSubject('Coding & ICT', language)}</option>
                      </select>

                      <select
                        value={filterLocation}
                        onChange={(e) => setFilterLocation(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-xl border border-[#004AAD] bg-white text-[#004AAD] font-semibold focus:outline-none"
                      >
                        <option value="all">{jobLabels.allLocations}</option>
                        <option value="bole">{getLocalizedLocation('Bole', language)}</option>
                        <option value="cmc">{getLocalizedLocation('CMC', language)}</option>
                        <option value="kazanchis">{getLocalizedLocation('Kazanchis', language)}</option>
                        <option value="old airport">{getLocalizedLocation('Old Airport', language)}</option>
                        <option value="sarbet">{getLocalizedLocation('Sarbet', language)}</option>
                        <option value="ayat">{getLocalizedLocation('Ayat', language)}</option>
                        <option value="gerji">{getLocalizedLocation('Gerji', language)}</option>
                        <option value="leb">{getLocalizedLocation('Lebu / Jemo', language)}</option>
                      </select>

                      <select
                        value={filterGrade}
                        onChange={(e) => setFilterGrade(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-xl border border-[#004AAD] bg-white text-[#004AAD] font-semibold focus:outline-none"
                      >
                        <option value="all">{jobLabels.allGrades}</option>
                        <option value="kg">{getLocalizedGrade('KG & Early Years', language)}</option>
                        <option value="primary">{getLocalizedGrade('Grades 1-6', language)}</option>
                        <option value="middle">{getLocalizedGrade('Grades 7-8', language)}</option>
                        <option value="high">{getLocalizedGrade('Grades 9-12', language)}</option>
                      </select>

                      <select
                        value={filterCurriculum}
                        onChange={(e) => setFilterCurriculum(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-xl border border-[#004AAD] bg-white text-[#004AAD] font-semibold focus:outline-none"
                      >
                        <option value="all">{jobLabels.allCurriculums}</option>
                        <option value="ethiopian">{getLocalizedCurriculum('Ethiopian National Curriculum', language)}</option>
                        <option value="cambridge">{getLocalizedCurriculum('Cambridge IGCSE', language)}</option>
                        <option value="ib">{getLocalizedCurriculum('International Baccalaureate (IB)', language)}</option>
                      </select>
                    </div>
                  </div>

                  {/* Jobs List Grid */}
                  {filteredJobs.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-center space-y-3">
                      <p className="text-sm font-extrabold">{jobLabels.emptyStateText}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setFilterSubject('all');
                          setFilterLocation('all');
                          setFilterGrade('all');
                          setFilterCurriculum('all');
                        }}
                        className="px-4 py-2 rounded-xl bg-[#004AAD] text-white border border-white text-xs font-bold cursor-pointer"
                      >
                        {jobLabels.resetFiltersBtn}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredJobs.map((job, idx) => {
                        const application = myApplications.find(a => doesAppMatchJob(a, job));
                        const locJob = getLocalizedJob(job, language);
                        const shortJobId = formatShortJobId(job.id, idx);
                        const rawGender = String(job.genderPreference || '').trim();
                        const displayGender = rawGender ? getLocalizedGenderPreference(rawGender, language) : '';
                        const displayRate = String(locJob.rate || job.rate || '').trim();
                        const rawPaymentModel = String(job.paymentModel || '').trim();
                        const showPaymentModel =
                          rawPaymentModel !== '' &&
                          rawPaymentModel.toLowerCase() !== displayRate.toLowerCase() &&
                          !(rawPaymentModel.toLowerCase() === 'company scale' && displayRate.toLowerCase().includes('company scale'));
                        const rawDeliveryMode = String(job.deliveryMode || '').trim();
                        const displayDeliveryMode = rawDeliveryMode ? getLocalizedDeliveryMode(rawDeliveryMode, language) : '';
                        const rawExperience = String(job.experience || '').trim();
                        const rawStatusBadge = String(job.statusBadge || '').trim();
                        const tutorsNeededCount = Number(job.tutorsNeeded || job.capacity || 0);
                        const hasApplied = !!application;
                        const isApproved = application?.status === 'approved';
                        const isPending = application?.status === 'pending';
                        const localizedCurriculumBadge = job.curriculum
                          ? getLocalizedCurriculum(job.curriculum, language)
                          : '';

                        return (
                          <div
                            key={job.id}
                            className={`job-board-card rounded-2xl p-5 border-2 transition-all flex flex-col justify-between bg-white text-[#004AAD] ${
                              isApproved 
                                ? 'border-[#004AAD] ring-2 ring-[#004AAD]' 
                                : isPending 
                                ? 'border-[#004AAD] ring-2 ring-[#004AAD]' 
                                : 'border-[#004AAD] hover:border-[#004AAD] shadow-md'
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="job-card-badge px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase bg-[#004AAD] text-white border border-[#004AAD] whitespace-nowrap">
                                    {shortJobId}
                                  </span>
                                  {locJob.grade && (
                                    <span className="job-card-badge px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-[#004AAD] border border-[#004AAD] break-words">
                                      {locJob.grade}
                                    </span>
                                  )}
                                  {localizedCurriculumBadge && (
                                    <span className="job-card-badge px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-[#004AAD] border border-[#004AAD] break-words">
                                      {localizedCurriculumBadge}
                                    </span>
                                  )}
                                  {rawStatusBadge && (
                                    <span className="job-card-badge px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase bg-[#004AAD] text-white border border-[#004AAD] break-words">
                                      {rawStatusBadge}
                                    </span>
                                  )}
                                  <span className="job-card-badge px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-[#004AAD] border border-[#004AAD] uppercase whitespace-nowrap">
                                    ● {job.status === 'assigned' ? jobLabels.statusAssigned : job.status === 'closed' ? jobLabels.statusClosed : jobLabels.statusOpen}
                                  </span>
                                </div>
                                {displayRate && (
                                  <span className="job-card-badge text-xs font-extrabold text-[#004AAD] bg-white px-2.5 py-0.5 rounded-full border border-[#004AAD] break-words">
                                    {displayRate}
                                  </span>
                                )}
                              </div>

                              <h4
                                className="job-card-title text-base font-extrabold text-[#004AAD] leading-snug mb-2 break-words"
                              >
                                {locJob.title}
                              </h4>

                              <div className="space-y-1.5 text-xs text-[#004AAD] mb-3">
                                {locJob.subject && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <BookOpen className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{pt.subjectLabel}:</strong> {locJob.subject}</span>
                                  </p>
                                )}
                                {locJob.location && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <MapPin className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{pt.locationLabel}:</strong> {locJob.location}</span>
                                  </p>
                                )}
                                {displayDeliveryMode && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <Award className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{jobLabels.deliveryMode || 'Tutoring Mode'}:</strong> {displayDeliveryMode}</span>
                                  </p>
                                )}
                                {locJob.schedule && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <Clock className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{pt.scheduleLabel}:</strong> {locJob.schedule}</span>
                                  </p>
                                )}
                                {showPaymentModel && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <Award className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{jobLabels.paymentModel || 'Payment Model'}:</strong> {rawPaymentModel}</span>
                                  </p>
                                )}
                                {Number(job.monthlyEstimate || 0) > 0 && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <Award className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{jobLabels.monthlyEst}:</strong> {Number(job.monthlyEstimate).toLocaleString()} ETB</span>
                                  </p>
                                )}
                                {displayGender && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <Award className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{deskT.genderPreferenceLabel}:</strong> {displayGender}</span>
                                  </p>
                                )}
                                {rawExperience && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <Award className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{jobLabels.experience || 'Preferred Experience'}:</strong> {rawExperience}</span>
                                  </p>
                                )}
                                {tutorsNeededCount > 0 && (
                                  <p className="flex items-start gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{deskT.tutorsNeededLabel}:</strong> {tutorsNeededCount}</span>
                                  </p>
                                )}
                                {job.deadline && (
                                  <p className="flex items-start gap-1.5 break-words">
                                    <Clock className="w-3.5 h-3.5 text-[#004AAD] shrink-0 mt-0.5" />
                                    <span><strong>{jobLabels.deadline || 'Deadline'}:</strong> {getLocalizedDate(job.deadline, language)}</span>
                                  </p>
                                )}
                              </div>

                              {locJob.requirements && (
                                <p className="text-xs text-[#004AAD] leading-relaxed mb-2 break-words">
                                  <strong>{jobLabels.requirements}:</strong> {locJob.requirements}
                                </p>
                              )}

                              {locJob.description && (
                                <p className="text-xs text-[#004AAD] leading-relaxed whitespace-pre-line break-words mb-4">
                                  {locJob.description}
                                </p>
                              )}
                            </div>

                            {/* Action Area: Clearly displays applied state or primary apply button */}
                            <div className="space-y-2.5">
                              {hasApplied ? (
                                <div className="pt-3 border-t border-[#004AAD]">
                                  {isApproved ? (
                                    <div className="p-3 rounded-xl bg-white border border-[#004AAD] text-xs text-[#004AAD]">
                                      <div className="flex items-center justify-between font-bold text-[#004AAD]">
                                        <span className="flex items-center gap-1.5">
                                          <CheckCircle2 className="w-4 h-4 text-[#004AAD]" /> {getLocalizedJobCardNotice('placementApproved', language)}
                                        </span>
                                        <span className="text-[10px] text-[#004AAD] bg-white px-2 py-0.5 rounded-md font-bold">
                                          {getLocalizedJobCardNotice('readyForTutoring', language)}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-[#004AAD] mt-1">
                                        {getLocalizedJobCardNotice('feeConfirmationNotice', language)}
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="p-3 rounded-xl bg-white border border-[#004AAD] text-xs text-[#004AAD]">
                                      <div className="flex items-center justify-between font-bold text-[#004AAD]">
                                        <span className="flex items-center gap-1.5">
                                          <Clock className="w-4 h-4 text-[#004AAD] animate-spin" /> {getLocalizedJobCardNotice('appliedUnderAdminReview', language)}
                                        </span>
                                        <span className="text-[10px] text-[#004AAD] bg-white px-2 py-0.5 rounded-md font-bold">
                                          {getLocalizedDate(application.appliedDate, language)}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-[#004AAD] mt-1">
                                        {getLocalizedJobCardNotice('applicationSubmittedNotice', language)}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleApplyClick(job)}
                                  className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-[#004AAD] hover:bg-[#004AAD] transition-colors flex items-center justify-center shadow-2xs cursor-pointer"
                                >
                                  <span>{jobLabels.applyNow || pt.apply1ClickBtn}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

        </div>
      )}

      {/* TAB 1.5: DAILY ATTENDANCE & SCREENSHOT SUBMISSION (<= 2MB Mandatory) */}
      {activeTab === 'daily-attendance' && (
        <React.Suspense fallback={<DashboardSkeleton variant="tutor" />}>
          <DailyAttendanceSection
            tutorId={tutor.id}
            tutorName={tutor.name}
            tutorEmail={tutor.email}
            assignedStudents={assignedStudents}
            language={language}
            showToast={showToast}
            onViewScreenshot={(url, title) => onViewReceipt(url, { studentName: title, amount: 'Verified', method: 'Attendance Photo', status: 'Submitted Day of Tutoring' })}
            deskSlug={TUTOR_DESK_TO_SLUG['daily-attendance']}
            deskLabel={getDeskDisplayLabel('tutor', 'daily-attendance')}
            isDeskLinkCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG['daily-attendance']}
            onCopyDeskLink={() => handleCopyTutorDeskLink('daily-attendance')}
            deskContextHandlers={deskContextHandlers}
          />
        </React.Suspense>
      )}

      {/* TAB 2: SUBMIT MONTHLY REPORT (STRUCTURED FORM -> AUTO-GENERATED BRANDED PDF, NO FILE UPLOAD) */}
      {activeTab === 'submit-report' && (
        <div
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          data-desk-panel={TUTOR_DESK_TO_SLUG['submit-report']}
          data-desk-label={getDeskDisplayLabel('tutor', 'submit-report')}
          {...deskContextHandlers}
          className="max-w-3xl mx-auto bg-white dark:bg-[#004AAD] rounded-2xl p-6 sm:p-8 border-2 border-[#004AAD] dark:border-white shadow-sm text-[#004AAD] dark:text-white"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#004AAD] dark:border-white pb-4 mb-6">
            <div>
              <h3 className="text-xl font-bold text-[#004AAD] dark:text-white">
                {pt.reportTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#004AAD] dark:text-white mt-1">
                {pt.reportSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG['submit-report']}
                onCopy={() => handleCopyTutorDeskLink('submit-report')}
                deskLabel={getDeskDisplayLabel('tutor', 'submit-report')}
              />
            </div>
          </div>

          <MonthlyReportFormCard
            tutorId={tutor.id}
            tutorName={tutor.name}
            tutorEmail={tutor.email}
            assignedStudents={assignedStudents}
            language={language}
            pt={pt}
            onSubmitReport={onSubmitReport}
            onPreviewGeneratedReport={setSelectedReportForPdf}
            onAfterSubmitSuccess={() => setActiveTab('history')}
            showToast={showToast}
          />
        </div>
      )}

      {/* TAB 3: SUBMITTED REPORTS & PARENT FEEDBACK */}
      {activeTab === 'history' && (
        <div
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          data-desk-panel={TUTOR_DESK_TO_SLUG.history}
          data-desk-label={getDeskDisplayLabel('tutor', 'history')}
          {...deskContextHandlers}
          className="bg-white dark:bg-[#004AAD] rounded-2xl p-6 border-2 border-[#004AAD] dark:border-white shadow-sm space-y-4 text-[#004AAD] dark:text-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-[#004AAD] dark:text-white">
              {pt.tabReportHistory}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                <bdi>{myReports.length}</bdi> {extraTr.badgeReports || 'Reports'}
              </span>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.history}
                onCopy={() => handleCopyTutorDeskLink('history')}
                deskLabel={getDeskDisplayLabel('tutor', 'history')}
              />
            </div>
          </div>

          {myReports.length === 0 ? (
            <div className="text-center py-12 text-[#004AAD] dark:text-white">
              <ClipboardList className="w-12 h-12 mx-auto mb-2" />
              <p className="text-sm font-semibold">{cardTr.noReportsSubmittedYet || 'No monthly reports submitted yet.'}</p>
              <p className="text-xs mt-1">{mrTr.noReportsHint}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="bg-[#004AAD] text-white font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 text-start">{cardTr.thStudentMonth || 'Student & Month'}</th>
                    <th className="py-3 px-3 text-start">{cardTr.thHours || 'Hours'}</th>
                    <th className="py-3 px-3 text-start">{cardTr.thAcademicRating || 'Academic Rating'}</th>
                    <th className="py-3 px-3 text-start">{mrTr.thPdfAction}</th>
                    <th className="py-3 px-3 text-start">{cardTr.thAdminDispatch || 'Admin Dispatch'}</th>
                    <th className="py-3 px-3 text-end">{cardTr.thParentApproval || 'Parent Approval'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD] dark:divide-white">
                  {myReports.map((r) => {
                    const isDispatched = r.status === 'dispatched_to_parent' || r.status === 'approved_for_parent';
                    const isDeclinedByAdmin = (r.status as string) === 'rejected' || (r.status as string) === 'declined';
                    const isAccepted = r.parentDecision === 'accepted';
                    const isDeclined = r.parentDecision === 'declined';

                    return (
                      <tr key={r.id} className="transition-colors">
                        <td className="py-3.5 px-3">
                          <p className="font-bold text-[#004AAD] dark:text-white">{getLocalizedPersonName(r.studentName, language)}</p>
                          <p className="text-[#004AAD] dark:text-white text-[11px]">
                            {getLocalizedMonth(r.month, language)} &bull; <bdi>{getLocalizedDate(r.submittedDate, language)}</bdi>
                          </p>
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#004AAD] dark:text-white">
                          <bdi>{r.totalHours}</bdi> {cardTr.hrsUnit || 'hrs'}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white inline-block">
                            <bdi>{getLocalizedScore(r.overallScore, language)}</bdi>
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedReportForPdf(r)}
                              className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white border border-[#004AAD] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>{mrTr.viewPdfBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadTutorHistoryPdf(r)}
                              className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors"
                            >
                              <Download className="w-3 h-3" />
                              <span>PDF</span>
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          {isDeclinedByAdmin ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white" title={r.adminNotes}>
                              {getLocalizedStatusPill('Declined', language)}
                            </span>
                          ) : isDispatched ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#004AAD] text-white border border-[#004AAD]">
                                <CheckCircle2 className="w-3 h-3" />
                                {mrTr.statusSentToParent}
                              </span>
                              {r.dispatchedAt && (
                                <p className="text-[10px] font-semibold text-[#004AAD] dark:text-white/90">
                                  <bdi>{new Date(Number(r.dispatchedAt)).toLocaleDateString()}</bdi>
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                              {mrTr.statusPendingAdminReview}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-end">
                          {isDeclinedByAdmin ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                              <AlertCircle className="w-3.5 h-3.5" /> {mrTr.statusPendingAdminReview}
                            </span>
                          ) : isAccepted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {cardTr.statusAcceptedParent || 'Accepted by Parent'}
                            </span>
                          ) : isDeclined ? (
                            <div className="text-end">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                                <XCircle className="w-3.5 h-3.5" /> {cardTr.statusDeclinedParent || 'Declined by Parent'}
                              </span>
                              {r.parentFeedback && (
                                <p className="text-[11px] text-[#004AAD] dark:text-white mt-1 italic">
                                  "{r.parentFeedback}"
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                              <Clock className="w-3.5 h-3.5" /> {cardTr.statusAwaitingParent || 'Awaiting Parent'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MONTHLY PAYOUTS & OFFICIAL PAYMENT RECEIPTS FROM ADMIN */}
      {activeTab === 'payouts' && (
        <div
          data-desk-panel={TUTOR_DESK_TO_SLUG.payouts}
          data-desk-label={getDeskDisplayLabel('tutor', 'payouts')}
          {...deskContextHandlers}
          className="space-y-6"
        >
          <div className="bg-white dark:bg-[#004AAD] rounded-2xl p-6 border-2 border-[#004AAD] dark:border-white shadow-sm text-[#004AAD] dark:text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#004AAD] dark:text-white">
                  {cardTr.payoutReceiptsHistoryTitle}
                </h3>
                <p className="text-xs text-[#004AAD] dark:text-white mt-1">
                  {cardTr.payoutReceiptsHistorySubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                  {myPayouts.length} {extraTr.badgeOfficialDisbursements || 'Official Disbursements'}
                </span>
                <DeskCopyLinkButton
                  isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.payouts}
                  onCopy={() => handleCopyTutorDeskLink('payouts')}
                  deskLabel={getDeskDisplayLabel('tutor', 'payouts')}
                />
              </div>
            </div>
          </div>

          {myPayouts.length === 0 ? (
            <div className="bg-white dark:bg-[#004AAD] rounded-2xl p-12 text-center border-2 border-[#004AAD] dark:border-white shadow-sm text-[#004AAD] dark:text-white">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-white dark:bg-[#004AAD] flex items-center justify-center text-[#004AAD] dark:text-white mb-3">
                <DollarSign className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-[#004AAD] dark:text-white mb-1">{pt.noPayoutsFound}</h4>
              <p className="text-xs text-[#004AAD] dark:text-white max-w-md mx-auto">
                Once the Ador Administration disburses your monthly teaching salary via Commercial Bank of Ethiopia (CBE 1000164108035), the official payment receipt screenshot will appear here for your financial records.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myPayouts.map((payout) => {
                const pMonth = payout.month || (payout as any).tutoringMonth || 'Current Month';
                const pHours = payout.teachingHours || (payout as any).completedHours || 16;
                const pMethod = payout.method || (payout as any).paymentMethod || 'Commercial Bank of Ethiopia (CBE)';
                const pRef = payout.reference || (payout as any).transactionReference || 'TXN-DISB';
                const pNotes = payout.notes || (payout as any).adminNotes;

                return (
                <div 
                  key={payout.id} 
                  className="bg-white dark:bg-[#004AAD] rounded-2xl p-6 border-2 border-[#004AAD] dark:border-white shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between text-[#004AAD] dark:text-white"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#004AAD] dark:border-white">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white border border-[#004AAD] dark:border-white">
                          {getLocalizedMonth(pMonth, language)}
                        </span>
                        <h4 className="text-base font-bold text-[#004AAD] dark:text-white mt-1.5">
                          {getLocalizedPersonName(payout.studentName, language)}
                        </h4>
                        <p className="text-xs text-[#004AAD] dark:text-white">{pt.studentCourseLabel}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-lg font-black text-[#004AAD] dark:text-white">
                          {payout.amount.toLocaleString()} ETB
                        </span>
                        <p className="text-[11px] text-[#004AAD] dark:text-white font-semibold">{pHours} {cardTr.teachingHoursLabel || 'Teaching Hours'}</p>
                      </div>
                    </div>

                    {/* Transfer Details */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 bg-white dark:bg-[#004AAD] border border-[#004AAD] dark:border-white rounded-xl text-[#004AAD] dark:text-white">
                        <span className="block text-[11px]">{pt.methodLabel}</span>
                        <span className="font-bold">{pMethod}</span>
                      </div>

                      <div className="p-2.5 bg-white dark:bg-[#004AAD] border border-[#004AAD] dark:border-white rounded-xl text-[#004AAD] dark:text-white">
                        <span className="block text-[11px]">{pt.refLabel}</span>
                        <span className="font-mono font-bold truncate block" title={pRef}>
                          {pRef}
                        </span>
                      </div>

                      <div className="p-2.5 bg-white dark:bg-[#004AAD] border border-[#004AAD] dark:border-white rounded-xl col-span-2 text-[#004AAD] dark:text-white">
                        <span className="block text-[11px]">{pt.dateDisbursedLabel}</span>
                        <span className="font-bold flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> {getLocalizedDate(payout.disbursedDate, language)}
                        </span>
                      </div>
                    </div>

                    {/* Admin Message */}
                    {pNotes && (
                      <div className="p-3 bg-white dark:bg-[#004AAD] border border-[#004AAD] dark:border-white rounded-xl text-xs text-[#004AAD] dark:text-white">
                        <span className="font-bold block text-[11px] mb-0.5">{pt.adminNotesLabel}:</span>
                        <p className="italic">"{pNotes}"</p>
                      </div>
                    )}

                    {/* Receipt Screenshot Preview Thumbnail */}
                    {payout.receiptScreenshotUrl && payout.receiptScreenshotUrl.trim() !== '' && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold text-[#004AAD] dark:text-white block">
                          {cardTr.disbursementSlipLabel || 'Disbursement Slip Screenshot:'}
                        </span>
                        <div 
                          onClick={() => onViewReceipt(payout.receiptScreenshotUrl, {
                            payerOrStudent: getLocalizedPersonName(payout.studentName, language),
                            amount: payout.amount,
                            method: pMethod,
                            reference: pRef,
                            monthOrPurpose: `Tutor Payout (${getLocalizedMonth(pMonth, language)})`,
                            status: 'Disbursed by Admin',
                          })}
                          className="cursor-pointer group relative rounded-xl overflow-hidden border border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] h-28 flex items-center justify-center text-[#004AAD] dark:text-white"
                        >
                          <img 
                            src={payout.receiptScreenshotUrl} 
                            alt="Payout Receipt" 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-[#004AAD] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold text-xs gap-1.5">
                            <Eye className="w-4 h-4" /> {cardTr.clickToEnlarge || 'Click to View Full Size'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* View Button */}
                  <div className="pt-4 mt-2">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(payout.receiptScreenshotUrl, {
                        payerOrStudent: getLocalizedPersonName(payout.studentName, language),
                        amount: payout.amount,
                        method: pMethod,
                        reference: pRef,
                        monthOrPurpose: `Tutor Payout (${pMonth})`,
                        status: 'Disbursed by Admin',
                      })}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-[#004AAD] dark:text-white bg-white dark:bg-[#004AAD] border border-[#004AAD] dark:border-white transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>{pt.viewPayoutReceiptBtn}</span>
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: RECENT HIGHEST ACADEMIC QUALIFICATION DOCUMENTS */}
      {activeTab === 'qualifications' && (
        <div
          data-desk-panel={TUTOR_DESK_TO_SLUG.qualifications}
          data-desk-label={getDeskDisplayLabel('tutor', 'qualifications')}
          {...deskContextHandlers}
          className="w-full max-w-full min-w-0"
        >
          <React.Suspense fallback={<DashboardSkeleton variant="desk" />}>
            <AcademicQualificationDesk
              tutor={tutor}
              regRecord={currentTutorRegistration}
              showToast={showToast}
            />
          </React.Suspense>
        </div>
      )}

      {/* TAB 5: RESIGN FROM PLACEMENT DESK (Requirement 4) */}
      {activeTab === 'resignation' && (
        <div
          data-desk-panel={TUTOR_DESK_TO_SLUG.resignation}
          data-desk-label={getDeskDisplayLabel('tutor', 'resignation')}
          {...deskContextHandlers}
          className="max-w-3xl mx-auto bg-white dark:bg-[#004AAD] rounded-3xl p-6 sm:p-8 border-2 border-[#004AAD] dark:border-white shadow-xl space-y-6 text-[#004AAD] dark:text-white"
        >
          <div className="border-b-2 border-[#004AAD] dark:border-white pb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-[10px] font-black uppercase tracking-wider mb-1">
                {deskT.tabResignedTutors}
              </span>
              <h3 className="text-xl font-black">
                {deskT.resignedTutorsTitle}
              </h3>
              <p className="text-xs sm:text-sm font-medium mt-1">
                {deskT.resignedTutorsSubtitle}
              </p>
            </div>
            <DeskCopyLinkButton
              isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.resignation}
              onCopy={() => handleCopyTutorDeskLink('resignation')}
              deskLabel={getDeskDisplayLabel('tutor', 'resignation')}
            />
          </div>

          <form onSubmit={handleResignationSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                {deskT.colStudentAcademicNeed} <span className="font-bold">*</span>
              </label>
              <select
                required
                value={resignPlacementName}
                onChange={(e) => setResignPlacementName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs font-bold rounded-xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white focus:outline-none"
              >
                {assignedStudents.map((stu) => {
                  const val = `${stu.studentName} (${stu.gradeLevel} — ${stu.subject || 'Tutoring'})`;
                  return (
                    <option key={val} value={val}>
                      {getLocalizedPersonName(stu.studentName, language)} ({getLocalizedGrade(stu.gradeLevel, language)} — {getLocalizedSubject(stu.subject || 'Tutoring', language)})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                {deskT.colReasonFinalLessonDate} <span className="font-bold">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={resignReason}
                onChange={(e) => setResignReason(e.target.value)}
                placeholder={deskT.colReasonFinalLessonDate}
                className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border-2 border-[#004AAD] dark:border-white bg-white dark:bg-[#004AAD] text-[#004AAD] dark:text-white focus:outline-none leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] font-black text-xs uppercase tracking-wider border-2 border-[#004AAD] dark:border-white shadow-md cursor-pointer active:opacity-75"
              >
                {deskT.confirmBtn}
              </button>
            </div>
          </form>

          {myResignations.filter(r => r.tutorId === tutor.id || aSafeLower(r.tutorEmail) === aSafeLower(tutor.email)).length > 0 && (
            <div className="pt-6 border-t-2 border-[#004AAD] dark:border-white space-y-3">
              <h4 className="text-sm font-black uppercase tracking-wider">
                {deskT.resignedTutorsTitle}
              </h4>
              <div className="space-y-2.5">
                {myResignations
                  .filter(r => r.tutorId === tutor.id || aSafeLower(r.tutorEmail) === aSafeLower(tutor.email))
                  .map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-white dark:bg-[#004AAD] border-2 border-[#004AAD] dark:border-white text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-sm">{item.placementName}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#004AAD] text-white border border-white text-[10px] font-black uppercase">
                          {getLocalizedDate(item.resignedAt, language)}
                        </span>
                      </div>
                      <p className="font-semibold">
                        <strong>{deskT.colReasonFinalLessonDate}:</strong> {item.reason}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ONLINE TUTORING DESK PANEL */}
      {activeTab === 'online_tutoring' && (
        <div
          data-desk-panel={TUTOR_DESK_TO_SLUG.online_tutoring}
          data-desk-label={getDeskDisplayLabel('tutor', 'online_tutoring')}
          {...deskContextHandlers}
          className="max-w-3xl mx-auto bg-white dark:bg-[#004AAD] rounded-3xl p-6 sm:p-8 border-2 border-[#004AAD] dark:border-white shadow-xl space-y-6 text-[#004AAD] dark:text-white"
        >
          <div className="border-b-2 border-[#004AAD] dark:border-white pb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] text-[10px] font-black uppercase tracking-wider mb-1">
                Online Tutoring Desk
              </span>
              <h3 className="text-xl font-black">Live Online Tutoring Rooms</h3>
              <p className="text-xs sm:text-sm font-medium mt-1">
                Access your assigned 2-hour WebRTC live tutoring rooms with interactive whiteboard, screen share, and session recording.
              </p>
            </div>
            <DeskCopyLinkButton
              isCopied={copiedDeskSlug === TUTOR_DESK_TO_SLUG.online_tutoring}
              onCopy={() => handleCopyTutorDeskLink('online_tutoring')}
              deskLabel={getDeskDisplayLabel('tutor', 'online_tutoring')}
            />
          </div>

          {myActiveAssignments.length === 0 ? (
            <div className="p-8 text-center bg-[#004AAD]/5 rounded-2xl border-2 border-dashed border-[#004AAD]/30">
              <Video className="w-10 h-10 text-[#004AAD] mx-auto mb-2 opacity-60" />
              <p className="text-sm font-bold">No active online tutoring assignments currently dispatched.</p>
              <p className="text-xs mt-1 text-[#004AAD]/80">An admin will grant online desk access once your tutoring application is approved.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myActiveAssignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="p-5 rounded-2xl bg-white dark:bg-[#004AAD] border-2 border-[#004AAD] dark:border-white shadow-md space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#004AAD]/20 dark:border-white/20 pb-3">
                    <div>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[#004AAD] text-white">Room ID: {assignment.roomId}</span>
                      <h4 className="text-base font-black mt-1">Student: {assignment.studentName}</h4>
                      <p className="text-xs font-semibold opacity-90">Parent: {assignment.parentName}</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#004AAD] text-white text-xs font-black border border-white">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                        Active Assignment
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#004AAD]/5 dark:bg-white/10 border border-[#004AAD]/20 dark:border-white/20">
                      <p className="font-bold opacity-75">Schedule / Time Block</p>
                      <p className="font-black text-sm mt-0.5">{assignment.scheduleLabel}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#004AAD]/5 dark:bg-white/10 border border-[#004AAD]/20 dark:border-white/20">
                      <p className="font-bold opacity-75">Max Session Duration</p>
                      <p className="font-black text-sm mt-0.5">{assignment.maxDurationMinutes || 120} Minutes (02:00:00)</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenOnlineTutoringRoom?.(assignment)}
                      className="px-6 py-3 rounded-xl bg-[#004AAD] dark:bg-white text-white dark:text-[#004AAD] font-black text-xs uppercase tracking-wider border-2 border-[#004AAD] dark:border-white shadow-md hover:opacity-95 transition-all cursor-pointer inline-flex items-center gap-2"
                    >
                      <Video className="w-4 h-4" />
                      <span>Start Live Class</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'support' && (
        <TutorInquiryDeskCard
          tutor={tutor}
          assignedStudents={assignedStudents}
          inquiries={tutorInquiries}
          onInquiriesUpdated={setTutorInquiries}
          language={langKey}
          copiedDeskSlug={copiedDeskSlug}
          onCopyDeskLink={() => handleCopyTutorDeskLink('support')}
          deskContextHandlers={deskContextHandlers}
          showToast={showToast}
        />
      )}

        </>
      )}

      {/* Change Password Modal for Tutor */}
      {isChangePasswordOpen && (
        <React.Suspense fallback={null}>
          <ChangePasswordModal
            isOpen={isChangePasswordOpen}
            onClose={() => setIsChangePasswordOpen(false)}
            userEmail={tutor.email || 'tutor@adortutorial.com'}
            userRole="tutor"
            language={language}
            onSuccessToast={(msg) => showToast('success', msg, 'Password Updated')}
          />
        </React.Suspense>
      )}

      {/* Official Monthly Report PDF Template Modal */}
      {selectedReportForPdf && (
        <React.Suspense fallback={null}>
          <MonthlyReportPdfModal
            isOpen={!!selectedReportForPdf}
            onClose={() => setSelectedReportForPdf(null)}
            report={selectedReportForPdf}
            tutorName={tutor.name}
            language={language}
          />
        </React.Suspense>
      )}

      {/* Official 6-Page Revised Tutor Contract Modal */}
      {activeAgreementModal && (
        <React.Suspense fallback={null}>
          <TutorEmploymentAgreementModal
            isOpen={true}
            onClose={() => setActiveAgreementModal(null)}
            tutorName={tutor.name}
            tutorEmail={tutor.email}
            tutorPhone={tutor.phone}
            tutorId={tutor.id}
            jobId={activeAgreementModal.appId}
            monthlySalary={activeAgreementModal.monthlySalary}
            chosenOption={activeAgreementModal.chosenOption}
            existingSignedData={
              activeAgreementModal.readOnly
                ? (() => {
                    const matched = applications.find((a) => a.id === activeAgreementModal.appId);
                    return matched
                      ? getMergedSignedContract(matched)
                      : signedAgreements[activeAgreementModal.appId] || null;
                  })()
                : null
            }
            contractStatus={
              ((applications.find((a) => a.id === activeAgreementModal.appId) as any)?.signedAgreement
                ?.contractStatus as any) ||
              (applications.find((a) => a.id === activeAgreementModal.appId)?.serviceFeeStatus === 'approved'
                ? 'approved'
                : applications.find((a) => a.id === activeAgreementModal.appId)?.serviceFeeStatus === 'rejected'
                  ? 'rejected'
                  : 'pending_review')
            }
            readOnly={activeAgreementModal.readOnly}
            language={
              activeAgreementModal.readOnly
                ? ((() => {
                    const matched = applications.find((a) => a.id === activeAgreementModal.appId);
                    const merged = matched
                      ? getMergedSignedContract(matched)
                      : signedAgreements[activeAgreementModal.appId];
                    return (
                      merged?.signedContractSnapshot?.language ||
                      merged?.language ||
                      (language as SupportedLanguage)
                    );
                  })())
                : (language as SupportedLanguage)
            }
            onSignedSuccess={(payload) => {
              const targetAppId = activeAgreementModal.appId;
              const chosenOption = activeAgreementModal.chosenOption;
              const nowTs = Date.now();
              const existingApp = applications.find(a => a.id === targetAppId);
              const existingReceipt = String(serviceFeeReceipts[targetAppId] || existingApp?.serviceFeeReceiptUrl || '').trim();
              const existingRef = String(serviceFeeRefs[targetAppId] || existingApp?.serviceFeeReference || '').trim();
              const existingMethod = serviceFeeMethods[targetAppId] || existingApp?.serviceFeeMethod || 'Commercial Bank of Ethiopia (CBE)';
              const has60ProofReady = Boolean(existingReceipt && existingRef);
              const is60Option = chosenOption === '60_percent_first_month';
              const nextServiceFeeStatus: JobApplication['serviceFeeStatus'] =
                existingApp?.serviceFeeStatus === 'approved'
                  ? 'approved'
                  : is60Option
                    ? (has60ProofReady ? 'pending_verification' : 'unpaid')
                    : 'pending_verification';

              const enrichedPayload: SignedAgreementPayload = {
                ...payload,
                id: `contract-${tutor.id}-${targetAppId}`,
                applicationId: targetAppId,
                jobTitle: activeAgreementModal.jobTitle || payload.jobTitle || '',
                choiceKey: chosenOption,
                contractStatus: existingApp?.serviceFeeStatus === 'approved' ? 'approved' : 'pending_review',
                updatedAt: nowTs,
              };
              setSelectedChoices(prev => ({ ...prev, [targetAppId]: chosenOption }));
              setSignedAgreements(prev => ({ ...prev, [targetAppId]: enrichedPayload }));
              try {
                writeOwnerScopedSnapshot(
                  tutor.id,
                  'tutor',
                  language,
                  enrichedPayload,
                  `signed_agreement_${targetAppId}`
                );
              } catch {}

              let updatedAppObj: any = null;
              const updatedApps = applications.map(a => {
                if (a.id === targetAppId) {
                  updatedAppObj = {
                    ...a,
                    serviceFeeChoice: chosenOption,
                    serviceFeeStatus: nextServiceFeeStatus,
                    ...(is60Option && existingReceipt ? { serviceFeeReceiptUrl: existingReceipt } : {}),
                    ...(is60Option && existingRef ? { serviceFeeReference: existingRef } : {}),
                    ...(is60Option && existingMethod ? { serviceFeeMethod: existingMethod } : {}),
                    signedAgreement: enrichedPayload,
                    updatedAt: nowTs,
                  };
                  return updatedAppObj;
                }
                return a;
              });
              safeStorage.setItem('ador_applications', JSON.stringify(updatedApps));
              syncManager.broadcast('ador_applications', updatedApps, false);
              const signedContractEntry = {
                id: `contract-${tutor.id}-${targetAppId}`,
                ...enrichedPayload,
                tutorId: tutor.id,
                tutorEmail: tutor.email,
                tutorName: tutor.name,
                updatedAt: nowTs,
              };
              syncManager
                .commitStateMutationToServer({
                  applications: updatedAppObj ? [updatedAppObj] : updatedApps,
                  signedContracts: [signedContractEntry],
                })
                .catch(() => {});
              const successTexts = getLocalizedAgreementCardTexts(language as SupportedLanguage, {
                isSigned: true,
                chosenOption,
                agreementNo: payload.agreementNo,
                fullName: payload.fullName,
                signedDate: payload.signedDate,
                cbeAccountNo: payload.cbeAccountNo,
                cbeAccountHolderName: payload.cbeAccountHolderName,
                telebirrPhone: payload.telebirrPhone,
                abyssiniaAccount: payload.abyssiniaAccount,
              });
              if (is60Option && !has60ProofReady) {
                showToast(
                  'info',
                  '60% Contract signed! Now upload your payment screenshot and transaction reference below to complete submission for Admin verification.',
                  'Step 2: Upload 60% Payment Screenshot'
                );
              } else {
                showToast('success', successTexts.signedSuccessToast, 'Contract Signed & Sent to Admin');
              }
            }}
          />
        </React.Suspense>
      )}

      {/* Tutor Profile & Document Update Modal (Religion, Front/Back IDs, Language Cert, Additional Certs) */}
      {isProfileUpdateOpen && (
        <React.Suspense fallback={null}>
          <TutorProfileUpdateModal
            isOpen={isProfileUpdateOpen}
            onClose={() => setIsProfileUpdateOpen(false)}
            tutor={tutor}
            regRecord={currentTutorRegistration}
            language={language}
            onSaveProfile={async (payload) => {
              if (onUpdateTutorProfile) {
                await onUpdateTutorProfile(tutor.id, payload);
              }
              showToast(
                'success',
                'Your editable profile details and certificates have been updated. Full name, primary phone, and ID documents remain locked.',
                'Profile Updated'
              );
            }}
          />
        </React.Suspense>
      )}

      <DeskContextPopup
        menu={deskContextMenu}
        coords={menuCoords}
        menuRef={menuRef}
        onClose={closeMenu}
        onCopyLink={handleCopyDeskLinkFromMenu}
        onJumpToDeskHeader={handleJumpToDeskHeader}
        onShareLink={handleShareDeskLinkFromMenu}
        onJumpToTop={handleJumpToTopFromMenu}
      />

    </div>
  );
};
