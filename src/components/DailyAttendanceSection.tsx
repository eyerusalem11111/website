import React, { useState, useEffect } from 'react';
import { CheckCircle2, Clock, Upload, Image, FileCheck2, AlertCircle, Eye, X, Calendar, User, BookOpen, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { SupportedLanguage } from '../types';
import {
  getLocalizedPersonName,
  getLocalizedMonth,
  getLocalizedGrade,
  getLocalizedSubject,
  getLocalizedStatusPill,
  getLocalizedDate,
  getRtlLayoutAttrs,
} from '../data/dashboardLocalization';
import { getDashboardCardTranslations } from '../data/dashboardCardTranslations';
import { getAdminMultilingualTranslations } from '../data/adminMultilingualSections';
import { getDeskLocalization } from '../data/deskLocalization';
import { getPortalTranslations } from '../data/portalTranslations';
import { compressFileToDataUrl } from '../utils/imageCompressor';
import {
  extractAttendancePhotoUrl,
  extractDeclineReason,
  extractReviewerInfo,
  extractStrengthAndGrowth,
  resolveAttendanceStatus,
} from '../utils/dailyAttendanceNormalize';

import { syncManager } from '../utils/syncManager';
import { safeStorage } from '../utils/safeStorage';
import { saveFileRecordToVault } from '../utils/documentVaultDb';
import { DeskCopyLinkButton } from './DeskContextMenu';
import { TUTOR_DESK_TO_SLUG, getDeskDisplayLabel } from '../utils/seoAndRouting';

export interface DailyAttendanceLog {
  id: string;
  ownerUid?: string;
  tutorUid?: string;
  tutorId?: string;
  tutorName?: string;
  tutorEmail?: string;
  studentName: string;
  parentEmail: string;
  date: string;
  hours: string;
  subject: string;
  topicsCovered?: string;
  parentConfirmationStatus?: 'confirmed' | 'pending' | 'unconfirmed' | 'approved' | 'declined';
  parentDecisionNote?: string;
  parentRespondedAt?: string;
  adminNotes?: string;
  adminReviewedAt?: string;
  strengths: string;
  improvements: string;
  screenshotUrl: string;
  screenshotDataUrl?: string;
  screenshotName?: string;
  screenshotPath?: string;
  attachments?: Array<{ url?: string; path?: string; name?: string }>;
  fileSizeMb: string;
  status: 'verified' | 'pending' | 'rejected' | 'declined';
  verified?: boolean;
  verifiedByAdmin?: boolean;
  reviewed?: boolean;
  rejectionReason?: string;
  declineReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  growth?: string;
  strengthsAndGrowth?: string;
  notes?: string;
  photoUrl?: string;
  submittedAt?: string;
  updatedAt?: number;
  dispatchedParentId?: string;
  dispatchedParentEmail?: string;
  dispatchedParentName?: string;
  dispatchedAt?: number | string;
  dispatchStatus?: 'not_dispatched' | 'dispatched';
}

export interface AssignedStudentOption {
  studentName: string;
  gradeLevel: string;
  parentEmail: string;
  subject?: string;
  jobId?: string;
}

interface DailyAttendanceSectionProps {
  tutorId?: string;
  tutorName: string;
  tutorEmail?: string;
  assignedStudents?: AssignedStudentOption[];
  language?: SupportedLanguage;
  showToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  onViewScreenshot?: (url: string, title: string) => void;
  deskSlug?: string;
  deskLabel?: string;
  isDeskLinkCopied?: boolean;
  onCopyDeskLink?: () => void;
  deskContextHandlers?: React.HTMLAttributes<HTMLDivElement>;
}

export const DailyAttendanceSection: React.FC<DailyAttendanceSectionProps> = ({
  tutorId = '',
  tutorName,
  tutorEmail = '',
  assignedStudents = [],
  language = 'en',
  showToast,
  onViewScreenshot,
  deskSlug = TUTOR_DESK_TO_SLUG['daily-attendance'],
  deskLabel = getDeskDisplayLabel('tutor', 'daily-attendance'),
  isDeskLinkCopied = false,
  onCopyDeskLink,
  deskContextHandlers,
}) => {
  const effectiveStudents: AssignedStudentOption[] = assignedStudents;

  const [studentName, setStudentName] = useState(effectiveStudents[0]?.studentName || '');
  const [parentEmail, setParentEmail] = useState(effectiveStudents[0]?.parentEmail || '');
  const [tutoringDate, setTutoringDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [sessionHours, setSessionHours] = useState('2');
  const [subjectTopic, setSubjectTopic] = useState(effectiveStudents[0]?.subject || '');
  const [topicsCovered, setTopicsCovered] = useState('');
  const [parentConfirmationStatus, setParentConfirmationStatus] = useState<'confirmed' | 'pending' | 'unconfirmed'>('confirmed');
  const [todayStrengths, setTodayStrengths] = useState('');
  const [todayFollowUp, setTodayFollowUp] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotSizeStr, setScreenshotSizeStr] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activePreviewUrl, setActivePreviewUrl] = useState<string | null>(null);
  const [previewZoom, setPreviewZoom] = useState(1);

  useEffect(() => {
    if (effectiveStudents.length > 0 && !studentName.trim()) {
      const first = effectiveStudents[0];
      if (first) {
        setStudentName(first.studentName);
        setParentEmail(first.parentEmail);
        if (first.subject && !subjectTopic.trim()) setSubjectTopic(first.subject);
      }
    }
  }, [assignedStudents]);

  const handleStudentChange = (selectedName: string) => {
    setStudentName(selectedName);
    const norm = selectedName.trim().toLowerCase();
    const match = effectiveStudents.find(s => s.studentName.trim().toLowerCase() === norm);
    if (match) {
      setParentEmail(match.parentEmail);
      if (match.subject) setSubjectTopic(match.subject);
    } else if (!norm) {
      setParentEmail('');
    }
  };

  const cardTr = getDashboardCardTranslations(language);
  const admTr = getAdminMultilingualTranslations(language);
  const deskT = getDeskLocalization(language);
  const pt = getPortalTranslations(language).tutor;

  // Stored daily logs (strictly real submissions, zero mock records)
  const [logs, setLogs] = useState<DailyAttendanceLog[]>(() => {
    const saved = safeStorage.getItem('ador_daily_attendance_logs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((l: any) => l && l.id !== 'att-1' && l.id !== 'att-2');
        }
      } catch (e) {}
    }
    return [];
  });

  useEffect(() => {
    const syncLogsFromStorage = () => {
      try {
        const raw = safeStorage.getItem('ador_daily_attendance_logs');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setLogs(parsed);
        }
      } catch {
        // ignore parse errors
      }
    };

    const unsubscribe = syncManager.subscribe((event) => {
      if ((event.key === 'ador_daily_attendance_logs' || event.key === '*') && Array.isArray(event.value)) {
        setLogs(event.value);
      } else if (event.key === '*') {
        syncLogsFromStorage();
      }
    });

    const handleStorageEvent = (e: StorageEvent) => {
      if (!e.key || e.key === 'ador_daily_attendance_logs') {
        syncLogsFromStorage();
      }
    };

    window.addEventListener('storage', handleStorageEvent);
    window.addEventListener('ador_storage_updated', syncLogsFromStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorageEvent);
      window.removeEventListener('ador_storage_updated', syncLogsFromStorage);
    };
  }, []);

  const myLogs = React.useMemo(() => {
    const normTutorEmail = (tutorEmail || '').trim().toLowerCase();
    const normTutorId = String(tutorId || '').trim();
    const normTutorName = (tutorName || '').trim().toLowerCase();
    return logs.filter((l) => {
      const logEmail = (l.tutorEmail || '').trim().toLowerCase();
      if (normTutorEmail && logEmail) {
        return normTutorEmail === logEmail;
      }
      const logId = String(l.tutorId || '').trim();
      if (normTutorId && logId) {
        return normTutorId === logId;
      }
      if (!logId && !logEmail && normTutorName && l.tutorName) {
        return l.tutorName.trim().toLowerCase() === normTutorName;
      }
      return false;
    });
  }, [logs, tutorId, tutorName, tutorEmail]);

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Strict validation: <= 2MB (2 * 1024 * 1024 = 2,097,152 bytes)
    const MAX_SIZE_BYTES = 2 * 1024 * 1024;
    const sizeInMb = file.size / (1024 * 1024);

    if (file.size > MAX_SIZE_BYTES) {
      showToast(
        'error',
        `Selected file is ${sizeInMb.toFixed(2)} MB. Attendance screenshot must be less than or equal to 2 MB (2MG).`,
        'File Size Exceeded'
      );
      e.target.value = '';
      return;
    }

    setScreenshotFile(file);
    setScreenshotSizeStr(`${sizeInMb.toFixed(2)} MB`);

    compressFileToDataUrl(file, 800, 800, 0.75).then((dataUrl) => {
      setScreenshotUrl(dataUrl);
      showToast('success', `${cardTr.receiptAttached} (${sizeInMb.toFixed(2)} MB <= 2MB)`, cardTr.receiptAttached);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!screenshotUrl) {
      showToast('error', cardTr.dailyAttendanceDesc, cardTr.paymentScreenshotLabel);
      return;
    }

    if (!todayStrengths.trim() || !todayFollowUp.trim()) {
      showToast('error', pt.reportSubtitle, pt.reportTitle);
      return;
    }

    const cleanStudentName = studentName.trim();
    if (!cleanStudentName) {
      showToast('error', pt.studentNameLabel || 'Please enter or select the Student Name.', pt.studentNameLabel);
      return;
    }

    const matchedStu = effectiveStudents.find(
      (s) => s.studentName.trim().toLowerCase() === cleanStudentName.toLowerCase()
    );
    const resolvedParentEmail = (matchedStu?.parentEmail || (matchedStu ? parentEmail : '') || '').trim();

    setIsSubmitting(true);
    const nowTs = Date.now();
    const entryId = 'att-' + nowTs;
    const cleanEmail = tutorEmail.trim().toLowerCase();
    const cleanTutorId = String(tutorId || '').trim();
    const fileName = screenshotFile?.name || `attendance-${nowTs}.jpg`;
    const fileType = screenshotFile?.type || 'image/jpeg';

    // Persist a local IndexedDB vault backup keyed by the report ID so screenshots survive quota/offline gaps.
    saveFileRecordToVault(
      entryId,
      'screenshotUrl',
      {
        name: fileName,
        type: fileType,
        size: screenshotFile?.size || Math.round((screenshotUrl.length * 3) / 4),
        dataUrl: screenshotUrl,
        uploadedAt: new Date(nowTs).toISOString(),
        tutorId: cleanTutorId || entryId,
        tutorEmail: cleanEmail,
        docField: 'screenshotUrl',
      },
      cleanEmail
    ).catch(() => {});

    const newEntry: DailyAttendanceLog = {
      id: entryId,
      ownerUid: cleanTutorId || undefined,
      tutorUid: cleanTutorId || undefined,
      tutorId: cleanTutorId || undefined,
      tutorName,
      tutorEmail: cleanEmail,
      studentName: cleanStudentName,
      parentEmail: resolvedParentEmail,
      date: tutoringDate,
      hours: sessionHours,
      subject: subjectTopic.trim(),
      topicsCovered: topicsCovered.trim(),
      parentConfirmationStatus: 'pending',
      strengths: todayStrengths.trim(),
      improvements: todayFollowUp.trim(),
      screenshotUrl: screenshotUrl,
      screenshotDataUrl: screenshotUrl.startsWith('data:') ? screenshotUrl : undefined,
      screenshotName: fileName,
      photoUrl: screenshotUrl,
      attachments: [{ url: screenshotUrl, name: fileName, path: '' }],
      fileSizeMb: screenshotSizeStr || '< 2.0 MB',
      status: 'pending',
      verified: false,
      reviewed: false,
      dispatchStatus: 'not_dispatched',
      submittedAt: new Date(nowTs).toISOString(),
      updatedAt: nowTs,
    };

    const updated = [newEntry, ...logs];
    try {
      await syncManager.commitStateMutationToServer({ dailyAttendanceLogs: updated });
    } catch (err: any) {
      setIsSubmitting(false);
      showToast('error', err?.message || 'Failed to save daily attendance to database.', 'Database Save Failed');
      return;
    }

    setLogs(updated);
    safeStorage.setItem('ador_daily_attendance_logs', JSON.stringify(updated));
    syncManager.broadcast('ador_daily_attendance_logs', updated, false);
    window.dispatchEvent(new CustomEvent('ador_attendance_updated', { detail: newEntry }));
    syncManager.pullUnifiedStateFromServer(true);

    setIsSubmitting(false);
    setScreenshotUrl(null);
    setScreenshotFile(null);
    setScreenshotSizeStr('');
    setTodayStrengths('');
    setTodayFollowUp('');
    showToast('success', cardTr.dailyAttendanceTitle, getLocalizedStatusPill('Submitted', language));
  };

  return (
    <div
      data-desk-panel={deskSlug}
      data-desk-label={deskLabel}
      {...deskContextHandlers}
      className="space-y-8 animate-fade-in w-full max-w-full min-w-0 overflow-x-hidden"
      {...getRtlLayoutAttrs(language)}
    >
      
      {/* Top Protocol Header */}
      <div className="bg-[#004AAD] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-white">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#004AAD] text-white text-xs font-bold border border-white uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5" />
              <span>{admTr.dailyReportsHeaderBadge || cardTr.tabDailyAttendance}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              {cardTr.dailyAttendanceTitle || 'Daily Session Attendance & Screenshot Submission'}
            </h3>
            <p className="text-xs sm:text-sm text-white max-w-2xl leading-relaxed">
              {cardTr.dailyAttendanceDesc || 'Tutors must upload an attendance screenshot on the day they tutor the student. Each submission must be ≤ 2MB and includes the daily session log.'}
            </p>
          </div>

          <div className="shrink-0 flex flex-col items-start md:items-end gap-3">
            {onCopyDeskLink && (
              <DeskCopyLinkButton
                isCopied={isDeskLinkCopied}
                onCopy={onCopyDeskLink}
                variant="dark-surface"
                deskLabel={deskLabel}
              />
            )}
            <div className="p-4 rounded-2xl bg-[#004AAD] border border-white text-center text-white">
              <span className="text-xs font-semibold text-white block uppercase tracking-wider">{cardTr.paymentScreenshotLabel}</span>
              <span className="text-2xl sm:text-3xl font-black text-white block mt-0.5">&le; 2.0 MB</span>
              <span className="text-[10px] text-white block">{admTr.badgeVerified}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Workspace: Submission Form on Left, History on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Form: Daily Submission Form */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-[#004AAD] shadow-sm space-y-5 text-[#004AAD]">
          <div className="border-b border-[#004AAD] pb-3">
            <h4 className="text-base font-extrabold text-[#004AAD] flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#004AAD]" />
              <span>{cardTr.tabDailyAttendance}</span>
            </h4>
            <p className="text-xs text-[#004AAD] mt-0.5">
              {cardTr.dailyAttendanceDesc}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Student Name: Quick-Select Assigned Student OR Type Manually */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#004AAD]">
                {pt.studentNameLabel} <span className="text-[#004AAD]">*</span>
              </label>
              {effectiveStudents.length > 0 && (
                <select
                  aria-label={cardTr.assignedStudentsLabel || 'Assigned Students'}
                  value={
                    effectiveStudents.some(
                      (s) => s.studentName.trim().toLowerCase() === studentName.trim().toLowerCase()
                    )
                      ? effectiveStudents.find(
                          (s) => s.studentName.trim().toLowerCase() === studentName.trim().toLowerCase()
                        )!.studentName
                      : '__manual__'
                  }
                  onChange={(e) => {
                    if (e.target.value === '__manual__') {
                      setParentEmail('');
                      return;
                    }
                    handleStudentChange(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-[#004AAD] focus:outline-none"
                >
                  <option value="__manual__">
                    — {language === 'am' ? 'የተማሪን ስም ከታች በእጅ ይጻፉ ወይም የተመደበ ተማሪ ይምረጡ' : 'Type student name manually below or pick an assigned student'} —
                  </option>
                  {effectiveStudents.map((stu) => (
                    <option key={`${stu.studentName}-${stu.parentEmail}`} value={stu.studentName}>
                      {getLocalizedPersonName(stu.studentName, language)} ({getLocalizedGrade(stu.gradeLevel, language)})
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => handleStudentChange(e.target.value)}
                placeholder={
                  language === 'am'
                    ? 'የተማሪ ሙሉ ስም ይጻፉ (ለምሳሌ፡ አቤል ከበደ)'
                    : 'Type or write student full name directly...'
                }
                className="w-full px-3 py-2 text-xs rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-[#004AAD] focus:outline-none"
              />
              <span className="block text-[10px] font-semibold text-[#004AAD]">
                {effectiveStudents.length > 0
                  ? (language === 'am'
                      ? 'የተመደበ ተማሪ መምረጥ ወይም የተማሪውን ስም በቀጥታ ከላይ መጻፍ ይችላሉ።'
                      : 'Select an assigned student above or type any student name directly.')
                  : cardTr.assignedStudentsLabel}
              </span>
            </div>

            {/* Date & Hours Tutored */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#004AAD] mb-1">
                  {admTr.colDateHours} <span className="text-[#004AAD]">*</span>
                </label>
                <input
                  type="date"
                  value={tutoringDate}
                  onClick={(e) => {
                    const el = e.currentTarget as HTMLInputElement & { showPicker?: () => void };
                    try {
                      if (typeof el.showPicker === 'function') el.showPicker();
                    } catch {
                      // ignore unsupported browser restrictions
                    }
                  }}
                  onChange={(e) => setTutoringDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#004AAD] text-[#004AAD] focus:ring-2 focus:ring-[#004AAD] focus:outline-none cursor-pointer"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#004AAD] mb-1">
                  {pt.hoursLabel} <span className="text-[#004AAD]">*</span>
                </label>
                <select
                  value={sessionHours}
                  onChange={(e) => setSessionHours(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#004AAD] bg-white text-[#004AAD] focus:ring-2 focus:ring-[#004AAD] focus:outline-none"
                >
                  <option value="1">1 {cardTr.hrsUnit || 'hr'}</option>
                  <option value="1.5">1.5 {cardTr.hrsUnit || 'hrs'}</option>
                  <option value="2">2 {cardTr.hrsUnit || 'hrs'}</option>
                  <option value="2.5">2.5 {cardTr.hrsUnit || 'hrs'}</option>
                  <option value="3">3 {cardTr.hrsUnit || 'hrs'}</option>
                </select>
              </div>
            </div>

            {/* Subject and Specific Lesson Topics Covered Today */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#004AAD] mb-1">
                  {pt.subjectLabel} <span className="text-[#004AAD]">*</span>
                </label>
                <input
                  type="text"
                  value={subjectTopic}
                  onChange={(e) => setSubjectTopic(e.target.value)}
                  placeholder={`${getLocalizedSubject('Mathematics', language)}, ${getLocalizedSubject('Physics', language)}`}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#004AAD] text-[#004AAD] focus:ring-2 focus:ring-[#004AAD] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#004AAD] mb-1">
                  {admTr.colSubjectTopic} <span className="text-[#004AAD]">*</span>
                </label>
                <input
                  type="text"
                  value={topicsCovered}
                  onChange={(e) => setTopicsCovered(e.target.value)}
                  placeholder={admTr.colSubjectTopic}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#004AAD] text-[#004AAD] focus:ring-2 focus:ring-[#004AAD] focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Today's Student Comprehension & Strengths */}
            <div>
              <label className="block text-xs font-bold text-[#004AAD] mb-1">
                {pt.strengthsLabel} <span className="text-[#004AAD]">*</span>
              </label>
              <textarea
                value={todayStrengths}
                onChange={(e) => setTodayStrengths(e.target.value)}
                rows={2}
                placeholder={pt.strengthsLabel}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#004AAD] text-[#004AAD] focus:ring-2 focus:ring-[#004AAD] focus:outline-none"
                required
              />
            </div>

            {/* Areas for Follow-up / Homework */}
            <div>
              <label className="block text-xs font-bold text-[#004AAD] mb-1">
                {pt.improvementsLabel} <span className="text-[#004AAD]">*</span>
              </label>
              <textarea
                value={todayFollowUp}
                onChange={(e) => setTodayFollowUp(e.target.value)}
                rows={2}
                placeholder={pt.improvementsLabel}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#004AAD] text-[#004AAD] focus:ring-2 focus:ring-[#004AAD] focus:outline-none"
                required
              />
            </div>

            {/* Attendance Screenshot Upload (Strictly <= 2MB) */}
            <div className="p-4 rounded-2xl bg-white border border-[#004AAD] space-y-2 text-[#004AAD]">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#004AAD] flex items-center gap-1.5">
                  <Image className="w-4 h-4 text-[#004AAD]" />
                  <span>{admTr.colSessionProof} (&le; 2MB)</span>
                </label>
                {screenshotSizeStr && (
                  <span className="text-[11px] font-bold text-[#004AAD] bg-white px-2 py-0.5 rounded-md">
                    {screenshotSizeStr}
                  </span>
                )}
              </div>

              {screenshotUrl && screenshotUrl.trim() !== '' ? (
                <div className="relative rounded-xl overflow-hidden border border-[#004AAD] bg-white p-2 flex items-center justify-between text-[#004AAD]">
                  <div className="flex items-center gap-3">
                    <img
                      src={screenshotUrl}
                      alt="Candid attendance proof and session notes of Ethiopian student study session"
                      data-prompt="Candid attendance proof showing academic calculations and handwritten study exercises of Ethiopian student"
                      className="w-14 h-14 object-cover rounded-lg border border-[#004AAD] cursor-pointer"
                      onClick={() => setActivePreviewUrl(screenshotUrl)}
                    />
                    <div>
                      <p className="text-xs font-bold text-[#004AAD] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#004AAD]" />
                        <span>{cardTr.receiptAttached}</span>
                      </p>
                      <p className="text-[11px] text-[#004AAD]">
                        {screenshotFile?.name || 'attendance-proof.png'} ({screenshotSizeStr})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setScreenshotUrl(null);
                      setScreenshotFile(null);
                      setScreenshotSizeStr('');
                    }}
                    title={deskT.deleteBtn}
                    className="ador-detach-btn px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] border-[1.5px] border-[#004AAD] hover:bg-[#004AAD] hover:text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{deskT.deleteBtn}</span>
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer border-2 border-dashed border-[#004AAD] hover:border-[#004AAD] rounded-xl p-4 bg-white hover:bg-white transition-all flex flex-col items-center justify-center text-center text-[#004AAD]">
                  <Upload className="w-6 h-6 text-[#004AAD] mb-1" />
                  <span className="text-xs font-bold text-[#004AAD]">
                    {cardTr.dropzoneUploadText}
                  </span>
                  <span className="text-[11px] text-[#004AAD] mt-0.5">
                    {cardTr.dropzoneHintText} • &le; 2 MB
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleScreenshotChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#004AAD] hover:bg-[#004AAD] active:scale-98 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  <span>{getLocalizedStatusPill('Pending', language)}...</span>
                </>
              ) : (
                <>
                  <FileCheck2 className="w-4 h-4" />
                  <span>{cardTr.tabDailyAttendance}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Real-Time Daily Report Status Tracker Table & Detailed Logs */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-4 sm:p-8 border-2 border-[#004AAD] shadow-sm space-y-4 text-[#004AAD] min-w-0 max-w-full overflow-hidden">
          <div className="flex items-center justify-between border-b-2 border-[#004AAD] pb-3">
            <div>
              <h4 className="text-base font-extrabold text-[#004AAD]">
                {admTr.dailyReportsHeaderTitle}
              </h4>
              <p className="text-xs text-[#004AAD]">
                {admTr.dailyReportsHeaderDesc}
              </p>
            </div>
            <span className="text-xs font-bold text-[#004AAD] bg-white px-2.5 py-1 rounded-full border-2 border-[#004AAD] shrink-0 ml-auto">
              {myLogs.length} {admTr.tabDailyReports}
            </span>
          </div>

          {/* Summary Status Table */}
          <div className="overflow-x-auto rounded-2xl border-2 border-[#004AAD]">
            <table className="w-full text-left text-xs text-[#004AAD]">
              <thead className="bg-[#004AAD] text-white font-black uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">{admTr.colStudentParent}</th>
                  <th className="py-2.5 px-2">{cardTr.thHours}</th>
                  <th className="py-2.5 px-2">{admTr.colStatus}</th>
                  <th className="py-2.5 px-3">{admTr.colVerificationAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#004AAD]">
                {myLogs.length === 0 ? (
                  <tr className="bg-white">
                    <td colSpan={4} className="py-6 px-3 text-center font-semibold text-xs">
                      {cardTr.noReportsSubmittedYet}
                    </td>
                  </tr>
                ) : (
                  myLogs.map((log) => {
                    const resolvedStatus = resolveAttendanceStatus(log);
                    const declineReason = extractDeclineReason(log);
                    const reviewer = extractReviewerInfo(log);
                    const parentDecision =
                      log.parentConfirmationStatus === 'approved' || log.parentConfirmationStatus === 'confirmed'
                        ? 'approved'
                        : log.parentConfirmationStatus === 'declined'
                        ? 'declined'
                        : 'pending';
                    return (
                    <tr key={`row-${log.id}`} className="bg-white">
                      <td className="py-2.5 px-3 font-bold">
                        <span className="block break-words"><bdi>{getLocalizedPersonName(log.studentName, language)}</bdi></span>
                        <span className="text-[10px] font-mono break-words"><bdi>{getLocalizedDate(log.date, language)}</bdi> • <bdi>{getLocalizedSubject(log.subject, language)}</bdi></span>
                      </td>
                      <td className="py-2.5 px-2 font-black"><bdi>{log.hours}h</bdi></td>
                      <td className="py-2.5 px-2">
                        <div className="flex flex-col gap-1 items-start">
                          {resolvedStatus === 'verified' && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-[#004AAD] text-white">
                              {admTr.badgeVerified}
                            </span>
                          )}
                          {resolvedStatus === 'pending' && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-white text-[#004AAD] border border-[#004AAD]">
                              {admTr.badgePendingReview}
                            </span>
                          )}
                          {resolvedStatus === 'declined' && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-[#004AAD] text-white">
                              {admTr.badgeDeclined}
                            </span>
                          )}
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black border ${
                              parentDecision === 'approved'
                                ? 'bg-[#004AAD] text-white border-[#004AAD]'
                                : parentDecision === 'declined'
                                ? 'bg-[#004AAD] text-white border-[#004AAD]'
                                : 'bg-white text-[#004AAD] border-[#004AAD]'
                            }`}
                          >
                            {parentDecision === 'approved'
                              ? getLocalizedStatusPill('Approved', language)
                              : parentDecision === 'declined'
                              ? getLocalizedStatusPill('Declined', language)
                              : getLocalizedStatusPill('Pending Verification', language)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] font-semibold">
                        <div className="space-y-1">
                          {resolvedStatus === 'declined' ? (
                            <>
                              <span className="font-black underline block break-words">
                                <bdi>{declineReason || admTr.badgeDeclined}</bdi>
                              </span>
                              {reviewer.reviewedBy && (
                                <span className="block text-[10px] font-semibold">
                                  {admTr.labelReviewedBy} <bdi>{reviewer.reviewedBy}</bdi>
                                </span>
                              )}
                            </>
                          ) : resolvedStatus === 'verified' ? (
                            <span className="block">{admTr.badgeVerified}</span>
                          ) : (
                            <span className="block">{admTr.badgePendingReview}</span>
                          )}
                          {log.parentDecisionNote && (
                            <span className="block text-[10px] font-bold">
                              <bdi>{log.parentDecisionNote}</bdi>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {myLogs.map((log) => {
              const resolvedStatus = resolveAttendanceStatus(log);
              const sg = extractStrengthAndGrowth(log);
              const photoUrl = extractAttendancePhotoUrl(log);
              const declineReason = extractDeclineReason(log);
              const reviewer = extractReviewerInfo(log);
              return (
              <div
                key={log.id}
                className={`p-4 rounded-2xl bg-white border-2 border-[#004AAD] ${
                  resolvedStatus === 'declined' ? 'ring-2 ring-[#004AAD]' : ''
                } transition-all space-y-2.5 text-[#004AAD]`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-[#004AAD] block">
                      <bdi>{getLocalizedPersonName(log.studentName, language)}</bdi>
                    </span>
                    <span className="text-[11px] text-[#004AAD] font-medium">
                      <bdi>{getLocalizedSubject(log.subject, language)}</bdi> {log.topicsCovered ? <>• <bdi>{log.topicsCovered}</bdi></> : null}
                    </span>
                  </div>
                  <div className="text-end shrink-0 flex flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#004AAD] bg-white px-2 py-0.5 rounded-md border border-[#004AAD]">
                      <CheckCircle2 className="w-3 h-3 text-[#004AAD]" />
                      <span><bdi>{log.hours}h</bdi> (<bdi>{getLocalizedDate(log.date, language)}</bdi>)</span>
                    </span>
                    {resolvedStatus === 'verified' && (
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-[#004AAD] text-white">
                        {admTr.badgeVerified}
                      </span>
                    )}
                    {resolvedStatus === 'pending' && (
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-white text-[#004AAD] border border-[#004AAD]">
                        {admTr.badgePendingReview}
                      </span>
                    )}
                    {resolvedStatus === 'declined' && (
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-[#004AAD] text-white">
                        {admTr.badgeDeclined}
                      </span>
                    )}
                  </div>
                </div>

                {/* Admin & Parent Dual Decision Status */}
                <div className="p-2.5 rounded-xl bg-white border border-[#004AAD] text-[11px] text-[#004AAD] space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{admTr.colStatus}:</span>
                    <span className="font-black">
                      {resolvedStatus === 'verified'
                        ? admTr.badgeVerified
                        : resolvedStatus === 'declined'
                        ? admTr.badgeDeclined
                        : admTr.badgePendingReview}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{cardTr.thParentApproval || 'Parent Approval'}:</span>
                    <span className="font-black">
                      {log.parentConfirmationStatus === 'approved' || log.parentConfirmationStatus === 'confirmed'
                        ? getLocalizedStatusPill('Approved', language)
                        : log.parentConfirmationStatus === 'declined'
                        ? getLocalizedStatusPill('Declined', language)
                        : getLocalizedStatusPill('Pending Verification', language)}
                    </span>
                  </div>
                  {reviewer.reviewedBy && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold">{admTr.labelReviewedBy}</span>
                      <span className="font-semibold"><bdi>{reviewer.reviewedBy}</bdi></span>
                    </div>
                  )}
                  {log.parentDecisionNote && (
                    <p className="text-[11px] font-bold pt-1 border-t border-[#004AAD]/20 break-words">
                      <bdi>{log.parentDecisionNote}</bdi>
                    </p>
                  )}
                </div>

                {/* Decline Reason Alert Box with Resubmit Action */}
                {resolvedStatus === 'declined' && (
                  <div className="p-3 rounded-xl bg-white border-2 border-[#004AAD] text-[#004AAD] space-y-2">
                    <div className="flex items-center gap-1.5 font-black text-xs">
                      <AlertCircle className="w-4 h-4 text-[#004AAD] shrink-0" />
                      <span>{admTr.labelDeclineReason}</span>
                    </div>
                    <p className="text-xs font-bold leading-relaxed break-words">
                      <bdi>{declineReason || admTr.badgeDeclined}</bdi>
                    </p>
                    {reviewer.reviewedAt && (
                      <p className="text-[10px] font-semibold">
                        {admTr.labelReviewedAt} <bdi>{new Date(reviewer.reviewedAt).toLocaleString()}</bdi>
                      </p>
                    )}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setStudentName(log.studentName);
                          setParentEmail(log.parentEmail);
                          setTutoringDate(log.date);
                          setSessionHours(log.hours);
                          setSubjectTopic(log.subject);
                          if (log.topicsCovered) setTopicsCovered(log.topicsCovered);
                          setTodayStrengths(sg.strengths);
                          setTodayFollowUp(sg.growth);
                          showToast('info', cardTr.tabDailyAttendance, deskT.updateBtn);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#004AAD] text-white text-[11px] font-black cursor-pointer active:opacity-75"
                      >
                        {deskT.updateBtn} &bull; {cardTr.tabDailyAttendance}
                      </button>
                    </div>
                  </div>
                )}

                <div className="text-xs text-[#004AAD] space-y-1 bg-white p-2.5 rounded-xl border border-[#004AAD] break-words">
                  <p><strong>{admTr.labelStrengths}</strong> <bdi>{sg.strengths || admTr.labelNotProvided}</bdi></p>
                  <p><strong>{admTr.labelGrowth}</strong> <bdi>{sg.growth || admTr.labelNotProvided}</bdi></p>
                  {sg.combined && (
                    <p className="text-[11px] pt-1 border-t border-[#004AAD]/20"><bdi>{sg.combined}</bdi></p>
                  )}
                </div>

                {/* Screenshot Attachment Link */}
                <div className="pt-1 flex items-center justify-between text-xs gap-2">
                  <span className="text-[11px] text-[#004AAD]">
                    <strong><bdi>{log.fileSizeMb || '—'}</bdi></strong> (&le; 2MB)
                  </span>
                  {photoUrl ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewZoom(1);
                        if (onViewScreenshot) {
                          onViewScreenshot(photoUrl, `${admTr.modalProofTitle}: ${getLocalizedPersonName(log.studentName, language)} (${log.date})`);
                        } else {
                          setActivePreviewUrl(photoUrl);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004AAD] hover:underline cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#004AAD]" />
                      <span>{admTr.btnViewProof}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#004AAD]/70">{admTr.labelNoImage}</span>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Screenshot Preview Lightbox Modal with Zoom */}
      {activePreviewUrl && activePreviewUrl.trim() !== '' && (
        <div
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-[#004AAD]/80 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs animate-fade-in"
          onClick={() => {
            setActivePreviewUrl(null);
            setPreviewZoom(1);
          }}
        >
          <div
            className="app-modal-container bg-white rounded-2xl max-w-3xl w-full overflow-hidden border-2 border-[#004AAD] shadow-2xl text-[#004AAD]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between px-4 py-3 bg-[#004AAD] border-b border-white shrink-0 gap-2 text-white">
              <h4 className="text-xs sm:text-sm font-black text-white flex items-center gap-2 truncate">
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span className="truncate">{admTr.modalProofTitle}</span>
              </h4>
              <button
                type="button"
                onClick={() => {
                  setActivePreviewUrl(null);
                  setPreviewZoom(1);
                }}
                aria-label={admTr.modalCloseBtn}
                className="w-8 h-8 rounded-full bg-[#004AAD] border border-white text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 bg-white">
              <div className="w-full min-h-[280px] max-h-[60vh] bg-white rounded-xl border-2 border-[#004AAD] p-3 flex items-center justify-center overflow-auto">
                <img
                  src={activePreviewUrl}
                  alt={admTr.modalProofTitle}
                  style={{ transform: `scale(${previewZoom})`, transformOrigin: 'center center' }}
                  className="max-h-[55vh] w-auto max-w-full object-contain rounded-lg transition-transform duration-150"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#004AAD] text-[#004AAD] text-xs font-bold cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                    <span>{admTr.btnZoomOut}</span>
                  </button>
                  <span className="text-xs font-black min-w-[44px] text-center"><bdi>{Math.round(previewZoom * 100)}%</bdi></span>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#004AAD] text-[#004AAD] text-xs font-bold cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>{admTr.btnZoomIn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#004AAD] text-[#004AAD] text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{admTr.btnZoomReset}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActivePreviewUrl(null);
                    setPreviewZoom(1);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-[#004AAD] text-white font-black text-xs cursor-pointer"
                >
                  {admTr.modalCloseBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
