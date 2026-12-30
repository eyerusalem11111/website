import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { DailyAttendanceRecord } from '../types';
import {
  extractAttendanceAttachmentMeta,
  extractDeclineReason,
  extractReviewerInfo,
  extractStrengthAndGrowth,
  resolveAttendanceStatus,
} from './dailyAttendanceNormalize';

const ROYAL_BLUE = rgb(0, 74 / 255, 173 / 255); // #004AAD
const PURE_WHITE = rgb(1, 1, 1); // #FFFFFF

interface CacheEntry {
  cacheKey: string;
  url: string;
  bytes: Uint8Array;
}

const dailyReportPdfBlobCache = new Map<string, CacheEntry>();

function hashString(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function sanitizePdfText(value: unknown): string {
  const str = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!str) return '-';
  // Standard PDF fonts (Helvetica) support WinAnsi / printable ASCII safely.
  const ascii = str.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
  return ascii || '(Non-Latin text)';
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text);
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function decodeDataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mime: string } | null {
  try {
    const match = /^data:([^;,]+)?(?:;base64)?,(.*)$/i.exec(dataUrl.trim());
    if (!match) return null;
    const mime = (match[1] || 'image/jpeg').toLowerCase();
    const b64 = match[2];
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i);
    }
    return { bytes: out, mime };
  } catch {
    return null;
  }
}

async function fetchImageBytes(url: string): Promise<{ bytes: Uint8Array; mime: string } | null> {
  if (!url || url.startsWith('vault://')) return null;
  if (url.startsWith('data:')) {
    return decodeDataUrlToBytes(url);
  }
  try {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) return null;
    const mime = (res.headers.get('content-type') || '').toLowerCase();
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return null;
    return { bytes: new Uint8Array(buf), mime };
  } catch {
    return null;
  }
}

async function convertBytesToPngBytes(bytes: Uint8Array, mime: string): Promise<Uint8Array | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  try {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: mime || 'image/webp' });
    const objUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load failed'));
        el.src = objUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width || 600;
      canvas.height = img.naturalHeight || img.height || 400;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const pngDataUrl = canvas.toDataURL('image/png');
      const decoded = decodeDataUrlToBytes(pngDataUrl);
      return decoded ? decoded.bytes : null;
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    return null;
  }
}

export function buildDailyReportPdfFileName(log: DailyAttendanceRecord): string {
  const safeId = String(log.id || 'report').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeDate = String(log.date || 'date').replace(/[^a-zA-Z0-9_-]/g, '');
  return `Ador-Daily-Report-${safeId}-${safeDate}.pdf`;
}

export function revokeDailyReportPdfBlobUrl(logId: string): void {
  const entry = dailyReportPdfBlobCache.get(logId);
  if (entry) {
    try {
      URL.revokeObjectURL(entry.url);
    } catch {
      // ignore
    }
    dailyReportPdfBlobCache.delete(logId);
  }
}

export function revokeAllDailyReportPdfBlobUrls(): void {
  for (const [, entry] of dailyReportPdfBlobCache.entries()) {
    try {
      URL.revokeObjectURL(entry.url);
    } catch {
      // ignore
    }
  }
  dailyReportPdfBlobCache.clear();
}

export async function buildDailyReportPdfBytes(
  log: DailyAttendanceRecord,
  resolvedScreenshotUrl?: string
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  // Header Banner (#004AAD + #FFFFFF)
  const bannerHeight = 64;
  page.drawRectangle({
    x: margin,
    y: y - bannerHeight,
    width: contentWidth,
    height: bannerHeight,
    color: ROYAL_BLUE,
  });
  page.drawText('ADOR TUTORIAL & EDUCATIONAL SUPPORT', {
    x: margin + 16,
    y: y - 24,
    size: 13,
    font: fontBold,
    color: PURE_WHITE,
  });
  page.drawText(`Daily Attendance & Session Report  |  ID: ${sanitizePdfText(log.id)}`, {
    x: margin + 16,
    y: y - 44,
    size: 9.5,
    font: fontRegular,
    color: PURE_WHITE,
  });
  y -= bannerHeight + 18;

  const drawFieldRow = (label: string, value: string) => {
    if (y < 90) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    const wrapped = wrapText(value, 64);
    const boxH = Math.max(22, wrapped.length * 13 + 8);
    page.drawRectangle({
      x: margin,
      y: y - boxH,
      width: contentWidth,
      height: boxH,
      color: PURE_WHITE,
      borderColor: ROYAL_BLUE,
      borderWidth: 0.75,
    });
    page.drawText(sanitizePdfText(label), {
      x: margin + 10,
      y: y - 14,
      size: 9,
      font: fontBold,
      color: ROYAL_BLUE,
    });
    wrapped.forEach((line, idx) => {
      page.drawText(line, {
        x: margin + 150,
        y: y - 14 - idx * 12,
        size: 9,
        font: fontRegular,
        color: ROYAL_BLUE,
      });
    });
    y -= boxH + 6;
  };

  const sg = extractStrengthAndGrowth(log);
  const status = resolveAttendanceStatus(log);
  const reason = extractDeclineReason(log);
  const reviewer = extractReviewerInfo(log);
  const attachMeta = extractAttendanceAttachmentMeta(log);
  const effectiveShotUrl = resolvedScreenshotUrl || attachMeta.url;

  drawFieldRow('Student Name:', log.studentName || '-');
  drawFieldRow('Tutor Name:', log.tutorName || '-');
  drawFieldRow('Tutor ID / Email:', [log.tutorId || log.tutorUid, log.tutorEmail].filter(Boolean).join(' | ') || '-');
  drawFieldRow('Parent Email:', log.parentEmail || '-');
  drawFieldRow('Session Date & Hours:', `${log.date || '-'}  (${log.hours || '0'}h)`);
  drawFieldRow('Subject:', log.subject || '-');
  drawFieldRow('Topics Covered:', log.topicsCovered || '-');
  drawFieldRow('Strengths:', sg.strengths || 'Not provided');
  drawFieldRow('Areas for Growth:', sg.growth || 'Not provided');
  if (sg.combined) {
    drawFieldRow('Session Notes:', sg.combined);
  }
  drawFieldRow(
    'Verification Status:',
    status === 'verified' ? 'VERIFIED' : status === 'declined' ? 'DECLINED' : 'PENDING REVIEW'
  );
  if (status === 'declined' && reason) {
    drawFieldRow('Decline Reason:', reason);
  }
  if (reviewer.reviewedBy || reviewer.reviewedAt) {
    drawFieldRow(
      'Reviewed By / At:',
      [reviewer.reviewedBy, reviewer.reviewedAt].filter(Boolean).join('  |  ')
    );
  }
  drawFieldRow('Screenshot File:', attachMeta.name || (effectiveShotUrl ? 'Attached screenshot' : 'No screenshot'));

  // Screenshot Section
  y -= 10;
  if (y < 240) {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    y = pageHeight - margin;
  }

  page.drawRectangle({
    x: margin,
    y: y - 22,
    width: contentWidth,
    height: 22,
    color: ROYAL_BLUE,
  });
  page.drawText('DAILY REPORT SCREENSHOT', {
    x: margin + 10,
    y: y - 15,
    size: 9.5,
    font: fontBold,
    color: PURE_WHITE,
  });
  y -= 30;

  let embeddedImageDrawn = false;
  if (effectiveShotUrl) {
    const fetched = await fetchImageBytes(effectiveShotUrl);
    if (fetched && fetched.bytes.byteLength > 0) {
      try {
        let embeddedImg = null;
        const isPng =
          fetched.mime.includes('png') ||
          (fetched.bytes[0] === 0x89 && fetched.bytes[1] === 0x50);
        const isJpg =
          fetched.mime.includes('jpeg') ||
          fetched.mime.includes('jpg') ||
          (fetched.bytes[0] === 0xff && fetched.bytes[1] === 0xd8);

        if (isPng) {
          embeddedImg = await pdfDoc.embedPng(fetched.bytes);
        } else if (isJpg) {
          embeddedImg = await pdfDoc.embedJpg(fetched.bytes);
        } else {
          const converted = await convertBytesToPngBytes(fetched.bytes, fetched.mime);
          if (converted) {
            embeddedImg = await pdfDoc.embedPng(converted);
          }
        }

        if (embeddedImg) {
          const maxImgW = contentWidth - 16;
          const maxImgH = Math.max(140, y - margin - 32);
          const scale = Math.min(maxImgW / embeddedImg.width, maxImgH / embeddedImg.height, 1);
          const drawW = embeddedImg.width * scale;
          const drawH = embeddedImg.height * scale;

          page.drawRectangle({
            x: margin,
            y: y - drawH - 16,
            width: contentWidth,
            height: drawH + 16,
            color: PURE_WHITE,
            borderColor: ROYAL_BLUE,
            borderWidth: 1,
          });
          page.drawImage(embeddedImg, {
            x: margin + (contentWidth - drawW) / 2,
            y: y - drawH - 8,
            width: drawW,
            height: drawH,
          });
          y -= drawH + 26;
          embeddedImageDrawn = true;
        }
      } catch {
        embeddedImageDrawn = false;
      }
    }
  }

  if (!embeddedImageDrawn) {
    page.drawRectangle({
      x: margin,
      y: y - 42,
      width: contentWidth,
      height: 42,
      color: PURE_WHITE,
      borderColor: ROYAL_BLUE,
      borderWidth: 1,
    });
    page.drawText(
      effectiveShotUrl
        ? 'Screenshot attached (image could not be embedded inline; open in portal to view).'
        : 'No screenshot attached for this daily report.',
      {
        x: margin + 12,
        y: y - 24,
        size: 9,
        font: fontRegular,
        color: ROYAL_BLUE,
      }
    );
  }

  // Footer
  page.drawText('adortutorial.com  |  Official Ador Tutorial Daily Report Document', {
    x: margin,
    y: 22,
    size: 8,
    font: fontRegular,
    color: ROYAL_BLUE,
  });

  return pdfDoc.save();
}

export async function createFreshDailyReportPdfBlobUrl(
  log: DailyAttendanceRecord,
  resolvedScreenshotUrl?: string
): Promise<{ url: string; bytes: Uint8Array; fileName: string }> {
  const attachMeta = extractAttendanceAttachmentMeta(log);
  const effectiveUrl = resolvedScreenshotUrl || attachMeta.url || '';
  const cacheKey = [
    log.id,
    String(log.updatedAt || ''),
    String(log.status || ''),
    String(log.declineReason || ''),
    hashString(effectiveUrl),
  ].join('::');

  const existing = dailyReportPdfBlobCache.get(log.id);
  if (existing && existing.cacheKey === cacheKey) {
    return {
      url: existing.url,
      bytes: existing.bytes,
      fileName: buildDailyReportPdfFileName(log),
    };
  }

  if (existing) {
    revokeDailyReportPdfBlobUrl(log.id);
  }

  const bytes = await buildDailyReportPdfBytes(log, effectiveUrl);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  dailyReportPdfBlobCache.set(log.id, { cacheKey, url, bytes });

  return {
    url,
    bytes,
    fileName: buildDailyReportPdfFileName(log),
  };
}

export async function downloadDailyReportPdf(
  log: DailyAttendanceRecord,
  resolvedScreenshotUrl?: string
): Promise<{ ok: boolean; fileName: string }> {
  try {
    const { url, fileName } = await createFreshDailyReportPdfBlobUrl(log, resolvedScreenshotUrl);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { ok: true, fileName };
  } catch {
    return { ok: false, fileName: buildDailyReportPdfFileName(log) };
  }
}
