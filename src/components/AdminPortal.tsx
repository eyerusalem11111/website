import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  Video,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AdminDesignation,
  CurrentUser,
  DailyAttendanceRecord,
  EducationalBlogPost,
  JobApplication,
  MonthlyReport,
  OnlineTutoringAssignment,
  OnlineTutoringSessionRecord,
  ParentMessageQuery,
  ParentRegistration19,
  PaymentNotificationRecord,
  PaymentRecord,
  SubAdminUser,
  SupportedLanguage,
  TutorInterviewStatus,
  TutorMonthlyPayout,
  TutorProfile,
  TutorRegistration21,
  TutoringJob,
} from '../types';
import {
  ADMIN_DESK_TO_SLUG,
  type AdminDeskTab,
  buildCanonicalDeskShareUrl,
  copyTextToClipboard,
  getDeskDisplayLabel,
  pushDeepLinkState,
} from '../utils/seoAndRouting';
import {
  formatShortParentId,
  formatShortTutorId,
  getDisplayParentId,
  getDisplayTutorId,
  getNextParentId,
  getNextTutorId,
} from '../utils/idGenerator';
import {
  collectAllTutorFiles,
  resolveTutorAssessmentDisplay,
} from '../utils/tutorCvAndFiles';
import {
  PREFERRED_CONTACT_TIME_PRESETS,
  buildParentPdfFileName,
  buildParentRegistrationPdfBytes,
  downloadParentRegistrationPdf,
  resolveLocalizedServiceList,
  resolvePreferredContactTime,
  revokeAllParentPdfBlobUrls,
  revokeParentPdfBlobUrl,
} from '../utils/parentDetailsPdf';
import {
  buildTutorPdfFileName,
  buildTutorRegistrationPdfBytes,
  downloadTutorRegistrationPdf,
  resolveTutorPhones,
  revokeAllTutorPdfBlobUrls,
  revokeTutorPdfBlobUrl,
} from '../utils/tutorDetailsPdf';
import { safeStorage } from '../utils/safeStorage';
import { syncManager } from '../utils/syncManager';
import {
  extractAttendanceAttachmentMeta,
  extractAttendancePhotoUrl,
  extractDeclineReason,
  extractReviewerInfo,
  extractStrengthAndGrowth,
  normalizeDailyAttendanceRecord,
  resolveAttendanceStatus,
} from '../utils/dailyAttendanceNormalize';
import { resolveVaultDataUrlAsync } from '../utils/documentVaultDb';
import {
  createFreshDailyReportPdfBlobUrl,
  downloadDailyReportPdf,
  revokeAllDailyReportPdfBlobUrls,
  revokeDailyReportPdfBlobUrl,
} from '../utils/dailyReportPdf';
import { downloadMonthlyReportFromRecord } from '../utils/monthlyReportPdfGenerator';
import { getDashboardCardTranslations } from '../data/dashboardCardTranslations';
import { getAdminMultilingualTranslations } from '../data/adminMultilingualSections';
import { getDeskLocalization } from '../data/deskLocalization';
import { getRegisteredTutorsTableTranslations } from '../data/registeredTutorsTableTranslations';
import { getRegisteredParentsTranslations } from '../data/registeredParentsTranslations';
import { getParentStep3Translations } from '../data/parentStep3Translations';
import { getInquiryDeskTranslations } from '../data/inquiryDeskTranslations';
import { getAdminTutorInquiryTranslations } from '../data/adminTutorInquiryTranslations';
import {
  getLocalizedDate,
  getLocalizedMonth,
  getLocalizedPersonName,
  getLocalizedStatusPill,
  getRtlLayoutAttrs,
} from '../data/dashboardLocalization';
import { UserAvatar } from './UserAvatar';
import { WelcomeBanner } from './WelcomeBanner';
import {
  DeskContextPopup,
  DeskCopyLinkButton,
  DrawerDeskCopyButton,
  useDeskContextMenu,
} from './DeskContextMenu';
import { AdminTutorInquiryDesk } from './AdminTutorInquiryDesk';
import PaymentNotificationDesk from './PaymentNotificationDesk';
import { TutorCvModal } from './TutorCvModal';
import { TutorFilesModal } from './TutorFilesModal';
import { ParentDetailModal } from './ParentDetailModal';
import {
  InAppPdfPreviewModal,
  hasPdfMagicHeader,
  type PdfPreviewData,
} from './InAppPdfPreviewModal';
import { AdminTutorInterviewModal } from './AdminTutorInterviewModal';
import { InterviewStatusBadge } from './TutorInterviewRoomModal';
import { getAdminInterviewModalTranslations } from '../data/adminInterviewModalTranslations';
import { getAdminHeaderTranslations } from '../data/adminHeaderTranslations';
import {
  loadAdminInterviewMeta,
  resolveTutorInterviewFields,
} from '../utils/tutorInterview';

const AdminQualificationReviewDesk = React.lazy(() =>
  import('./AdminQualificationReviewDesk').then((m) => ({
    default: m.AdminQualificationReviewDesk,
  }))
);
const MonthlyReportPdfModal = React.lazy(() =>
  import('./MonthlyReportPdfModal').then((m) => ({ default: m.MonthlyReportPdfModal }))
);
const ChangePasswordModal = React.lazy(() =>
  import('./ChangePasswordModal').then((m) => ({ default: m.ChangePasswordModal }))
);
const SafeDocumentViewer = React.lazy(() =>
  import('./SafeDocumentViewer').then((m) => ({ default: m.SafeDocumentViewer }))
);

export interface AdminPortalProps {
  payments: PaymentRecord[];
  paymentNotifications: PaymentNotificationRecord[];
  onPaymentNotificationSent: (record: PaymentNotificationRecord) => void;
  onUpdateParentAmountDue?: (parentUid: string, parentEmail: string, amountDue: number) => void;
  tutors: TutorProfile[];
  jobs: TutoringJob[];
  applications: JobApplication[];
  reports: MonthlyReport[];
  payouts: TutorMonthlyPayout[];
  language: SupportedLanguage;
  currentUser: CurrentUser;
  activeDesk: AdminDeskTab;
  onDeskChange: (desk: AdminDeskTab) => void;
  subAdmins: SubAdminUser[];
  parentRegistrations: ParentRegistration19[];
  tutorRegistrations: TutorRegistration21[];
  existingUsers?: any[];
  onlineTutoringAssignments: OnlineTutoringAssignment[];
  onlineTutoringSessions: OnlineTutoringSessionRecord[];
  onGrantOnlineAssignment: (data: {
    tutorId: string;
    parentId: string;
    studentName: string;
    scheduleLabel: string;
    maxDurationMinutes?: number;
  }) => void;
  onUpdateAssignmentStatus: (
    assignmentId: string,
    status: 'active' | 'paused' | 'revoked'
  ) => void;
  onToggleApprovedOnlineTutor: (tutorId: string, approved: boolean) => void;
  onUpdatePaymentStatus: (
    paymentId: string,
    status: 'approved' | 'rejected',
    notes?: string
  ) => void;
  onApproveParent: (parentId: string) => void;
  onDeclineParent: (parentId: string) => void;
  onDeleteParent: (parentId: string) => void;
  onApproveTutor: (tutorId: string) => void;
  onDeclineTutor: (tutorId: string) => void;
  onDeleteTutor: (tutorId: string) => void;
  onResequenceParents?: () => void;
  onResequenceTutors?: () => void;
  onUpdateTutorMembership: (tutorId: string, status: 'verified' | 'unpaid') => void;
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
  onUpdateServiceFeeStatus: (applicationId: string, status: 'approved' | 'rejected') => void;
  onApproveReportForParent: (
    reportId: string,
    targetParentInfo?: {
      targetParentId: string;
      targetParentName: string;
      parentEmail?: string;
      parentUid?: string;
      adminNotes?: string;
    }
  ) => void;
  onDeclineReport: (reportId: string, feedback?: string) => void;
  onUpdateApplicationStatus: (applicationId: string, status: 'approved' | 'declined') => void;
  onDeleteApplication: (applicationId: string) => void;
  onDeleteReport: (reportId: string) => void;
  onDeletePayout: (payoutId: string) => void;
  onSendPayout: (
    payoutData: Omit<TutorMonthlyPayout, 'id' | 'disbursedDate' | 'status'>
  ) => Promise<void> | void;
  onOpenNewJobModal: () => void;
  onUpdateJob: (updatedJob: TutoringJob) => void;
  onDeleteJob: (jobId: string) => void;
  onViewReceipt: (arg1: string, arg2?: any, arg3?: any) => void;
  onUpdateSubAdmins: (updated: SubAdminUser[]) => Promise<void> | void;
  educationalBlogPosts: EducationalBlogPost[];
  onUpdateEducationalBlogPosts: (nextPosts: EducationalBlogPost[]) => void;
  onDeleteEducationalBlogPost: (postId: string) => void;
  onUpdateCurrentUser?: (updates: Partial<CurrentUser>) => void;
  onSwitchAdminDesignation: (designation: AdminDesignation) => void;
  onNavigateToWebsite: () => void;
  onSignOut: () => void;
  onRestoreAuditState?: (
    entityType: string,
    entityId: string,
    restoredState: any,
    actionType: string
  ) => void;
  onUpdateTutorDocument?: (tutorId: string, field: string, dataUrl: string) => void;
  showToast?: (
    type: 'success' | 'error' | 'info' | 'warning',
    message: string,
    title?: string
  ) => void;
}

const safeReadJsonArray = <T,>(key: string): T[] => {
  try {
    const raw = safeStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const isTutorSubmittedInquiry = (inq: ParentMessageQuery): boolean => {
  if (!inq) return false;
  if (inq.sourceRole === 'tutor') return true;
  if (inq.sourceRole === 'parent') return false;
  return Boolean((inq.tutorUid && inq.tutorUid.trim()) || (inq.tutorId && inq.tutorId.trim()));
};

const ALL_ADMIN_DESKS: AdminDeskTab[] = [
  'parent_desk',
  'tutor_desk',
  'parent_requests',
  'resigned_tutors',
  'payments',
  'membership',
  'service fees',
  'reports',
  'daily_reports',
  'inquiries',
  'tutor_inquiries',
  'jobs',
  'payouts',
  'qualifications',
  'blog',
  'roles',
  'online_tutoring',
];

export const ADMIN_ROLE_PERMISSIONS: Record<AdminDesignation, readonly AdminDeskTab[]> = {
  // Super Admin sees ALL pill buttons, KPI cards, and desks
  super_admin: ALL_ADMIN_DESKS,

  // Academic Coordinator sees academic & onboarding desks only (no finance desks, no sub-admin roles desk)
  academic_coordinator: [
    'parent_desk',
    'tutor_desk',
    'parent_requests',
    'reports',
    'daily_reports',
    'qualifications',
    'blog',
    'online_tutoring',
  ],

  // Finance Officer sees finance & payment desks only (tuition, placement, payouts, reports)
  finance_officer: [
    'payments',
    'membership',
    'service fees',
    'payouts',
    'reports',
  ],

  // Operations Manager sees operational coordination desks (no sub-admin roles or restricted finance desks)
  operations_manager: [
    'parent_desk',
    'tutor_desk',
    'parent_requests',
    'resigned_tutors',
    'inquiries',
    'tutor_inquiries',
    'jobs',
    'daily_reports',
  ],

  // Secondary designation fallbacks
  counselor: [
    'parent_desk',
    'tutor_desk',
    'parent_requests',
    'inquiries',
    'tutor_inquiries',
    'reports',
    'daily_reports',
  ],
  other: [
    'parent_desk',
    'tutor_desk',
    'inquiries',
    'tutor_inquiries',
  ],
};

const formatIsoOrTimestamp = (raw?: string): string => {
  if (!raw) return '—';
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return String(raw);
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return String(raw);
  }
};

const PageFallback: React.FC = () => (
  <div className="p-6 rounded-2xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold flex items-center justify-center gap-2">
    <span className="w-3 h-3 rounded-full bg-[#004AAD] animate-pulse" />
    <span>Loading module…</span>
  </div>
);

export const AdminPortal: React.FC<AdminPortalProps> = (props) => {
  const {
    payments,
    paymentNotifications,
    onPaymentNotificationSent,
    onUpdateParentAmountDue,
    tutors,
    jobs,
    applications,
    reports,
    payouts,
    language,
    currentUser,
    activeDesk,
    onDeskChange,
    subAdmins,
    parentRegistrations,
    tutorRegistrations,
    onlineTutoringAssignments,
    onlineTutoringSessions,
    onGrantOnlineAssignment,
    onUpdateAssignmentStatus,
    onToggleApprovedOnlineTutor,
    onUpdatePaymentStatus,
    onApproveParent,
    onDeclineParent,
    onDeleteParent,
    onApproveTutor,
    onDeclineTutor,
    onDeleteTutor,
    onResequenceParents,
    onResequenceTutors,
    onUpdateTutorMembership,
    onUpdateTutorInterview,
    onUpdateServiceFeeStatus,
    onApproveReportForParent,
    onDeclineReport,
    onUpdateApplicationStatus,
    onDeleteApplication,
    onDeleteReport,
    onDeletePayout,
    onSendPayout,
    onOpenNewJobModal,
    onUpdateJob,
    onDeleteJob,
    onViewReceipt,
    onUpdateSubAdmins,
    educationalBlogPosts,
    onUpdateEducationalBlogPosts,
    onDeleteEducationalBlogPost,
    onSwitchAdminDesignation,
    onNavigateToWebsite,
    onSignOut,
    showToast,
  } = props;

  const langKey = (language || 'en') as SupportedLanguage;
  const isRtl = langKey === 'ar';

  const cardTr = useMemo(() => getDashboardCardTranslations(langKey), [langKey]);
  const admTr = useMemo(() => getAdminMultilingualTranslations(langKey), [langKey]);
  const headerTr = useMemo(() => getAdminHeaderTranslations(langKey), [langKey]);
  const deskT = useMemo(() => getDeskLocalization(langKey), [langKey]);
  const regTutorTr = useMemo(() => getRegisteredTutorsTableTranslations(langKey), [langKey]);
  const interviewModalTr = useMemo(
    () => getAdminInterviewModalTranslations(langKey),
    [langKey]
  );
  const regParentTr = useMemo(() => getRegisteredParentsTranslations(langKey), [langKey]);
  const step3Tr = useMemo(() => getParentStep3Translations(langKey), [langKey]);
  const inqTr = useMemo(() => getInquiryDeskTranslations(langKey), [langKey]);
  const admTutorInqTr = useMemo(() => getAdminTutorInquiryTranslations(langKey), [langKey]);

  // UI & navigation state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [copiedDeskSlug, setCopiedDeskSlug] = useState<string | null>(null);
  const [pendingQualCount, setPendingQualCount] = useState(0);

  // Filters & search
  const [parentSearch, setParentSearch] = useState('');
  const [tutorSearch, setTutorSearch] = useState('');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [reportSearch, setReportSearch] = useState('');
  const [parentInquirySearch, setParentInquirySearch] = useState('');
  const [parentInquiryFilter, setParentInquiryFilter] = useState<'all' | 'new' | 'contacted' | 'resolved'>('all');
  const [dailyFilter, setDailyFilter] = useState<'all' | 'verified' | 'unverified' | 'declined'>('all');
  const [dailySearch, setDailySearch] = useState('');
  const [reviewDailyLogId, setReviewDailyLogId] = useState<string | null>(null);
  const [photoPreviewState, setPhotoPreviewState] = useState<{
    logId: string;
    url: string;
    fileName?: string;
    filePath?: string;
    studentName: string;
    tutorName?: string;
    date: string;
    subject: string;
    fileSizeMb?: string;
  } | null>(null);
  const [photoPreviewZoom, setPhotoPreviewZoom] = useState(1);
  const [photoPreviewBroken, setPhotoPreviewBroken] = useState(false);
  const [brokenPhotoLogIds, setBrokenPhotoLogIds] = useState<Set<string>>(() => new Set());
  const [resolvedDailyPhotoUrls, setResolvedDailyPhotoUrls] = useState<Record<string, string>>({});
  const [dailyPdfLoadingId, setDailyPdfLoadingId] = useState<string | null>(null);
  const [declineModalLogId, setDeclineModalLogId] = useState<string | null>(null);
  const [declineReasonInput, setDeclineReasonInput] = useState('');
  const [declineReasonError, setDeclineReasonError] = useState('');

  // Auxiliary local-storage desks (lazy, non-blocking)
  const [allInquiries, setAllInquiries] = useState<ParentMessageQuery[]>(() =>
    safeReadJsonArray<ParentMessageQuery>('ador_parent_messages')
  );
  const [parentRequests, setParentRequests] = useState<any[]>(() =>
    safeReadJsonArray<any>('ador_parent_tutoring_requests')
  );
  const [resignations, setResignations] = useState<any[]>(() =>
    safeReadJsonArray<any>('ador_tutor_resignations')
  );
  const [dailyLogs, setDailyLogs] = useState<DailyAttendanceRecord[]>(() =>
    safeReadJsonArray<DailyAttendanceRecord>('ador_daily_attendance_logs').map(normalizeDailyAttendanceRecord)
  );

  // Reply drafts keyed by inquiry ID
  const [replyDraftByInquiryId, setReplyDraftByInquiryId] = useState<Record<string, string>>({});

  // Modals — ID-scoped so View Detail always displays live record data above table/drawer
  const [selectedTutorId, setSelectedTutorId] = useState<string | null>(null);
  const [filesModalTutorId, setFilesModalTutorId] = useState<string | null>(null);
  const [interviewModalTutorId, setInterviewModalTutorId] = useState<string | null>(null);
  const [tutorCrudModal, setTutorCrudModal] = useState<{
    mode: 'create' | 'edit';
    tutorId?: string;
  } | null>(null);
  const [tutorCrudForm, setTutorCrudForm] = useState({
    name: '',
    phone: '',
    secondaryPhone: '',
    email: '',
    education: '',
    specialties: '',
    coverLetterText: '',
    assessmentScore: '',
    status: 'pending' as 'pending' | 'approved' | 'declined',
  });
  const [selectedParentRef, setSelectedParentRef] = useState<{
    id: string;
    rowIndex: number;
  } | null>(null);
  const [parentCrudModal, setParentCrudModal] = useState<{
    mode: 'create' | 'edit';
    parentId?: string;
  } | null>(null);
  const [parentCrudForm, setParentCrudForm] = useState({
    parentFullName: '',
    studentFullName: '',
    phoneNumber1: '',
    phoneNumber2: '',
    email: '',
    telegramUsername: '',
    city: 'Addis Ababa',
    subcity: '',
    specificArea: '',
    landmark: '',
    deliveryMode: 'Home 1-on-1 (In-Person)',
    studentGradeLevel: '',
    studentCurrentSchool: '',
    requestedSubjects: '',
    curriculumTrack: 'National Curriculum',
    intlCurriculumName: '',
    programs: '',
    customUnlistedServiceText: '',
    preferredContactPresets: [] as string[],
    customContactTime: '',
    preferredDays: '',
    preferredTimeSlots: '',
    hourlySubscriptionTier: '2 hour per day',
    yearlyPlanCommitment: '1-6 Months',
    paymentMethod: 'Commercial Bank of Ethiopia (CBE)',
    transactionReference: '',
    monthlyFee: '',
    nextDueDate: '',
    additionalNotes: '',
    status: 'pending' as 'pending' | 'verified' | 'contacted' | 'declined' | 'locked',
  });
  const [pdfPreviewModal, setPdfPreviewModal] = useState<{
    url: string;
    title: string;
    recordId: string;
    recordName: string;
    fileName: string;
    previewData?: PdfPreviewData | null;
    pdfByteLength?: number;
    isValidPdf?: boolean;
    onDownload: () => void;
  } | null>(null);
  const closePdfPreviewModal = useCallback(() => {
    setPdfPreviewModal((prev) => {
      if (prev?.url) {
        try {
          URL.revokeObjectURL(prev.url);
        } catch {
          // ignore
        }
      }
      return null;
    });
  }, []);
  const openPdfPreviewModal = useCallback(
    (next: {
      url: string;
      title: string;
      recordId: string;
      recordName: string;
      fileName: string;
      previewData?: PdfPreviewData | null;
      pdfByteLength?: number;
      isValidPdf?: boolean;
      onDownload: () => void;
    }) => {
      setPdfPreviewModal((prev) => {
        if (prev?.url && prev.url !== next.url) {
          try {
            URL.revokeObjectURL(prev.url);
          } catch {
            // ignore
          }
        }
        return next;
      });
    },
    []
  );
  useEffect(() => {
    return () => {
      setPdfPreviewModal((prev) => {
        if (prev?.url) {
          try {
            URL.revokeObjectURL(prev.url);
          } catch {
            // ignore
          }
        }
        return null;
      });
      revokeAllParentPdfBlobUrls();
      revokeAllTutorPdfBlobUrls();
      revokeAllDailyReportPdfBlobUrls();
    };
  }, []);
  const [reportPreview, setReportPreview] = useState<MonthlyReport | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<{
    name: string;
    id: string;
    url: string;
    role: 'parent' | 'tutor';
  } | null>(null);
  const [docPreview, setDocPreview] = useState<{
    url: string;
    title: string;
    fileName?: string;
    mimeType?: string;
    docType?: string;
    tutorName?: string;
  } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Simple form states for payouts / blog / sub-admin / online tutoring
  const [payoutForm, setPayoutForm] = useState({
    tutorId: '',
    month: '',
    amount: '',
    referenceNumber: '',
    notes: '',
  });
  const [blogForm, setBlogForm] = useState({
    title: '',
    category: 'Study Tips',
    excerpt: '',
    content: '',
  });
  const [subAdminForm, setSubAdminForm] = useState({
    name: '',
    email: '',
    phone: '',
    roleTitle: 'Coordinator',
  });
  const [onlineForm, setOnlineForm] = useState({
    tutorId: '',
    parentId: '',
    studentName: '',
    scheduleLabel: 'Mon/Wed/Fri 5:00 PM',
  });
  const [selectedParentByReport, setSelectedParentByReport] = useState<Record<string, string>>({});

  // Sync auxiliary storage cleanly on broadcast events (no polling loop)
  useEffect(() => {
    const refreshAux = () => {
      setAllInquiries(safeReadJsonArray<ParentMessageQuery>('ador_parent_messages'));
      setParentRequests(safeReadJsonArray<any>('ador_parent_tutoring_requests'));
      setResignations(safeReadJsonArray<any>('ador_tutor_resignations'));
      setDailyLogs(
        safeReadJsonArray<DailyAttendanceRecord>('ador_daily_attendance_logs').map(normalizeDailyAttendanceRecord)
      );
    };
    const unsubscribe = syncManager.subscribe((event) => {
      if (event.key === 'ador_daily_attendance_logs' && Array.isArray(event.value)) {
        setDailyLogs(event.value.map(normalizeDailyAttendanceRecord));
      } else if (event.key === '*') {
        refreshAux();
      }
    });
    window.addEventListener('ador_storage_updated', refreshAux);
    window.addEventListener('storage', refreshAux);
    return () => {
      unsubscribe();
      window.removeEventListener('ador_storage_updated', refreshAux);
      window.removeEventListener('storage', refreshAux);
    };
  }, []);

  const toast = useCallback(
    (type: 'success' | 'error' | 'info' | 'warning', message: string, title?: string) => {
      if (showToast) showToast(type, message, title);
    },
    [showToast]
  );

  // Role-based desk permissions driven by the selected admin role dropdown
  const currentAdminRole: AdminDesignation =
    (currentUser?.adminDesignation && ADMIN_ROLE_PERMISSIONS[currentUser.adminDesignation]
      ? currentUser.adminDesignation
      : 'super_admin');

  const allowedDesks = useMemo<AdminDeskTab[]>(
    () => [...(ADMIN_ROLE_PERMISSIONS[currentAdminRole] || ADMIN_ROLE_PERMISSIONS.super_admin)],
    [currentAdminRole]
  );
  const allowedDeskSet = useMemo(() => new Set<AdminDeskTab>(allowedDesks), [allowedDesks]);

  const effectiveDesk: AdminDeskTab = allowedDeskSet.has(activeDesk)
    ? activeDesk
    : allowedDesks[0] || 'parent_desk';

  // Auto-reset activeDesk when switching roles if current desk is no longer permitted
  useEffect(() => {
    if (!allowedDeskSet.has(activeDesk)) {
      const fallback = allowedDesks[0] || 'parent_desk';
      onDeskChange(fallback);
      const slug = ADMIN_DESK_TO_SLUG[fallback] || fallback;
      pushDeepLinkState({ dashboard: 'admin', desk: slug }, true);
    }
  }, [activeDesk, allowedDeskSet, allowedDesks, onDeskChange]);

  const selectDesk = useCallback(
    (desk: AdminDeskTab, opts?: { fromDrawer?: boolean }) => {
      const target = allowedDeskSet.has(desk) ? desk : allowedDesks[0] || 'parent_desk';
      onDeskChange(target);
      const slug = ADMIN_DESK_TO_SLUG[target] || target;
      pushDeepLinkState({ dashboard: 'admin', desk: slug }, true);
      if (opts?.fromDrawer) {
        setIsDrawerOpen(false);
      }
    },
    [allowedDeskSet, allowedDesks, onDeskChange]
  );

  const handleCopyDeskLink = useCallback(
    async (desk: AdminDeskTab) => {
      const slug = ADMIN_DESK_TO_SLUG[desk] || desk;
      const url = buildCanonicalDeskShareUrl('admin', slug);
      await copyTextToClipboard(url);
      setCopiedDeskSlug(slug);
      toast('success', 'Desk link copied to clipboard.', 'Link Copied');
      window.setTimeout(() => {
        setCopiedDeskSlug((prev) => (prev === slug ? null : prev));
      }, 1800);
    },
    [toast]
  );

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
    role: 'admin',
    showToast: toast,
    onDeskCopied: (slug) => setCopiedDeskSlug(slug),
  });

  // Strict separation between Parent Inquiries and Tutor Inquiries
  const liveParentInquiries = useMemo(
    () => allInquiries.filter((i) => !isTutorSubmittedInquiry(i)),
    [allInquiries]
  );
  const liveTutorInquiries = useMemo(
    () => allInquiries.filter((i) => isTutorSubmittedInquiry(i)),
    [allInquiries]
  );

  const persistInquiries = useCallback((next: ParentMessageQuery[]) => {
    setAllInquiries(next);
    safeStorage.setItem('ador_parent_messages', JSON.stringify(next));
    try {
      syncManager.broadcast('ador_parent_messages', next);
    } catch {
      // ignore broadcast errors
    }
  }, []);

  const handleSetInquiryStatus = useCallback(
    (inqId: string, nextStatus: 'new' | 'contacted' | 'resolved') => {
      const next = allInquiries.map((i) =>
        i.id === inqId ? { ...i, status: nextStatus, updatedAt: Date.now() } : i
      );
      persistInquiries(next);
      toast('success', admTr.toastQueryUpdated || 'Inquiry status updated.');
    },
    [allInquiries, persistInquiries, toast, admTr.toastQueryUpdated]
  );

  const handleSendInquiryReply = useCallback(
    (inqId: string) => {
      const draft = (replyDraftByInquiryId[inqId] || '').trim();
      if (!draft) {
        toast('warning', 'Please enter a response message before sending.');
        return;
      }
      const nowIso = new Date().toISOString();
      const responder = currentUser?.name || 'Ador Administration';
      const next = allInquiries.map((i) => {
        if (i.id !== inqId) return i;
        const prevHist = Array.isArray(i.responseHistory) ? i.responseHistory : [];
        return {
          ...i,
          adminReply: draft,
          respondedAt: nowIso,
          respondedBy: responder,
          status: i.status === 'new' ? ('contacted' as const) : i.status,
          updatedAt: Date.now(),
          responseHistory: [
            ...prevHist,
            {
              id: `resp-${Date.now()}`,
              message: draft,
              respondedAt: nowIso,
              respondedBy: responder,
            },
          ],
        };
      });
      persistInquiries(next);
      setReplyDraftByInquiryId((prev) => ({ ...prev, [inqId]: '' }));
      toast('success', 'Reply sent and synced.');
    },
    [allInquiries, currentUser?.name, persistInquiries, replyDraftByInquiryId, toast]
  );

  const handleDeleteInquiry = useCallback(
    (inq: ParentMessageQuery) => {
      setDeleteConfirm({
        title: 'Delete Inquiry',
        message: `Remove inquiry ${inq.id} permanently?`,
        onConfirm: () => {
          persistInquiries(allInquiries.filter((x) => x.id !== inq.id));
          setDeleteConfirm(null);
          toast('info', 'Inquiry deleted.');
        },
      });
    },
    [allInquiries, persistInquiries, toast]
  );

  // Desk label helper routed through localization
  const getTabLabel = useCallback(
    (desk: AdminDeskTab): string => {
      switch (desk) {
        case 'parent_desk':
          return cardTr.registeredParentDeskTitle || 'Registered Parents';
        case 'tutor_desk':
          return cardTr.registeredTutorDeskTitle || 'Registered Tutors';
        case 'parent_requests':
          return deskT.tabParentRequests || 'Parent Tutor Requests';
        case 'resigned_tutors':
          return deskT.tabResignedTutors || 'Tutor Resign Desk';
        case 'payments':
          return deskT.tabPayments || 'Parent Tuition Payments';
        case 'membership':
          return deskT.tabMembership || 'Tutor Memberships';
        case 'service fees':
          return cardTr.kpiServiceFees || 'Placement Fees';
        case 'reports':
          return deskT.tabReports || 'Monthly Reports';
        case 'daily_reports':
          return admTr.tabDailyReports || 'Daily Reports';
        case 'inquiries':
          return admTr.tabParentQueries || 'Parent Queries';
        case 'tutor_inquiries':
          return admTutorInqTr.headerTitle || 'Tutor Inquiries';
        case 'jobs':
          return deskT.tabJobs || 'Job Board Openings';
        case 'payouts':
          return cardTr.kpiPayouts || 'Send Tutor Payouts';
        case 'qualifications':
          return 'Qualifications Review';
        case 'blog':
          return 'Educational Blog';
        case 'roles':
          return deskT.tabRoles || 'Sub-Admin Roles';
        case 'online_tutoring':
          return 'Online Tutoring Desk';
      }
    },
    [admTr.tabDailyReports, admTr.tabParentQueries, admTutorInqTr.headerTitle, cardTr, deskT]
  );

  const getTabBadgeCount = useCallback(
    (desk: AdminDeskTab): number => {
      switch (desk) {
        case 'parent_desk':
          return parentRegistrations.length;
        case 'tutor_desk':
          return tutors.length;
        case 'parent_requests':
          return parentRequests.length;
        case 'resigned_tutors':
          return resignations.length;
        case 'payments':
          return payments.length;
        case 'membership':
          return tutors.filter((t) => (t as any).membershipStatus === 'pending_verification').length;
        case 'service fees':
          return applications.length;
        case 'reports':
          return reports.length;
        case 'daily_reports':
          return dailyLogs.length;
        case 'inquiries':
          return liveParentInquiries.length;
        case 'tutor_inquiries':
          return liveTutorInquiries.length;
        case 'jobs':
          return jobs.length;
        case 'payouts':
          return payouts.length;
        case 'qualifications':
          return pendingQualCount;
        case 'blog':
          return educationalBlogPosts.length;
        case 'roles':
          return subAdmins.length;
        case 'online_tutoring':
          return onlineTutoringAssignments.length;
      }
    },
    [
      applications.length,
      dailyLogs.length,
      educationalBlogPosts.length,
      jobs.length,
      liveParentInquiries.length,
      liveTutorInquiries.length,
      onlineTutoringAssignments.length,
      parentRegistrations.length,
      parentRequests.length,
      payments.length,
      payouts.length,
      pendingQualCount,
      reports.length,
      resignations.length,
      subAdmins.length,
      tutors,
    ]
  );

  // Tutor registration lookup map (O(1) per row, fast!)
  const tutorRegMap = useMemo(() => {
    const map = new Map<string, TutorRegistration21>();
    for (const r of tutorRegistrations) {
      if (r.id) map.set(r.id, r);
      if (r.email) map.set(r.email.trim().toLowerCase(), r);
    }
    return map;
  }, [tutorRegistrations]);

  // Live ID-scoped record lookups for detail modals (never stale snapshots)
  const selectedParentRecord = useMemo(() => {
    if (!selectedParentRef) return null;
    const idx = parentRegistrations.findIndex(
      (p, i) => (p.id || `parent-row-${i}`) === selectedParentRef.id
    );
    if (idx === -1) return null;
    return { parent: parentRegistrations[idx], rowIndex: selectedParentRef.rowIndex || idx + 1 };
  }, [parentRegistrations, selectedParentRef]);

  const selectedTutorRecord = useMemo(() => {
    if (!selectedTutorId) return null;
    const keyLower = selectedTutorId.trim().toLowerCase();
    const tutor = tutors.find((t, i) => {
      if (!t) return false;
      const tUid = String((t as any).uid || '').trim();
      const tId = String(t.id || '').trim();
      const tEmail = String(t.email || '').trim().toLowerCase();
      const prevIds: string[] = Array.isArray((t as any).previousDisplayIds)
        ? (t as any).previousDisplayIds.map((x: any) => String(x || '').trim().toLowerCase())
        : [];
      return (
        (tUid && tUid === selectedTutorId) ||
        (tId && tId === selectedTutorId) ||
        prevIds.includes(keyLower) ||
        (tEmail && tEmail === keyLower) ||
        `tutor-row-${i}` === selectedTutorId
      );
    });
    if (!tutor) return null;
    const regRecord =
      tutorRegMap.get(tutor.id) ||
      (tutor.email ? tutorRegMap.get(tutor.email.trim().toLowerCase()) : undefined) ||
      null;
    return { tutor, regRecord };
  }, [tutors, tutorRegMap, selectedTutorId]);

  const filesModalRecord = useMemo(() => {
    if (!filesModalTutorId) return null;
    const keyLower = filesModalTutorId.trim().toLowerCase();
    const tutor = tutors.find((t, i) => {
      if (!t) return false;
      const tUid = String((t as any).uid || '').trim();
      const tId = String(t.id || '').trim();
      const tEmail = String(t.email || '').trim().toLowerCase();
      const prevIds: string[] = Array.isArray((t as any).previousDisplayIds)
        ? (t as any).previousDisplayIds.map((x: any) => String(x || '').trim().toLowerCase())
        : [];
      return (
        (tUid && tUid === filesModalTutorId) ||
        (tId && tId === filesModalTutorId) ||
        prevIds.includes(keyLower) ||
        (tEmail && tEmail === keyLower) ||
        `tutor-row-${i}` === filesModalTutorId
      );
    });
    if (!tutor) return null;
    const regRecord =
      tutorRegMap.get(tutor.id) ||
      (tutor.email ? tutorRegMap.get(tutor.email.trim().toLowerCase()) : undefined) ||
      null;
    return { tutor, regRecord };
  }, [tutors, tutorRegMap, filesModalTutorId]);

  const interviewModalRecord = useMemo(() => {
    if (!interviewModalTutorId) return null;
    const keyLower = interviewModalTutorId.trim().toLowerCase();
    const idx = tutors.findIndex((t, i) => {
      if (!t) return false;
      const tUid = String((t as any).uid || '').trim();
      const tId = String(t.id || '').trim();
      const tEmail = String(t.email || '').trim().toLowerCase();
      const prevIds: string[] = Array.isArray((t as any).previousDisplayIds)
        ? (t as any).previousDisplayIds.map((x: any) => String(x || '').trim().toLowerCase())
        : [];
      return (
        (tUid && tUid === interviewModalTutorId) ||
        (tId && tId === interviewModalTutorId) ||
        prevIds.includes(keyLower) ||
        (tEmail && tEmail === keyLower) ||
        `tutor-row-${i}` === interviewModalTutorId
      );
    });
    if (idx < 0) return null;
    const tutor = tutors[idx];
    const regRecord =
      tutorRegMap.get(tutor.id) ||
      (tutor.email ? tutorRegMap.get(tutor.email.trim().toLowerCase()) : undefined) ||
      null;
    return { tutor, regRecord, rowIndex: idx + 1 };
  }, [tutors, tutorRegMap, interviewModalTutorId]);

  // Display-ID lookup maps so cross-referenced desks (payments, applications, reports, payouts, online tutoring)
  // always reflect compacted AP### / AT### display IDs while keeping uid/id joins intact.
  const parentDisplayIdMap = useMemo(() => {
    const map = new Map<string, string>();
    parentRegistrations.forEach((p, idx) => {
      const disp = getDisplayParentId(p, idx);
      if (p.id) map.set(p.id, disp);
      if (p.uid) map.set(p.uid, disp);
      if (p.email) map.set(String(p.email).trim().toLowerCase(), disp);
    });
    return map;
  }, [parentRegistrations]);

  const tutorDisplayIdMap = useMemo(() => {
    const map = new Map<string, string>();
    tutors.forEach((t, idx) => {
      const disp = getDisplayTutorId(t, idx);
      if (t.id) map.set(t.id, disp);
      if (t.uid) map.set(t.uid, disp);
      if (t.email) map.set(String(t.email).trim().toLowerCase(), disp);
    });
    return map;
  }, [tutors]);

  const filteredParents = useMemo(() => {
    const q = parentSearch.trim().toLowerCase();
    if (!q) return parentRegistrations;
    return parentRegistrations.filter(
      (p) =>
        (p.parentFullName || '').toLowerCase().includes(q) ||
        (p.studentFullName || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.phoneNumber1 || '').toLowerCase().includes(q) ||
        (p.phoneNumber2 || '').toLowerCase().includes(q) ||
        (p.id || '').toLowerCase().includes(q) ||
        (p.displayId || '').toLowerCase().includes(q) ||
        (p.code || '').toLowerCase().includes(q) ||
        (Array.isArray(p.previousDisplayIds) &&
          p.previousDisplayIds.some((prev) => prev.toLowerCase().includes(q))) ||
        resolvePreferredContactTime(p as any).toLowerCase().includes(q)
    );
  }, [parentRegistrations, parentSearch]);

  const openCreateParentModal = useCallback(() => {
    setParentCrudForm({
      parentFullName: '',
      studentFullName: '',
      phoneNumber1: '',
      phoneNumber2: '',
      email: '',
      telegramUsername: '',
      city: 'Addis Ababa',
      subcity: '',
      specificArea: '',
      landmark: '',
      deliveryMode: 'Home 1-on-1 (In-Person)',
      studentGradeLevel: '',
      studentCurrentSchool: '',
      requestedSubjects: '',
      curriculumTrack: 'National Curriculum',
      intlCurriculumName: '',
      programs: '',
      customUnlistedServiceText: '',
      preferredContactPresets: ['Morning 2:00-6:00Local Time'],
      customContactTime: '',
      preferredDays: 'Monday, Wednesday, Friday',
      preferredTimeSlots: 'Afternoon',
      hourlySubscriptionTier: '2 hour per day',
      yearlyPlanCommitment: '1-6 Months',
      paymentMethod: 'Commercial Bank of Ethiopia (CBE)',
      transactionReference: '',
      monthlyFee: '',
      nextDueDate: '',
      additionalNotes: '',
      status: 'pending',
    });
    setParentCrudModal({ mode: 'create' });
  }, []);

  const openEditParentModal = useCallback((p: ParentRegistration19) => {
    const rawTimes = Array.isArray(p.availableCommunicationTime)
      ? p.availableCommunicationTime
      : typeof (p as any).availableCommunicationTime === 'string' && (p as any).availableCommunicationTime.trim()
      ? (p as any).availableCommunicationTime.split(/\s*[,;|]\s*/).filter(Boolean)
      : [];
    const matchedPresets = rawTimes.filter((t) => PREFERRED_CONTACT_TIME_PRESETS.includes(t));
    const extras = rawTimes.filter((t) => !PREFERRED_CONTACT_TIME_PRESETS.includes(t));
    const gradeStr = Array.isArray(p.studentGradeLevel)
      ? p.studentGradeLevel.join(', ')
      : String(p.studentGradeLevel || '');
    const progStr = resolveLocalizedServiceList(p as any, 'en').join(', ');
    const daysStr = Array.isArray(p.tutorDaysPerWeek || p.preferredDays)
      ? (p.tutorDaysPerWeek || p.preferredDays || []).join(', ')
      : String(p.tutorDaysPerWeek || p.preferredDays || '');
    const slotsStr = Array.isArray(p.tutorPreferredTimeBlock || p.preferredTime)
      ? (p.tutorPreferredTimeBlock || p.preferredTime || []).join(', ')
      : String(p.tutorPreferredTimeBlock || p.preferredTime || '');
    const rawStatus = String(p.status || 'pending').toLowerCase();
    const mappedStatus: 'pending' | 'verified' | 'contacted' | 'declined' | 'locked' =
      rawStatus === 'verified' || rawStatus === 'approved'
        ? 'verified'
        : rawStatus === 'declined' || rawStatus === 'rejected'
        ? 'declined'
        : rawStatus === 'contacted'
        ? 'contacted'
        : rawStatus === 'locked'
        ? 'locked'
        : 'pending';

    setParentCrudForm({
      parentFullName: p.parentFullName || '',
      studentFullName: p.studentFullName || '',
      phoneNumber1: p.phoneNumber1 || '',
      phoneNumber2: p.phoneNumber2 || '',
      email: p.email || '',
      telegramUsername: p.telegramUsername || '',
      city: p.city || 'Addis Ababa',
      subcity: p.subcity || '',
      specificArea: p.specificArea || '',
      landmark: p.landmark || '',
      deliveryMode: p.deliveryMode || 'Home 1-on-1 (In-Person)',
      studentGradeLevel: gradeStr,
      studentCurrentSchool: p.studentCurrentSchool || '',
      requestedSubjects: p.requestedSubjects || '',
      curriculumTrack:
        p.curriculumTrack ||
        (p.intlCurriculumName || p.internationalCurriculum
          ? 'International Curriculum / Check-point'
          : 'National Curriculum'),
      intlCurriculumName: p.intlCurriculumName || p.internationalCurriculum || '',
      programs: progStr,
      customUnlistedServiceText: p.customUnlistedServiceText || '',
      preferredContactPresets: matchedPresets,
      customContactTime: extras.join(', '),
      preferredDays: daysStr,
      preferredTimeSlots: slotsStr,
      hourlySubscriptionTier: p.hourlySubscriptionTier || '2 hour per day',
      yearlyPlanCommitment: p.yearlyPlanCommitment || '1-6 Months',
      paymentMethod: p.paymentMethod || 'Commercial Bank of Ethiopia (CBE)',
      transactionReference: p.transactionReference || '',
      monthlyFee: p.monthlyFee !== undefined && p.monthlyFee !== null ? String(p.monthlyFee) : '',
      nextDueDate: p.nextDueDate || '',
      additionalNotes: p.additionalNotes || '',
      status: mappedStatus,
    });
    setParentCrudModal({ mode: 'edit', parentId: p.id });
  }, []);

  const handleDownloadParentPdf = useCallback(
    (p: ParentRegistration19, idx?: number) => {
      const res = downloadParentRegistrationPdf(p as any, idx);
      if (res.ok) toast('success', regParentTr.pdfGeneratedToast);
      else toast('error', regParentTr.pdfErrorToast);
    },
    [regParentTr.pdfErrorToast, regParentTr.pdfGeneratedToast, toast]
  );

  const handleViewParentPdf = useCallback(
    (p: ParentRegistration19, idx?: number) => {
      try {
        const bytes = buildParentRegistrationPdfBytes(p as any, idx);
        const validPdf = hasPdfMagicHeader(bytes);
        if (!bytes || bytes.byteLength === 0 || !validPdf) {
          toast('error', regParentTr.pdfErrorToast);
          return;
        }
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        const blob = new Blob([copy], { type: 'application/pdf' });
        const previewUrl = URL.createObjectURL(blob);
        const fileName = buildParentPdfFileName(p as any, idx);
        const shortId = getDisplayParentId(p, idx);
        const displayName = getLocalizedPersonName(p.parentFullName || '', langKey);
        openPdfPreviewModal({
          url: previewUrl,
          title: regParentTr.pdfPreviewTitle,
          recordId: shortId,
          recordName: displayName,
          fileName,
          previewData: { kind: 'parent', parent: p, rowIndex: idx },
          pdfByteLength: bytes.byteLength,
          isValidPdf: validPdf,
          onDownload: () => handleDownloadParentPdf(p, idx),
        });
      } catch {
        toast('error', regParentTr.pdfErrorToast);
      }
    },
    [
      handleDownloadParentPdf,
      langKey,
      openPdfPreviewModal,
      regParentTr.pdfErrorToast,
      regParentTr.pdfPreviewTitle,
      toast,
    ]
  );

  const handleDownloadTutorPdf = useCallback(
    (t: TutorProfile, regRecord?: TutorRegistration21 | null, idx?: number) => {
      const res = downloadTutorRegistrationPdf(t, regRecord, idx);
      if (res.ok) toast('success', regTutorTr.tutorRegPdfDownloadedToast);
      else toast('error', regTutorTr.tutorRegPdfErrorToast);
    },
    [regTutorTr.tutorRegPdfDownloadedToast, regTutorTr.tutorRegPdfErrorToast, toast]
  );

  const handleViewTutorPdf = useCallback(
    (t: TutorProfile, regRecord?: TutorRegistration21 | null, idx?: number) => {
      try {
        const bytes = buildTutorRegistrationPdfBytes(t, regRecord, idx);
        const validPdf = hasPdfMagicHeader(bytes);
        if (!bytes || bytes.byteLength === 0 || !validPdf) {
          toast('error', regTutorTr.tutorRegPdfErrorToast);
          return;
        }
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        const blob = new Blob([copy], { type: 'application/pdf' });
        const previewUrl = URL.createObjectURL(blob);
        const fileName = buildTutorPdfFileName(t, regRecord, idx);
        const shortId = getDisplayTutorId(t, idx);
        const displayName = getLocalizedPersonName(t.name || '', langKey);
        openPdfPreviewModal({
          url: previewUrl,
          title: regTutorTr.tutorRegPdfTitle,
          recordId: shortId,
          recordName: displayName,
          fileName,
          previewData: { kind: 'tutor', tutor: t, regRecord, rowIndex: idx },
          pdfByteLength: bytes.byteLength,
          isValidPdf: validPdf,
          onDownload: () => handleDownloadTutorPdf(t, regRecord, idx),
        });
      } catch {
        toast('error', regTutorTr.tutorRegPdfErrorToast);
      }
    },
    [
      handleDownloadTutorPdf,
      langKey,
      openPdfPreviewModal,
      regTutorTr.tutorRegPdfErrorToast,
      regTutorTr.tutorRegPdfTitle,
      toast,
    ]
  );

  const filteredTutors = useMemo(() => {
    const q = tutorSearch.trim().toLowerCase();
    if (!q) return tutors;
    return tutors.filter((t) => {
      const reg =
        tutorRegMap.get(t.id) ||
        (t.email ? tutorRegMap.get(t.email.trim().toLowerCase()) : undefined) ||
        null;
      const phones = resolveTutorPhones(t as any, reg as any);
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        phones.primary.toLowerCase().includes(q) ||
        phones.secondary.toLowerCase().includes(q) ||
        (t.id || '').toLowerCase().includes(q) ||
        (t.displayId || '').toLowerCase().includes(q) ||
        (t.code || '').toLowerCase().includes(q) ||
        (Array.isArray(t.previousDisplayIds) &&
          t.previousDisplayIds.some((prev) => prev.toLowerCase().includes(q)))
      );
    });
  }, [tutors, tutorSearch, tutorRegMap]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        (p.parentName || '').toLowerCase().includes(q) ||
        (p.studentName || '').toLowerCase().includes(q) ||
        (p.reference || '').toLowerCase().includes(q) ||
        (p.id || '').toLowerCase().includes(q)
    );
  }, [payments, paymentSearch]);

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        (r.studentName || '').toLowerCase().includes(q) ||
        (r.tutorName || '').toLowerCase().includes(q) ||
        (r.month || '').toLowerCase().includes(q) ||
        (r.id || '').toLowerCase().includes(q)
    );
  }, [reports, reportSearch]);

  const filteredParentInquiries = useMemo(() => {
    const q = parentInquirySearch.trim().toLowerCase();
    return liveParentInquiries.filter((i) => {
      if (parentInquiryFilter !== 'all' && i.status !== parentInquiryFilter) return false;
      if (!q) return true;
      return (
        (i.parentName || '').toLowerCase().includes(q) ||
        (i.studentName || '').toLowerCase().includes(q) ||
        (i.parentEmail || i.email || '').toLowerCase().includes(q) ||
        (i.subject || '').toLowerCase().includes(q) ||
        (i.message || '').toLowerCase().includes(q)
      );
    });
  }, [liveParentInquiries, parentInquiryFilter, parentInquirySearch]);

  const getEffectiveDailyPhotoUrl = useCallback(
    (log: DailyAttendanceRecord): string => {
      const resolved = resolvedDailyPhotoUrls[log.id];
      if (resolved && !resolved.startsWith('vault://')) return resolved;
      const raw = extractAttendancePhotoUrl(log);
      if (raw && !raw.startsWith('vault://')) return raw;
      return '';
    },
    [resolvedDailyPhotoUrls]
  );

  // Asynchronously resolve any vault:// screenshot pointers for Daily Reports
  useEffect(() => {
    let cancelled = false;
    const pendingLogs = dailyLogs.filter((log) => {
      const raw = extractAttendancePhotoUrl(log);
      return Boolean(raw && raw.startsWith('vault://') && !resolvedDailyPhotoUrls[log.id]);
    });
    if (pendingLogs.length === 0) return;

    void Promise.all(
      pendingLogs.map(async (log) => {
        const raw = extractAttendancePhotoUrl(log);
        const ownerEmail = (log.tutorEmail || log.parentEmail || '').trim().toLowerCase() || undefined;
        const hit = await resolveVaultDataUrlAsync(raw, log.id, 'screenshotUrl', ownerEmail).catch(() => null);
        if (hit?.dataUrl && !hit.dataUrl.startsWith('vault://')) {
          return { id: log.id, url: hit.dataUrl };
        }
        return null;
      })
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, string> = {};
      for (const r of results) {
        if (r) updates[r.id] = r.url;
      }
      if (Object.keys(updates).length > 0) {
        setResolvedDailyPhotoUrls((prev) => ({ ...prev, ...updates }));
        setBrokenPhotoLogIds((prev) => {
          const next = new Set(prev);
          for (const k of Object.keys(updates)) next.delete(k);
          return next;
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [dailyLogs, resolvedDailyPhotoUrls]);

  const persistDailyLogs = useCallback(
    async (nextLogs: DailyAttendanceRecord[]) => {
      const normalized = nextLogs.map(normalizeDailyAttendanceRecord);
      for (const prev of dailyLogs) {
        const match = normalized.find((n) => n.id === prev.id);
        if (
          !match ||
          match.updatedAt !== prev.updatedAt ||
          extractAttendancePhotoUrl(match) !== extractAttendancePhotoUrl(prev) ||
          match.status !== prev.status
        ) {
          revokeDailyReportPdfBlobUrl(prev.id);
        }
      }
      setDailyLogs(normalized);
      safeStorage.setItem('ador_daily_attendance_logs', JSON.stringify(normalized));
      syncManager.broadcast('ador_daily_attendance_logs', normalized, false);
      try {
        await syncManager.commitStateMutationToServer({ dailyAttendanceLogs: normalized });
      } catch (err: any) {
        toast('error', err?.message || 'Failed to sync daily attendance change to server.');
      }
    },
    [dailyLogs, toast]
  );

  const handleVerifyDailyLog = useCallback(
    (log: DailyAttendanceRecord) => {
      const reviewerName = currentUser?.name || currentUser?.email || 'Ador Administration';
      const nowIso = new Date().toISOString();
      const nowTs = Date.now();
      const next = dailyLogs.map((d) =>
        d.id === log.id
          ? {
              ...d,
              status: 'verified' as const,
              verified: true,
              verifiedByAdmin: true,
              reviewed: true,
              declineReason: '',
              rejectionReason: '',
              reviewedBy: reviewerName,
              reviewedAt: nowIso,
              adminReviewedAt: nowIso,
              updatedAt: nowTs,
            }
          : d
      );
      void persistDailyLogs(next);
      toast('success', admTr.toastDailyVerified);
    },
    [admTr.toastDailyVerified, currentUser?.email, currentUser?.name, dailyLogs, persistDailyLogs, toast]
  );

  const handleOpenDeclineDailyLog = useCallback((log: DailyAttendanceRecord) => {
    setDeclineModalLogId(log.id);
    setDeclineReasonInput(extractDeclineReason(log));
    setDeclineReasonError('');
  }, []);

  const handleConfirmDeclineDailyLog = useCallback(() => {
    if (!declineModalLogId) return;
    const trimmed = declineReasonInput.trim();
    if (!trimmed) {
      setDeclineReasonError(admTr.declineReasonRequired);
      return;
    }
    const reviewerName = currentUser?.name || currentUser?.email || 'Ador Administration';
    const nowIso = new Date().toISOString();
    const nowTs = Date.now();
    const next = dailyLogs.map((d) =>
      d.id === declineModalLogId
        ? {
            ...d,
            status: 'declined' as const,
            verified: false,
            verifiedByAdmin: false,
            reviewed: true,
            declineReason: trimmed,
            rejectionReason: trimmed,
            reviewedBy: reviewerName,
            reviewedAt: nowIso,
            adminReviewedAt: nowIso,
            updatedAt: nowTs,
          }
        : d
    );
    void persistDailyLogs(next);
    setDeclineModalLogId(null);
    setDeclineReasonInput('');
    setDeclineReasonError('');
    toast('info', admTr.toastDailyDeclined);
  }, [
    admTr.declineReasonRequired,
    admTr.toastDailyDeclined,
    currentUser?.email,
    currentUser?.name,
    dailyLogs,
    declineModalLogId,
    declineReasonInput,
    persistDailyLogs,
    toast,
  ]);

  const handleOpenAttendancePhoto = useCallback(
    async (log: DailyAttendanceRecord) => {
      const meta = extractAttendanceAttachmentMeta(log);
      let url = getEffectiveDailyPhotoUrl(log);
      if (!url && meta.url && meta.url.startsWith('vault://')) {
        const ownerEmail = (log.tutorEmail || log.parentEmail || '').trim().toLowerCase() || undefined;
        const hit = await resolveVaultDataUrlAsync(meta.url, log.id, 'screenshotUrl', ownerEmail).catch(() => null);
        if (hit?.dataUrl && !hit.dataUrl.startsWith('vault://')) {
          url = hit.dataUrl;
          setResolvedDailyPhotoUrls((prev) => ({ ...prev, [log.id]: url }));
        }
      }
      if (!url) return;
      setPhotoPreviewZoom(1);
      setPhotoPreviewBroken(false);
      setPhotoPreviewState({
        logId: log.id,
        url,
        fileName: meta.name || log.screenshotName,
        filePath: meta.path || log.screenshotPath || (!url.startsWith('data:') ? url : ''),
        studentName: log.studentName,
        tutorName: log.tutorName,
        date: log.date,
        subject: log.subject,
        fileSizeMb: log.fileSizeMb,
      });
    },
    [getEffectiveDailyPhotoUrl]
  );

  const handleViewDailyReportPdf = useCallback(
    async (log: DailyAttendanceRecord) => {
      setDailyPdfLoadingId(log.id);
      try {
        let effectiveUrl = getEffectiveDailyPhotoUrl(log);
        const meta = extractAttendanceAttachmentMeta(log);
        if (!effectiveUrl && meta.url && meta.url.startsWith('vault://')) {
          const ownerEmail = (log.tutorEmail || log.parentEmail || '').trim().toLowerCase() || undefined;
          const hit = await resolveVaultDataUrlAsync(meta.url, log.id, 'screenshotUrl', ownerEmail).catch(() => null);
          if (hit?.dataUrl && !hit.dataUrl.startsWith('vault://')) {
            effectiveUrl = hit.dataUrl;
            setResolvedDailyPhotoUrls((prev) => ({ ...prev, [log.id]: effectiveUrl }));
          }
        }
        const { url, bytes, fileName } = await createFreshDailyReportPdfBlobUrl(log, effectiveUrl);
        openPdfPreviewModal({
          url,
          title: `${admTr.tabDailyReports} — ${admTr.btnPrintReportPdf}`,
          recordId: log.id,
          recordName: getLocalizedPersonName(log.studentName, langKey) || log.studentName,
          fileName,
          previewData: null,
          pdfByteLength: bytes.byteLength,
          isValidPdf: bytes.byteLength > 0,
          onDownload: () => {
            void downloadDailyReportPdf(log, effectiveUrl).then((res) => {
              if (res.ok) toast('success', admTr.toastDailyPdfReady);
              else toast('error', admTr.toastDailyPdfError);
            });
          },
        });
      } catch {
        toast('error', admTr.toastDailyPdfError);
      } finally {
        setDailyPdfLoadingId((prev) => (prev === log.id ? null : prev));
      }
    },
    [admTr.btnPrintReportPdf, admTr.tabDailyReports, admTr.toastDailyPdfError, admTr.toastDailyPdfReady, getEffectiveDailyPhotoUrl, langKey, openPdfPreviewModal, toast]
  );

  const filteredDailyLogs = useMemo(() => {
    const q = dailySearch.trim().toLowerCase();
    return dailyLogs.filter((d) => {
      const status = resolveAttendanceStatus(d);
      if (dailyFilter === 'verified' && status !== 'verified') return false;
      if (dailyFilter === 'unverified' && status !== 'pending') return false;
      if (dailyFilter === 'declined' && status !== 'declined') return false;
      if (!q) return true;
      const sg = extractStrengthAndGrowth(d);
      const reason = extractDeclineReason(d);
      return (
        (d.studentName || '').toLowerCase().includes(q) ||
        (d.tutorName || '').toLowerCase().includes(q) ||
        (d.parentEmail || '').toLowerCase().includes(q) ||
        (d.subject || '').toLowerCase().includes(q) ||
        (d.topicsCovered || '').toLowerCase().includes(q) ||
        sg.strengths.toLowerCase().includes(q) ||
        sg.growth.toLowerCase().includes(q) ||
        sg.combined.toLowerCase().includes(q) ||
        reason.toLowerCase().includes(q)
      );
    });
  }, [dailyLogs, dailyFilter, dailySearch]);

  const activeReviewDailyLog = useMemo(
    () => (reviewDailyLogId ? dailyLogs.find((d) => d.id === reviewDailyLogId) || null : null),
    [dailyLogs, reviewDailyLogId]
  );

  const activeDeclineDailyLog = useMemo(
    () => (declineModalLogId ? dailyLogs.find((d) => d.id === declineModalLogId) || null : null),
    [dailyLogs, declineModalLogId]
  );

  const handleDownloadDoc = useCallback(
    (url: string, fileName: string) => {
      if (!url) return;
      try {
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName || 'document.pdf';
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch {
        toast('error', 'Could not trigger document download.');
      }
    },
    [toast]
  );

  // Slide-out left drawer (mirrors Parent & Tutor dashboards)
  const renderDrawer = () => {
    if (!isDrawerOpen) return null;
    const node = (
      <div
        {...getRtlLayoutAttrs(langKey)}
        className="fixed inset-0 z-[100020] flex justify-start"
        role="dialog"
        aria-modal="true"
        aria-label="Admin dashboard navigation menu"
      >
        <div
          className="fixed inset-0 bg-[#004AAD]/40 backdrop-blur-[1px]"
          onClick={() => setIsDrawerOpen(false)}
        />
        <nav
          id="admin-dashboard-navigation-drawer"
          className="ador-drawer-slide-in-start relative z-10 w-80 max-w-[88vw] h-full bg-white border-e-2 border-[#004AAD] shadow-2xl flex flex-col text-[#004AAD]"
        >
          <div className="px-4 py-4 bg-[#004AAD] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Shield className="w-5 h-5 shrink-0" />
              <span className="font-black text-sm truncate">Admin Desks</span>
            </div>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="w-8 h-8 rounded-lg bg-white text-[#004AAD] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {allowedDesks.map((desk) => {
              const active = effectiveDesk === desk;
              const slug = ADMIN_DESK_TO_SLUG[desk];
              const count = getTabBadgeCount(desk);
              return (
                <div key={desk} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-desk-nav={slug}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => selectDesk(desk, { fromDrawer: true })}
                    className={`flex-1 min-w-0 text-start px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between border ${
                      active
                        ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-sm'
                        : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'
                    }`}
                  >
                    <span className="truncate">{getTabLabel(desk)}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black border shrink-0 ms-1.5 ${
                        active
                          ? 'bg-white text-[#004AAD] border-white'
                          : 'bg-[#004AAD] text-white border-[#004AAD]'
                      }`}
                    >
                      <bdi>{count}</bdi>
                    </span>
                  </button>
                  <DrawerDeskCopyButton
                    isActiveRow={active}
                    isCopied={copiedDeskSlug === slug}
                    onCopy={() => handleCopyDeskLink(desk)}
                    deskLabel={getTabLabel(desk)}
                  />
                </div>
              );
            })}

            <div className="pt-3 mt-3 border-t border-[#004AAD] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  setIsPasswordModalOpen(true);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-white text-[#004AAD] border border-[#004AAD] flex items-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>{cardTr.changePassword || 'Change Password'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  onNavigateToWebsite();
                }}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-white text-[#004AAD] border border-[#004AAD] flex items-center justify-between cursor-pointer"
              >
                <span>Return to Website</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  onSignOut();
                }}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-[#004AAD] text-white border border-[#004AAD] flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </nav>
      </div>
    );
    return typeof document !== 'undefined' && document.body
      ? createPortal(node, document.body)
      : node;
  };

  // KPI cards driven strictly by the same ADMIN_ROLE_PERMISSIONS list
  const allKpiCards: Array<{ desk: AdminDeskTab; title: string; count: number; icon: React.ReactNode }> = [
    { desk: 'parent_desk', title: cardTr.registeredParentDeskTitle || 'Registered Parents', count: parentRegistrations.length, icon: <Users className="w-5 h-5" /> },
    { desk: 'tutor_desk', title: cardTr.registeredTutorDeskTitle || 'Registered Tutors', count: tutors.length, icon: <GraduationCap className="w-5 h-5" /> },
    { desk: 'parent_requests', title: deskT.tabParentRequests || 'Parent Tutor Requests', count: parentRequests.length, icon: <BookOpen className="w-5 h-5" /> },
    { desk: 'payments', title: cardTr.kpiParentPayments || 'Tuition Payments', count: payments.length, icon: <CreditCard className="w-5 h-5" /> },
    { desk: 'membership', title: deskT.tabMembership || 'Tutor Memberships', count: getTabBadgeCount('membership'), icon: <CreditCard className="w-5 h-5" /> },
    { desk: 'service fees', title: cardTr.kpiServiceFees || 'Placement Fees', count: applications.length, icon: <Briefcase className="w-5 h-5" /> },
    { desk: 'payouts', title: cardTr.kpiPayouts || 'Tutor Monthly Payouts', count: payouts.length, icon: <Send className="w-5 h-5" /> },
    { desk: 'reports', title: cardTr.kpiReports || 'Monthly Reports', count: reports.length, icon: <FileText className="w-5 h-5" /> },
    { desk: 'daily_reports', title: admTr.tabDailyReports || 'Daily Reports', count: dailyLogs.length, icon: <Clock className="w-5 h-5" /> },
    { desk: 'inquiries', title: admTr.kpiParentQueriesTitle || 'Parent Queries', count: liveParentInquiries.length, icon: <MessageSquare className="w-5 h-5" /> },
    { desk: 'tutor_inquiries', title: admTutorInqTr.headerTitle || 'Tutor Inquiries', count: liveTutorInquiries.length, icon: <MessageSquare className="w-5 h-5" /> },
    { desk: 'qualifications', title: getTabLabel('qualifications'), count: pendingQualCount, icon: <ClipboardCheck className="w-5 h-5" /> },
    { desk: 'jobs', title: deskT.tabJobs || 'Job Board Openings', count: jobs.length, icon: <Briefcase className="w-5 h-5" /> },
    { desk: 'resigned_tutors', title: deskT.tabResignedTutors || 'Tutor Resign Desk', count: resignations.length, icon: <UserMinus className="w-5 h-5" /> },
    { desk: 'blog', title: getTabLabel('blog'), count: educationalBlogPosts.length, icon: <BookOpen className="w-5 h-5" /> },
    { desk: 'online_tutoring', title: getTabLabel('online_tutoring'), count: onlineTutoringAssignments.length, icon: <Video className="w-5 h-5" /> },
    { desk: 'roles', title: deskT.tabRoles || 'Sub-Admin Roles', count: subAdmins.length, icon: <Shield className="w-5 h-5" /> },
  ];
  const kpiCards = allKpiCards.filter((k) => allowedDeskSet.has(k.desk));

  // Desk content renderer — never renders a desk forbidden for the active role
  const renderActiveDesk = () => {
    const deskToRender: AdminDeskTab = allowedDeskSet.has(effectiveDesk)
      ? effectiveDesk
      : allowedDesks[0] || 'parent_desk';
    switch (deskToRender) {
      /* ---------------- REGISTERED PARENTS ---------------- */
      case 'parent_desk':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.parent_desk}
            data-desk-label={getDeskDisplayLabel('admin', 'parent_desk')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black">{cardTr.registeredParentDeskTitle || 'Registered Parents'}</h3>
                <p className="text-xs font-medium">{cardTr.registeredParentDeskDesc || 'Approve, review, or remove registered parent & student accounts.'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openCreateParentModal}
                  className="px-3.5 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5 hover:opacity-90"
                >
                  <Plus className="w-4 h-4" />
                  <span>{regParentTr.addParentBtn}</span>
                </button>
                {onResequenceParents && parentRegistrations.length > 0 && (
                  <button
                    type="button"
                    onClick={onResequenceParents}
                    className="px-3 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#004AAD] hover:text-white transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{headerTr.resequenceIds}</span>
                  </button>
                )}
                <DeskCopyLinkButton
                  isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.parent_desk}
                  onCopy={() => handleCopyDeskLink('parent_desk')}
                  deskLabel={getTabLabel('parent_desk')}
                />
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={parentSearch}
                onChange={(e) => setParentSearch(e.target.value)}
                placeholder={regParentTr.searchPlaceholder}
                className="w-full ps-9 pe-4 py-2 rounded-xl border border-[#004AAD] text-xs sm:text-sm bg-white text-[#004AAD] focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
              />
            </div>

            <div className="overflow-x-auto rounded-xl border-2 border-[#004AAD]">
              <table className="w-full text-xs sm:text-sm text-start border-collapse min-w-[980px]">
                <thead className="bg-[#004AAD] text-white">
                  <tr>
                    <th className="py-3.5 px-3.5 text-start font-black whitespace-nowrap">{regTutorTr.idCol}</th>
                    <th className="py-3.5 px-3.5 text-start font-black whitespace-nowrap">{regTutorTr.profileCol}</th>
                    <th className="py-3.5 px-3.5 text-start font-black">{cardTr.thParentStudent || 'Parent / Student'}</th>
                    <th className="py-3.5 px-3.5 text-start font-black whitespace-nowrap">{regTutorTr.phoneCol}</th>
                    <th className="py-3.5 px-3.5 text-start font-black">{regTutorTr.emailCol}</th>
                    <th className="py-3.5 px-3.5 text-start font-black whitespace-nowrap">{regParentTr.statusLabel}</th>
                    <th className="py-3.5 px-3.5 text-start font-black whitespace-nowrap">{regTutorTr.actionsCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD]/25">
                  {filteredParents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center font-bold text-sm">
                        {regParentTr.emptyState}
                      </td>
                    </tr>
                  ) : (
                    filteredParents.map((p, idx) => {
                      const parentAvatarUrl =
                        p.avatarUrl ||
                        (p as any).profilePictureUrl ||
                        (p as any).photoUrl ||
                        '';
                      const shortId = getDisplayParentId(p, idx);
                      const displayName = getLocalizedPersonName(p.parentFullName, langKey);
                      const contactTime = resolvePreferredContactTime(p as any);
                      const contactTimeLabel =
                        contactTime === 'Not specified' ? regParentTr.notSpecified : contactTime;
                      return (
                        <tr key={p.id || idx} className="hover:bg-[#004AAD]/5 align-middle min-h-[88px]">
                          {/* 1. ID */}
                          <td className="py-4 px-3.5 font-mono text-sm sm:text-[15px] font-black whitespace-nowrap text-[#004AAD]">
                            <bdi>{shortId}</bdi>
                            {Array.isArray(p.previousDisplayIds) && p.previousDisplayIds.length > 0 && (
                              <div className="text-[10px] font-bold opacity-70 mt-0.5">
                                {headerTr.previousIdLabel}: <bdi>{p.previousDisplayIds[p.previousDisplayIds.length - 1]}</bdi>
                              </div>
                            )}
                          </td>
                          {/* 2. Large High-Contrast Profile Picture */}
                          <td className="py-4 px-3.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setAvatarPreview({
                                  name: displayName,
                                  id: shortId,
                                  url: parentAvatarUrl,
                                  role: 'parent',
                                })
                              }
                              aria-label={`${regTutorTr.profileCol}: ${displayName}`}
                              className="cursor-pointer rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#004AAD]/30 transition-transform hover:scale-105 inline-flex"
                            >
                              <UserAvatar
                                avatarUrl={parentAvatarUrl}
                                name={displayName}
                                role="parent"
                                size="accessible"
                                cover
                              />
                            </button>
                          </td>
                          {/* 3. Parent / Student Name + Preferred Contact Time badge */}
                          <td className="py-4 px-3.5">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedParentRef({
                                  id: p.id || `parent-row-${idx}`,
                                  rowIndex: idx + 1,
                                })
                              }
                              className="text-start cursor-pointer hover:underline focus:outline-none"
                            >
                              <div className="font-black text-sm sm:text-[15px] text-[#004AAD] leading-snug">
                                <bdi>{displayName}</bdi>
                              </div>
                            </button>
                            <div className="text-xs font-semibold text-[#004AAD]/90 mt-0.5">
                              <bdi>{getLocalizedPersonName(p.studentFullName || '', langKey)}</bdi>
                            </div>
                            <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#004AAD] bg-white text-[11px] font-bold text-[#004AAD]">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span>{regParentTr.preferredContactTimeShort}:</span>
                              <bdi className="font-black">{contactTimeLabel}</bdi>
                            </div>
                          </td>
                          {/* 4. Phone (Primary & Secondary stacked) */}
                          <td className="py-4 px-3.5 whitespace-nowrap text-xs font-bold text-[#004AAD]">
                            <div className="space-y-1">
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-wide opacity-80 me-1">
                                  {regParentTr.primaryPhoneShort}:
                                </span>
                                <bdi>{p.phoneNumber1?.trim() || regParentTr.notProvided}</bdi>
                              </div>
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-wide opacity-80 me-1">
                                  {regParentTr.secondaryPhoneShort}:
                                </span>
                                <bdi className={p.phoneNumber2?.trim() ? '' : 'opacity-70 font-semibold'}>
                                  {p.phoneNumber2?.trim() || regParentTr.notProvided}
                                </bdi>
                              </div>
                            </div>
                          </td>
                          {/* 5. Email */}
                          <td className="py-4 px-3.5 break-all text-xs sm:text-[13px] font-semibold text-[#004AAD]">
                            <bdi>{p.email || '—'}</bdi>
                          </td>
                          {/* 6. Status */}
                          <td className="py-4 px-3.5 whitespace-nowrap">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-extrabold border-2 ${
                                p.status === 'verified'
                                  ? 'bg-[#004AAD] text-white border-[#004AAD]'
                                  : 'bg-white text-[#004AAD] border-[#004AAD]'
                              }`}
                            >
                              {getLocalizedStatusPill(p.status || 'pending', langKey)}
                            </span>
                          </td>
                          {/* 7. Actions */}
                          <td className="py-4 px-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedParentRef({
                                    id: p.id || `parent-row-${idx}`,
                                    rowIndex: idx + 1,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{regParentTr.detailsBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleViewParentPdf(p, idx + 1)}
                                className="px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{regParentTr.viewPdfBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadParentPdf(p, idx + 1)}
                                className="px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{regParentTr.downloadPdfBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditParentModal(p)}
                                className="px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>{regParentTr.editParentBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onApproveParent(p.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeclineParent(p.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Decline</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    title: regParentTr.deleteConfirmTitle,
                                    message: `${p.parentFullName || shortId} — ${regParentTr.deleteConfirmMessage}`,
                                    onConfirm: () => {
                                      revokeParentPdfBlobUrl(p.id);
                                      revokeAllParentPdfBlobUrls();
                                      onDeleteParent(p.id);
                                      if (selectedParentRef?.id === (p.id || `parent-row-${idx}`)) {
                                        setSelectedParentRef(null);
                                      }
                                      setDeleteConfirm(null);
                                      toast('success', regParentTr.parentDeletedToast);
                                    },
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{regParentTr.deleteParentBtn}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      /* ---------------- REGISTERED TUTORS (EXACT 7-COLUMN ORDER) ---------------- */
      case 'tutor_desk':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.tutor_desk}
            data-desk-label={getDeskDisplayLabel('admin', 'tutor_desk')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black">{cardTr.registeredTutorDeskTitle || 'Registered Tutors'}</h3>
                <p className="text-xs font-medium">{cardTr.registeredTutorDeskDesc || 'Inspect tutor IDs, profile photos, contacts, Step 4 CV statements, and accreditation controls.'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTutorCrudForm({
                      name: '',
                      phone: '',
                      secondaryPhone: '',
                      email: '',
                      education: 'BSc/BA/LLB',
                      specialties: '',
                      coverLetterText: '',
                      assessmentScore: '',
                      status: 'pending',
                    });
                    setTutorCrudModal({ mode: 'create' });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#004AAD] text-white border border-[#004AAD] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{regTutorTr.addTutorBtn}</span>
                </button>
                {onResequenceTutors && tutors.length > 0 && (
                  <button
                    type="button"
                    onClick={onResequenceTutors}
                    className="px-3 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#004AAD] hover:text-white transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{headerTr.resequenceIds}</span>
                  </button>
                )}
                <DeskCopyLinkButton
                  isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.tutor_desk}
                  onCopy={() => handleCopyDeskLink('tutor_desk')}
                  deskLabel={getTabLabel('tutor_desk')}
                />
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={tutorSearch}
                onChange={(e) => setTutorSearch(e.target.value)}
                placeholder="Search tutor ID, name, phone, or email..."
                className="w-full ps-9 pe-4 py-2 rounded-xl border border-[#004AAD] text-xs sm:text-sm bg-white text-[#004AAD] focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
              />
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
              <table className="w-full text-xs text-start border-collapse min-w-[960px]">
                <thead className="bg-[#004AAD] text-white">
                  <tr>
                    <th className="p-3 text-start font-black whitespace-nowrap">{regTutorTr.idCol}</th>
                    <th className="p-3 text-start font-black whitespace-nowrap">{regTutorTr.profileCol}</th>
                    <th className="p-3 text-start font-black whitespace-nowrap">{regTutorTr.nameCol}</th>
                    <th className="p-3 text-start font-black whitespace-nowrap">{regTutorTr.phoneCol}</th>
                    <th className="p-3 text-start font-black whitespace-nowrap">{regTutorTr.emailCol}</th>
                    <th className="p-3 text-start font-black whitespace-nowrap">{regTutorTr.cvCol}</th>
                    <th className="p-3 text-start font-black whitespace-nowrap">{regTutorTr.actionsCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD]/20">
                  {filteredTutors.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center font-bold">
                        No registered tutors found.
                      </td>
                    </tr>
                  ) : (
                    filteredTutors.map((t, idx) => {
                      const regRecord =
                        tutorRegMap.get(t.id) ||
                        (t.email ? tutorRegMap.get(t.email.trim().toLowerCase()) : undefined) ||
                        null;
                      const cvText = (
                        regRecord?.coverLetterText ||
                        t.coverLetterText ||
                        t.bio ||
                        ''
                      ).trim();
                      const rawCvUrl =
                        regRecord?.cvResumeUrl ||
                        t.cvResumeUrl ||
                        (t as any).cvDocFile ||
                        (t as any).cvUrl ||
                        '';
                      const hasCvFile = Boolean(rawCvUrl && !String(rawCvUrl).startsWith('vault://'));
                      const snippet =
                        cvText.length > 90 ? `${cvText.slice(0, 90)}…` : cvText;
                      const assessment = resolveTutorAssessmentDisplay(t, regRecord);
                      const fileCount = collectAllTutorFiles(t, regRecord).length;

                      const tutorAvatarUrl =
                        t.avatarUrl ||
                        t.profilePictureUrl ||
                        t.profilePhotoUrl ||
                        t.photoUrl ||
                        t.avatar ||
                        regRecord?.profilePictureUrl ||
                        (regRecord as any)?.avatarUrl ||
                        '';
                      const shortTutorId = getDisplayTutorId(t, idx);
                      const localizedTutorName = getLocalizedPersonName(t.name, langKey);

                      return (
                        <tr key={t.id || idx} className="hover:bg-[#004AAD]/5 align-middle min-h-[88px]">
                          {/* 1. ID */}
                          <td className="py-4 px-3.5 font-mono text-sm sm:text-[15px] font-black whitespace-nowrap text-[#004AAD]">
                            <bdi>{shortTutorId}</bdi>
                            {Array.isArray(t.previousDisplayIds) && t.previousDisplayIds.length > 0 && (
                              <div className="text-[10px] font-bold opacity-70 mt-0.5">
                                {headerTr.previousIdLabel}: <bdi>{t.previousDisplayIds[t.previousDisplayIds.length - 1]}</bdi>
                              </div>
                            )}
                          </td>
                          {/* 2. Large High-Contrast Profile Picture */}
                          <td className="py-4 px-3.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setAvatarPreview({
                                  name: localizedTutorName,
                                  id: shortTutorId,
                                  url: tutorAvatarUrl,
                                  role: 'tutor',
                                })
                              }
                              aria-label={`${regTutorTr.profileCol}: ${localizedTutorName}`}
                              className="cursor-pointer rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#004AAD]/30 transition-transform hover:scale-105 inline-flex"
                            >
                              <UserAvatar
                                avatarUrl={tutorAvatarUrl}
                                name={localizedTutorName}
                                role="tutor"
                                size="accessible"
                                cover
                              />
                            </button>
                          </td>
                          {/* 3. Name */}
                          <td className="py-4 px-3.5 font-black text-sm sm:text-[15px] text-[#004AAD] whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedTutorId(t.id || `tutor-row-${idx}`)}
                              className="text-start cursor-pointer hover:underline focus:outline-none font-black text-[#004AAD]"
                            >
                              <bdi>{localizedTutorName}</bdi>
                            </button>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border-2 border-[#004AAD] bg-white text-[#004AAD]">
                                {getLocalizedStatusPill(t.profileStatus || t.accreditationStatus || 'pending', langKey)}
                              </span>
                              {(() => {
                                const resolvedIv = resolveTutorInterviewFields(t, regRecord, null);
                                const localIv = loadAdminInterviewMeta(t.id || regRecord?.id || t.email || '');
                                const rowIvStatus =
                                  resolvedIv.interviewStatus !== 'not_scheduled'
                                    ? resolvedIv.interviewStatus
                                    : localIv?.status || 'not_scheduled';
                                if (!rowIvStatus || rowIvStatus === 'not_scheduled') return null;
                                return (
                                  <InterviewStatusBadge
                                    status={rowIvStatus}
                                    language={langKey}
                                    compact
                                  />
                                );
                              })()}
                            </div>
                          </td>
                          {/* 4. Phone Number (Primary & Secondary stacked) */}
                          <td className="py-4 px-3.5 whitespace-nowrap text-xs font-bold text-[#004AAD]">
                            {(() => {
                              const phones = resolveTutorPhones(t as any, regRecord as any);
                              return (
                                <div className="space-y-1">
                                  <div>
                                    <span className="text-[10px] font-black uppercase tracking-wide opacity-80 me-1">
                                      {regTutorTr.primaryPhoneLabel}:
                                    </span>
                                    <bdi>{phones.primary || regTutorTr.notProvided}</bdi>
                                  </div>
                                  <div>
                                    <span className="text-[10px] font-black uppercase tracking-wide opacity-80 me-1">
                                      {regTutorTr.secondaryPhoneLabel}:
                                    </span>
                                    <bdi className={phones.secondary ? '' : 'opacity-70 font-semibold'}>
                                      {phones.secondary || regTutorTr.notProvided}
                                    </bdi>
                                  </div>
                                </div>
                              );
                            })()}
                          </td>
                          {/* 5. Email */}
                          <td className="py-4 px-3.5 break-all text-xs sm:text-[13px] font-semibold text-[#004AAD]">
                            <bdi>{t.email || regRecord?.email || '—'}</bdi>
                          </td>
                          {/* 6. CV (Step 4 cover letter / bio / 15-Q score / resume) */}
                          <td className="p-3 max-w-[280px]">
                            <div className="space-y-1.5">
                              {snippet ? (
                                <p className="text-[11px] leading-snug text-[#004AAD] break-words">
                                  <bdi>{snippet}</bdi>
                                </p>
                              ) : (
                                <p className="text-[11px] italic opacity-80">
                                  {hasCvFile ? 'CV document uploaded (Step 4)' : regTutorTr.noCvProvided}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  title={regTutorTr.assessmentScoreLabel}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border border-[#004AAD] bg-white text-[#004AAD]"
                                >
                                  <ClipboardCheck className="w-3 h-3 shrink-0" />
                                  {assessment.taken ? (
                                    <bdi>
                                      {assessment.score} / {assessment.maxScore} ({assessment.pct}%)
                                    </bdi>
                                  ) : (
                                    <bdi>{regTutorTr.assessmentNotTaken}</bdi>
                                  )}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedTutorId(
                                      (t as any).uid || t.id || (t.email ? String(t.email).trim().toLowerCase() : '') || `tutor-row-${idx}`
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>{regTutorTr.viewCvBtn}</span>
                                </button>
                              </div>
                            </div>
                          </td>
                          {/* 7. Action Buttons */}
                          <td className="p-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedTutorId(t.id || `tutor-row-${idx}`)}
                                className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{regParentTr.detailsBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleViewTutorPdf(t, regRecord, idx + 1)}
                                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{regTutorTr.viewRegPdfBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadTutorPdf(t, regRecord, idx + 1)}
                                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{regTutorTr.downloadRegPdfBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setFilesModalTutorId(t.id || `tutor-row-${idx}`)}
                                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <FolderOpen className="w-3.5 h-3.5" />
                                <span>{regTutorTr.uploadedFilesBtn}</span>
                                <span className="px-1.5 rounded-full bg-[#004AAD] text-white text-[9px] font-black">
                                  <bdi>{fileCount}</bdi>
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const rawStatus = String(t.accreditationStatus || t.profileStatus || 'pending').toLowerCase();
                                  const normalizedStatus: 'pending' | 'approved' | 'declined' =
                                    rawStatus.includes('approved')
                                      ? 'approved'
                                      : rawStatus.includes('declined')
                                        ? 'declined'
                                        : 'pending';
                                  const phones = resolveTutorPhones(t as any, regRecord as any);
                                  setTutorCrudForm({
                                    name: t.name || '',
                                    phone: phones.primary,
                                    secondaryPhone: phones.secondary,
                                    email: t.email || regRecord?.email || '',
                                    education: t.education || '',
                                    specialties: Array.isArray(t.specialties) ? t.specialties.join(', ') : '',
                                    coverLetterText: cvText,
                                    assessmentScore: assessment.taken ? String(assessment.score) : '',
                                    status: normalizedStatus,
                                  });
                                  setTutorCrudModal({ mode: 'edit', tutorId: t.id });
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>{regTutorTr.editTutorBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onApproveTutor(t.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeclineTutor(t.id)}
                                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Decline</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setInterviewModalTutorId(
                                    (t as any).uid || t.id || (t.email ? String(t.email).trim().toLowerCase() : '') || `tutor-row-${idx}`
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white border border-[#004AAD] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 hover:opacity-90 transition-opacity"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>{interviewModalTr.interviewBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    title: 'Delete Tutor',
                                    message: `Delete tutor ${t.name} (${t.id})?`,
                                    onConfirm: () => {
                                      revokeTutorPdfBlobUrl(t.id);
                                      revokeAllTutorPdfBlobUrls();
                                      onDeleteTutor(t.id);
                                      if (selectedTutorId === (t.id || `tutor-row-${idx}`)) {
                                        setSelectedTutorId(null);
                                      }
                                      if (filesModalTutorId === (t.id || `tutor-row-${idx}`)) {
                                        setFilesModalTutorId(null);
                                      }
                                      if (interviewModalTutorId === (t.id || `tutor-row-${idx}`)) {
                                        setInterviewModalTutorId(null);
                                      }
                                      setDeleteConfirm(null);
                                    },
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{deskT.deleteBtn}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      /* ---------------- PARENT TUTOR REQUESTS ---------------- */
      case 'parent_requests':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.parent_requests}
            data-desk-label={getDeskDisplayLabel('admin', 'parent_requests')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black">{deskT.parentRequestsTitle}</h3>
                <p className="text-xs">{deskT.parentRequestsSubtitle}</p>
              </div>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.parent_requests}
                onCopy={() => handleCopyDeskLink('parent_requests')}
                deskLabel={getTabLabel('parent_requests')}
              />
            </div>
            {parentRequests.length === 0 ? (
              <div className="p-8 rounded-xl border-2 border-dashed border-[#004AAD]/40 text-center text-xs font-bold">
                {deskT.noParentRequestsFound}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
                <table className="w-full text-xs border-collapse min-w-[720px]">
                  <thead className="bg-[#004AAD] text-white">
                    <tr>
                      <th className="p-3 text-start">{deskT.colSubmittedAt}</th>
                      <th className="p-3 text-start">{deskT.colParentGuardian}</th>
                      <th className="p-3 text-start">{deskT.colStudentAcademicNeed}</th>
                      <th className="p-3 text-start">{deskT.colStatus}</th>
                      <th className="p-3 text-start">{deskT.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#004AAD]/20">
                    {parentRequests.map((req: any) => (
                      <tr key={req.id}>
                        <td className="p-3 whitespace-nowrap"><bdi>{formatIsoOrTimestamp(req.submittedAt)}</bdi></td>
                        <td className="p-3 font-bold">{req.parentName || '—'}</td>
                        <td className="p-3">{req.studentName || ''} • {req.grade || ''} {req.subjects || ''}</td>
                        <td className="p-3 font-bold uppercase">{req.status || 'pending'}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const next = parentRequests.map((r: any) => r.id === req.id ? { ...r, status: 'approved' } : r);
                                setParentRequests(next);
                                safeStorage.setItem('ador_parent_tutoring_requests', JSON.stringify(next));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = parentRequests.filter((r: any) => r.id !== req.id);
                                setParentRequests(next);
                                safeStorage.setItem('ador_parent_tutoring_requests', JSON.stringify(next));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                            >
                              {deskT.deleteBtn}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );

      /* ---------------- RESIGNED TUTORS ---------------- */
      case 'resigned_tutors':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.resigned_tutors}
            data-desk-label={getDeskDisplayLabel('admin', 'resigned_tutors')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black">{deskT.resignedTutorsTitle}</h3>
                <p className="text-xs">{deskT.resignedTutorsSubtitle}</p>
              </div>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.resigned_tutors}
                onCopy={() => handleCopyDeskLink('resigned_tutors')}
                deskLabel={getTabLabel('resigned_tutors')}
              />
            </div>
            {resignations.length === 0 ? (
              <div className="p-8 rounded-xl border-2 border-dashed border-[#004AAD]/40 text-center text-xs font-bold">
                {deskT.noResignationRequestsFound}
              </div>
            ) : (
              <div className="space-y-3">
                {resignations.map((r: any) => (
                  <div key={r.id} className="p-4 rounded-xl border border-[#004AAD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs space-y-1">
                      <div className="font-black text-sm">{r.tutorName || 'Tutor'} (<bdi>{r.tutorId || r.id}</bdi>)</div>
                      <div>{r.reason || 'No reason provided'}</div>
                      <div className="opacity-80"><bdi>{formatIsoOrTimestamp(r.submittedAt)}</bdi></div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = resignations.map((x: any) => x.id === r.id ? { ...x, status: 'approved' } : x);
                          setResignations(next);
                          safeStorage.setItem('ador_tutor_resignations', JSON.stringify(next));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>{deskT.approveClearanceBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = resignations.filter((x: any) => x.id !== r.id);
                          setResignations(next);
                          safeStorage.setItem('ador_tutor_resignations', JSON.stringify(next));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer"
                      >
                        {deskT.deleteBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      /* ---------------- PARENT TUITION PAYMENTS ---------------- */
      case 'payments':
        return (
          <div className="space-y-5">
            <div
              data-desk-panel={ADMIN_DESK_TO_SLUG.payments}
              data-desk-label={getDeskDisplayLabel('admin', 'payments')}
              {...deskContextHandlers}
              className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-black">{cardTr.deskParentPaymentsTitle || 'Parent Tuition Payments'}</h3>
                  <p className="text-xs">{cardTr.deskParentPaymentsDesc || 'Verify tuition receipts submitted by parents.'}</p>
                </div>
                <DeskCopyLinkButton
                  isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.payments}
                  onCopy={() => handleCopyDeskLink('payments')}
                  deskLabel={getTabLabel('payments')}
                />
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  placeholder="Search parent, student, or transaction reference..."
                  className="w-full ps-9 pe-4 py-2 rounded-xl border border-[#004AAD] text-xs sm:text-sm bg-white text-[#004AAD]"
                />
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
                <table className="w-full text-xs border-collapse min-w-[780px]">
                  <thead className="bg-[#004AAD] text-white">
                    <tr>
                      <th className="p-3 text-start">{cardTr.thParentStudent || 'Parent / Student'}</th>
                      <th className="p-3 text-start">Month / Amount</th>
                      <th className="p-3 text-start">Reference</th>
                      <th className="p-3 text-start">Status</th>
                      <th className="p-3 text-start">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#004AAD]/20">
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center font-bold">
                          No payment records found.
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((pay) => {
                        const resolvedParentDisp =
                          (pay.parentId && parentDisplayIdMap.get(pay.parentId)) ||
                          ((pay as any).parentEmail &&
                            parentDisplayIdMap.get(String((pay as any).parentEmail).trim().toLowerCase())) ||
                          (pay.parentId ? formatShortParentId(pay.parentId) : '');
                        return (
                        <tr key={pay.id}>
                          <td className="p-3">
                            <div className="font-bold flex flex-wrap items-center gap-1.5">
                              {resolvedParentDisp && (
                                <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-[#004AAD] text-white">
                                  <bdi>{resolvedParentDisp}</bdi>
                                </span>
                              )}
                              <span>{getLocalizedPersonName(pay.parentName, langKey)}</span>
                            </div>
                            <div className="text-[11px] opacity-85">{getLocalizedPersonName(pay.studentName || '', langKey)}</div>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <div className="font-bold"><bdi>{pay.amount?.toLocaleString?.() || pay.amount} ETB</bdi></div>
                            <div className="text-[11px]"><bdi>{getLocalizedMonth(pay.month || '', langKey)}</bdi></div>
                          </td>
                          <td className="p-3 font-mono"><bdi>{pay.reference || pay.id}</bdi></td>
                          <td className="p-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pay.status === 'approved' ? 'bg-[#004AAD] text-white border-[#004AAD]' : 'bg-white text-[#004AAD] border-[#004AAD]'}`}>
                              {getLocalizedStatusPill(pay.status, langKey)}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5">
                              {pay.screenshotUrl && (
                                <button
                                  type="button"
                                  onClick={() => onViewReceipt(pay.screenshotUrl, `${pay.parentName} — ${pay.month}`, pay)}
                                  className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                                >
                                  Receipt
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(pay.id, 'approved')}
                                className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(pay.id, 'rejected')}
                                className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <PaymentNotificationDesk
              language={langKey}
              parentRegistrations={parentRegistrations}
              payments={payments}
              paymentNotifications={paymentNotifications}
              onNotificationSent={onPaymentNotificationSent}
              onUpdateAmountDue={onUpdateParentAmountDue}
            />
          </div>
        );

      /* ---------------- TUTOR MEMBERSHIPS ---------------- */
      case 'membership':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.membership}
            data-desk-label={getDeskDisplayLabel('admin', 'membership')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black">{deskT.tabMembership || 'Tutor 500 ETB Memberships'}</h3>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.membership}
                onCopy={() => handleCopyDeskLink('membership')}
                deskLabel={getTabLabel('membership')}
              />
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
              <table className="w-full text-xs border-collapse min-w-[700px]">
                <thead className="bg-[#004AAD] text-white">
                  <tr>
                    <th className="p-3 text-start">ID</th>
                    <th className="p-3 text-start">Tutor</th>
                    <th className="p-3 text-start">Membership Status</th>
                    <th className="p-3 text-start">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD]/20">
                  {tutors.map((t, idx) => (
                    <tr key={t.id}>
                      <td className="p-3 font-mono font-bold"><bdi>{getDisplayTutorId(t, idx)}</bdi></td>
                      <td className="p-3 font-bold">{getLocalizedPersonName(t.name, langKey)}</td>
                      <td className="p-3">{getLocalizedStatusPill((t as any).membershipStatus || t.membership500Status || 'unpaid', langKey)}</td>
                      <td className="p-3 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateTutorMembership(t.id, 'verified')}
                          className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer"
                        >
                          {deskT.approve500EtbBtn || 'Approve 500 ETB'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateTutorMembership(t.id, 'unpaid')}
                          className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                        >
                          {deskT.rejectBtn || 'Reject'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      /* ---------------- PLACEMENT SERVICE FEES / APPLICATIONS ---------------- */
      case 'service fees':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG['service fees']}
            data-desk-label={getDeskDisplayLabel('admin', 'service fees')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black">{cardTr.deskServiceFeesTitle || 'Placement Service Fees & Applications'}</h3>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG['service fees']}
                onCopy={() => handleCopyDeskLink('service fees')}
                deskLabel={getTabLabel('service fees')}
              />
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
              <table className="w-full text-xs border-collapse min-w-[740px]">
                <thead className="bg-[#004AAD] text-white">
                  <tr>
                    <th className="p-3 text-start">Application</th>
                    <th className="p-3 text-start">Tutor</th>
                    <th className="p-3 text-start">Service Fee</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-start">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD]/20">
                  {applications.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center font-bold">No job applications found.</td></tr>
                  ) : (
                    applications.map((app) => {
                      const appTutorDisp =
                        (app.tutorId && tutorDisplayIdMap.get(app.tutorId)) ||
                        (app.tutorEmail && tutorDisplayIdMap.get(String(app.tutorEmail).trim().toLowerCase())) ||
                        (app.tutorId ? formatShortTutorId(app.tutorId) : '');
                      return (
                      <tr key={app.id}>
                        <td className="p-3 font-bold">{app.jobTitle || app.jobId}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {appTutorDisp && (
                              <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-[#004AAD] text-white">
                                <bdi>{appTutorDisp}</bdi>
                              </span>
                            )}
                            <span>{getLocalizedPersonName(app.tutorName, langKey)}</span>
                          </div>
                        </td>
                        <td className="p-3">{getLocalizedStatusPill(app.serviceFeeStatus || 'pending', langKey)}</td>
                        <td className="p-3">{getLocalizedStatusPill(app.status || 'pending', langKey)}</td>
                        <td className="p-3 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateServiceFeeStatus(app.id, 'approved')}
                            className="px-2 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Approve Fee
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateApplicationStatus(app.id, 'approved')}
                            className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                          >
                            Assign
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteApplication(app.id)}
                            className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                          >
                            {deskT.deleteBtn}
                          </button>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      /* ---------------- MONTHLY ACADEMIC REPORTS ---------------- */
      case 'reports':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.reports}
            data-desk-label={getDeskDisplayLabel('admin', 'reports')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black">{cardTr.deskReportsTitle || 'Monthly Academic Reports'}</h3>
                <p className="text-xs">{cardTr.deskReportsDesc || 'Preview dynamically generated PDFs from live form data, download, and release to parents.'}</p>
              </div>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.reports}
                onCopy={() => handleCopyDeskLink('reports')}
                deskLabel={getTabLabel('reports')}
              />
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Search student, tutor, or month..."
                className="w-full ps-9 pe-4 py-2 rounded-xl border border-[#004AAD] text-xs sm:text-sm bg-white text-[#004AAD]"
              />
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
              <table className="w-full text-xs border-collapse min-w-[820px]">
                <thead className="bg-[#004AAD] text-white">
                  <tr>
                    <th className="p-3 text-start">Student / Month</th>
                    <th className="p-3 text-start">Tutor</th>
                    <th className="p-3 text-start">Score</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-start">Target Parent</th>
                    <th className="p-3 text-start">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD]/20">
                  {filteredReports.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center font-bold">No monthly reports found.</td></tr>
                  ) : (
                    filteredReports.map((rep) => {
                      const selParentId = selectedParentByReport[rep.id] || rep.parentId || '';
                      const repTutorDisp =
                        (rep.tutorId && tutorDisplayIdMap.get(rep.tutorId)) ||
                        (rep.tutorId ? formatShortTutorId(rep.tutorId) : '');
                      return (
                        <tr key={rep.id}>
                          <td className="p-3">
                            <div className="font-bold">{getLocalizedPersonName(rep.studentName, langKey)}</div>
                            <div className="text-[11px]"><bdi>{getLocalizedMonth(rep.month, langKey)}</bdi></div>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {repTutorDisp && (
                                <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-[#004AAD] text-white">
                                  <bdi>{repTutorDisp}</bdi>
                                </span>
                              )}
                              <span>{getLocalizedPersonName(rep.tutorName || '', langKey)}</span>
                            </div>
                          </td>
                          <td className="p-3 font-black"><bdi>{rep.overallScore || (rep as any).overallGrade || '—'}</bdi></td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${rep.status === 'approved_for_parent' || rep.status === 'dispatched_to_parent' ? 'bg-[#004AAD] text-white border-[#004AAD]' : 'bg-white text-[#004AAD] border-[#004AAD]'}`}>
                              {getLocalizedStatusPill(rep.status || 'pending', langKey)}
                            </span>
                          </td>
                          <td className="p-3">
                            <select
                              value={selParentId}
                              onChange={(e) =>
                                setSelectedParentByReport((prev) => ({ ...prev, [rep.id]: e.target.value }))
                              }
                              className="px-2 py-1 rounded-lg border border-[#004AAD] text-[11px] bg-white text-[#004AAD]"
                            >
                              <option value="">Select parent…</option>
                              {parentRegistrations.map((p, pIdx) => (
                                <option key={p.id} value={p.id}>
                                  {getDisplayParentId(p, pIdx)} — {p.parentFullName} ({p.studentFullName})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => setReportPreview(rep)}
                                className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Preview PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  downloadMonthlyReportFromRecord(rep, rep.tutorName).catch(() =>
                                    toast('error', 'Could not generate report PDF.')
                                  );
                                }}
                                className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const target = parentRegistrations.find((p) => p.id === selParentId);
                                  onApproveReportForParent(
                                    rep.id,
                                    target
                                      ? {
                                          targetParentId: target.id,
                                          targetParentName: target.parentFullName,
                                          parentEmail: target.email,
                                        }
                                      : undefined
                                  );
                                }}
                                className="px-2 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Release
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeclineReport(rep.id)}
                                className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                              >
                                {deskT.declineBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteReport(rep.id)}
                                className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      /* ---------------- DAILY ATTENDANCE REPORTS ---------------- */
      case 'daily_reports':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.daily_reports}
            data-desk-label={getDeskDisplayLabel('admin', 'daily_reports')}
            {...deskContextHandlers}
            dir={isRtl ? 'rtl' : 'ltr'}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black">{admTr.dailyReportsHeaderTitle}</h3>
                <p className="text-xs">{admTr.dailyReportsHeaderDesc}</p>
              </div>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.daily_reports}
                onCopy={() => handleCopyDeskLink('daily_reports')}
                deskLabel={getTabLabel('daily_reports')}
              />
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              {(['all', 'unverified', 'verified', 'declined'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDailyFilter(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    dailyFilter === f ? 'bg-[#004AAD] text-white border-[#004AAD]' : 'bg-white text-[#004AAD] border-[#004AAD]'
                  }`}
                >
                  {f === 'all'
                    ? admTr.filterAllDaily
                    : f === 'verified'
                    ? admTr.filterVerified
                    : f === 'declined'
                    ? admTr.filterDeclined
                    : admTr.filterUnverified}
                </button>
              ))}
              <input
                type="text"
                value={dailySearch}
                onChange={(e) => setDailySearch(e.target.value)}
                placeholder={admTr.searchDailyPlaceholder}
                className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
            </div>

            {filteredDailyLogs.length === 0 ? (
              <div className="p-8 rounded-xl border-2 border-dashed border-[#004AAD]/40 text-center text-xs font-bold">
                {admTr.emptyDailyLogs}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border-2 border-[#004AAD]">
                <table className="w-full text-xs border-collapse min-w-[1040px]">
                  <thead className="bg-[#004AAD] text-white">
                    <tr>
                      <th className="p-3 text-start">{admTr.colStudentParent}</th>
                      <th className="p-3 text-start">{admTr.colDateHours}</th>
                      <th className="p-3 text-start">{admTr.colSubjectTopic}</th>
                      <th className="p-3 text-start min-w-[220px]">{admTr.colStrengthsGrowth}</th>
                      <th className="p-3 text-center">{admTr.colSessionProof}</th>
                      <th className="p-3 text-start min-w-[150px]">{admTr.colStatus}</th>
                      <th className="p-3 text-start min-w-[210px]">{admTr.colVerificationAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#004AAD]/20">
                    {filteredDailyLogs.map((log) => {
                      const status = resolveAttendanceStatus(log);
                      const isVerified = status === 'verified';
                      const isDeclined = status === 'declined';
                      const sg = extractStrengthAndGrowth(log);
                      const attachMeta = extractAttendanceAttachmentMeta(log);
                      const photoUrl = getEffectiveDailyPhotoUrl(log);
                      const hasVaultPending = Boolean(!photoUrl && attachMeta.isVault);
                      const isBroken = brokenPhotoLogIds.has(log.id);
                      const declineReason = extractDeclineReason(log);
                      const reviewer = extractReviewerInfo(log);
                      return (
                        <tr key={log.id} className="align-top bg-white">
                          <td className="p-3 font-bold">
                            <div><bdi>{getLocalizedPersonName(log.studentName, langKey) || admTr.labelNotProvided}</bdi></div>
                            <div className="text-[11px] font-semibold">
                              {admTr.labelTutorPrefix} <bdi>{getLocalizedPersonName(log.tutorName, langKey) || admTr.labelNotProvided}</bdi>
                            </div>
                            <div className="text-[10px] font-mono opacity-80"><bdi>{log.id}</bdi></div>
                            {log.parentEmail && (
                              <div className="text-[10px] font-normal break-all"><bdi>{log.parentEmail}</bdi></div>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <div className="font-bold"><bdi>{getLocalizedDate(log.date, langKey)}</bdi></div>
                            <div className="text-[11px] font-semibold">
                              <bdi>{log.hours || '0'}h</bdi>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="font-bold"><bdi>{log.subject || admTr.labelNotProvided}</bdi></div>
                            {log.topicsCovered && (
                              <div className="text-[11px] break-words max-w-[180px]"><bdi>{log.topicsCovered}</bdi></div>
                            )}
                          </td>
                          <td className="p-3 space-y-1 max-w-[280px] break-words">
                            <div>
                              <span className="font-black">{admTr.labelStrengths} </span>
                              <bdi>{sg.strengths || admTr.labelNotProvided}</bdi>
                            </div>
                            <div>
                              <span className="font-black">{admTr.labelGrowth} </span>
                              <bdi>{sg.growth || admTr.labelNotProvided}</bdi>
                            </div>
                            {sg.combined && (
                              <div className="text-[11px] pt-1 border-t border-[#004AAD]/20">
                                <bdi>{sg.combined}</bdi>
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            {photoUrl && !isBroken ? (
                              <button
                                type="button"
                                onClick={() => void handleOpenAttendancePhoto(log)}
                                aria-label={admTr.modalScreenshotPreviewTitle}
                                className="group inline-flex flex-col items-center gap-1 cursor-pointer"
                              >
                                <img
                                  src={photoUrl}
                                  alt={attachMeta.name || admTr.modalScreenshotPreviewTitle}
                                  onError={() =>
                                    setBrokenPhotoLogIds((prev) => {
                                      const next = new Set(prev);
                                      next.add(log.id);
                                      return next;
                                    })
                                  }
                                  className="w-12 h-12 rounded-lg object-cover border-2 border-[#004AAD] group-hover:scale-105 transition-transform bg-white"
                                />
                                {attachMeta.name && (
                                  <span className="text-[9px] font-semibold max-w-[96px] truncate"><bdi>{attachMeta.name}</bdi></span>
                                )}
                                <span className="text-[10px] font-bold underline">{admTr.btnViewReport}</span>
                              </button>
                            ) : isBroken ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setBrokenPhotoLogIds((prev) => {
                                    const next = new Set(prev);
                                    next.delete(log.id);
                                    return next;
                                  })
                                }
                                className="inline-flex flex-col items-center justify-center w-16 min-h-[48px] p-1 rounded-lg border-2 border-[#004AAD] bg-white text-[#004AAD] cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5 mb-0.5" />
                                <span className="text-[9px] font-bold leading-tight text-center">{admTr.btnRetryImage}</span>
                              </button>
                            ) : hasVaultPending ? (
                              <button
                                type="button"
                                onClick={() => void handleOpenAttendancePhoto(log)}
                                className="inline-flex flex-col items-center justify-center w-16 min-h-[48px] p-1 rounded-lg border-2 border-[#004AAD] bg-white text-[#004AAD] cursor-pointer"
                              >
                                <Eye className="w-4 h-4 mb-0.5" />
                                <span className="text-[9px] font-bold leading-tight text-center">{admTr.btnViewReport}</span>
                              </button>
                            ) : (
                              <div className="inline-flex flex-col items-center justify-center w-16 min-h-[48px] px-1 py-1 rounded-lg border border-dashed border-[#004AAD]/50 bg-white text-[#004AAD]/75">
                                <ImageIcon className="w-4 h-4" />
                                <span className="text-[9px] font-bold leading-tight text-center">{admTr.labelNoScreenshot}</span>
                              </div>
                            )}
                          </td>
                          <td className="p-3 space-y-1.5">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border border-[#004AAD] ${
                                isVerified || isDeclined
                                  ? 'bg-[#004AAD] text-white'
                                  : 'bg-white text-[#004AAD]'
                              }`}
                            >
                              {isVerified
                                ? admTr.badgeVerified
                                : isDeclined
                                ? admTr.badgeDeclined
                                : admTr.badgePendingReview}
                            </span>
                            {isDeclined && declineReason && (
                              <div className="p-2 rounded-lg border border-[#004AAD] bg-white text-[10px] font-semibold break-words max-w-[200px]">
                                <span className="font-black block">{admTr.labelDeclineReason}</span>
                                <bdi>{declineReason}</bdi>
                              </div>
                            )}
                            {reviewer.reviewedBy && (
                              <div className="text-[10px] font-medium">
                                {admTr.labelReviewedBy} <bdi>{reviewer.reviewedBy}</bdi>
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => setReviewDailyLogId(log.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{admTr.btnViewReport}</span>
                              </button>
                              <button
                                type="button"
                                disabled={dailyPdfLoadingId === log.id}
                                onClick={() => void handleViewDailyReportPdf(log)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer disabled:opacity-60"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{admTr.btnPrintReportPdf}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleVerifyDailyLog(log)}
                                className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white text-[11px] font-bold cursor-pointer"
                              >
                                {isVerified ? admTr.btnVerifiedDone : admTr.btnVerifySession}
                              </button>
                              {!isVerified && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenDeclineDailyLog(log)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border-2 border-[#004AAD] text-[11px] font-black cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>{admTr.btnDeclineSession}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    title: admTr.tabDailyReports,
                                    message: `${getLocalizedPersonName(log.studentName, langKey)} — ${getLocalizedDate(log.date, langKey)}`,
                                    onConfirm: () => {
                                      const next = dailyLogs.filter((d) => d.id !== log.id);
                                      void persistDailyLogs(next);
                                      setDeleteConfirm(null);
                                    },
                                  })
                                }
                                aria-label="Delete attendance log"
                                className="px-2 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] text-[11px] font-bold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );

      /* ---------------- PARENT INQUIRIES (STRICTLY PARENT-SCOPED) ---------------- */
      case 'inquiries':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.inquiries}
            data-desk-label={getDeskDisplayLabel('admin', 'inquiries')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-5 text-[#004AAD]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black">{admTr.parentQueriesHeaderTitle}</h3>
                <p className="text-xs">{admTr.parentQueriesHeaderDesc}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'new', 'contacted', 'resolved'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setParentInquiryFilter(f)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                      parentInquiryFilter === f
                        ? 'bg-[#004AAD] text-white border-[#004AAD]'
                        : 'bg-white text-[#004AAD] border-[#004AAD]'
                    }`}
                  >
                    {f === 'all' ? inqTr.filterAll : f === 'new' ? inqTr.filterOpen : f === 'contacted' ? inqTr.filterInReview : inqTr.filterResolved}
                  </button>
                ))}
                <DeskCopyLinkButton
                  isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.inquiries}
                  onCopy={() => handleCopyDeskLink('inquiries')}
                  deskLabel={getTabLabel('inquiries')}
                />
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={parentInquirySearch}
                onChange={(e) => setParentInquirySearch(e.target.value)}
                placeholder={admTr.searchQueriesPlaceholder}
                className="w-full ps-9 pe-4 py-2 rounded-xl border border-[#004AAD] text-xs sm:text-sm bg-white text-[#004AAD]"
              />
            </div>

            {filteredParentInquiries.length === 0 ? (
              <div className="p-8 rounded-2xl border-2 border-dashed border-[#004AAD]/40 text-center text-xs font-bold">
                {inqTr.emptyState}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredParentInquiries.map((inq) => (
                  <div key={inq.id} className="rounded-2xl p-4 border-2 border-[#004AAD] bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#004AAD]/30">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#004AAD] text-white">
                        {inqTr.parentSourceBadge}
                      </span>
                      <span className="text-[11px] font-bold"><bdi>{formatIsoOrTimestamp(inq.date || inq.submittedAt)}</bdi></span>
                    </div>
                    <div className="text-xs space-y-1">
                      <div className="font-black text-sm">{getLocalizedPersonName(inq.parentName, langKey)}</div>
                      <div className="break-all"><bdi>{inq.parentEmail || inq.email || '—'}</bdi> • <bdi>{inq.parentPhone || inq.phone || '—'}</bdi></div>
                    </div>
                    <div className="p-3 rounded-xl border border-[#004AAD] text-xs whitespace-pre-line break-words">
                      {inq.message}
                    </div>
                    {inq.adminReply && (
                      <div className="p-3 rounded-xl bg-[#004AAD] text-white text-xs whitespace-pre-line">
                        {inq.adminReply}
                      </div>
                    )}
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={replyDraftByInquiryId[inq.id] || ''}
                        onChange={(e) =>
                          setReplyDraftByInquiryId((prev) => ({ ...prev, [inq.id]: e.target.value }))
                        }
                        placeholder="Write reply to parent…"
                        className="w-full p-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-1.5">
                          <select
                            value={inq.status}
                            onChange={(e) => handleSetInquiryStatus(inq.id, e.target.value as 'new' | 'contacted' | 'resolved')}
                            className="px-2 py-1 rounded-lg bg-[#004AAD] text-white text-xs font-bold cursor-pointer"
                          >
                            <option value="new">{inqTr.statusOpen}</option>
                            <option value="contacted">{inqTr.statusInReview}</option>
                            <option value="resolved">{inqTr.statusResolved}</option>
                          </select>
                          {(inq.parentEmail || inq.email) && (
                            <a
                              href={`mailto:${inq.parentEmail || inq.email}`}
                              className="px-2.5 py-1 rounded-lg border border-[#004AAD] text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Email</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq)}
                            className="px-2 py-1 rounded-lg border border-[#004AAD] text-xs font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSendInquiryReply(inq.id)}
                          className="px-3 py-1 rounded-lg bg-[#004AAD] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Reply</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      /* ---------------- TUTOR INQUIRIES (DEDICATED COMPONENT) ---------------- */
      case 'tutor_inquiries':
        return (
          <AdminTutorInquiryDesk
            inquiries={liveTutorInquiries}
            language={langKey}
            copiedDeskSlug={copiedDeskSlug}
            onCopyDeskLink={() => handleCopyDeskLink('tutor_inquiries')}
            deskContextHandlers={deskContextHandlers}
            replyDraftByInquiryId={replyDraftByInquiryId}
            onChangeReplyDraft={(inqId, value) =>
              setReplyDraftByInquiryId((prev) => ({ ...prev, [inqId]: value }))
            }
            onSendReply={handleSendInquiryReply}
            onSetStatus={handleSetInquiryStatus}
            onDeleteInquiry={handleDeleteInquiry}
            formatTimestamp={formatIsoOrTimestamp}
          />
        );

      /* ---------------- JOB BOARD ---------------- */
      case 'jobs':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.jobs}
            data-desk-label={getDeskDisplayLabel('admin', 'jobs')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-4 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black">{cardTr.deskJobsTitle || 'Job Board Openings'}</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onOpenNewJobModal}
                  className="px-3.5 py-1.5 rounded-xl bg-[#004AAD] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Post New Job</span>
                </button>
                <DeskCopyLinkButton
                  isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.jobs}
                  onCopy={() => handleCopyDeskLink('jobs')}
                  deskLabel={getTabLabel('jobs')}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {jobs.map((job) => (
                <div key={job.id} className="p-4 rounded-xl border border-[#004AAD] space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-black text-sm">{job.title}</div>
                    <span className="px-2 py-0.5 rounded-full border border-[#004AAD] text-[10px] font-bold">
                      {job.status || 'open'}
                    </span>
                  </div>
                  <div>{job.location} • <bdi>{job.rate || `${job.monthlyEstimate} ETB`}</bdi></div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateJob({
                          ...job,
                          status: job.status === 'closed' ? 'open' : 'closed',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white font-bold cursor-pointer"
                    >
                      {job.status === 'closed' ? 'Reopen' : 'Close'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteJob(job.id)}
                      className="px-2.5 py-1 rounded-lg bg-white text-[#004AAD] border border-[#004AAD] font-bold cursor-pointer"
                    >
                      {deskT.deleteBtn}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      /* ---------------- PAYOUTS ---------------- */
      case 'payouts':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.payouts}
            data-desk-label={getDeskDisplayLabel('admin', 'payouts')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-5 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black">{cardTr.deskPayoutsTitle || 'Send Tutor Monthly Payouts'}</h3>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.payouts}
                onCopy={() => handleCopyDeskLink('payouts')}
                deskLabel={getTabLabel('payouts')}
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const tutor = tutors.find((t) => t.id === payoutForm.tutorId);
                if (!tutor || !payoutForm.amount) {
                  toast('warning', 'Select a tutor and enter an amount.');
                  return;
                }
                onSendPayout({
                  tutorId: tutor.id,
                  tutorName: tutor.name,
                  month: payoutForm.month || new Date().toISOString().slice(0, 7),
                  amount: Number(payoutForm.amount),
                  referenceNumber: payoutForm.referenceNumber || `PAY-${Date.now()}`,
                  paymentMethod: 'Bank Transfer',
                  notes: payoutForm.notes,
                } as any);
                setPayoutForm({ tutorId: '', month: '', amount: '', referenceNumber: '', notes: '' });
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl border border-[#004AAD]"
            >
              <select
                value={payoutForm.tutorId}
                onChange={(e) => setPayoutForm((p) => ({ ...p, tutorId: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              >
                <option value="">Select tutor…</option>
                {tutors.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.id})</option>
                ))}
              </select>
              <input
                type="month"
                value={payoutForm.month}
                onChange={(e) => setPayoutForm((p) => ({ ...p, month: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
              <input
                type="number"
                placeholder="Amount (ETB)"
                value={payoutForm.amount}
                onChange={(e) => setPayoutForm((p) => ({ ...p, amount: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
              >
                Dispatch Payout
              </button>
            </form>

            <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
              <table className="w-full text-xs border-collapse min-w-[640px]">
                <thead className="bg-[#004AAD] text-white">
                  <tr>
                    <th className="p-3 text-start">Tutor</th>
                    <th className="p-3 text-start">Month</th>
                    <th className="p-3 text-start">Amount</th>
                    <th className="p-3 text-start">Reference</th>
                    <th className="p-3 text-start">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD]/20">
                  {payouts.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center font-bold">No payouts disbursed yet.</td></tr>
                  ) : (
                    payouts.map((pay) => {
                      const payTutorDisp =
                        (pay.tutorId && tutorDisplayIdMap.get(pay.tutorId)) ||
                        ((pay as any).tutorEmail &&
                          tutorDisplayIdMap.get(String((pay as any).tutorEmail).trim().toLowerCase())) ||
                        (pay.tutorId ? formatShortTutorId(pay.tutorId) : '');
                      return (
                      <tr key={pay.id}>
                        <td className="p-3 font-bold">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {payTutorDisp && (
                              <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-[#004AAD] text-white">
                                <bdi>{payTutorDisp}</bdi>
                              </span>
                            )}
                            <span>{getLocalizedPersonName(pay.tutorName, langKey)}</span>
                          </div>
                        </td>
                        <td className="p-3"><bdi>{getLocalizedMonth(pay.month, langKey)}</bdi></td>
                        <td className="p-3 font-bold"><bdi>{pay.amount?.toLocaleString?.() || pay.amount} ETB</bdi></td>
                        <td className="p-3 font-mono"><bdi>{(pay as any).referenceNumber || pay.id}</bdi></td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => onDeletePayout(pay.id)}
                            className="px-2 py-1 rounded-lg border border-[#004AAD] text-xs font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      /* ---------------- QUALIFICATIONS REVIEW ---------------- */
      case 'qualifications':
        return (
          <Suspense fallback={<PageFallback />}>
            <AdminQualificationReviewDesk
              reviewerName={currentUser?.name || 'Ador Admin'}
              showToast={toast}
              onPendingCountChange={setPendingQualCount}
            />
          </Suspense>
        );

      /* ---------------- BLOG ---------------- */
      case 'blog':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.blog}
            data-desk-label={getDeskDisplayLabel('admin', 'blog')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-5 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                <span>Educational Blog</span>
              </h3>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.blog}
                onCopy={() => handleCopyDeskLink('blog')}
                deskLabel={getTabLabel('blog')}
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!blogForm.title.trim() || !blogForm.content.trim()) return;
                const now = Date.now();
                const post: EducationalBlogPost = {
                  id: `blog-${now}`,
                  title: blogForm.title.trim(),
                  category: blogForm.category.trim() || 'Study Tips',
                  excerpt: blogForm.excerpt.trim() || blogForm.content.slice(0, 140),
                  content: blogForm.content.trim(),
                  authorName: currentUser?.name || 'Ador Editorial',
                  published: true,
                  publishedAt: new Date().toISOString().slice(0, 10),
                  createdAt: now,
                  updatedAt: now,
                };
                onUpdateEducationalBlogPosts([post, ...educationalBlogPosts]);
                setBlogForm({ title: '', category: 'Study Tips', excerpt: '', content: '' });
                toast('success', 'Blog post published.');
              }}
              className="space-y-2.5 p-4 rounded-xl border border-[#004AAD]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Article title"
                  value={blogForm.title}
                  onChange={(e) => setBlogForm((b) => ({ ...b, title: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={blogForm.category}
                  onChange={(e) => setBlogForm((b) => ({ ...b, category: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Article content..."
                value={blogForm.content}
                onChange={(e) => setBlogForm((b) => ({ ...b, content: e.target.value }))}
                className="w-full p-2.5 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer">
                Publish Article
              </button>
            </form>

            <div className="space-y-2.5">
              {educationalBlogPosts.map((post) => (
                <div key={post.id} className="p-4 rounded-xl border border-[#004AAD] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-black text-sm">{post.title}</div>
                    <div>{post.category} • <bdi>{post.publishedAt || ''}</bdi></div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEducationalBlogPost(post.id)}
                    className="px-3 py-1 rounded-lg border border-[#004AAD] text-xs font-bold cursor-pointer self-start sm:self-center"
                  >
                    {deskT.deleteBtn}
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      /* ---------------- SUB-ADMIN ROLES ---------------- */
      case 'roles':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.roles}
            data-desk-label={getDeskDisplayLabel('admin', 'roles')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-5 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black">{cardTr.deskRolesTitle || 'Sub-Admin Management & Permissions'}</h3>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.roles}
                onCopy={() => handleCopyDeskLink('roles')}
                deskLabel={getTabLabel('roles')}
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!subAdminForm.name.trim() || !subAdminForm.email.trim()) return;
                const nextAdmin: SubAdminUser = {
                  id: `sub-${Date.now()}`,
                  name: subAdminForm.name.trim(),
                  email: subAdminForm.email.trim().toLowerCase(),
                  phone: subAdminForm.phone.trim(),
                  designation: 'academic_coordinator',
                  roleTitle: subAdminForm.roleTitle.trim() || 'Coordinator',
                  status: 'active',
                  addedAt: new Date().toISOString().split('T')[0],
                  permissions: {
                    canVerifyPayments: true,
                    canVerifyTutors: true,
                    canPostJobs: true,
                    canApproveReports: true,
                    canManageApplications: true,
                    canAssignRoles: false,
                  },
                };
                onUpdateSubAdmins([...subAdmins, nextAdmin]);
                setSubAdminForm({ name: '', email: '', phone: '', roleTitle: 'Coordinator' });
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl border border-[#004AAD]"
            >
              <input
                type="text"
                placeholder="Full name"
                value={subAdminForm.name}
                onChange={(e) => setSubAdminForm((s) => ({ ...s, name: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
              <input
                type="email"
                placeholder="Email"
                value={subAdminForm.email}
                onChange={(e) => setSubAdminForm((s) => ({ ...s, email: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
              <input
                type="text"
                placeholder="Role title"
                value={subAdminForm.roleTitle}
                onChange={(e) => setSubAdminForm((s) => ({ ...s, roleTitle: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer">
                Add Sub-Admin
              </button>
            </form>

            <div className="overflow-x-auto rounded-xl border border-[#004AAD]">
              <table className="w-full text-xs border-collapse min-w-[600px]">
                <thead className="bg-[#004AAD] text-white">
                  <tr>
                    <th className="p-3 text-start">Name</th>
                    <th className="p-3 text-start">Email</th>
                    <th className="p-3 text-start">Role</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-start">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#004AAD]/20">
                  {subAdmins.map((sa) => (
                    <tr key={sa.id}>
                      <td className="p-3 font-bold">{sa.name}</td>
                      <td className="p-3"><bdi>{sa.email}</bdi></td>
                      <td className="p-3">{sa.roleTitle}</td>
                      <td className="p-3 font-bold">{sa.status}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => onUpdateSubAdmins(subAdmins.filter((x) => x.id !== sa.id))}
                          className="px-2 py-1 rounded-lg border border-[#004AAD] text-xs font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      /* ---------------- ONLINE TUTORING DESK ---------------- */
      case 'online_tutoring':
        return (
          <div
            data-desk-panel={ADMIN_DESK_TO_SLUG.online_tutoring}
            data-desk-label={getDeskDisplayLabel('admin', 'online_tutoring')}
            {...deskContextHandlers}
            className="bg-white rounded-2xl border-2 border-[#004AAD] p-4 sm:p-6 space-y-5 text-[#004AAD]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black flex items-center gap-2">
                <Video className="w-5 h-5" />
                <span>Online Tutoring Desk</span>
              </h3>
              <DeskCopyLinkButton
                isCopied={copiedDeskSlug === ADMIN_DESK_TO_SLUG.online_tutoring}
                onCopy={() => handleCopyDeskLink('online_tutoring')}
                deskLabel={getTabLabel('online_tutoring')}
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!onlineForm.tutorId || !onlineForm.parentId) {
                  toast('warning', 'Select both a tutor and parent.');
                  return;
                }
                const parent = parentRegistrations.find((p) => p.id === onlineForm.parentId);
                onGrantOnlineAssignment({
                  tutorId: onlineForm.tutorId,
                  parentId: onlineForm.parentId,
                  studentName: onlineForm.studentName || parent?.studentFullName || 'Student',
                  scheduleLabel: onlineForm.scheduleLabel,
                });
                onToggleApprovedOnlineTutor(onlineForm.tutorId, true);
                setOnlineForm({ tutorId: '', parentId: '', studentName: '', scheduleLabel: 'Mon/Wed/Fri 5:00 PM' });
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl border border-[#004AAD]"
            >
              <select
                value={onlineForm.tutorId}
                onChange={(e) => setOnlineForm((o) => ({ ...o, tutorId: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              >
                <option value="">Select tutor…</option>
                {tutors.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <select
                value={onlineForm.parentId}
                onChange={(e) => setOnlineForm((o) => ({ ...o, parentId: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              >
                <option value="">Select parent…</option>
                {parentRegistrations.map((p) => (
                  <option key={p.id} value={p.id}>{p.parentFullName} ({p.studentFullName})</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Schedule label"
                value={onlineForm.scheduleLabel}
                onChange={(e) => setOnlineForm((o) => ({ ...o, scheduleLabel: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-[#004AAD] text-xs bg-white text-[#004AAD]"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer">
                Grant Assignment
              </button>
            </form>

            <div className="space-y-2.5 text-xs">
              {onlineTutoringAssignments.map((a) => {
                const aTutorDisp =
                  (a.tutorId && tutorDisplayIdMap.get(a.tutorId)) ||
                  (a.tutorId ? formatShortTutorId(a.tutorId) : '');
                const aParentDisp =
                  (a.parentId && parentDisplayIdMap.get(a.parentId)) ||
                  (a.parentId ? formatShortParentId(a.parentId) : '');
                return (
                <div key={a.id} className="p-3.5 rounded-xl border border-[#004AAD] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-black">
                      {aTutorDisp && <bdi className="font-mono me-1">{aTutorDisp}</bdi>}
                      {a.tutorName} → {a.studentName} ({aParentDisp ? <><bdi className="font-mono">{aParentDisp}</bdi> — </> : null}{a.parentName})
                    </div>
                    <div>{a.scheduleLabel} • Status: <strong>{a.status}</strong></div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateAssignmentStatus(a.id, a.status === 'active' ? 'paused' : 'active')}
                      className="px-2.5 py-1 rounded-lg bg-[#004AAD] text-white font-bold cursor-pointer"
                    >
                      {a.status === 'active' ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateAssignmentStatus(a.id, 'revoked')}
                      className="px-2.5 py-1 rounded-lg border border-[#004AAD] font-bold cursor-pointer"
                    >
                      Revoke
                    </button>
                  </div>
                </div>
                );
              })}
              {onlineTutoringSessions.length > 0 && (
                <p className="text-[11px] font-bold pt-2">
                  Recorded online sessions: <bdi>{onlineTutoringSessions.length}</bdi>
                </p>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div {...getRtlLayoutAttrs(langKey)} className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {renderDrawer()}

      {/* Immediate Frame-1 Personalized Dual-Mode Welcome Banner */}
      <WelcomeBanner
        role="admin"
        uid={currentUser?.id || currentUser?.email || 'admin'}
        name={getLocalizedPersonName(currentUser?.name || 'Administrator', langKey)}
        language={langKey}
      />

      {/* Executive Header (#004AAD Standardized) */}
      <header className="bg-[#004AAD] rounded-3xl p-4 sm:p-6 md:p-7 text-white shadow-xl border border-white space-y-4 sm:space-y-5 overflow-x-hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-white/20 min-w-0">
          <div className="flex items-center justify-between md:justify-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsDrawerOpen((prev) => !prev)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0 ${
                isDrawerOpen
                  ? 'bg-[#004AAD] text-white border-white'
                  : 'bg-white text-[#004AAD] border-[#004AAD]'
              }`}
              aria-label={headerTr.toggleMenuAria}
              aria-expanded={isDrawerOpen}
              aria-controls="admin-dashboard-navigation-drawer"
            >
              <span className="text-base leading-none font-black" aria-hidden="true">≡</span>
              <span>{headerTr.menu}</span>
            </button>
            <span className="font-extrabold text-xs sm:text-sm truncate min-w-0 text-end md:text-start">
              {headerTr.consoleTitle}
            </span>
          </div>

          <div className="w-full md:w-auto grid grid-cols-2 md:flex md:flex-wrap md:items-center gap-2 min-w-0">
            <select
              aria-label={headerTr.switchRoleAria}
              value={currentAdminRole}
              onChange={(e) => onSwitchAdminDesignation(e.target.value as AdminDesignation)}
              className="col-span-2 md:col-span-1 w-full md:w-auto min-w-0 px-3 py-2 rounded-xl bg-white text-[#004AAD] text-xs font-bold cursor-pointer"
            >
              <option value="super_admin">{headerTr.roles.super_admin}</option>
              <option value="academic_coordinator">{headerTr.roles.academic_coordinator}</option>
              <option value="finance_officer">{headerTr.roles.finance_officer}</option>
              <option value="operations_manager">{headerTr.roles.operations_manager}</option>
            </select>
            <button
              type="button"
              onClick={() => setIsPasswordModalOpen(true)}
              className="w-full md:w-auto min-w-0 px-3 py-2 rounded-xl bg-white text-[#004AAD] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{cardTr.changePassword || headerTr.changePassword}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full md:w-auto min-w-0 px-3 py-2 rounded-xl bg-[#004AAD] text-white border border-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{headerTr.signOut}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-start gap-3 sm:gap-4 min-w-0">
          <UserAvatar
            avatarUrl={currentUser?.avatarUrl}
            name={currentUser?.name || 'Admin'}
            role="admin"
            size="lg"
          />
          <div className="space-y-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-black break-words">
              <bdi>{getLocalizedPersonName(currentUser?.name || headerTr.roles.super_admin, langKey)}</bdi>
            </h1>
            <p className="text-xs sm:text-sm opacity-95 break-all">
              <bdi>{currentUser?.email || 'adortutorial@gmail.com'}</bdi>
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#004AAD] font-black">
                <bdi>{headerTr.roles[currentAdminRole] || currentAdminRole}</bdi>
              </span>
              <button
                type="button"
                onClick={onNavigateToWebsite}
                className="underline font-bold cursor-pointer"
              >
                {headerTr.returnToWebsite}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Executive KPI Grid */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((k) => {
          const active = effectiveDesk === k.desk;
          return (
            <button
              key={k.desk}
              type="button"
              onClick={() => selectDesk(k.desk)}
              className={`p-4 rounded-2xl border-2 text-start transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                active
                  ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-md'
                  : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD]/5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                {k.icon}
                <span className="text-xl font-black">
                  <bdi>{k.count}</bdi>
                </span>
              </div>
              <span className="text-xs font-extrabold leading-tight line-clamp-2">
                {k.title}
              </span>
            </button>
          );
        })}
      </section>

      {/* Mobile Select + Desktop Desk Tab Switcher */}
      <div className="space-y-2.5">
        <div className="sm:hidden">
          <select
            aria-label="Select Admin Desk"
            value={effectiveDesk}
            onChange={(e) => selectDesk(e.target.value as AdminDeskTab)}
            className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-black"
          >
            {allowedDesks.map((desk) => (
              <option key={desk} value={desk}>
                {getTabLabel(desk)} ({getTabBadgeCount(desk)})
              </option>
            ))}
          </select>
        </div>

        <div className="hidden sm:flex flex-wrap gap-2">
          {allowedDesks.map((desk) => {
            const active = effectiveDesk === desk;
            return (
              <button
                key={desk}
                type="button"
                data-desk-tab={ADMIN_DESK_TO_SLUG[desk]}
                aria-current={active ? 'page' : undefined}
                onClick={() => selectDesk(desk)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#004AAD] text-white border-[#004AAD] shadow-sm'
                    : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD]/5'
                }`}
              >
                <span>{getTabLabel(desk)}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    active ? 'bg-white text-[#004AAD]' : 'bg-[#004AAD] text-white'
                  }`}
                >
                  <bdi>{getTabBadgeCount(desk)}</bdi>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Desk Panel */}
      <main>{renderActiveDesk()}</main>

      {/* Modals */}
      {selectedTutorRecord && (
        <TutorCvModal
          tutor={selectedTutorRecord.tutor}
          regRecord={selectedTutorRecord.regRecord}
          language={langKey}
          onClose={() => setSelectedTutorId(null)}
          onPreviewDocument={(docInfo) =>
            setDocPreview({
              url: docInfo.url,
              title: docInfo.title,
              fileName: docInfo.fileName,
              mimeType: docInfo.mimeType,
              docType: docInfo.docType,
              tutorName: docInfo.tutorName,
            })
          }
          onViewRegistrationPdf={(t, regRec) => handleViewTutorPdf(t, regRec)}
          onOpenInterview={(t) => {
            const matchIdx = tutors.findIndex((item) => item.id === t.id || ((item as any).uid && (item as any).uid === (t as any).uid));
            setInterviewModalTutorId(
              (t as any).uid || t.id || (t.email ? String(t.email).trim().toLowerCase() : '') || (matchIdx >= 0 ? `tutor-row-${matchIdx}` : null)
            );
          }}
          onDownloadDoc={handleDownloadDoc}
          onNotify={toast}
        />
      )}

      {interviewModalRecord && (
        <AdminTutorInterviewModal
          tutor={interviewModalRecord.tutor}
          regRecord={interviewModalRecord.regRecord}
          rowIndex={interviewModalRecord.rowIndex}
          language={langKey}
          adminId={currentUser?.id}
          adminName={currentUser?.name}
          adminEmail={currentUser?.email}
          onClose={() => setInterviewModalTutorId(null)}
          onUpdateTutorInterview={onUpdateTutorInterview}
          onNotify={toast}
        />
      )}

      {filesModalRecord && (
        <TutorFilesModal
          tutor={filesModalRecord.tutor}
          regRecord={filesModalRecord.regRecord}
          language={langKey}
          onClose={() => setFilesModalTutorId(null)}
          onPreviewDocument={(docInfo) =>
            setDocPreview({
              url: docInfo.url,
              title: docInfo.title,
              fileName: docInfo.fileName,
              mimeType: docInfo.mimeType,
              docType: docInfo.docType,
              tutorName: docInfo.tutorName,
            })
          }
          onNotify={toast}
        />
      )}

      {tutorCrudModal &&
        createPortal(
          <div
            {...getRtlLayoutAttrs(langKey)}
            className="fixed inset-0 z-[100055] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setTutorCrudModal(null)}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = tutorCrudForm.name.trim();
                const email = tutorCrudForm.email.trim().toLowerCase();
                if (!name || !email) {
                  toast('warning', 'Name and email are required.');
                  return;
                }
                const nowTs = Date.now();
                const specialties = tutorCrudForm.specialties
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);
                const rawScore = tutorCrudForm.assessmentScore.trim();
                const parsedScore =
                  rawScore !== '' && !Number.isNaN(Number(rawScore))
                    ? Math.max(0, Math.min(15, Math.round(Number(rawScore))))
                    : undefined;
                const mappedProfileStatus =
                  tutorCrudForm.status === 'approved'
                    ? 'PROFILE_APPROVED'
                    : tutorCrudForm.status === 'declined'
                      ? 'DECLINED'
                      : 'PENDING_VERIFICATION';
                const mappedRegStatus =
                  tutorCrudForm.status === 'approved'
                    ? 'approved'
                    : tutorCrudForm.status === 'declined'
                      ? 'declined'
                      : 'pending_review';

                let nextTutors: TutorProfile[];
                let nextRegs: TutorRegistration21[];
                let targetTutorObj: any;
                let targetRegObj: any;

                if (tutorCrudModal.mode === 'create') {
                  const newId = getNextTutorId(tutors);
                  targetTutorObj = {
                    id: newId,
                    name,
                    email,
                    phone: tutorCrudForm.phone.trim(),
                    mobileNumber: tutorCrudForm.secondaryPhone.trim(),
                    secondaryPhone: tutorCrudForm.secondaryPhone.trim(),
                    education: tutorCrudForm.education.trim() || 'BSc/BA/LLB',
                    specialties,
                    subjects: specialties,
                    bio: tutorCrudForm.coverLetterText.trim(),
                    coverLetterText: tutorCrudForm.coverLetterText.trim(),
                    membershipStatus: 'unpaid',
                    accreditationStatus: tutorCrudForm.status,
                    profileStatus: mappedProfileStatus,
                    updatedAt: nowTs,
                    ...(parsedScore !== undefined
                      ? { assessmentScore: parsedScore, assessmentTotal: 15 }
                      : {}),
                  };
                  targetRegObj = {
                    id: newId,
                    submittedAt: new Date().toISOString(),
                    profilePictureUrl: '',
                    fullName: name,
                    gender: 'Male',
                    phoneNumber: tutorCrudForm.phone.trim(),
                    mobileNumber: tutorCrudForm.secondaryPhone.trim(),
                    city: 'Addis Ababa',
                    specificArea: '',
                    email,
                    telegramUsername: '',
                    religion: 'Other',
                    qualificationTier: 'BSc/BA/LLB',
                    fieldOfStudy: tutorCrudForm.education.trim() || 'Education',
                    tutorTeachingPreferences: specialties,
                    jobSitePreference: [],
                    expNationalCurriculum: 'Yes',
                    yearsOfExperience: '1+',
                    expInternationalCurriculum: 'No',
                    internationalCurriculums: [],
                    leadershipExperience: 'No',
                    preferredLocations: [],
                    nationalIdUrl: '',
                    cvResumeUrl: '',
                    coverLetterText: tutorCrudForm.coverLetterText.trim(),
                    agreedTerms: true,
                    status: mappedRegStatus,
                    accreditationStatus: tutorCrudForm.status,
                    profileStatus: mappedProfileStatus,
                    updatedAt: nowTs,
                    ...(parsedScore !== undefined
                      ? { assessmentScore: parsedScore, assessmentTotal: 15 }
                      : {}),
                  };
                  nextTutors = [targetTutorObj, ...tutors];
                  nextRegs = [targetRegObj, ...tutorRegistrations];
                } else {
                  const targetId = tutorCrudModal.tutorId!;
                  nextTutors = tutors.map((item) => {
                    if (item.id !== targetId) return item;
                    targetTutorObj = {
                      ...item,
                      name,
                      email,
                      phone: tutorCrudForm.phone.trim(),
                      mobileNumber: tutorCrudForm.secondaryPhone.trim(),
                      secondaryPhone: tutorCrudForm.secondaryPhone.trim(),
                      education: tutorCrudForm.education.trim(),
                      specialties: specialties.length > 0 ? specialties : item.specialties,
                      bio: tutorCrudForm.coverLetterText.trim(),
                      coverLetterText: tutorCrudForm.coverLetterText.trim(),
                      accreditationStatus: tutorCrudForm.status,
                      profileStatus: mappedProfileStatus,
                      updatedAt: nowTs,
                      ...(parsedScore !== undefined
                        ? { assessmentScore: parsedScore, assessmentTotal: 15 }
                        : {}),
                    };
                    return targetTutorObj;
                  });
                  const regExists = tutorRegistrations.some((r) => r.id === targetId);
                  if (regExists) {
                    nextRegs = tutorRegistrations.map((r) => {
                      if (r.id !== targetId) return r;
                      targetRegObj = {
                        ...r,
                        fullName: name,
                        email,
                        phoneNumber: tutorCrudForm.phone.trim(),
                        mobileNumber: tutorCrudForm.secondaryPhone.trim(),
                        coverLetterText: tutorCrudForm.coverLetterText.trim(),
                        status: mappedRegStatus,
                        accreditationStatus: tutorCrudForm.status,
                        profileStatus: mappedProfileStatus,
                        updatedAt: nowTs,
                        ...(parsedScore !== undefined
                          ? { assessmentScore: parsedScore, assessmentTotal: 15 }
                          : {}),
                      };
                      return targetRegObj;
                    });
                  } else {
                    nextRegs = tutorRegistrations;
                  }
                  // Invalidate old cached Tutor PDF Blob URL so View/Download always reflects latest data
                  revokeTutorPdfBlobUrl(targetId);
                }

                safeStorage.setItem('ador_tutors', JSON.stringify(nextTutors));
                safeStorage.setItem('ador_tutor_registrations', JSON.stringify(nextRegs));
                try {
                  syncManager.broadcast('ador_tutors', nextTutors);
                  syncManager.broadcast('ador_tutor_registrations', nextRegs);
                  syncManager
                    .commitStateMutationToServer({
                      ...(targetTutorObj ? { tutors: [targetTutorObj] } : {}),
                      ...(targetRegObj ? { tutorRegistrations: [targetRegObj] } : {}),
                    })
                    .catch(() => {});
                } catch {
                  // ignore sync fallback
                }
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new Event('ador_storage_updated'));
                }
                setTutorCrudModal(null);
                toast(
                  'success',
                  tutorCrudModal.mode === 'create'
                    ? regTutorTr.tutorCreatedToast
                    : regTutorTr.tutorRegPdfRefreshedToast
                );
              }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border-2 border-[#004AAD] w-full max-w-xl p-5 sm:p-6 shadow-2xl text-[#004AAD] space-y-3.5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b-2 border-[#004AAD]/20 pb-3">
                <h3 className="text-base font-black">
                  {tutorCrudModal.mode === 'create'
                    ? regTutorTr.addTutorTitle
                    : regTutorTr.editTutorTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setTutorCrudModal(null)}
                  className="p-1 rounded-full hover:bg-[#004AAD] hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-black block">{regTutorTr.nameCol} *</span>
                  <input
                    required
                    type="text"
                    value={tutorCrudForm.name}
                    onChange={(e) => setTutorCrudForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regTutorTr.primaryPhoneLabel}</span>
                  <input
                    type="text"
                    value={tutorCrudForm.phone}
                    onChange={(e) => setTutorCrudForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regTutorTr.secondaryPhoneFieldLabel}</span>
                  <input
                    type="text"
                    value={tutorCrudForm.secondaryPhone}
                    onChange={(e) => setTutorCrudForm((f) => ({ ...f, secondaryPhone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regTutorTr.emailCol} *</span>
                  <input
                    required
                    type="email"
                    value={tutorCrudForm.email}
                    onChange={(e) => setTutorCrudForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regTutorTr.statusLabel}</span>
                  <select
                    value={tutorCrudForm.status}
                    onChange={(e) =>
                      setTutorCrudForm((f) => ({
                        ...f,
                        status: e.target.value as 'pending' | 'approved' | 'declined',
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="declined">Declined</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regTutorTr.educationLabel}</span>
                  <input
                    type="text"
                    value={tutorCrudForm.education}
                    onChange={(e) => setTutorCrudForm((f) => ({ ...f, education: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regTutorTr.assessmentScoreLabel} (0-15)</span>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={tutorCrudForm.assessmentScore}
                    onChange={(e) =>
                      setTutorCrudForm((f) => ({ ...f, assessmentScore: e.target.value }))
                    }
                    placeholder="0 - 15"
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
              </div>

              <label className="space-y-1 block text-xs">
                <span className="font-black block">{regTutorTr.subjectsLabel}</span>
                <input
                  type="text"
                  value={tutorCrudForm.specialties}
                  onChange={(e) => setTutorCrudForm((f) => ({ ...f, specialties: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                />
              </label>

              <label className="space-y-1 block text-xs">
                <span className="font-black block">{regTutorTr.cvBioFieldLabel}</span>
                <textarea
                  rows={4}
                  value={tutorCrudForm.coverLetterText}
                  onChange={(e) =>
                    setTutorCrudForm((f) => ({ ...f, coverLetterText: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                />
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#004AAD]/20">
                <button
                  type="button"
                  onClick={() => setTutorCrudModal(null)}
                  className="px-4 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold cursor-pointer"
                >
                  {regTutorTr.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
                >
                  {tutorCrudModal.mode === 'create'
                    ? regTutorTr.createTutorBtn
                    : regTutorTr.saveTutorBtn}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Parent Registration Detail & PDF Modal */}
      <ParentDetailModal
        isOpen={Boolean(selectedParentRecord)}
        parent={selectedParentRecord?.parent || null}
        rowIndex={selectedParentRecord?.rowIndex}
        language={langKey}
        onClose={() => setSelectedParentRef(null)}
        onEdit={(p) => {
          setSelectedParentRef(null);
          openEditParentModal(p);
        }}
        onDelete={(p) => {
          setDeleteConfirm({
            title: regParentTr.deleteConfirmTitle,
            message: `${p.parentFullName || p.id} — ${regParentTr.deleteConfirmMessage}`,
            onConfirm: () => {
              revokeParentPdfBlobUrl(p.id);
              revokeAllParentPdfBlobUrls();
              onDeleteParent(p.id);
              setSelectedParentRef(null);
              setDeleteConfirm(null);
              toast('success', regParentTr.parentDeletedToast);
            },
          });
        }}
        onViewPdf={(p, idx) => handleViewParentPdf(p, idx)}
        onToast={(type, msg) => toast(type, msg)}
      />

      {/* Parent Create / Edit CRUD Modal (including Preferred Contact Time) */}
      {parentCrudModal &&
        createPortal(
          <div
            {...getRtlLayoutAttrs(langKey)}
            className="fixed inset-0 z-[100055] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs"
            onClick={() => setParentCrudModal(null)}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parentName = parentCrudForm.parentFullName.trim();
                const studentName = parentCrudForm.studentFullName.trim();
                if (!parentName) return;

                const customParts = parentCrudForm.customContactTime
                  .split(/\s*[,;|]\s*/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const mergedCommTimes = Array.from(
                  new Set([...parentCrudForm.preferredContactPresets, ...customParts])
                );
                const gradeList = parentCrudForm.studentGradeLevel
                  .split(/\s*,\s*/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const programList = parentCrudForm.programs
                  .split(/\s*,\s*/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const daysList = parentCrudForm.preferredDays
                  .split(/\s*,\s*/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const slotList = parentCrudForm.preferredTimeSlots
                  .split(/\s*,\s*/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const parsedFee =
                  parentCrudForm.monthlyFee.trim() !== '' && Number.isFinite(Number(parentCrudForm.monthlyFee))
                    ? Number(parentCrudForm.monthlyFee)
                    : undefined;
                const nowTs = Date.now();

                let targetRecord: ParentRegistration19;
                let nextParents: ParentRegistration19[];

                if (parentCrudModal.mode === 'create') {
                  const newId = getNextParentId(parentRegistrations);
                  targetRecord = {
                    id: newId,
                    submittedAt: new Date(nowTs).toISOString(),
                    registrationDate: new Date(nowTs).toISOString(),
                    createdAt: nowTs,
                    updatedAt: nowTs,
                    parentFullName: parentName,
                    studentFullName: studentName || 'Student',
                    phoneNumber1: parentCrudForm.phoneNumber1.trim(),
                    phoneNumber2: parentCrudForm.phoneNumber2.trim(),
                    email: parentCrudForm.email.trim(),
                    telegramUsername: parentCrudForm.telegramUsername.trim(),
                    city: parentCrudForm.city.trim() || 'Addis Ababa',
                    subcity: parentCrudForm.subcity.trim(),
                    specificArea: parentCrudForm.specificArea.trim(),
                    landmark: parentCrudForm.landmark.trim(),
                    deliveryMode: parentCrudForm.deliveryMode.trim() || 'Home 1-on-1 (In-Person)',
                    studentGradeLevel: gradeList.length > 0 ? gradeList : ['Grade 8'],
                    studentCurrentSchool: parentCrudForm.studentCurrentSchool.trim(),
                    requestedSubjects: parentCrudForm.requestedSubjects.trim(),
                    curriculumTrack: parentCrudForm.curriculumTrack.trim() || 'National Curriculum',
                    intlCurriculumName: parentCrudForm.intlCurriculumName.trim(),
                    internationalCurriculum: parentCrudForm.intlCurriculumName.trim(),
                    customUnlistedServiceText: parentCrudForm.customUnlistedServiceText.trim(),
                    tutorProgramSubscription:
                      programList.length > 0
                        ? programList
                        : [parentCrudForm.curriculumTrack.trim() || 'National Curriculum'],
                    selectedServices:
                      programList.length > 0
                        ? programList
                        : [parentCrudForm.curriculumTrack.trim() || 'National Curriculum'],
                    availableCommunicationTime: mergedCommTimes,
                    communicationMethod: ['Voice Mail(Direct Calling)'],
                    tutorDaysPerWeek: daysList,
                    preferredDays: daysList,
                    tutorPreferredTimeBlock: slotList,
                    preferredTime: slotList,
                    hourlySubscriptionTier: parentCrudForm.hourlySubscriptionTier.trim(),
                    yearlyPlanCommitment: parentCrudForm.yearlyPlanCommitment.trim(),
                    paymentMethod: parentCrudForm.paymentMethod.trim(),
                    transactionReference: parentCrudForm.transactionReference.trim(),
                    monthlyFee: parsedFee,
                    nextDueDate: parentCrudForm.nextDueDate.trim() || undefined,
                    additionalNotes: parentCrudForm.additionalNotes.trim(),
                    status: parentCrudForm.status,
                  };
                  nextParents = [targetRecord, ...parentRegistrations];
                  revokeParentPdfBlobUrl(targetRecord.id);
                } else {
                  const targetId = parentCrudModal.parentId!;
                  let updatedObj: ParentRegistration19 | null = null;
                  nextParents = parentRegistrations.map((item) => {
                    if (item.id !== targetId) return item;
                    updatedObj = {
                      ...item,
                      parentFullName: parentName,
                      studentFullName: studentName || item.studentFullName,
                      phoneNumber1: parentCrudForm.phoneNumber1.trim(),
                      phoneNumber2: parentCrudForm.phoneNumber2.trim(),
                      email: parentCrudForm.email.trim(),
                      telegramUsername: parentCrudForm.telegramUsername.trim(),
                      city: parentCrudForm.city.trim(),
                      subcity: parentCrudForm.subcity.trim(),
                      specificArea: parentCrudForm.specificArea.trim(),
                      landmark: parentCrudForm.landmark.trim(),
                      deliveryMode: parentCrudForm.deliveryMode.trim(),
                      studentGradeLevel: gradeList.length > 0 ? gradeList : item.studentGradeLevel,
                      studentCurrentSchool: parentCrudForm.studentCurrentSchool.trim(),
                      requestedSubjects: parentCrudForm.requestedSubjects.trim(),
                      curriculumTrack: parentCrudForm.curriculumTrack.trim() || item.curriculumTrack,
                      intlCurriculumName: parentCrudForm.intlCurriculumName.trim(),
                      internationalCurriculum: parentCrudForm.intlCurriculumName.trim(),
                      customUnlistedServiceText: parentCrudForm.customUnlistedServiceText.trim(),
                      tutorProgramSubscription:
                        programList.length > 0 ? programList : item.tutorProgramSubscription,
                      selectedServices:
                        programList.length > 0 ? programList : item.selectedServices,
                      availableCommunicationTime: mergedCommTimes,
                      tutorDaysPerWeek: daysList,
                      preferredDays: daysList,
                      tutorPreferredTimeBlock: slotList,
                      preferredTime: slotList,
                      hourlySubscriptionTier: parentCrudForm.hourlySubscriptionTier.trim(),
                      yearlyPlanCommitment: parentCrudForm.yearlyPlanCommitment.trim(),
                      paymentMethod: parentCrudForm.paymentMethod.trim(),
                      transactionReference: parentCrudForm.transactionReference.trim(),
                      monthlyFee: parsedFee ?? item.monthlyFee,
                      nextDueDate: parentCrudForm.nextDueDate.trim() || item.nextDueDate,
                      additionalNotes: parentCrudForm.additionalNotes.trim(),
                      status: parentCrudForm.status,
                      updatedAt: nowTs,
                    };
                    return updatedObj;
                  });
                  targetRecord = updatedObj || nextParents[0];
                  // Invalidate old cached PDF Blob URL so View/Download always reflects updated data
                  revokeParentPdfBlobUrl(targetId);
                }

                safeStorage.setItem('ador_parent_registrations', JSON.stringify(nextParents));
                try {
                  syncManager.broadcast('ador_parent_registrations', nextParents);
                  syncManager
                    .commitStateMutationToServer({
                      collection: 'parents',
                      parents: [targetRecord],
                    })
                    .catch(() => {});
                } catch {
                  // ignore sync fallback
                }
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new Event('ador_storage_updated'));
                }
                setParentCrudModal(null);
                toast(
                  'success',
                  parentCrudModal.mode === 'create'
                    ? regParentTr.parentCreatedToast
                    : regParentTr.parentUpdatedToast
                );
              }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border-2 border-[#004AAD] w-full max-w-2xl p-5 sm:p-6 shadow-2xl text-[#004AAD] space-y-4 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b-2 border-[#004AAD]/20 pb-3">
                <h3 className="text-base font-black">
                  {parentCrudModal.mode === 'create'
                    ? regParentTr.addParentTitle
                    : regParentTr.editParentTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setParentCrudModal(null)}
                  aria-label={regParentTr.closeBtn}
                  className="p-1 rounded-full hover:bg-[#004AAD] hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Preferred Contact Time (Highlighted) */}
              <div className="p-3.5 rounded-2xl border-2 border-[#004AAD] bg-[#004AAD]/5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{regParentTr.preferredContactTimeLabel}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {PREFERRED_CONTACT_TIME_PRESETS.map((preset) => {
                    const active = parentCrudForm.preferredContactPresets.includes(preset);
                    return (
                      <label
                        key={preset}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#004AAD] text-white border-[#004AAD] font-bold'
                            : 'bg-white text-[#004AAD] border-[#004AAD]/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() =>
                            setParentCrudForm((f) => ({
                              ...f,
                              preferredContactPresets: f.preferredContactPresets.includes(preset)
                                ? f.preferredContactPresets.filter((x) => x !== preset)
                                : [...f.preferredContactPresets, preset],
                            }))
                          }
                          className="accent-[#004AAD]"
                        />
                        <bdi>{preset}</bdi>
                      </label>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={parentCrudForm.customContactTime}
                  onChange={(e) =>
                    setParentCrudForm((f) => ({ ...f, customContactTime: e.target.value }))
                  }
                  placeholder={regParentTr.customContactTimePlaceholder}
                  className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD] text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.parentNameLabel} *</span>
                  <input
                    required
                    type="text"
                    value={parentCrudForm.parentFullName}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, parentFullName: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.studentNameLabel} *</span>
                  <input
                    required
                    type="text"
                    value={parentCrudForm.studentFullName}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, studentFullName: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.primaryPhoneLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.phoneNumber1}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, phoneNumber1: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.secondaryPhoneLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.phoneNumber2}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, phoneNumber2: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.emailLabel}</span>
                  <input
                    type="email"
                    value={parentCrudForm.email}
                    onChange={(e) => setParentCrudForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.telegramLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.telegramUsername}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, telegramUsername: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.cityLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.city}
                    onChange={(e) => setParentCrudForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.subcityLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.subcity}
                    onChange={(e) => setParentCrudForm((f) => ({ ...f, subcity: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.specificAreaLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.specificArea}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, specificArea: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.landmarkLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.landmark}
                    onChange={(e) => setParentCrudForm((f) => ({ ...f, landmark: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.gradeLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.studentGradeLevel}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, studentGradeLevel: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.schoolLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.studentCurrentSchool}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, studentCurrentSchool: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.subjectsLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.requestedSubjects}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, requestedSubjects: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{step3Tr.curriculumTrackField}</span>
                  <select
                    value={parentCrudForm.curriculumTrack}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, curriculumTrack: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  >
                    <option value="National Curriculum">{step3Tr.nationalTrackName}</option>
                    <option value="International Curriculum / Check-point">
                      {step3Tr.intlTrackName}
                    </option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{step3Tr.intlCurriculumField}</span>
                  <input
                    type="text"
                    value={parentCrudForm.intlCurriculumName}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, intlCurriculumName: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{step3Tr.selectedServicesField}</span>
                  <input
                    type="text"
                    value={parentCrudForm.programs}
                    onChange={(e) => setParentCrudForm((f) => ({ ...f, programs: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{step3Tr.unlistedServiceField}</span>
                  <input
                    type="text"
                    value={parentCrudForm.customUnlistedServiceText}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({
                        ...f,
                        customUnlistedServiceText: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.deliveryModeLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.deliveryMode}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, deliveryMode: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.preferredDaysLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.preferredDays}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, preferredDays: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.tutoringTimeSlotLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.preferredTimeSlots}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, preferredTimeSlots: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.statusLabel}</span>
                  <select
                    value={parentCrudForm.status}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({
                        ...f,
                        status: e.target.value as
                          | 'pending'
                          | 'verified'
                          | 'contacted'
                          | 'declined'
                          | 'locked',
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  >
                    <option value="pending">Pending</option>
                    <option value="verified">Approved / Verified</option>
                    <option value="contacted">Contacted</option>
                    <option value="declined">Declined</option>
                    <option value="locked">Locked</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.paymentMethodLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.paymentMethod}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, paymentMethod: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.transactionRefLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.transactionReference}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, transactionReference: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.monthlyFeeLabel}</span>
                  <input
                    type="number"
                    min={0}
                    value={parentCrudForm.monthlyFee}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, monthlyFee: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.nextDueDateLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.nextDueDate}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, nextDueDate: e.target.value }))
                    }
                    placeholder="YYYY-MM-DD"
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.sessionHoursLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.hourlySubscriptionTier}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, hourlySubscriptionTier: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-black block">{regParentTr.yearlyCommitmentLabel}</span>
                  <input
                    type="text"
                    value={parentCrudForm.yearlyPlanCommitment}
                    onChange={(e) =>
                      setParentCrudForm((f) => ({ ...f, yearlyPlanCommitment: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                  />
                </label>
              </div>

              <label className="space-y-1 block text-xs">
                <span className="font-black block">{regParentTr.notesLabel}</span>
                <textarea
                  rows={3}
                  value={parentCrudForm.additionalNotes}
                  onChange={(e) =>
                    setParentCrudForm((f) => ({ ...f, additionalNotes: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#004AAD] bg-white text-[#004AAD]"
                />
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#004AAD]/20">
                <button
                  type="button"
                  onClick={() => setParentCrudModal(null)}
                  className="px-4 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold cursor-pointer"
                >
                  {regParentTr.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
                >
                  {parentCrudModal.mode === 'create'
                    ? regParentTr.createParentBtn
                    : regParentTr.saveParentBtn}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {avatarPreview &&
        createPortal(
          <div
            {...getRtlLayoutAttrs(langKey)}
            className="fixed inset-0 z-[100060] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
            onClick={() => setAvatarPreview(null)}
          >
            <div
              className="bg-white rounded-3xl border-2 border-[#004AAD] p-6 max-w-sm w-full text-center space-y-4 text-[#004AAD] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#004AAD]/20 pb-2">
                <span className="text-xs font-black uppercase tracking-wider">
                  {regTutorTr.profileCol} • <bdi>{avatarPreview.id}</bdi>
                </span>
                <button
                  type="button"
                  onClick={() => setAvatarPreview(null)}
                  aria-label={regTutorTr.closeModal}
                  className="p-1 rounded-full text-[#004AAD] hover:bg-[#004AAD] hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex justify-center py-2">
                <UserAvatar
                  avatarUrl={avatarPreview.url}
                  name={avatarPreview.name}
                  role={avatarPreview.role}
                  size="hero"
                  cover
                />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-black break-words">
                  <bdi>{avatarPreview.name}</bdi>
                </h4>
                <p className="text-sm font-mono font-bold opacity-90">
                  <bdi>{avatarPreview.id}</bdi>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAvatarPreview(null)}
                className="w-full py-2.5 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
              >
                {regTutorTr.closeModal}
              </button>
            </div>
          </div>,
          document.body
        )}

      {reportPreview && (
        <Suspense fallback={<PageFallback />}>
          <MonthlyReportPdfModal
            isOpen={Boolean(reportPreview)}
            onClose={() => setReportPreview(null)}
            report={reportPreview}
            tutorName={reportPreview.tutorName}
            language={langKey}
          />
        </Suspense>
      )}

      {docPreview &&
        createPortal(
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100070] flex items-center justify-center p-3 bg-black/70"
            onClick={() => setDocPreview(null)}
          >
            <div
              className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl border-2 border-[#004AAD] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 bg-[#004AAD] text-white flex items-center justify-between">
                <span className="font-bold text-sm truncate">{docPreview.title}</span>
                <button
                  type="button"
                  onClick={() => setDocPreview(null)}
                  className="w-8 h-8 rounded-lg bg-white text-[#004AAD] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-auto p-3">
                <Suspense fallback={<PageFallback />}>
                  <SafeDocumentViewer
                    url={docPreview.url}
                    title={docPreview.title}
                    fileName={docPreview.fileName}
                    mimeType={docPreview.mimeType}
                    docType={docPreview.docType}
                    tutorName={docPreview.tutorName}
                    onDownload={() => handleDownloadDoc(docPreview.url, docPreview.fileName || 'document.pdf')}
                  />
                </Suspense>
              </div>
            </div>
          </div>,
          document.body
        )}

      <InAppPdfPreviewModal
        isOpen={Boolean(pdfPreviewModal)}
        previewUrl={pdfPreviewModal?.url || null}
        title={pdfPreviewModal?.title || 'PDF Preview'}
        recordId={pdfPreviewModal?.recordId}
        recordName={pdfPreviewModal?.recordName}
        fileName={pdfPreviewModal?.fileName || 'document.pdf'}
        language={langKey}
        previewData={pdfPreviewModal?.previewData || null}
        pdfByteLength={pdfPreviewModal?.pdfByteLength}
        isValidPdf={pdfPreviewModal?.isValidPdf}
        onDownload={() => pdfPreviewModal?.onDownload()}
        onClose={closePdfPreviewModal}
      />

      <Suspense fallback={null}>
        <ChangePasswordModal
          isOpen={isPasswordModalOpen}
          onClose={() => setIsPasswordModalOpen(false)}
          userEmail={currentUser?.email || ''}
          userRole="admin"
          language={langKey}
          onSuccessToast={(msg) => toast('success', msg)}
        />
      </Suspense>

      {deleteConfirm &&
        createPortal(
          <div className="fixed inset-0 z-[100080] flex items-center justify-center p-4 bg-black/60">
            <div className="bg-white rounded-2xl border-2 border-[#004AAD] p-6 max-w-md w-full space-y-4 text-[#004AAD] shadow-2xl">
              <div className="flex items-center gap-2 font-black text-base">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{deleteConfirm.title}</span>
              </div>
              <p className="text-xs font-medium">{deleteConfirm.message}</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-1.5 rounded-xl border border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold cursor-pointer"
                >
                  {admTr.btnCancel}
                </button>
                <button
                  type="button"
                  onClick={deleteConfirm.onConfirm}
                  className="px-4 py-1.5 rounded-xl bg-[#004AAD] text-white text-xs font-bold cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Attendance Review & Detail Modal */}
      {activeReviewDailyLog &&
        createPortal(
          (() => {
            const log = activeReviewDailyLog;
            const status = resolveAttendanceStatus(log);
            const sg = extractStrengthAndGrowth(log);
            const attachMeta = extractAttendanceAttachmentMeta(log);
            const photoUrl = getEffectiveDailyPhotoUrl(log);
            const isBroken = brokenPhotoLogIds.has(log.id);
            const declineReason = extractDeclineReason(log);
            const reviewer = extractReviewerInfo(log);
            return (
              <div
                dir={isRtl ? 'rtl' : 'ltr'}
                className="fixed inset-0 z-[100085] flex items-center justify-center p-3 sm:p-4 bg-[#004AAD]/80 backdrop-blur-xs"
                onClick={() => setReviewDailyLogId(null)}
              >
                <div
                  className="bg-white rounded-2xl border-2 border-[#004AAD] max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col text-[#004AAD] shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="bg-[#004AAD] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
                    <h4 className="text-sm font-black flex items-center gap-2 truncate">
                      <ClipboardCheck className="w-4 h-4 shrink-0" />
                      <span className="truncate">{admTr.modalReviewTitle} — <bdi>{log.id}</bdi></span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setReviewDailyLogId(null)}
                      aria-label={admTr.modalCloseBtn}
                      className="w-8 h-8 rounded-full border border-white text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl border border-[#004AAD] bg-white">
                      <div>
                        <span className="block text-[10px] font-bold uppercase opacity-75">{admTr.modalStudentPrefix}</span>
                        <span className="font-black text-sm"><bdi>{getLocalizedPersonName(log.studentName, langKey) || admTr.labelNotProvided}</bdi></span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase opacity-75">{admTr.labelTutorPrefix}</span>
                        <span className="font-black text-sm"><bdi>{getLocalizedPersonName(log.tutorName, langKey) || admTr.labelNotProvided}</bdi></span>
                        {(log.tutorId || log.tutorEmail) && (
                          <div className="text-[10px] font-mono break-all">
                            <bdi>{[log.tutorId, log.tutorEmail].filter(Boolean).join(' • ')}</bdi>
                          </div>
                        )}
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase opacity-75">{admTr.colDateHours}</span>
                        <span className="font-bold"><bdi>{getLocalizedDate(log.date, langKey)}</bdi> • <bdi>{log.hours || '0'}h</bdi></span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase opacity-75">{admTr.colSubjectTopic}</span>
                        <span className="font-bold"><bdi>{log.subject || admTr.labelNotProvided}</bdi></span>
                        {log.topicsCovered && <div className="text-[11px]"><bdi>{log.topicsCovered}</bdi></div>}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border-2 border-[#004AAD] bg-white space-y-2">
                      <div className="font-black text-xs uppercase tracking-wide">{admTr.colStrengthsGrowth}</div>
                      <p className="break-words"><strong>{admTr.labelStrengths} </strong><bdi>{sg.strengths || admTr.labelNotProvided}</bdi></p>
                      <p className="break-words"><strong>{admTr.labelGrowth} </strong><bdi>{sg.growth || admTr.labelNotProvided}</bdi></p>
                      {sg.combined && (
                        <p className="pt-2 border-t border-[#004AAD]/20 break-words"><bdi>{sg.combined}</bdi></p>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl border border-[#004AAD] bg-white flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-black">{admTr.colSessionProof}</div>
                        {attachMeta.name && (
                          <div className="text-[10px] font-mono break-all">
                            <strong>{admTr.labelScreenshotName} </strong>
                            <bdi>{attachMeta.name}</bdi>
                          </div>
                        )}
                      </div>
                      {photoUrl && !isBroken ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => void handleOpenAttendancePhoto(log)}
                            className="inline-flex items-center gap-3 cursor-pointer"
                          >
                            <img
                              src={photoUrl}
                              alt={attachMeta.name || admTr.modalScreenshotPreviewTitle}
                              onError={() =>
                                setBrokenPhotoLogIds((prev) => {
                                  const next = new Set(prev);
                                  next.add(log.id);
                                  return next;
                                })
                              }
                              className="w-24 h-24 rounded-xl object-cover border-2 border-[#004AAD] bg-white"
                            />
                            <span className="font-black underline">{admTr.modalScreenshotPreviewTitle}</span>
                          </button>
                          {!photoUrl.startsWith('data:') && (
                            <div className="text-[10px] font-mono break-all max-w-full opacity-80">
                              <bdi>{photoUrl}</bdi>
                            </div>
                          )}
                        </div>
                      ) : isBroken ? (
                        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-dashed border-[#004AAD]">
                          <span className="font-bold">{admTr.labelImageLoadFailed}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setBrokenPhotoLogIds((prev) => {
                                const next = new Set(prev);
                                next.delete(log.id);
                                return next;
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#004AAD] bg-white text-[#004AAD] font-bold cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{admTr.btnRetryImage}</span>
                          </button>
                        </div>
                      ) : attachMeta.isVault ? (
                        <button
                          type="button"
                          onClick={() => void handleOpenAttendancePhoto(log)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#004AAD] bg-white text-[#004AAD] font-black self-start cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{admTr.modalScreenshotPreviewTitle}</span>
                        </button>
                      ) : (
                        <span className="font-semibold text-[#004AAD]/75">{admTr.labelNoScreenshot}</span>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl border border-[#004AAD] bg-white space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black">{admTr.colStatus}:</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border border-[#004AAD] ${
                            status === 'pending' ? 'bg-white text-[#004AAD]' : 'bg-[#004AAD] text-white'
                          }`}
                        >
                          {status === 'verified' ? admTr.badgeVerified : status === 'declined' ? admTr.badgeDeclined : admTr.badgePendingReview}
                        </span>
                      </div>
                      {status === 'declined' && declineReason && (
                        <div className="p-2.5 rounded-lg border-2 border-[#004AAD] bg-white font-bold break-words">
                          <span className="block text-[10px] font-black uppercase">{admTr.labelDeclineReason}</span>
                          <bdi>{declineReason}</bdi>
                        </div>
                      )}
                      {reviewer.reviewedBy && (
                        <div className="text-[11px]">
                          <strong>{admTr.labelReviewedBy} </strong><bdi>{reviewer.reviewedBy}</bdi>
                        </div>
                      )}
                      {reviewer.reviewedAt && (
                        <div className="text-[11px]">
                          <strong>{admTr.labelReviewedAt} </strong><bdi>{new Date(reviewer.reviewedAt).toLocaleString()}</bdi>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="px-4 py-3 border-t border-[#004AAD]/20 bg-white flex flex-wrap items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={dailyPdfLoadingId === log.id}
                      onClick={() => void handleViewDailyReportPdf(log)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer disabled:opacity-60"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{admTr.btnPrintReportPdf}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyDailyLog(log)}
                      className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
                    >
                      {status === 'verified' ? admTr.btnVerifiedDone : admTr.btnVerifySession}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenDeclineDailyLog(log)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{admTr.btnDeclineSession}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewDailyLogId(null)}
                      className="px-4 py-2 rounded-xl bg-white text-[#004AAD] border border-[#004AAD] text-xs font-bold cursor-pointer"
                    >
                      {admTr.modalCloseBtn}
                    </button>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}

      {/* Screenshot Preview Modal with Zoom (In-App, No iframe / Popup) */}
      {photoPreviewState &&
        createPortal(
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100095] flex items-center justify-center p-3 sm:p-4 bg-[#004AAD]/85 backdrop-blur-xs"
            onClick={() => {
              setPhotoPreviewState(null);
              setPhotoPreviewZoom(1);
              setPhotoPreviewBroken(false);
            }}
          >
            <div
              className="bg-white rounded-2xl border-2 border-[#004AAD] max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col text-[#004AAD] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-[#004AAD] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <h4 className="text-sm font-black truncate">{admTr.modalScreenshotPreviewTitle} — <bdi>{photoPreviewState.logId}</bdi></h4>
                  <p className="text-[11px] opacity-90 truncate">
                    <bdi>{getLocalizedPersonName(photoPreviewState.studentName, langKey)}</bdi>
                    {photoPreviewState.tutorName ? <> • <bdi>{getLocalizedPersonName(photoPreviewState.tutorName, langKey)}</bdi></> : null}
                    {' '}• <bdi>{getLocalizedDate(photoPreviewState.date, langKey)}</bdi> • <bdi>{photoPreviewState.subject || admTr.labelNotProvided}</bdi>
                  </p>
                  {(photoPreviewState.fileName || photoPreviewState.filePath) && (
                    <p className="text-[10px] font-mono opacity-85 truncate">
                      {photoPreviewState.fileName ? <bdi>{photoPreviewState.fileName}</bdi> : null}
                      {photoPreviewState.fileName && photoPreviewState.filePath ? ' • ' : ''}
                      {photoPreviewState.filePath ? <bdi>{photoPreviewState.filePath}</bdi> : null}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoPreviewState(null);
                    setPhotoPreviewZoom(1);
                    setPhotoPreviewBroken(false);
                  }}
                  aria-label={admTr.modalCloseBtn}
                  className="w-8 h-8 rounded-full border border-white text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 flex-1 min-h-[280px] max-h-[65vh] bg-white overflow-auto flex items-center justify-center">
                {photoPreviewBroken ? (
                  <div className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-dashed border-[#004AAD] text-center">
                    <ImageIcon className="w-10 h-10 text-[#004AAD]" />
                    <p className="text-xs font-bold">{admTr.labelImageLoadFailed}</p>
                    <button
                      type="button"
                      onClick={() => setPhotoPreviewBroken(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#004AAD] text-white text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{admTr.btnRetryImage}</span>
                    </button>
                  </div>
                ) : (
                  <img
                    src={photoPreviewState.url}
                    alt={photoPreviewState.fileName || admTr.modalScreenshotPreviewTitle}
                    onError={() => setPhotoPreviewBroken(true)}
                    style={{ transform: `scale(${photoPreviewZoom})`, transformOrigin: 'center center' }}
                    className="max-h-[60vh] max-w-full object-contain rounded-xl border-2 border-[#004AAD] transition-transform duration-150"
                  />
                )}
              </div>
              <div className="px-4 py-3 border-t border-[#004AAD]/20 bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPhotoPreviewZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#004AAD] text-[#004AAD] text-xs font-bold cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                    <span>{admTr.btnZoomOut}</span>
                  </button>
                  <span className="text-xs font-black min-w-[44px] text-center"><bdi>{Math.round(photoPreviewZoom * 100)}%</bdi></span>
                  <button
                    type="button"
                    onClick={() => setPhotoPreviewZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#004AAD] text-[#004AAD] text-xs font-bold cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>{admTr.btnZoomIn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoPreviewZoom(1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#004AAD] text-[#004AAD] text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{admTr.btnZoomReset}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = dailyLogs.find((d) => d.id === photoPreviewState.logId);
                      if (target) void handleViewDailyReportPdf(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-[#004AAD] text-[#004AAD] text-xs font-black cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{admTr.btnPrintReportPdf}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoPreviewState(null);
                      setPhotoPreviewZoom(1);
                      setPhotoPreviewBroken(false);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
                  >
                    {admTr.modalCloseBtn}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Required Decline Reason Modal */}
      {activeDeclineDailyLog &&
        createPortal(
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100090] flex items-center justify-center p-3 sm:p-4 bg-[#004AAD]/80 backdrop-blur-xs"
            onClick={() => {
              setDeclineModalLogId(null);
              setDeclineReasonError('');
            }}
          >
            <div
              className="bg-white rounded-2xl border-2 border-[#004AAD] max-w-lg w-full overflow-hidden text-[#004AAD] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-[#004AAD] text-white px-4 py-3 flex items-center justify-between gap-2">
                <h4 className="text-sm font-black flex items-center gap-2">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{admTr.declineModalTitle}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setDeclineModalLogId(null);
                    setDeclineReasonError('');
                  }}
                  aria-label={admTr.btnCancel}
                  className="w-8 h-8 rounded-full border border-white text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 sm:p-5 space-y-4 text-xs">
                <p className="font-semibold leading-relaxed">
                  {admTr.declineModalDesc}
                  {' '}
                  (<bdi className="font-black">{getLocalizedPersonName(activeDeclineDailyLog.studentName, langKey)}</bdi> — <bdi>{getLocalizedDate(activeDeclineDailyLog.date, langKey)}</bdi>)
                </p>

                <div className="space-y-1.5">
                  <span className="block font-black text-[11px] uppercase tracking-wide">{admTr.declinePresetsLabel}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      admTr.declinePresetBlurry,
                      admTr.declinePresetMissingDate,
                      admTr.declinePresetWrongSession,
                      admTr.declinePresetIncomplete,
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setDeclineReasonInput(preset);
                          setDeclineReasonError('');
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold text-start cursor-pointer transition-colors ${
                          declineReasonInput.trim() === preset
                            ? 'bg-[#004AAD] text-white border-[#004AAD]'
                            : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD]/5'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="daily-decline-reason-input" className="block font-black text-xs">
                    {admTr.declineReasonLabel} *
                  </label>
                  <textarea
                    id="daily-decline-reason-input"
                    rows={3}
                    value={declineReasonInput}
                    onChange={(e) => {
                      setDeclineReasonInput(e.target.value);
                      if (declineReasonError) setDeclineReasonError('');
                    }}
                    placeholder={admTr.declineReasonPlaceholder}
                    className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#004AAD]"
                  />
                  {declineReasonError && (
                    <p role="alert" className="text-[11px] font-black flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{declineReasonError}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDeclineModalLogId(null);
                      setDeclineReasonError('');
                    }}
                    className="px-4 py-2 rounded-xl border border-[#004AAD] bg-white text-[#004AAD] text-xs font-bold cursor-pointer"
                  >
                    {admTr.btnCancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeclineDailyLog}
                    className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
                  >
                    {admTr.btnConfirmDecline}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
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

export default AdminPortal;
