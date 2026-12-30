import type { ParentRegistration19, SupportedLanguage } from '../types';
import { MULTILINGUAL_SERVICES } from '../data/multilingualServices';
import { normalizeParentExportRecord } from './parentExportNormalizer';
import { triggerSafeBlobDownload } from './tutorCvAndFiles';

export const PREFERRED_CONTACT_TIME_PRESETS: readonly string[] = [
  'Morning 2:00-6:00Local Time',
  'Noon 6:00-8:00Local Time',
  'Afternoon 8:00-11:00Local Time',
  'Evening 11:30-1:00Local Time',
  'Night 1:00-2:30Local Time',
  'Only Working hours',
];

const pdfSafe = (input: unknown): string =>
  String(input ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();

const wrapLines = (text: string, maxChars = 76): string[] => {
  const out: string[] = [];
  const clean = pdfSafe(text);
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  return out;
};

/**
 * Resolves the parent's preferred contact / communication time across all known
 * registration aliases without empty-array short-circuiting.
 */
export function resolvePreferredContactTime(raw: Partial<ParentRegistration19> & Record<string, any>): string {
  const candidates = [
    raw?.availableCommunicationTime,
    (raw as any)?.preferredContactTime,
    (raw as any)?.bestTimeToReach,
    (raw as any)?.bestTimeToCall,
    (raw as any)?.communicationTime,
    (raw as any)?.preferredCommTime,
    (raw as any)?.contactTime,
  ];
  const collected: string[] = [];
  for (const c of candidates) {
    if (Array.isArray(c)) {
      for (const item of c) {
        const s = String(item ?? '').replace(/\s+/g, ' ').trim();
        if (s && !collected.includes(s)) collected.push(s);
      }
      if (collected.length > 0) break;
    } else if (typeof c === 'string') {
      const parts = c
        .split(/\s*[,;|]\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const p of parts) {
        if (!collected.includes(p)) collected.push(p);
      }
      if (collected.length > 0) break;
    }
  }
  return collected.length > 0 ? collected.join(', ') : 'Not specified';
}

/**
 * Translates any stored service/category token (including legacy canonicalAmharic keys)
 * into clean localized labels using MULTILINGUAL_SERVICES.
 */
export function resolveLocalizedServiceList(
  raw: Partial<ParentRegistration19> & Record<string, any>,
  lang: SupportedLanguage = 'en'
): string[] {
  const sources: unknown[] = [raw?.selectedServices, raw?.tutorProgramSubscription];
  const tokens: string[] = [];
  for (const src of sources) {
    if (Array.isArray(src)) {
      for (const item of src) {
        const s = String(item ?? '').replace(/\s+/g, ' ').trim();
        if (s && !tokens.includes(s)) tokens.push(s);
      }
    } else if (typeof src === 'string' && src.trim()) {
      for (const part of src.split(/\s*,\s*/)) {
        const s = part.trim();
        if (s && !tokens.includes(s)) tokens.push(s);
      }
    }
  }
  const resolved: string[] = [];
  for (const tok of tokens) {
    let mapped = tok;
    for (const cat of MULTILINGUAL_SERVICES) {
      const hit = cat.subItems.find(
        (sub) =>
          sub.canonicalAmharic === tok ||
          sub.label.en.toLowerCase() === tok.toLowerCase() ||
          Object.values(sub.label).some((v) => v.toLowerCase() === tok.toLowerCase())
      );
      if (hit) {
        mapped = hit.label[lang] || hit.label.en;
        break;
      }
    }
    if (mapped && !resolved.includes(mapped)) resolved.push(mapped);
  }
  return resolved;
}

/**
 * Resolves Curriculum Track, Selected International Curriculum, Selected Services,
 * and Grade/Year Levels for both PDF generation and ParentDetailModal.
 */
export function resolveParentCurriculumSummary(
  raw: Partial<ParentRegistration19> & Record<string, any>,
  lang: SupportedLanguage = 'en'
): {
  curriculumTrack: string;
  selectedServicesText: string;
  intlCurriculumName: string;
  unlistedService: string;
} {
  const intlName = String(
    raw?.intlCurriculumName ||
      raw?.internationalCurriculum ||
      raw?.checkpointIntlName ||
      ''
  ).trim();
  const explicitTrack = String(raw?.curriculumTrack || '').trim();
  const hasIntlSignal =
    Boolean(intlName) ||
    /international|check-?point|cambridge|british|ib|american/i.test(explicitTrack) ||
    /international|check-?point|cambridge|british|ib|american/i.test(
      Array.isArray(raw?.studentGradeLevel) ? raw.studentGradeLevel.join(' ') : String(raw?.studentGradeLevel || '')
    );
  const curriculumTrack = explicitTrack
    ? explicitTrack
    : hasIntlSignal
    ? 'International Curriculum / Check-point'
    : 'National Curriculum';

  const services = resolveLocalizedServiceList(raw, lang);
  const selectedServicesText = services.length > 0 ? services.join(', ') : 'Not specified';
  const unlistedService = String(raw?.customUnlistedServiceText || '').trim() || 'Not specified';
  return {
    curriculumTrack,
    selectedServicesText,
    intlCurriculumName: intlName || 'Not specified',
    unlistedService,
  };
}

export function buildParentPdfFileName(record: Partial<ParentRegistration19>, index?: number): string {
  const norm = normalizeParentExportRecord(record, index);
  const idPart = (norm.id || 'PARENT').replace(/[^A-Za-z0-9_-]/g, '');
  const namePart = (norm.parentFullName === 'Not specified' ? 'Record' : norm.parentFullName)
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `Ador-Parent-Registration-${idPart}-${namePart || 'Detail'}.pdf`;
}

type PdfRow = { label: string; value: string; highlight?: boolean };
type PdfSection = { title: string; rows: PdfRow[] };

/**
 * Pure-JS, zero-dependency, synchronous valid %PDF-1.4 builder for Parent Registration Details.
 * Branded strictly in Royal Blue (#004AAD) and crisp White (#FFFFFF).
 * Always returns non-empty Uint8Array starting with %PDF-1.4.
 */
export function buildParentRegistrationPdfBytes(
  record: Partial<ParentRegistration19> & Record<string, any>,
  index?: number
): Uint8Array {
  const norm = normalizeParentExportRecord(record, index);
  const preferredContactTime = resolvePreferredContactTime(record);
  const monthlyFee =
    record?.monthlyFee !== undefined && record?.monthlyFee !== null && String(record.monthlyFee).trim() !== ''
      ? `${record.monthlyFee} ETB`
      : record?.amountDue !== undefined && record?.amountDue !== null && String(record.amountDue).trim() !== ''
      ? `${record.amountDue} ETB`
      : 'Not specified';
  const nextDueDate = record?.nextDueDate ? String(record.nextDueDate).trim() : 'Not specified';

  const currSummary = resolveParentCurriculumSummary(record, 'en');
  const gradesSummary = [
    norm.gradeLevel !== 'Not specified' ? norm.gradeLevel : '',
    record?.nationalCurriculumGrade ? `National: ${record.nationalCurriculumGrade}` : '',
    record?.intlCurriculumGradeText || record?.internationalGrades
      ? `Intl Grade: ${record.intlCurriculumGradeText || record.internationalGrades}`
      : '',
    record?.nationalExamGrade ? `National Exam: ${record.nationalExamGrade}` : '',
    record?.checkpointGradeText || record?.internationalExamGrade
      ? `Checkpoint: ${record.checkpointGradeText || record.internationalExamGrade}`
      : '',
  ]
    .filter(Boolean)
    .join(' | ') || 'Not specified';

  const sections: PdfSection[] = [
    {
      title: '1. PARENT & CONTACT INFORMATION',
      rows: [
        { label: 'Parent ID', value: norm.id },
        ...(Array.isArray(record?.previousDisplayIds) && record.previousDisplayIds.length > 0
          ? [{ label: 'Previous ID(s)', value: record.previousDisplayIds.join(', ') }]
          : []),
        { label: 'Parent Full Name', value: norm.parentFullName },
        { label: 'Primary Phone', value: norm.phoneNumber1 },
        { label: 'Secondary Phone', value: norm.phoneNumber2 },
        { label: 'Email Address', value: norm.email },
        { label: 'Telegram Handle', value: norm.telegramUsername },
        { label: 'Address / Region', value: norm.fullLocation },
        { label: 'Delivery Mode', value: norm.deliveryMode },
      ],
    },
    {
      title: '2. STUDENT, SERVICES & CURRICULUM CHOICES',
      rows: [
        { label: 'Student Full Name', value: norm.studentFullName },
        { label: 'Curriculum Track', value: currSummary.curriculumTrack, highlight: true },
        { label: 'International Curriculum', value: currSummary.intlCurriculumName },
        { label: 'Selected Services', value: currSummary.selectedServicesText, highlight: true },
        { label: 'Other Unlisted Service', value: currSummary.unlistedService },
        { label: 'Grade / Year Levels', value: gradesSummary },
        { label: 'Current School', value: norm.currentSchool },
        { label: 'Requested Subjects', value: norm.requestedSubjects },
        { label: 'Special Needs Support', value: norm.specialNeeds },
        { label: 'Custom Language / Note', value: norm.customLanguageOrService },
      ],
    },
    {
      title: '3. SCHEDULE & PREFERRED CONTACT TIME',
      rows: [
        { label: 'Preferred Contact Time', value: preferredContactTime, highlight: true },
        { label: 'Preferred Contact Method', value: norm.preferredContactMethodsDisplay },
        { label: 'Tutoring Days / Week', value: norm.preferredDays },
        { label: 'Preferred Daily Time Block', value: norm.preferredTimeSlots },
        { label: 'Hours per Day / Tier', value: norm.sessionHours },
        { label: 'Plan Commitment', value: norm.yearlyCommitment },
        { label: 'Preferred Start Date', value: norm.startDate },
      ],
    },
    {
      title: '4. PAYMENT, STATUS & ADDITIONAL NOTES',
      rows: [
        { label: 'Verification Status', value: norm.statusLabel },
        { label: 'Registration Date', value: norm.registrationTimestamp },
        { label: 'Payment Method', value: norm.paymentMethod },
        { label: 'Transaction Reference', value: norm.transactionReference },
        { label: 'Monthly Fee / Amount Due', value: monthlyFee },
        { label: 'Next Due Date', value: nextDueDate },
        { label: 'Additional Notes', value: norm.additionalNotes },
      ],
    },
  ];

  // Layout constants (A4: 595 x 842 pt)
  const pageW = 595;
  const pageH = 842;
  const marginX = 34;
  const contentW = pageW - marginX * 2;
  const labelW = 165;
  const valueMaxChars = 58;

  const pages: string[][] = [];
  let currentOps: string[] = [];
  let y = pageH;

  const pushHeader = (isContinuation: boolean) => {
    // Solid Royal Blue header banner (#004AAD = 0 0.29 0.678)
    currentOps.push('0 0.29 0.678 rg');
    currentOps.push(`${marginX} ${pageH - 82} ${contentW} 56 re f`);
    currentOps.push('1 1 1 rg');
    currentOps.push(
      `BT /F2 13 Tf ${marginX + 16} ${pageH - 49} Td (ADOR TUTORIAL CENTER | PARENT REGISTRATION RECORD) Tj ET`
    );
    const sub = isContinuation
      ? `Continued | Parent ID: ${pdfSafe(norm.id)} | ${pdfSafe(norm.parentFullName)}`
      : `Parent ID: ${pdfSafe(norm.id)} | Status: ${pdfSafe(norm.statusLabel)} | Preferred Contact Time: ${pdfSafe(preferredContactTime)}`;
    currentOps.push(
      `BT /F1 8.5 Tf ${marginX + 16} ${pageH - 68} Td (${pdfSafe(sub).slice(0, 96)}) Tj ET`
    );
    y = pageH - 98;
  };

  const finalizePage = () => {
    currentOps.push('0 0.29 0.678 rg');
    currentOps.push(`${marginX} 34 ${contentW} 1.2 re f`);
    currentOps.push(
      `BT /F1 7.5 Tf ${marginX} 22 Td (Official Ador Tutorial Center Record | Generated: ${pdfSafe(
        new Date().toISOString().replace('T', ' ').slice(0, 16)
      )} | Page ${pages.length + 1}) Tj ET`
    );
    pages.push(currentOps);
    currentOps = [];
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < 48) {
      finalizePage();
      pushHeader(true);
    }
  };

  pushHeader(false);

  // Highlighted Preferred Contact Time summary strip on page 1
  currentOps.push('0 0.29 0.678 RG');
  currentOps.push('1.5 w');
  currentOps.push(`${marginX} ${y - 32} ${contentW} 32 re S`);
  currentOps.push('0 0.29 0.678 rg');
  currentOps.push(`${marginX} ${y - 32} 6 32 re f`);
  currentOps.push(`BT /F2 8.5 Tf ${marginX + 14} ${y - 13} Td (PREFERRED CONTACT TIME / BEST TIME TO REACH:) Tj ET`);
  currentOps.push(
    `BT /F2 10 Tf ${marginX + 14} ${y - 26} Td (${pdfSafe(preferredContactTime).slice(0, 82)}) Tj ET`
  );
  y -= 44;

  for (const sec of sections) {
    ensureSpace(46);
    // Section bar in #004AAD with white bold text
    currentOps.push('0 0.29 0.678 rg');
    currentOps.push(`${marginX} ${y - 18} ${contentW} 18 re f`);
    currentOps.push('1 1 1 rg');
    currentOps.push(`BT /F2 9.5 Tf ${marginX + 10} ${y - 13} Td (${pdfSafe(sec.title)}) Tj ET`);
    y -= 24;

    for (const row of sec.rows) {
      const wrapped = wrapLines(row.value || 'Not specified', valueMaxChars);
      const rowH = Math.max(16, wrapped.length * 11.5 + 5);
      ensureSpace(rowH + 4);

      if (row.highlight) {
        currentOps.push('0 0.29 0.678 RG');
        currentOps.push('1 w');
        currentOps.push(`${marginX} ${y - rowH + 2} ${contentW} ${rowH} re S`);
      }

      // Label (#004AAD bold)
      currentOps.push('0 0.29 0.678 rg');
      currentOps.push(`BT /F2 8.5 Tf ${marginX + 8} ${y - 10} Td (${pdfSafe(row.label)}) Tj ET`);

      // Value
      const valFont = row.highlight ? '/F2' : '/F1';
      currentOps.push('0 0.29 0.678 rg');
      wrapped.forEach((line, idx) => {
        currentOps.push(
          `BT ${valFont} 8.8 Tf ${marginX + labelW} ${y - 10 - idx * 11.5} Td (${line}) Tj ET`
        );
      });

      // Subtle divider line in #004AAD
      if (!row.highlight) {
        currentOps.push('0 0.29 0.678 RG');
        currentOps.push('0.25 w');
        currentOps.push(`${marginX} ${y - rowH + 2} m ${marginX + contentW} ${y - rowH + 2} l S`);
      }

      y -= rowH + 2;
    }

    y -= 8;
  }

  finalizePage();

  // Assemble PDF objects (multi-page capable)
  const objects: string[] = [];
  const pageObjNums: number[] = [];
  const fontRegularNum = 3;
  const fontBoldNum = 4;

  // Placeholder for catalog (1) and pages (2)
  objects.push(''); // 1
  objects.push(''); // 2
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

  for (const ops of pages) {
    const stream = ops.join('\n');
    const contentNum = objects.length + 1;
    objects.push(
      `${contentNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
    const pageNum = objects.length + 1;
    pageObjNums.push(pageNum);
    objects.push(
      `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 ${fontRegularNum} 0 R /F2 ${fontBoldNum} 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`
    );
  }

  objects[0] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function createParentRegistrationPdfBlob(
  record: Partial<ParentRegistration19> & Record<string, any>,
  index?: number
): Blob {
  const bytes = buildParentRegistrationPdfBytes(record, index);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/pdf' });
}

// Track live Blob URLs keyed by id/uid + displayId so re-indexing/edits/deletes always revoke stale snapshots
const parentPdfBlobCache = new Map<string, string>();

export function revokeParentPdfBlobUrl(parentId?: string): void {
  if (!parentId) return;
  const target = String(parentId).trim();
  if (!target) return;
  for (const [cacheKey, prevUrl] of Array.from(parentPdfBlobCache.entries())) {
    const parts = cacheKey.split('::');
    if (cacheKey === target || parts.includes(target)) {
      try {
        URL.revokeObjectURL(prevUrl);
      } catch {
        // ignore
      }
      parentPdfBlobCache.delete(cacheKey);
    }
  }
}

export function revokeAllParentPdfBlobUrls(): void {
  for (const [, url] of parentPdfBlobCache) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }
  parentPdfBlobCache.clear();
}

export function createFreshParentPdfBlobUrl(
  record: Partial<ParentRegistration19> & Record<string, any>,
  index?: number
): { url: string; fileName: string } {
  const norm = normalizeParentExportRecord(record, index);
  const stableId = String(record?.uid || record?.id || '').trim() || `idx_${index ?? 0}`;
  const displayPart = String(record?.displayId || norm.id || '').trim();
  const key = displayPart ? `${stableId}::${displayPart}` : stableId;
  revokeParentPdfBlobUrl(stableId);
  if (displayPart) revokeParentPdfBlobUrl(displayPart);
  if (Array.isArray(record?.previousDisplayIds)) {
    record.previousDisplayIds.forEach((oldId: any) => revokeParentPdfBlobUrl(String(oldId || '')));
  }
  const blob = createParentRegistrationPdfBlob(record, index);
  const url = URL.createObjectURL(blob);
  parentPdfBlobCache.set(key, url);
  return { url, fileName: buildParentPdfFileName(record, index) };
}

export function downloadParentRegistrationPdf(
  record: Partial<ParentRegistration19> & Record<string, any>,
  index?: number
): { ok: boolean; fileName: string } {
  const fileName = buildParentPdfFileName(record, index);
  try {
    const blob = createParentRegistrationPdfBlob(record, index);
    if (!blob || blob.size === 0) return { ok: false, fileName };
    const ok = triggerSafeBlobDownload(blob, fileName);
    return { ok, fileName };
  } catch {
    return { ok: false, fileName };
  }
}
