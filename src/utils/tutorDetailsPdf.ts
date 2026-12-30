import type { TutorProfile, TutorRegistration21 } from '../types';
import { getDisplayTutorId } from './idGenerator';
import {
  collectAllTutorFiles,
  resolveTutorAssessmentDisplay,
  triggerSafeBlobDownload,
} from './tutorCvAndFiles';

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

const wrapLines = (text: string, maxChars = 68): string[] => {
  const out: string[] = [];
  const paragraphs = String(text ?? '').split(/\r?\n/);
  for (const para of paragraphs) {
    const clean = pdfSafe(para);
    if (!clean) {
      out.push('');
      continue;
    }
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
  }
  return out.length > 0 ? out : ['Not specified'];
};

const cleanStr = (...values: unknown[]): string => {
  for (const v of values) {
    if (v === null || v === undefined || typeof v === 'boolean') continue;
    const s = String(v).replace(/\s+/g, ' ').trim();
    const low = s.toLowerCase();
    if (s && low !== 'null' && low !== 'undefined' && low !== 'n/a' && low !== 'na') {
      return s;
    }
  }
  return '';
};

const joinList = (val: unknown): string => {
  if (Array.isArray(val)) {
    return val
      .map((x) => String(x ?? '').trim())
      .filter(Boolean)
      .join(', ');
  }
  return cleanStr(val);
};

/**
 * Resolves primary & secondary phone numbers cleanly for any tutor record.
 */
export function resolveTutorPhones(
  tutor: Partial<TutorProfile> & Record<string, any>,
  regRecord?: (Partial<TutorRegistration21> & Record<string, any>) | null
): { primary: string; secondary: string } {
  const primary = cleanStr(
    tutor?.phone,
    regRecord?.phoneNumber,
    (tutor as any)?.phoneNumber
  );
  const secondary = cleanStr(
    tutor?.mobileNumber,
    tutor?.secondaryPhone,
    regRecord?.mobileNumber,
    (regRecord as any)?.secondaryPhone,
    (tutor as any)?.altPhone
  );
  return { primary, secondary };
}

export function buildTutorPdfFileName(
  tutor: Partial<TutorProfile>,
  regRecord?: Partial<TutorRegistration21> | null,
  index?: number
): string {
  const shortId = getDisplayTutorId(
    {
      id: tutor?.id || regRecord?.id || 'TUTOR',
      displayId: tutor?.displayId || regRecord?.displayId,
      code: tutor?.code || regRecord?.code,
    },
    index
  ).replace(/[^A-Za-z0-9_-]/g, '');
  const rawName = cleanStr(tutor?.name, regRecord?.fullName, 'Tutor');
  const namePart = rawName
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `Ador-Tutor-Registration-${shortId || 'TUT'}-${namePart || 'Detail'}.pdf`;
}

type PdfRow = { label: string; value: string; highlight?: boolean };
type PdfSection = { title: string; rows: PdfRow[] };

/**
 * Pure-JS, zero-dependency, synchronous valid %PDF-1.4 builder for Tutor Registration Details.
 * Branded strictly in Royal Blue (#004AAD) and crisp White (#FFFFFF).
 * Mirrors the Parent Registration Detail PDF architecture with guaranteed %PDF-1.4 magic bytes.
 */
export function buildTutorRegistrationPdfBytes(
  tutor: TutorProfile,
  regRecord?: TutorRegistration21 | null,
  index?: number
): Uint8Array {
  const r = (regRecord || {}) as Partial<TutorRegistration21> & Record<string, any>;
  const t = (tutor || {}) as Partial<TutorProfile> & Record<string, any>;
  const shortId = getDisplayTutorId(
    {
      id: t.id || r.id || 'TUTOR',
      displayId: t.displayId || r.displayId,
      code: t.code || r.code,
    },
    index
  );
  const prevIds: string[] = Array.from(
    new Set([
      ...(Array.isArray(t.previousDisplayIds) ? t.previousDisplayIds : []),
      ...(Array.isArray(r.previousDisplayIds) ? r.previousDisplayIds : []),
    ])
  ).filter((x) => Boolean(x) && x !== shortId);
  const fullName = cleanStr(t.name, r.fullName) || 'Registered Tutor';
  const { primary, secondary } = resolveTutorPhones(t, r);
  const assessment = resolveTutorAssessmentDisplay(tutor, regRecord);
  const linkedFiles = collectAllTutorFiles(tutor, regRecord);

  const assessmentSummary = assessment.taken
    ? `${assessment.score} / ${assessment.maxScore} (${assessment.pct}% - ${
        assessment.passed ? 'Passed' : 'Needs Review'
      })${assessment.trackKey ? ` | Track: ${assessment.trackKey}` : ''}`
    : 'Not taken yet';

  const locationParts = [
    cleanStr(r.city),
    cleanStr(r.specificArea),
    cleanStr(r.landmark) ? `Near ${cleanStr(r.landmark)}` : '',
  ].filter(Boolean);
  const fullLocation = locationParts.join(', ') || 'Not specified';

  const educationStr =
    cleanStr(r.qualificationTier, t.education) || 'Not specified';
  const subjectsStr =
    joinList(t.specialties) ||
    joinList(t.subjects) ||
    joinList(r.tutorTeachingPreferences) ||
    'Not specified';
  const teachingGradesStr = joinList(r.tutorTeachingPreferences) || 'Not specified';
  const availabilityStr =
    [joinList(r.jobSitePreference), joinList(r.preferredLocations)]
      .filter(Boolean)
      .join(' | Locations: ') || 'Not specified';

  const coverBio =
    cleanStr(r.coverLetterText, t.coverLetterText, t.bio) ||
    'No CV bio statement provided during Step 4 registration.';

  const regDate = cleanStr(r.submittedAt, r.registrationDate) || 'Not specified';
  const statusLabel = cleanStr(t.profileStatus, t.accreditationStatus, r.status, 'Pending');

  const sections: PdfSection[] = [
    {
      title: '1. TUTOR PROFILE & CONTACT INFORMATION',
      rows: [
        { label: 'Tutor ID', value: shortId },
        ...(prevIds.length > 0 ? [{ label: 'Previous ID(s)', value: prevIds.join(', ') }] : []),
        { label: 'Full Name', value: fullName },
        { label: 'Primary Phone', value: primary || 'Not provided', highlight: true },
        { label: 'Secondary Phone', value: secondary || 'Not provided', highlight: true },
        { label: 'Email Address', value: cleanStr(t.email, r.email) || 'Not specified' },
        { label: 'Telegram Handle', value: cleanStr(r.telegramUsername) || 'Not specified' },
        { label: 'Address / Location', value: fullLocation },
        { label: 'Gender / Religion', value: [cleanStr(r.gender), cleanStr(r.customReligion, r.religion)].filter(Boolean).join(' | ') || 'Not specified' },
        { label: 'Account Status', value: statusLabel },
        { label: 'Registration Date', value: regDate },
      ],
    },
    {
      title: '2. QUALIFICATIONS, SUBJECTS & AVAILABILITY',
      rows: [
        { label: 'Qualification / Education', value: educationStr },
        { label: 'Field of Study', value: cleanStr(r.fieldOfStudy) || 'Not specified' },
        { label: 'Academic Standing', value: cleanStr(r.studentAcademicYear) || 'Not specified' },
        { label: 'Subjects / Specialties', value: subjectsStr },
        { label: 'Grades / Teaching Scope', value: teachingGradesStr },
        { label: 'Job Site & Locations', value: availabilityStr },
        {
          label: 'National Curriculum Exp',
          value:
            r.expNationalCurriculum === 'Yes'
              ? `Yes (${cleanStr(r.yearsOfExperience) || 'Experienced'})`
              : cleanStr(r.expNationalCurriculum) || 'Not specified',
        },
        {
          label: 'International Curriculum',
          value:
            r.expInternationalCurriculum === 'Yes'
              ? `Yes (${joinList(r.internationalCurriculums) || cleanStr(r.customInternationalCurriculum) || 'Specified'})`
              : cleanStr(r.expInternationalCurriculum) || 'Not specified',
        },
        { label: 'Leadership Experience', value: cleanStr(r.leadershipExperience) || 'Not specified' },
        {
          label: 'Language Proficiency',
          value: cleanStr(r.languageProficiencyNote, t.languageProficiencyNote) || 'Not specified',
        },
      ],
    },
    {
      title: '3. 15-QUESTION ASSESSMENT & STEP 4 CV / BIO',
      rows: [
        { label: '15-Question Assessment', value: assessmentSummary, highlight: true },
        { label: 'Assessment Completed', value: assessment.completedAt || 'Not specified' },
        { label: 'Step 4 CV / Bio Statement', value: coverBio },
      ],
    },
    {
      title: `4. LINKED UPLOADED DOCUMENTS (${linkedFiles.length})`,
      rows:
        linkedFiles.length > 0
          ? linkedFiles.map((f) => ({
              label: f.label,
              value: `${f.fileName}${f.status ? ` [${f.status}]` : ''}`,
            }))
          : [{ label: 'Documents', value: 'No uploaded documents linked yet.' }],
    },
  ];

  // A4 layout constants
  const pageW = 595;
  const pageH = 842;
  const marginX = 34;
  const contentW = pageW - marginX * 2;
  const labelW = 162;
  const valueMaxChars = 58;

  const pages: string[][] = [];
  let currentOps: string[] = [];
  let y = pageH;

  const pushHeader = (isContinuation: boolean) => {
    currentOps.push('0 0.29 0.678 rg');
    currentOps.push(`${marginX} ${pageH - 82} ${contentW} 56 re f`);
    currentOps.push('1 1 1 rg');
    currentOps.push(
      `BT /F2 13 Tf ${marginX + 16} ${pageH - 49} Td (ADOR TUTORIAL CENTER | TUTOR REGISTRATION RECORD) Tj ET`
    );
    const sub = isContinuation
      ? `Continued | Tutor ID: ${pdfSafe(shortId)} | ${pdfSafe(fullName)}`
      : `Tutor ID: ${pdfSafe(shortId)} | Score: ${pdfSafe(
          assessment.taken ? `${assessment.score}/${assessment.maxScore}` : 'N/A'
        )} | Primary: ${pdfSafe(primary || 'Not provided')}`;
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

  // Spotlight card with Initials Badge + Primary/Secondary Phone + 15-Q Score
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'T';

  currentOps.push('0 0.29 0.678 RG');
  currentOps.push('1.5 w');
  currentOps.push(`${marginX} ${y - 44} ${contentW} 44 re S`);
  // Initials avatar square
  currentOps.push('0 0.29 0.678 rg');
  currentOps.push(`${marginX + 8} ${y - 38} 32 32 re f`);
  currentOps.push('1 1 1 rg');
  currentOps.push(`BT /F2 12 Tf ${marginX + 15} ${y - 26} Td (${pdfSafe(initials)}) Tj ET`);
  // Spotlight text
  currentOps.push('0 0.29 0.678 rg');
  currentOps.push(`BT /F2 10.5 Tf ${marginX + 48} ${y - 18} Td (${pdfSafe(fullName).slice(0, 44)}) Tj ET`);
  currentOps.push(
    `BT /F1 8.2 Tf ${marginX + 48} ${y - 32} Td (Primary: ${pdfSafe(primary || 'Not provided')}  |  Secondary: ${pdfSafe(
      secondary || 'Not provided'
    )}) Tj ET`
  );
  // Right-side score pill
  currentOps.push('0 0.29 0.678 rg');
  currentOps.push(`${marginX + contentW - 118} ${y - 36} 110 28 re f`);
  currentOps.push('1 1 1 rg');
  currentOps.push(
    `BT /F2 8 Tf ${marginX + contentW - 108} ${y - 19} Td (15-Q ASSESSMENT) Tj ET`
  );
  currentOps.push(
    `BT /F2 10.5 Tf ${marginX + contentW - 108} ${y - 31} Td (${pdfSafe(
      assessment.taken ? `${assessment.score} / ${assessment.maxScore} (${assessment.pct}%)` : 'N/A'
    )}) Tj ET`
  );
  y -= 56;

  for (const sec of sections) {
    ensureSpace(46);
    currentOps.push('0 0.29 0.678 rg');
    currentOps.push(`${marginX} ${y - 18} ${contentW} 18 re f`);
    currentOps.push('1 1 1 rg');
    currentOps.push(`BT /F2 9.5 Tf ${marginX + 10} ${y - 13} Td (${pdfSafe(sec.title)}) Tj ET`);
    y -= 24;

    for (const row of sec.rows) {
      const wrapped = wrapLines(row.value || 'Not specified', valueMaxChars);
      // Paginate very long CV bio statements cleanly across pages
      let lineIdx = 0;
      let isFirstChunk = true;
      while (lineIdx < wrapped.length) {
        const availableH = y - 54;
        const maxLinesFit = Math.max(1, Math.floor((availableH - 6) / 11.5));
        if (maxLinesFit < 2 && wrapped.length - lineIdx > 1) {
          finalizePage();
          pushHeader(true);
          continue;
        }
        const chunk = wrapped.slice(lineIdx, lineIdx + maxLinesFit);
        const rowH = Math.max(16, chunk.length * 11.5 + 5);

        if (row.highlight) {
          currentOps.push('0 0.29 0.678 RG');
          currentOps.push('1 w');
          currentOps.push(`${marginX} ${y - rowH + 2} ${contentW} ${rowH} re S`);
        }

        if (isFirstChunk) {
          currentOps.push('0 0.29 0.678 rg');
          currentOps.push(`BT /F2 8.4 Tf ${marginX + 8} ${y - 10} Td (${pdfSafe(row.label)}) Tj ET`);
        } else {
          currentOps.push('0 0.29 0.678 rg');
          currentOps.push(`BT /F1 7.8 Tf ${marginX + 8} ${y - 10} Td (${pdfSafe(row.label)} (cont.)) Tj ET`);
        }

        const valFont = row.highlight ? '/F2' : '/F1';
        currentOps.push('0 0.29 0.678 rg');
        chunk.forEach((ln, idx) => {
          currentOps.push(
            `BT ${valFont} 8.6 Tf ${marginX + labelW} ${y - 10 - idx * 11.5} Td (${ln}) Tj ET`
          );
        });

        if (!row.highlight && lineIdx + chunk.length >= wrapped.length) {
          currentOps.push('0 0.29 0.678 RG');
          currentOps.push('0.25 w');
          currentOps.push(`${marginX} ${y - rowH + 2} m ${marginX + contentW} ${y - rowH + 2} l S`);
        }

        y -= rowH + 2;
        lineIdx += chunk.length;
        isFirstChunk = false;
        if (lineIdx < wrapped.length) {
          finalizePage();
          pushHeader(true);
        }
      }
    }

    y -= 8;
  }

  finalizePage();

  // Assemble PDF objects
  const objects: string[] = [];
  const pageObjNums: number[] = [];
  objects.push(''); // 1 Catalog
  objects.push(''); // 2 Pages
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
      `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`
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

export function createTutorRegistrationPdfBlob(
  tutor: TutorProfile,
  regRecord?: TutorRegistration21 | null,
  index?: number
): Blob {
  const bytes = buildTutorRegistrationPdfBytes(tutor, regRecord, index);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/pdf' });
}

// Track live Blob URLs keyed by id/uid + displayId so re-indexing/edits/deletes immediately invalidate stale snapshots
const tutorPdfBlobCache = new Map<string, string>();

export function revokeTutorPdfBlobUrl(tutorId?: string): void {
  if (!tutorId) return;
  const target = String(tutorId).trim();
  if (!target) return;
  for (const [cacheKey, prevUrl] of Array.from(tutorPdfBlobCache.entries())) {
    const parts = cacheKey.split('::');
    if (cacheKey === target || parts.includes(target)) {
      try {
        URL.revokeObjectURL(prevUrl);
      } catch {
        // ignore
      }
      tutorPdfBlobCache.delete(cacheKey);
    }
  }
}

export function revokeAllTutorPdfBlobUrls(): void {
  for (const [, url] of tutorPdfBlobCache) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }
  tutorPdfBlobCache.clear();
}

export function createFreshTutorPdfBlobUrl(
  tutor: TutorProfile,
  regRecord?: TutorRegistration21 | null,
  index?: number
): { url: string; fileName: string } {
  const stableId = String(tutor?.uid || tutor?.id || regRecord?.id || '').trim() || `idx_${index ?? 0}`;
  const displayPart = getDisplayTutorId(
    {
      id: tutor?.id || regRecord?.id || 'TUTOR',
      displayId: tutor?.displayId || regRecord?.displayId,
      code: tutor?.code || regRecord?.code,
    },
    index
  );
  const key = displayPart ? `${stableId}::${displayPart}` : stableId;
  revokeTutorPdfBlobUrl(stableId);
  if (displayPart) revokeTutorPdfBlobUrl(displayPart);
  const prevList = [
    ...(Array.isArray(tutor?.previousDisplayIds) ? tutor.previousDisplayIds : []),
    ...(Array.isArray(regRecord?.previousDisplayIds) ? regRecord.previousDisplayIds : []),
  ];
  prevList.forEach((oldId) => revokeTutorPdfBlobUrl(String(oldId || '')));
  const blob = createTutorRegistrationPdfBlob(tutor, regRecord, index);
  const url = URL.createObjectURL(blob);
  tutorPdfBlobCache.set(key, url);
  return { url, fileName: buildTutorPdfFileName(tutor, regRecord, index) };
}

export function downloadTutorRegistrationPdf(
  tutor: TutorProfile,
  regRecord?: TutorRegistration21 | null,
  index?: number
): { ok: boolean; fileName: string } {
  const fileName = buildTutorPdfFileName(tutor, regRecord, index);
  try {
    const blob = createTutorRegistrationPdfBlob(tutor, regRecord, index);
    if (!blob || blob.size === 0) return { ok: false, fileName };
    const ok = triggerSafeBlobDownload(blob, fileName);
    return { ok, fileName };
  } catch {
    return { ok: false, fileName };
  }
}
