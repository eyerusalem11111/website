import { safeStorage, getPersistedDeletedIds, isRecordDeletedByMap } from './safeStorage';

export function sanitizeJobTitle(title: string | undefined | null): string {
  if (!title) return '';
  return String(title)
    .replace(/\bTutorinng\b/gi, (match) => (match[0] === 'T' ? 'Tutoring' : 'tutoring'))
    .replace(/tutorin+g/gi, (match) => (match[0] === 'T' ? 'Tutoring' : 'tutoring'))
    .trim();
}

function parseSafeSeqNum(digits: string): number | null {
  if (!digits || digits.length >= 8) return null;
  const num = parseInt(digits, 10);
  if (isNaN(num) || num <= 0 || num >= 10000000) return null;
  return num;
}

export function extractSequentialNumericId(
  id: string | undefined | null,
  prefix: 'AP' | 'AT' | 'JOB'
): number {
  if (!id) return Number.MAX_SAFE_INTEGER;
  const clean = String(id).trim();
  const pattern =
    prefix === 'AP'
      ? /^AP[-_]?(\d+)$/i
      : prefix === 'AT'
      ? /^AT[-_]?(\d+)$/i
      : /^JOB[-_]?(\d+)$/i;
  const match = clean.match(pattern);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const num = parseSafeSeqNum(match[1]);
  return num === null ? Number.MAX_SAFE_INTEGER : num;
}

export function compareBySequentialId(
  a: { id?: string; shortTutorId?: string; parentId?: string } | null | undefined,
  b: { id?: string; shortTutorId?: string; parentId?: string } | null | undefined,
  prefix: 'AP' | 'AT' | 'JOB'
): number {
  const resolvePrimaryCandidate = (rec: any): string => {
    if (!rec || typeof rec !== 'object') return '';
    const directId = String(rec.id || '').trim();
    if (extractSequentialNumericId(directId, prefix) !== Number.MAX_SAFE_INTEGER) {
      return directId;
    }
    if (prefix === 'AT') {
      const shortId = String(rec.shortTutorId || '').trim();
      if (extractSequentialNumericId(shortId, 'AT') !== Number.MAX_SAFE_INTEGER) {
        return shortId;
      }
    }
    if (prefix === 'AP') {
      const pId = String(rec.parentId || '').trim();
      if (extractSequentialNumericId(pId, 'AP') !== Number.MAX_SAFE_INTEGER) {
        return pId;
      }
    }
    return directId;
  };
  const idA = resolvePrimaryCandidate(a);
  const idB = resolvePrimaryCandidate(b);
  const numA = extractSequentialNumericId(idA, prefix);
  const numB = extractSequentialNumericId(idB, prefix);
  if (numA !== numB) {
    return numA - numB;
  }
  return idA.localeCompare(idB, undefined, { numeric: true, sensitivity: 'base' });
}

export function normalizeSequentialId(
  id: string | undefined | null,
  prefix: 'AP' | 'AT' | 'JOB'
): string | null {
  if (!id) return null;
  const clean = String(id).trim();
  const pattern =
    prefix === 'AP' ? /^AP[-_]?(\d+)$/i : prefix === 'AT' ? /^AT[-_]?(\d+)$/i : /^JOB[-_]?(\d+)$/i;
  const match = clean.match(pattern);
  if (!match) return null;
  const num = parseSafeSeqNum(match[1]);
  if (num === null) return null;
  return `${prefix}${String(num).padStart(3, '0')}`;
}

export function formatShortTutorId(id: string | undefined | null, fallbackIndex?: number): string {
  const normalized = normalizeSequentialId(id, 'AT');
  if (normalized) return normalized;
  const seq = (fallbackIndex ?? 0) + 1;
  return `AT${String(seq).padStart(3, '0')}`;
}

export function formatShortParentId(id: string | undefined | null, fallbackIndex?: number): string {
  const normalized = normalizeSequentialId(id, 'AP');
  if (normalized) return normalized;
  const seq = (fallbackIndex ?? 0) + 1;
  return `AP${String(seq).padStart(3, '0')}`;
}

export function formatShortJobId(id: string | undefined | null, fallbackIndex?: number): string {
  const normalized = normalizeSequentialId(id, 'JOB');
  if (normalized) return normalized;
  const seq = (fallbackIndex ?? 0) + 1;
  return `JOB${String(seq).padStart(3, '0')}`;
}

const IDGEN_BLOCKED_MOCK_EMAILS = new Set([
  'tutor03@gmail.com',
  'tutor0@gmail.com',
  'sarah.j@example.com',
  'david.c@example.com',
  'elena.r@example.com',
  'almaz.m@gmail.com',
  'dawit.y@gmail.com',
  'daniel.k@gmail.com',
  'kassahun.b@gmail.com',
  'bethlehem.t@gmail.com',
  'dawit.b@gmail.com',
  'henok.t@adortutorial.com',
  'ruhamahailu@gmail.com',
]);

export function isLiveOpenJobStatus(status: unknown, isClosed?: boolean): boolean {
  if (isClosed === true) return false;
  if (status === undefined || status === null || String(status).trim() === '') return true;
  const norm = String(status).trim().toLowerCase();
  return norm === 'published' || norm === 'open' || norm === 'active';
}

function isMockOrBlockedRecord(rec: any): boolean {
  if (!rec || typeof rec !== 'object') return true;
  const email = String(rec.email || rec.parentEmail || rec.tutorEmail || '').trim().toLowerCase();
  if (email && IDGEN_BLOCKED_MOCK_EMAILS.has(email)) return true;
  const idStr = String(rec.id || rec.tutorId || '').trim().toLowerCase();
  if (idStr === 'tutor03' || idStr === 'tutor0' || idStr === 'tutor03@gmail.com') return true;
  const nameStr = String(rec.fullName || rec.parentFullName || rec.name || '').trim().toLowerCase();
  if (nameStr === 'i love it' || nameStr === 'henok tadesse') return true;
  if (rec.isMock === true || rec.mock === true) return true;
  return false;
}

function isSoftDeletedRecord(rec: any): boolean {
  if (!rec || typeof rec !== 'object') return true;
  if (rec.deletedAt || rec.isDeleted || rec.deleted) return true;
  const st = String(rec.status || '').trim().toLowerCase();
  const pst = String(rec.profileStatus || '').trim().toUpperCase();
  return st === 'deleted' || pst === 'DELETED';
}

function findLowestAvailableSeqNum(usedNums: Set<number>): number {
  let candidate = 1;
  while (usedNums.has(candidate)) {
    candidate++;
  }
  return candidate;
}

export function getNextTutorId(existingTutors?: { id: string }[]): string {
  const usedNums = new Set<number>();
  const deletedMap = getPersistedDeletedIds();
  const checkList = (list: any[]) => {
    if (!Array.isArray(list)) return;
    for (const t of list) {
      if (!t || isSoftDeletedRecord(t) || isRecordDeletedByMap(t, deletedMap) || isMockOrBlockedRecord(t)) continue;
      if (t.role && String(t.role).toLowerCase() !== 'tutor' && t.tutorId === undefined && t.specialties === undefined && t.qualificationTier === undefined) continue;
      const m = String(t?.id || '').trim().match(/^AT[-_]?(\d+)$/i);
      if (m) {
        const val = parseSafeSeqNum(m[1]);
        if (val !== null) usedNums.add(val);
      }
    }
  };

  if (Array.isArray(existingTutors)) {
    checkList(existingTutors);
  } else {
    try {
      checkList(JSON.parse(safeStorage.getItem('ador_tutors') || '[]'));
      checkList(JSON.parse(safeStorage.getItem('ador_tutor_registrations') || '[]'));
      checkList(JSON.parse(safeStorage.getItem('ador_pending_registrations_v1') || '[]'));
      const portalState = JSON.parse(safeStorage.getItem('ador_portal_state') || '{}');
      checkList(portalState?.tutors || []);
      checkList(portalState?.tutorRegistrations || []);
    } catch {}
  }

  const nextNum = findLowestAvailableSeqNum(usedNums);
  return `AT${String(nextNum).padStart(3, '0')}`;
}

export function getNextParentId(existingParents?: { id: string }[]): string {
  const usedNums = new Set<number>();
  const deletedMap = getPersistedDeletedIds();
  const checkList = (list: any[]) => {
    if (!Array.isArray(list)) return;
    for (const p of list) {
      if (!p || isSoftDeletedRecord(p) || isRecordDeletedByMap(p, deletedMap) || isMockOrBlockedRecord(p)) continue;
      if (p.role && String(p.role).toLowerCase() !== 'parent' && p.parentFullName === undefined && p.studentFullName === undefined) continue;
      const m = String(p?.id || '').trim().match(/^AP[-_]?(\d+)$/i);
      if (m) {
        const val = parseSafeSeqNum(m[1]);
        if (val !== null) usedNums.add(val);
      }
    }
  };

  if (Array.isArray(existingParents)) {
    checkList(existingParents);
  } else {
    try {
      checkList(JSON.parse(safeStorage.getItem('ador_parent_registrations') || '[]'));
      checkList(JSON.parse(safeStorage.getItem('ador_pending_registrations_v1') || '[]'));
      const portalState = JSON.parse(safeStorage.getItem('ador_portal_state') || '{}');
      checkList(portalState?.parents || []);
      checkList(portalState?.parentRegistrations || []);
    } catch {}
  }

  const nextNum = findLowestAvailableSeqNum(usedNums);
  return `AP${String(nextNum).padStart(3, '0')}`;
}

export function getNextJobId(existingJobs?: { id: string }[]): string {
  const usedNums = new Set<number>();
  const deletedMap = getPersistedDeletedIds();
  const checkList = (list: any[]) => {
    if (!Array.isArray(list)) return;
    for (const j of list) {
      if (!j || isSoftDeletedRecord(j) || isRecordDeletedByMap(j, deletedMap) || isMockOrBlockedRecord(j)) continue;
      const m = String(j?.id || '').trim().match(/^JOB[-_]?(\d+)$/i);
      if (m) {
        const val = parseSafeSeqNum(m[1]);
        if (val !== null) usedNums.add(val);
      }
    }
  };

  if (Array.isArray(existingJobs)) {
    checkList(existingJobs);
  } else {
    try {
      checkList(JSON.parse(safeStorage.getItem('ador_jobs') || '[]'));
      checkList(JSON.parse(safeStorage.getItem('ador_portal_state') || '{}')?.jobs || []);
    } catch {}
  }

  const nextNum = findLowestAvailableSeqNum(usedNums);
  return `JOB${String(nextNum).padStart(3, '0')}`;
}

export function buildEmailBoundTutorId(email: string | undefined | null, existingTutors?: { id: string; email?: string }[]): string {
  const clean = String(email || '').trim().toLowerCase();
  const deletedMap = getPersistedDeletedIds();
  if (!clean) return getNextTutorId(existingTutors);

  const searchList = (list: any[]): string | null => {
    if (!Array.isArray(list)) return null;
    const found = list.find(
      (t) =>
        t &&
        !isRecordDeletedByMap(t, deletedMap) &&
        !isMockOrBlockedRecord(t) &&
        String(t.email || '').trim().toLowerCase() === clean
    );
    const normalized = normalizeSequentialId(found?.id, 'AT');
    if (normalized) return normalized;
    return null;
  };

  if (Array.isArray(existingTutors)) {
    const matched = searchList(existingTutors);
    if (matched) return matched;
    return getNextTutorId(existingTutors);
  }

  try {
    const combined = [
      ...(JSON.parse(safeStorage.getItem('ador_tutors') || '[]') || []),
      ...(JSON.parse(safeStorage.getItem('ador_tutor_registrations') || '[]') || []),
    ];
    const matched = searchList(combined);
    if (matched) return matched;
  } catch {}
  return getNextTutorId(existingTutors);
}

export function buildEmailBoundParentId(email: string | undefined | null, existingParents?: { id: string; email?: string }[]): string {
  const clean = String(email || '').trim().toLowerCase();
  const deletedMap = getPersistedDeletedIds();
  if (!clean) return getNextParentId(existingParents);

  const searchList = (list: any[]): string | null => {
    if (!Array.isArray(list)) return null;
    const found = list.find(
      (p) =>
        p &&
        !isRecordDeletedByMap(p, deletedMap) &&
        !isMockOrBlockedRecord(p) &&
        String(p.email || '').trim().toLowerCase() === clean
    );
    const normalized = normalizeSequentialId(found?.id, 'AP');
    if (normalized) return normalized;
    return null;
  };

  if (Array.isArray(existingParents)) {
    const matched = searchList(existingParents);
    if (matched) return matched;
    return getNextParentId(existingParents);
  }

  try {
    const savedParents = JSON.parse(safeStorage.getItem('ador_parent_registrations') || '[]') || [];
    const matched = searchList(savedParents);
    if (matched) return matched;
  } catch {}
  return getNextParentId(existingParents);
}

export function reindexCollection<T extends { id: string }>(list: T[], prefix: 'AP' | 'AT' | 'JOB' | 'job'): T[] {
  if (!Array.isArray(list)) return [];
  const resolvedPrefix = prefix === 'job' || prefix === 'JOB' ? 'JOB' : prefix;
  return list.map((item, index) => {
    const seq = index + 1;
    const newId = `${resolvedPrefix}${String(seq).padStart(3, '0')}`;
    return { ...item, id: newId };
  });
}

export interface DisplayIdRecordLike {
  id?: string;
  uid?: string;
  authUid?: string;
  ownerUid?: string;
  email?: string;
  displayId?: string;
  code?: string;
  previousDisplayIds?: string[];
  createdAt?: number | string;
  submittedAt?: string;
  registrationDate?: string;
  membershipDate?: string;
}

export function getDisplayTutorId(
  record: DisplayIdRecordLike | string | null | undefined,
  fallbackIndex?: number
): string {
  if (record == null) return formatShortTutorId(undefined, fallbackIndex);
  if (typeof record === 'string') {
    return formatShortTutorId(record, fallbackIndex);
  }
  const directDisplay = typeof record.displayId === 'string' ? record.displayId.trim() : '';
  if (directDisplay) {
    return normalizeSequentialId(directDisplay, 'AT') || directDisplay;
  }
  const cand = normalizeSequentialId(record.code, 'AT') || normalizeSequentialId(record.id, 'AT');
  if (cand) return cand;
  const rawCode = String(record.code || '').trim();
  if (rawCode) return rawCode;
  return formatShortTutorId(record.id, fallbackIndex);
}

export function getDisplayParentId(
  record: DisplayIdRecordLike | string | null | undefined,
  fallbackIndex?: number
): string {
  if (record == null) return formatShortParentId(undefined, fallbackIndex);
  if (typeof record === 'string') {
    return formatShortParentId(record, fallbackIndex);
  }
  const directDisplay = typeof record.displayId === 'string' ? record.displayId.trim() : '';
  if (directDisplay) {
    return normalizeSequentialId(directDisplay, 'AP') || directDisplay;
  }
  const cand = normalizeSequentialId(record.code, 'AP') || normalizeSequentialId(record.id, 'AP');
  if (cand) return cand;
  const rawCode = String(record.code || '').trim();
  if (rawCode) return rawCode;
  return formatShortParentId(record.id, fallbackIndex);
}

function getRecordSortTimestamp(rec: DisplayIdRecordLike | null | undefined): number | null {
  if (!rec) return null;
  if (rec.createdAt !== undefined && rec.createdAt !== null && rec.createdAt !== '') {
    const numCreated = Number(rec.createdAt);
    if (Number.isFinite(numCreated) && numCreated > 0) return numCreated;
    if (typeof rec.createdAt === 'string') {
      const parsedCreated = Date.parse(rec.createdAt.trim());
      if (!Number.isNaN(parsedCreated) && parsedCreated > 0) return parsedCreated;
    }
  }
  const dateStr = String(rec.submittedAt || rec.registrationDate || rec.membershipDate || '').trim();
  if (dateStr) {
    const parsed = Date.parse(dateStr);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  return null;
}

function getExistingNumericSuffix(
  rec: DisplayIdRecordLike | null | undefined,
  prefix: 'AT' | 'AP'
): number {
  if (!rec) return Infinity;
  const eff =
    normalizeSequentialId(rec.displayId, prefix) ||
    normalizeSequentialId(rec.code, prefix) ||
    normalizeSequentialId(rec.id, prefix) ||
    '';
  const num = extractSequentialNumericId(eff, prefix);
  return num === Number.MAX_SAFE_INTEGER ? Infinity : num;
}

function getStableRecordKey(rec: DisplayIdRecordLike | null | undefined): string {
  if (!rec) return '';
  return String(rec.uid || rec.authUid || rec.ownerUid || rec.id || rec.email || '')
    .trim()
    .toLowerCase();
}

/**
 * Deterministic comparator matching (createdAt ?? existingNumericSuffix ?? Infinity, uid).
 * Uses a strict 3-tier tuple so timestamps (ms) and numeric ID suffixes never collide.
 */
function compareForSequentialIds(
  a: DisplayIdRecordLike | null | undefined,
  b: DisplayIdRecordLike | null | undefined,
  prefix: 'AT' | 'AP'
): number {
  const tsA = getRecordSortTimestamp(a);
  const tsB = getRecordSortTimestamp(b);
  const numA = getExistingNumericSuffix(a, prefix);
  const numB = getExistingNumericSuffix(b, prefix);

  const tierA = tsA !== null ? 0 : Number.isFinite(numA) ? 1 : 2;
  const tierB = tsB !== null ? 0 : Number.isFinite(numB) ? 1 : 2;
  if (tierA !== tierB) return tierA - tierB;

  if (tierA === 0 && tsA !== tsB) return (tsA as number) - (tsB as number);
  if (tierA === 1 && numA !== numB) return numA - numB;

  return getStableRecordKey(a).localeCompare(getStableRecordKey(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export interface ReindexDisplayIdsResult<T extends DisplayIdRecordLike> {
  records: T[];
  changedCount: number;
  changed: boolean;
  fingerprint: string;
  idMap: Record<string, string>;
}

/**
 * Lightweight fingerprint of record immutable identity, displayId, code, and sort key
 * so callers only trigger persistence when an actual gap, duplicate, or out-of-order ID exists.
 */
export function getSequentialIdFingerprint(
  records: DisplayIdRecordLike[] | undefined,
  prefix: 'AT' | 'AP' = 'AT'
): string {
  if (!Array.isArray(records) || records.length === 0) return '';
  return records
    .map((r) => {
      const ts = getRecordSortTimestamp(r);
      const uid = getStableRecordKey(r);
      return `${prefix}:${uid}|${r?.displayId || ''}|${r?.code || ''}|${ts ?? ''}`;
    })
    .join(',');
}

/**
 * Builds a compact fingerprint of record IDs, immutable UIDs, and display IDs
 * so automatic load/hydration compaction runs once per distinct state without loops.
 */
export function buildDisplayIdSignature(records: DisplayIdRecordLike[] | undefined): string {
  if (!Array.isArray(records) || records.length === 0) return '';
  return records
    .map((r) => {
      const ts = getRecordSortTimestamp(r);
      return `${r?.id || ''}|${r?.uid || ''}|${r?.displayId || ''}|${r?.code || ''}|${ts ?? ''}`;
    })
    .join(',');
}

/**
 * Returns true if any active record is missing/non-normalized/mismatched displayId/code,
 * contains duplicate display IDs, has any gap (not contiguous 1..N), or is out of canonical
 * (createdAt ?? existingNumericSuffix ?? Infinity, uid) order.
 */
export function needsSequentialIdEnforcement(
  records: DisplayIdRecordLike[] | undefined,
  prefix: 'AT' | 'AP'
): boolean {
  if (!Array.isArray(records) || records.length === 0) return false;
  const seenNums = new Set<number>();

  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    if (!rec) return true;
    const rawDisp = typeof rec.displayId === 'string' ? rec.displayId.trim() : '';
    const rawCode = typeof rec.code === 'string' ? rec.code.trim() : '';
    const normDisp = normalizeSequentialId(rawDisp, prefix);
    const normCode = normalizeSequentialId(rawCode, prefix);
    const expected = `${prefix}${String(i + 1).padStart(3, '0')}`;

    if (!normDisp || !normCode || rawDisp !== normDisp || rawCode !== normCode || normDisp !== expected || normCode !== expected) {
      return true;
    }

    const num = extractSequentialNumericId(normDisp, prefix);
    if (num === Number.MAX_SAFE_INTEGER || seenNums.has(num)) {
      return true;
    }
    seenNums.add(num);

    if (i > 0 && compareForSequentialIds(records[i - 1], rec, prefix) > 0) {
      return true;
    }
  }

  return false;
}

export function needsDisplayIdCompaction(
  records: DisplayIdRecordLike[] | undefined,
  prefix: 'AT' | 'AP'
): boolean {
  return needsSequentialIdEnforcement(records, prefix);
}

/**
 * SINGLE GATEKEEPER for sequential display IDs across all state, persistence, and render boundaries.
 * - Sorts deterministically by (createdAt ?? existingNumericSuffix ?? Infinity, uid).
 * - Assigns `prefix + String(i + 1).padStart(3, '0')` (AT001, AT002... / AP001, AP002...).
 * - Preserves immutable `id`, `uid`, `authUid`, and `ownerUid` untouched.
 * - Appends any changed prior ID into `previousDisplayIds` (deduped).
 */
export function enforceSequentialIds<T extends DisplayIdRecordLike>(
  records: T[],
  prefix: 'AT' | 'AP'
): ReindexDisplayIdsResult<T> {
  if (!Array.isArray(records) || records.length === 0) {
    return { records: [], changedCount: 0, changed: false, fingerprint: '', idMap: {} };
  }

  const validRecords = records.filter((r): r is T => Boolean(r && typeof r === 'object'));
  if (validRecords.length === 0) {
    return { records: [], changedCount: 0, changed: records.length > 0, fingerprint: '', idMap: {} };
  }

  const sorted = [...validRecords].sort((a, b) => compareForSequentialIds(a, b, prefix));

  let changedCount = 0;
  let anyChanged = sorted.length !== records.length;
  const idMap: Record<string, string> = {};

  const compacted = sorted.map((rec, index) => {
    const newDisplayId = `${prefix}${String(index + 1).padStart(3, '0')}`;
    const prevEffective =
      normalizeSequentialId(rec.displayId, prefix) ||
      normalizeSequentialId(rec.code, prefix) ||
      normalizeSequentialId(rec.id, prefix) ||
      String(rec.displayId || rec.code || '').trim();

    if (rec.id) idMap[rec.id] = newDisplayId;
    if (rec.uid) idMap[rec.uid] = newDisplayId;
    if (rec.email) idMap[String(rec.email).trim().toLowerCase()] = newDisplayId;
    if (prevEffective) idMap[prevEffective] = newDisplayId;

    const priorHistory = Array.isArray(rec.previousDisplayIds)
      ? Array.from(
          new Set(rec.previousDisplayIds.map((x) => String(x || '').trim()).filter(Boolean))
        )
      : [];

    const displayChanged = Boolean(prevEffective && prevEffective !== newDisplayId);
    const nextHistory = displayChanged
      ? Array.from(new Set([...priorHistory, prevEffective]))
          .filter((x) => x !== newDisplayId)
          .slice(-10)
      : priorHistory.filter((x) => x !== newDisplayId);

    const historyChanged =
      nextHistory.length !== (Array.isArray(rec.previousDisplayIds) ? rec.previousDisplayIds.length : 0) ||
      nextHistory.some((h, hi) => (rec.previousDisplayIds || [])[hi] !== h);

    const orderChanged = records[index] !== rec;
    if (orderChanged) anyChanged = true;

    const needsStamp =
      rec.displayId !== newDisplayId ||
      rec.code !== newDisplayId ||
      displayChanged ||
      historyChanged;

    if (!needsStamp) {
      return rec;
    }

    anyChanged = true;
    if (displayChanged) {
      changedCount += 1;
    }

    const updated: T = {
      ...rec,
      displayId: newDisplayId,
      code: newDisplayId,
    };
    if (nextHistory.length > 0) {
      updated.previousDisplayIds = nextHistory;
    } else if ('previousDisplayIds' in updated && Array.isArray(updated.previousDisplayIds) && updated.previousDisplayIds.length === 0) {
      delete (updated as any).previousDisplayIds;
    }
    return updated;
  });

  const fingerprint = getSequentialIdFingerprint(compacted, prefix);
  return {
    records: compacted,
    changedCount,
    changed: anyChanged,
    fingerprint,
    idMap,
  };
}

/**
 * Backward-compatible alias that delegates straight to the single gatekeeper `enforceSequentialIds`.
 */
export function reindexDisplayIds<T extends DisplayIdRecordLike>(
  records: T[],
  prefix: 'AT' | 'AP'
): ReindexDisplayIdsResult<T> {
  return enforceSequentialIds(records, prefix);
}

/**
 * Mirrors compacted tutor `displayId` / `code` / `previousDisplayIds` onto matching
 * `tutorRegistrations` entries without altering `id`, `uid`, `authUid`, or `ownerUid`.
 * Any unmatched registration entries also pass through `enforceSequentialIds`.
 */
export function syncTutorRegDisplayIds<TReg extends DisplayIdRecordLike>(
  compactedTutors: DisplayIdRecordLike[],
  tutorRegs: TReg[]
): TReg[] {
  if (!Array.isArray(tutorRegs) || tutorRegs.length === 0) return [];
  const byUid = new Map<string, DisplayIdRecordLike>();
  const byId = new Map<string, DisplayIdRecordLike>();
  const byEmail = new Map<string, DisplayIdRecordLike>();

  for (const t of compactedTutors) {
    if (t.uid) byUid.set(String(t.uid).trim(), t);
    if (t.id) byId.set(String(t.id).trim(), t);
    if (t.email) byEmail.set(String(t.email).trim().toLowerCase(), t);
  }

  let anyUnmatched = false;
  const mapped = tutorRegs.map((reg) => {
    const matched =
      (reg.uid && byUid.get(String(reg.uid).trim())) ||
      (reg.id && byId.get(String(reg.id).trim())) ||
      (reg.email && byEmail.get(String(reg.email).trim().toLowerCase())) ||
      null;
    if (!matched || !matched.displayId) {
      anyUnmatched = true;
      return reg;
    }
    const sameDisplay =
      reg.displayId === matched.displayId &&
      reg.code === matched.displayId &&
      JSON.stringify(reg.previousDisplayIds || []) ===
        JSON.stringify(matched.previousDisplayIds || []);
    if (sameDisplay) return reg;
    return {
      ...reg,
      displayId: matched.displayId,
      code: matched.displayId,
      ...(matched.previousDisplayIds && matched.previousDisplayIds.length > 0
        ? { previousDisplayIds: matched.previousDisplayIds }
        : {}),
    };
  });

  if (anyUnmatched && compactedTutors.length === 0) {
    return enforceSequentialIds(mapped, 'AT').records;
  }

  return mapped.sort((a, b) => compareForSequentialIds(a, b, 'AT'));
}

export function getNextCompactDisplayId(
  existingRecords: DisplayIdRecordLike[] | undefined,
  prefix: 'AT' | 'AP'
): string {
  const list = Array.isArray(existingRecords) ? existingRecords : [];
  const usedNums = new Set<number>();
  for (const rec of list) {
    if (!rec || isSoftDeletedRecord(rec) || isMockOrBlockedRecord(rec)) continue;
    const disp =
      normalizeSequentialId(rec.displayId, prefix) ||
      normalizeSequentialId(rec.code, prefix) ||
      normalizeSequentialId(rec.id, prefix);
    if (!disp) continue;
    const num = extractSequentialNumericId(disp, prefix);
    if (num !== Number.MAX_SAFE_INTEGER) usedNums.add(num);
  }
  const nextNum = findLowestAvailableSeqNum(usedNums);
  return `${prefix}${String(nextNum).padStart(3, '0')}`;
}
