import type { TutorProfile, TutorRegistration21 } from '../types';
import {
  extractTutorDocumentSlotFromSources,
  pickBestDocumentUrl,
} from './documentVaultDb';
import { loadQualificationDocsFromStorage } from './qualificationUtils';
import { getStoredAssessmentResult } from './tutorAssessment';

export interface TutorAssessmentDisplay {
  taken: boolean;
  score: number;
  maxScore: number;
  pct: number;
  passed: boolean;
  completedAt?: string;
  trackKey?: string;
}

export interface CollectedTutorFile {
  id: string;
  field: string;
  label: string;
  fileName: string;
  url: string;
  mimeType?: string;
  size?: number;
  uploadedAt?: string;
  status?: string;
  source: 'registration' | 'certificate' | 'qualification_desk';
  qualDocId?: string;
  attachmentDeferred?: boolean;
}

const PDF_SAFE_TEXT = (input: string): string =>
  String(input || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();

const wrapLines = (text: string, maxChars = 78): string[] => {
  const out: string[] = [];
  const paragraphs = String(text || '').split(/\r?\n/);
  for (const para of paragraphs) {
    const clean = para.trim();
    if (!clean) {
      out.push('');
      continue;
    }
    const words = clean.split(/\s+/);
    let cur = '';
    for (const w of words) {
      if (!cur) {
        cur = w;
      } else if ((cur + ' ' + w).length <= maxChars) {
        cur += ' ' + w;
      } else {
        out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
};

/**
 * Pure-JS zero-dependency valid %PDF-1.4 byte builder for Step 4 Tutor CV & Bio summaries.
 * Never depends on network fetches or Vite dynamic chunks.
 */
export function buildTutorCvSummaryPdfBytes(params: {
  tutorId: string;
  tutorName: string;
  phone?: string;
  email?: string;
  education?: string;
  assessmentText: string;
  coverText: string;
}): Uint8Array {
  const lines: Array<{ text: string; size: number; bold?: boolean; color?: string }> = [];
  lines.push({ text: 'ADOR TUTORIAL CENTER - TUTOR CURRICULUM VITAE SUMMARY', size: 13, bold: true, color: '0 0.29 0.678 rg' });
  lines.push({ text: 'Generated from Saved Step 4 Registration Record', size: 9, color: '0 0.29 0.678 rg' });
  lines.push({ text: '------------------------------------------------------------------------------', size: 9, color: '0 0.29 0.678 rg' });
  lines.push({ text: `Tutor ID: ${PDF_SAFE_TEXT(params.tutorId || 'N/A')}`, size: 10, bold: true });
  lines.push({ text: `Full Name: ${PDF_SAFE_TEXT(params.tutorName || 'N/A')}`, size: 10, bold: true });
  lines.push({ text: `Phone: ${PDF_SAFE_TEXT(params.phone || 'N/A')}`, size: 10 });
  lines.push({ text: `Email: ${PDF_SAFE_TEXT(params.email || 'N/A')}`, size: 10 });
  lines.push({ text: `Qualification: ${PDF_SAFE_TEXT(params.education || 'N/A')}`, size: 10 });
  lines.push({ text: `15-Question Assessment Score: ${PDF_SAFE_TEXT(params.assessmentText)}`, size: 10, bold: true, color: '0 0.29 0.678 rg' });
  lines.push({ text: ' ', size: 8 });
  lines.push({ text: 'COVER LETTER & BIO STATEMENT (STEP 4):', size: 11, bold: true, color: '0 0.29 0.678 rg' });
  lines.push({ text: ' ', size: 6 });

  const bioLines = wrapLines(params.coverText || 'No CV bio statement provided during Step 4 registration.', 82);
  for (const l of bioLines.slice(0, 42)) {
    lines.push({ text: PDF_SAFE_TEXT(l), size: 9.5 });
  }

  let y = 760;
  const ops: string[] = [];
  // Royal blue header bar (#004AAD = 0, 0.290, 0.678)
  ops.push('0 0.29 0.678 rg');
  ops.push('36 782 540 28 re f');
  ops.push('1 1 1 rg');
  ops.push('BT /F2 12 Tf 48 792 Td (ADOR TUTORIAL CENTER | STEP 4 TUTOR CV & BIO RECORD) Tj ET');

  for (const item of lines) {
    if (y < 52) break;
    ops.push(item.color || '0.08 0.14 0.28 rg');
    const font = item.bold ? '/F2' : '/F1';
    ops.push(`BT ${font} ${item.size} Tf 40 ${y} Td (${PDF_SAFE_TEXT(item.text)}) Tj ET`);
    y -= item.size + 5.5;
  }

  ops.push('0 0.29 0.678 rg');
  ops.push('36 36 540 1.5 re f');
  ops.push(`BT /F1 8 Tf 40 24 Td (Official Ador Tutorial Center Record | ${PDF_SAFE_TEXT(new Date().toISOString().slice(0, 10))}) Tj ET`);

  const stream = ops.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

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

export function triggerSafeBlobDownload(blob: Blob, fileName: string): boolean {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch {
        // ignore
      }
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }, 1800);
    return true;
  } catch {
    return false;
  }
}

export function resolveTutorAssessmentDisplay(
  tutor: TutorProfile,
  regRecord?: TutorRegistration21 | null
): TutorAssessmentDisplay {
  const merged = { ...(regRecord || {}), ...(tutor || {}) } as any;
  const fromUtil = getStoredAssessmentResult(tutor.id, tutor.email, merged);

  const rawScore =
    fromUtil?.score ??
    merged.assessmentScore ??
    merged.assessment?.score ??
    (regRecord as any)?.assessmentScore ??
    (tutor as any)?.assessmentScore;

  const numScore = rawScore !== undefined && rawScore !== null && rawScore !== '' ? Number(rawScore) : NaN;
  if (Number.isNaN(numScore)) {
    return { taken: false, score: 0, maxScore: 15, pct: 0, passed: false };
  }

  const maxRaw = Number(fromUtil?.maxScore ?? merged.assessmentTotal ?? 15);
  const maxScore = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : 15;
  const score = Math.max(0, Math.min(numScore, maxScore));
  const pct = Math.round((score / maxScore) * 100);
  return {
    taken: true,
    score,
    maxScore,
    pct,
    passed: pct >= 60,
    completedAt: fromUtil?.completedAt || merged.assessmentCompletedAt || undefined,
    trackKey: fromUtil?.trackKey || merged.trackKey || undefined,
  };
}

const TUTOR_DOC_SLOTS: Array<{ field: string; label: string; defaultName: string }> = [
  { field: 'cvResumeUrl', label: 'Curriculum Vitae (CV / Resume)', defaultName: 'Curriculum_Vitae_Resume.pdf' },
  { field: 'highestTierDocUrl', label: 'Highest Academic Qualification', defaultName: 'Academic_Qualification.pdf' },
  { field: 'transcriptUrl', label: 'Official Transcript', defaultName: 'Official_Transcript.pdf' },
  { field: 'tempoUrl', label: 'Temporary Degree (Tempo)', defaultName: 'Temporary_Degree.pdf' },
  { field: 'entranceExamUrl', label: 'Entrance Exam Result', defaultName: 'Entrance_Exam_Result.pdf' },
  { field: 'languageProficiencyCertUrl', label: 'Language Proficiency Certificate', defaultName: 'Language_Certificate.pdf' },
  { field: 'nationalIdUrl', label: 'National ID (Front)', defaultName: 'National_ID_Front.pdf' },
  { field: 'nationalIdBackUrl', label: 'National ID (Back)', defaultName: 'National_ID_Back.pdf' },
  { field: 'universityStudentIdUrl', label: 'University Student ID (Front)', defaultName: 'University_ID_Front.pdf' },
  { field: 'universityStudentIdBackUrl', label: 'University Student ID (Back)', defaultName: 'University_ID_Back.pdf' },
  { field: 'membershipReceiptUrl', label: '500 ETB Membership Receipt', defaultName: 'Membership_Receipt.pdf' },
];

/**
 * Collects every file uploaded by this specific tutor strictly scoped by tutorId/email.
 * Zero cross-account leakage.
 */
export function collectAllTutorFiles(
  tutor: TutorProfile,
  regRecord?: TutorRegistration21 | null
): CollectedTutorFile[] {
  const sources = [regRecord, tutor].filter(Boolean);
  const files: CollectedTutorFile[] = [];
  const seenUrls = new Set<string>();
  const cleanId = (tutor.id || '').trim().toLowerCase();
  const cleanEmail = (tutor.email || regRecord?.email || '').trim().toLowerCase();

  for (const slot of TUTOR_DOC_SLOTS) {
    const extracted = extractTutorDocumentSlotFromSources({
      sources,
      field: slot.field,
    });
    const bestUrl = pickBestDocumentUrl(...extracted.urls);
    const meta = (regRecord?.documentMeta?.[slot.field] || tutor.documentMeta?.[slot.field]) as
      | { name?: string; type?: string; size?: number; uploadedAt?: string }
      | undefined;
    if (bestUrl) {
      seenUrls.add(bestUrl);
      files.push({
        id: `${tutor.id}-${slot.field}`,
        field: slot.field,
        label: slot.label,
        fileName: extracted.names[0] || meta?.name || slot.defaultName,
        url: bestUrl,
        mimeType: extracted.type || meta?.type || 'application/pdf',
        size: extracted.size ?? meta?.size,
        uploadedAt: extracted.uploadedAt || meta?.uploadedAt,
        source: 'registration',
      });
    }
  }

  // Additional certificates (strictly belonging to this tutor object)
  const extraCerts = [
    ...(Array.isArray(regRecord?.additionalCertificates) ? regRecord.additionalCertificates : []),
    ...(Array.isArray(tutor.additionalCertificates) ? tutor.additionalCertificates : []),
  ];
  for (const cert of extraCerts) {
    if (!cert || !cert.url || seenUrls.has(cert.url)) continue;
    seenUrls.add(cert.url);
    files.push({
      id: cert.id || `${tutor.id}-cert-${files.length}`,
      field: 'additionalCertificates',
      label: cert.title || 'Additional Certificate',
      fileName: cert.fileName || `${cert.title || 'Certificate'}.pdf`,
      url: cert.url,
      mimeType: cert.mimeType || 'application/pdf',
      size: cert.size,
      uploadedAt: cert.uploadedAt,
      source: 'certificate',
    });
  }

  // Qualification desk documents strictly scoped by tutorId or tutorEmail
  const qualDocs = loadQualificationDocsFromStorage();
  for (const qd of qualDocs) {
    const qId = (qd.tutorId || '').trim().toLowerCase();
    const qEmail = (qd.tutorEmail || '').trim().toLowerCase();
    const matchesOwner = (cleanId && qId === cleanId) || (cleanEmail && qEmail === cleanEmail);
    if (!matchesOwner) continue;
    if (qd.fileUrl && seenUrls.has(qd.fileUrl)) continue;
    if (qd.fileUrl) seenUrls.add(qd.fileUrl);
    files.push({
      id: `qual-${qd.id}`,
      field: 'qualificationDoc',
      label: qd.documentTitle || 'Academic Qualification Document',
      fileName: qd.fileName || 'Qualification_Document.pdf',
      url: qd.fileUrl || '',
      mimeType: qd.mimeType || 'application/pdf',
      size: qd.size,
      uploadedAt: qd.uploadedAt,
      status: qd.status,
      source: 'qualification_desk',
      qualDocId: qd.id,
      attachmentDeferred: qd.attachmentDeferred,
    });
  }

  return files;
}
