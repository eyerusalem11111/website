import { DailyAttendanceRecord } from '../types';

const INVALID_TEXT_TOKENS = new Set(['', 'null', 'undefined', 'none', 'n/a', 'na', '-']);

function cleanText(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return INVALID_TEXT_TOKENS.has(trimmed.toLowerCase()) ? '' : trimmed;
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  return '';
}

function cleanPhotoCandidate(raw: unknown): string {
  if (!raw) return '';
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (INVALID_TEXT_TOKENS.has(trimmed.toLowerCase())) return '';
    // Allow data URLs, blob URLs, vault:// pointers, http(s), relative paths, and server upload paths
    if (
      trimmed.startsWith('data:image/') ||
      trimmed.startsWith('data:application/') ||
      trimmed.startsWith('blob:') ||
      trimmed.startsWith('vault://') ||
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('/') ||
      trimmed.startsWith('./') ||
      trimmed.startsWith('wp-content/') ||
      trimmed.startsWith('uploads/') ||
      /\.(png|jpe?g|webp|gif|bmp|svg)(\?.*)?$/i.test(trimmed)
    ) {
      return trimmed.startsWith('wp-content/') || trimmed.startsWith('uploads/')
        ? `/${trimmed}`
        : trimmed;
    }
    // Raw base64 payload without data URI prefix
    if (trimmed.length > 100 && /^[A-Za-z0-9+/=]+$/.test(trimmed.slice(0, 120))) {
      return `data:image/jpeg;base64,${trimmed}`;
    }
    return '';
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    const nestedKeys = [
      'url',
      'dataUrl',
      'screenshotUrl',
      'screenshotDataUrl',
      'photoDataUrl',
      'photoUrl',
      'imageUrl',
      'imageDataUrl',
      'attachmentUrl',
      'proofUrl',
      'proofDataUrl',
      'evidenceUrl',
      'evidenceDataUrl',
      'fileDataUrl',
      'downloadURL',
      'downloadUrl',
      'previewUrl',
      'src',
      'href',
      'path',
      'storagePath',
      'filePath',
      'screenshotPath',
    ];
    for (const k of nestedKeys) {
      const found = cleanPhotoCandidate(obj[k]);
      if (found) return found;
    }
  }
  if (Array.isArray(raw) && raw.length > 0) {
    for (const entry of raw) {
      const found = cleanPhotoCandidate(entry);
      if (found) return found;
    }
  }
  return '';
}

function extractAttachmentObjectMeta(raw: unknown): { url: string; name: string; path: string } {
  if (!raw) return { url: '', name: '', path: '' };
  if (typeof raw === 'string') {
    const url = cleanPhotoCandidate(raw);
    if (!url) return { url: '', name: '', path: '' };
    const isRelativeOrHttp =
      url.startsWith('/') || url.startsWith('./') || url.startsWith('http://') || url.startsWith('https://');
    const inferredName = isRelativeOrHttp
      ? decodeURIComponent(url.split('?')[0].split('/').filter(Boolean).pop() || '')
      : '';
    return {
      url,
      name: inferredName,
      path: url.startsWith('/') || url.startsWith('./') ? url : '',
    };
  }
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const meta = extractAttachmentObjectMeta(entry);
      if (meta.url) return meta;
    }
    return { url: '', name: '', path: '' };
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const url = cleanPhotoCandidate(obj);
    const name =
      cleanText(obj.name) ||
      cleanText(obj.fileName) ||
      cleanText(obj.filename) ||
      cleanText(obj.originalName) ||
      cleanText(obj.title);
    const path =
      cleanText(obj.path) ||
      cleanText(obj.storagePath) ||
      cleanText(obj.filePath) ||
      cleanText(obj.screenshotPath);
    if (url) {
      return { url, name, path };
    }
  }
  return { url: '', name: '', path: '' };
}

export interface NormalizedStrengthAndGrowth {
  strengths: string;
  growth: string;
  combined: string;
}

export interface NormalizedAttachmentMeta {
  url: string;
  name: string;
  path: string;
  isVault: boolean;
}

export function extractStrengthAndGrowth(raw: any): NormalizedStrengthAndGrowth {
  if (!raw || typeof raw !== 'object') {
    return { strengths: '', growth: '', combined: '' };
  }

  let strengths =
    cleanText(raw.strengths) ||
    cleanText(raw.strength) ||
    cleanText(raw.studentStrengths) ||
    cleanText(raw.strengthNote) ||
    cleanText(raw.strengthNotes) ||
    cleanText(raw.strengthsNote) ||
    cleanText(raw.strengthsNotes) ||
    cleanText(raw.positiveNotes);

  let growth =
    cleanText(raw.improvements) ||
    cleanText(raw.growth) ||
    cleanText(raw.areasForGrowth) ||
    cleanText(raw.areaForGrowth) ||
    cleanText(raw.areasToImprove) ||
    cleanText(raw.improvement) ||
    cleanText(raw.improvementNotes) ||
    cleanText(raw.growthNote) ||
    cleanText(raw.growthNotes) ||
    cleanText(raw.followUp) ||
    cleanText(raw.nextSteps);

  let combined = '';
  const sgRaw = raw.strengthsAndGrowth ?? raw.strengthAndGrowth ?? raw.strengthGrowth;
  if (sgRaw && typeof sgRaw === 'object' && !Array.isArray(sgRaw)) {
    if (!strengths) {
      strengths = cleanText(sgRaw.strengths) || cleanText(sgRaw.strength);
    }
    if (!growth) {
      growth =
        cleanText(sgRaw.growth) ||
        cleanText(sgRaw.improvements) ||
        cleanText(sgRaw.areasForGrowth) ||
        cleanText(sgRaw.areaForGrowth);
    }
  } else {
    combined = cleanText(sgRaw);
  }

  if (!combined) {
    combined = cleanText(raw.notes) || cleanText(raw.sessionNotes) || cleanText(raw.feedback);
  }

  return { strengths, growth, combined };
}

export function extractAttendanceAttachmentMeta(raw: any): NormalizedAttachmentMeta {
  if (!raw || typeof raw !== 'object') {
    return { url: '', name: '', path: '', isVault: false };
  }
  const candidates = [
    raw.screenshotUrl,
    raw.screenshotDataUrl,
    raw.photoUrl,
    raw.photoDataUrl,
    raw.imageUrl,
    raw.imageDataUrl,
    raw.attachmentUrl,
    raw.proofUrl,
    raw.proofDataUrl,
    raw.evidenceUrl,
    raw.evidenceDataUrl,
    raw.attendancePhotoUrl,
    raw.receiptScreenshotUrl,
    raw.fileUrl,
    raw.fileDataUrl,
    raw.attendancePhoto,
    raw.screenshot,
    raw.photo,
    raw.image,
    raw.attachment,
    raw.proof,
    raw.attachments,
    raw.screenshotPath,
    raw.storagePath,
    raw.photoPath,
  ];
  let url = '';
  let name =
    cleanText(raw.screenshotName) ||
    cleanText(raw.photoName) ||
    cleanText(raw.fileName) ||
    cleanText(raw.attachmentName) ||
    cleanText(raw?.documentMeta?.screenshotUrl?.name) ||
    cleanText(raw?.documentMeta?.photoUrl?.name);
  let path =
    cleanText(raw.screenshotPath) ||
    cleanText(raw.photoPath) ||
    cleanText(raw.storagePath);

  for (const cand of candidates) {
    const meta = extractAttachmentObjectMeta(cand);
    if (meta.url) {
      if (!url) url = meta.url;
      if (!name && meta.name) name = meta.name;
      if (!path && meta.path) path = meta.path;
      break;
    }
  }

  return {
    url,
    name,
    path,
    isVault: url.startsWith('vault://'),
  };
}

export function extractAttendancePhotoUrl(raw: any): string {
  return extractAttendanceAttachmentMeta(raw).url;
}

export function resolveAttendanceStatus(raw: any): 'verified' | 'declined' | 'pending' {
  if (!raw || typeof raw !== 'object') return 'pending';
  const st = String(raw.status || '').trim().toLowerCase();
  if (st === 'declined' || st === 'rejected') return 'declined';
  if (
    st === 'verified' ||
    st === 'approved' ||
    raw.verifiedByAdmin === true ||
    (raw.verified === true && st !== 'pending')
  ) {
    return 'verified';
  }
  return 'pending';
}

export function extractDeclineReason(raw: any): string {
  if (!raw || typeof raw !== 'object') return '';
  const direct =
    cleanText(raw.declineReason) ||
    cleanText(raw.rejectionReason) ||
    cleanText(raw.declinedReason);
  if (direct) return direct;
  if (resolveAttendanceStatus(raw) === 'declined') {
    return cleanText(raw.adminNotes) || cleanText(raw.reviewNote) || '';
  }
  return '';
}

export function extractReviewerInfo(raw: any): { reviewedBy: string; reviewedAt: string } {
  if (!raw || typeof raw !== 'object') return { reviewedBy: '', reviewedAt: '' };
  const reviewedBy =
    cleanText(raw.reviewedBy) ||
    cleanText(raw.reviewedByName) ||
    cleanText(raw.adminReviewedBy) ||
    cleanText(raw.reviewerName);
  const rawAt = raw.reviewedAt ?? raw.adminReviewedAt ?? raw.verifiedAt ?? raw.declinedAt;
  const reviewedAt = cleanText(rawAt);
  return { reviewedBy, reviewedAt };
}

export function normalizeDailyAttendanceRecord(raw: any): DailyAttendanceRecord {
  const sg = extractStrengthAndGrowth(raw);
  const attach = extractAttendanceAttachmentMeta(raw);
  const photo = attach.url;
  const status = resolveAttendanceStatus(raw);
  const reason = extractDeclineReason(raw);
  const reviewer = extractReviewerInfo(raw);
  const ownerUid = cleanText(raw?.ownerUid) || cleanText(raw?.tutorUid) || cleanText(raw?.tutorId);
  const tutorUid = cleanText(raw?.tutorUid) || cleanText(raw?.ownerUid) || cleanText(raw?.tutorId);
  const rawScreenshotDataUrl = cleanPhotoCandidate(raw?.screenshotDataUrl);
  const rawPhotoDataUrl = cleanPhotoCandidate(raw?.photoDataUrl);
  const existingAttachments = Array.isArray(raw?.attachments)
    ? raw.attachments.filter((a: any) => a && (typeof a === 'string' || typeof a === 'object'))
    : undefined;
  const normalizedAttachments =
    existingAttachments && existingAttachments.length > 0
      ? existingAttachments
      : photo
      ? [{ url: photo, name: attach.name || undefined, path: attach.path || undefined }]
      : undefined;

  return {
    ...raw,
    id: String(raw?.id || `att-${Date.now()}`),
    ownerUid: ownerUid || undefined,
    tutorUid: tutorUid || undefined,
    tutorId: cleanText(raw?.tutorId) || tutorUid || undefined,
    tutorName: cleanText(raw?.tutorName),
    tutorEmail: cleanText(raw?.tutorEmail),
    studentName: cleanText(raw?.studentName),
    parentId: cleanText(raw?.parentId) || undefined,
    parentEmail: cleanText(raw?.parentEmail),
    date: cleanText(raw?.date),
    hours: cleanText(raw?.hours) || '0',
    subject: cleanText(raw?.subject),
    topicsCovered: cleanText(raw?.topicsCovered),
    strengths: sg.strengths,
    improvements: sg.growth,
    growth: sg.growth || undefined,
    strengthsAndGrowth: sg.combined || undefined,
    notes: cleanText(raw?.notes) || undefined,
    screenshotUrl: photo,
    screenshotDataUrl: rawScreenshotDataUrl && rawScreenshotDataUrl.startsWith('data:')
      ? rawScreenshotDataUrl
      : undefined,
    screenshotName: attach.name || undefined,
    screenshotPath: attach.path || undefined,
    photoUrl: photo || undefined,
    photoDataUrl: rawPhotoDataUrl && rawPhotoDataUrl.startsWith('data:')
      ? rawPhotoDataUrl
      : undefined,
    attachments: normalizedAttachments,
    fileSizeMb: cleanText(raw?.fileSizeMb),
    status: status === 'declined' ? 'declined' : status === 'verified' ? 'verified' : 'pending',
    declineReason: reason || undefined,
    rejectionReason: reason || undefined,
    reviewedBy: reviewer.reviewedBy || undefined,
    reviewedAt: reviewer.reviewedAt || undefined,
    adminReviewedAt: reviewer.reviewedAt || undefined,
    verified: status === 'verified',
    verifiedByAdmin: status === 'verified',
    reviewed: status !== 'pending',
  };
}
