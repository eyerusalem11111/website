import { CurrentUser, SupportedLanguage, TutorInterviewStatus, TutorProfile, TutorRegistration21 } from '../types';
import { formatShortTutorId, normalizeSequentialId } from './idGenerator';

const VALID_INTERVIEW_STATUSES = new Set<TutorInterviewStatus>([
  'not_scheduled',
  'scheduled',
  'live_now',
  'completed',
  'passed',
  'needs_follow_up',
  'reschedule',
  'no_show',
  'failed',
]);

export function normalizeTutorInterviewStatus(raw: unknown): TutorInterviewStatus {
  const normalized = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_') as TutorInterviewStatus;
  if (VALID_INTERVIEW_STATUSES.has(normalized)) {
    return normalized;
  }
  return 'not_scheduled';
}

export function sanitizeInterviewRoomId(raw: unknown): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '');
  if (cleaned.length >= 8 && /^(adorinterview-|ador-interview-)/i.test(cleaned)) {
    return cleaned;
  }
  return '';
}

export function normalizeRoomKey(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
}

export function normalizeClassRoomId(
  rawRoomId: unknown,
  tutorId?: unknown,
  parentId?: unknown,
  assignmentId?: unknown
): string {
  const cleanedRaw = normalizeRoomKey(rawRoomId);
  if (
    cleanedRaw.length >= 8 &&
    (cleanedRaw.startsWith('ador-class-') ||
      cleanedRaw.startsWith('adorinterview-') ||
      cleanedRaw.startsWith('ador-interview-'))
  ) {
    return cleanedRaw;
  }
  const tutorToken = (
    normalizeSequentialId(String(tutorId || ''), 'AT') ||
    formatShortTutorId(String(tutorId || '')) ||
    String(tutorId || 'tutor')
  )
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'tutor';
  const parentToken = (
    normalizeSequentialId(String(parentId || ''), 'AP') ||
    String(parentId || 'parent')
  )
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'parent';
  const assignToken = String(assignmentId || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 18);
  if (assignToken) {
    return `ador-class-${tutorToken}-${parentToken}-${assignToken}`;
  }
  return `ador-class-${tutorToken}-${parentToken}`;
}

export function sanitizeInterviewCustomUrl(raw: unknown): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid URLs safely
  }
  return '';
}

export function buildUniqueInterviewRoomId(tutorId?: string): string {
  const raw = String(tutorId || 'TUTOR').trim() || 'TUTOR';
  const isDisplayId = /^A[TP]\d+$/i.test(raw);
  const codeBase = isDisplayId
    ? 'TUTOR'
    : raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8) || 'TUTOR';

  let randomToken = '';
  try {
    if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(6);
      window.crypto.getRandomValues(bytes);
      randomToken = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fall back cleanly below
  }
  if (!randomToken) {
    randomToken = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.slice(0, 12);
  }
  return `AdorInterview-${codeBase}-${randomToken}`;
}

export function buildInterviewPortalLink(
  roomId: string,
  customUrl?: string,
  tutorId?: string
): string {
  const safeCustom = sanitizeInterviewCustomUrl(customUrl);
  if (safeCustom) {
    return safeCustom;
  }
  const safeRoom =
    sanitizeInterviewRoomId(roomId) || buildDeterministicInterviewRoomId(tutorId || 'AT001');
  const safeTutor = String(tutorId || '').trim();
  const query = `?live-interview=1&room=${encodeURIComponent(safeRoom)}${
    safeTutor ? `&tutor=${encodeURIComponent(safeTutor)}` : ''
  }`;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/${query}`;
  }
  return `https://adortutorial.com/${query}`;
}

export function formatInterviewScheduledAt(raw?: string, language: SupportedLanguage = 'en'): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  try {
    const dt = new Date(val);
    if (!Number.isNaN(dt.getTime())) {
      const localeMap: Record<SupportedLanguage, string> = {
        en: 'en-US',
        am: 'am-ET',
        om: 'om-ET',
        ti: 'ti-ET',
        so: 'so-SO',
        ar: 'ar-EG',
        fr: 'fr-FR',
        es: 'es-ES',
        de: 'de-DE',
        zh: 'zh-CN',
        sw: 'sw-KE',
      };
      return dt.toLocaleString(localeMap[language] || 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    }
  } catch {
    // Fall back to raw formatted string
  }
  return val.replace('T', ' ');
}

export function toDateTimeLocalInputValue(raw?: string): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(val)) {
    return val;
  }
  try {
    const dt = new Date(val);
    if (!Number.isNaN(dt.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    }
  } catch {
    // Ignore parse error
  }
  return '';
}

export interface ResolvedTutorInterviewState {
  interviewRoomId: string;
  interviewCustomUrl: string;
  interviewStatus: TutorInterviewStatus;
  interviewScheduledAt: string;
  interviewNotes: string;
  interviewUpdatedAt: number;
}

export function resolveTutorInterviewFields(
  tutor?: Partial<TutorProfile> | null,
  reg?: Partial<TutorRegistration21> | null,
  user?: Partial<CurrentUser> | null
): ResolvedTutorInterviewState {
  const candidates = [tutor, reg, user].filter(Boolean) as Array<Record<string, any>>;
  const ranked = [...candidates].sort((a, b) => {
    const ta = Number(a.interviewUpdatedAt || a.updatedAt || 0);
    const tb = Number(b.interviewUpdatedAt || b.updatedAt || 0);
    return tb - ta;
  });

  let interviewRoomId = '';
  let interviewCustomUrl = '';
  let customUrlPicked = false;
  let interviewStatus: TutorInterviewStatus = 'not_scheduled';
  let statusPicked = false;
  let interviewScheduledAt = '';
  let interviewNotes = '';
  let interviewUpdatedAt = 0;

  for (const src of ranked) {
    const candRoom = sanitizeInterviewRoomId(src.interviewRoomId);
    if (!interviewRoomId && candRoom) {
      interviewRoomId = candRoom;
    }
    if (!customUrlPicked && src.interviewCustomUrl !== undefined) {
      interviewCustomUrl = sanitizeInterviewCustomUrl(src.interviewCustomUrl);
      customUrlPicked = true;
    }
    const candStatus = normalizeTutorInterviewStatus(src.interviewStatus);
    if (!statusPicked && src.interviewStatus) {
      interviewStatus = candStatus;
      statusPicked = true;
    }
    if (!interviewScheduledAt && typeof src.interviewScheduledAt === 'string' && src.interviewScheduledAt.trim()) {
      interviewScheduledAt = src.interviewScheduledAt.trim();
    }
    if (!interviewNotes && typeof src.interviewNotes === 'string' && src.interviewNotes.trim()) {
      interviewNotes = src.interviewNotes.trim();
    }
    const ts = Number(src.interviewUpdatedAt || 0);
    if (ts > interviewUpdatedAt) {
      interviewUpdatedAt = ts;
    }
  }

  return {
    interviewRoomId,
    interviewCustomUrl,
    interviewStatus,
    interviewScheduledAt,
    interviewNotes,
    interviewUpdatedAt,
  };
}

function stableHashBase36(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

/**
 * Generates a deterministic, unique uid-scoped room/session code per tutor:
 * e.g., `AdorInterview-AT001-K9F2X1`.
 */
export function buildDeterministicInterviewRoomId(tutorId?: string): string {
  const raw = String(tutorId || 'AT001').trim() || 'AT001';
  const isDisplayId = /^A[TP]\d+$/i.test(raw);
  const codeBase = isDisplayId ? 'TUTOR' : (raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8) || 'TUTOR');
  const sessionCode = stableHashBase36(`ador-interview:${raw.toLowerCase()}`).toLowerCase();
  return `AdorInterview-${codeBase}-${sessionCode}`;
}

export type InterviewMeetingProvider = 'portal_webrtc' | 'custom_url';

/**
 * Optional env-configured external/metered meeting base URL (e.g., Metered.ca / Daily / custom host).
 * Never falls back to hardcoded public meet.jit.si rooms.
 */
export function getConfiguredMeteredBaseUrl(): string {
  try {
    const raw =
      (typeof import.meta !== 'undefined' &&
        (import.meta as any).env?.VITE_METERED_MEETING_BASE_URL) ||
      '';
    const trimmed = String(raw || '').trim().replace(/\/+$/, '');
    if (!trimmed) return '';
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    }
  } catch {
    // Ignore invalid env URL safely
  }
  return '';
}

export function buildMeteredRoomUrl(roomId: string, tutorId?: string): string {
  const safeRoom =
    sanitizeInterviewRoomId(roomId) || buildDeterministicInterviewRoomId(tutorId || 'AT001');
  const meteredBase = getConfiguredMeteredBaseUrl();
  if (meteredBase) {
    return `${meteredBase}/${encodeURIComponent(safeRoom)}`;
  }
  return buildInterviewPortalLink(safeRoom, undefined, tutorId);
}

export interface ResolvedMeetingConfig {
  provider: InterviewMeetingProvider;
  url: string;
  portalInviteUrl: string;
  isValid: boolean;
  isPortalRoom: boolean;
  usesMeteredBase: boolean;
  hasInvalidCustomInput: boolean;
}

export function resolveInterviewMeetingConfig(params: {
  roomId: string;
  tutorId?: string;
  customUrl?: string;
  provider?: InterviewMeetingProvider;
}): ResolvedMeetingConfig {
  const safeRoom =
    sanitizeInterviewRoomId(params.roomId) ||
    buildDeterministicInterviewRoomId(params.tutorId || 'AT001');
  const portalInviteUrl = buildInterviewPortalLink(safeRoom, undefined, params.tutorId);
  const rawCustom = String(params.customUrl || '').trim();
  const safeCustom = sanitizeInterviewCustomUrl(rawCustom);
  const meteredBase = getConfiguredMeteredBaseUrl();
  const chosenProvider: InterviewMeetingProvider =
    params.provider || (safeCustom ? 'custom_url' : 'portal_webrtc');

  if (chosenProvider === 'custom_url') {
    if (safeCustom) {
      return {
        provider: 'custom_url',
        url: safeCustom,
        portalInviteUrl,
        isValid: true,
        isPortalRoom: false,
        usesMeteredBase: false,
        hasInvalidCustomInput: false,
      };
    }
    if (rawCustom) {
      return {
        provider: 'custom_url',
        url: '',
        portalInviteUrl,
        isValid: false,
        isPortalRoom: false,
        usesMeteredBase: false,
        hasInvalidCustomInput: true,
      };
    }
    if (meteredBase) {
      return {
        provider: 'custom_url',
        url: `${meteredBase}/${encodeURIComponent(safeRoom)}`,
        portalInviteUrl,
        isValid: true,
        isPortalRoom: false,
        usesMeteredBase: true,
        hasInvalidCustomInput: false,
      };
    }
    return {
      provider: 'portal_webrtc',
      url: portalInviteUrl,
      portalInviteUrl,
      isValid: true,
      isPortalRoom: true,
      usesMeteredBase: false,
      hasInvalidCustomInput: false,
    };
  }

  // First-party in-app WebRTC portal room (backed by server STUN/TURN signaling)
  return {
    provider: 'portal_webrtc',
    url: portalInviteUrl,
    portalInviteUrl,
    isValid: true,
    isPortalRoom: true,
    usesMeteredBase: Boolean(meteredBase),
    hasInvalidCustomInput: false,
  };
}

export interface AdminInterviewLocalMeta {
  tutorUid: string;
  roomId: string;
  provider?: InterviewMeetingProvider;
  customUrl?: string;
  meetingUrl?: string;
  date?: string;
  time?: string;
  interviewerName?: string;
  notes?: string;
  status?: TutorInterviewStatus;
  updatedAt: number;
}

const ADMIN_INTERVIEW_META_PREFIX = 'ador_interview_meta_v1_';

function getInterviewMetaStorageKey(tutorUid: string): string {
  const clean = String(tutorUid || 'unknown')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  return `${ADMIN_INTERVIEW_META_PREFIX}${clean}`;
}

export function loadAdminInterviewMeta(tutorUid: string): AdminInterviewLocalMeta | null {
  if (typeof window === 'undefined' || !tutorUid) return null;
  try {
    const raw = window.localStorage.getItem(getInterviewMetaStorageKey(tutorUid));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as AdminInterviewLocalMeta;
  } catch {
    return null;
  }
}

export function saveAdminInterviewMeta(meta: AdminInterviewLocalMeta): void {
  if (typeof window === 'undefined' || !meta?.tutorUid) return;
  try {
    window.localStorage.setItem(
      getInterviewMetaStorageKey(meta.tutorUid),
      JSON.stringify(meta)
    );
  } catch {
    // Ignore storage quota errors safely
  }
}

