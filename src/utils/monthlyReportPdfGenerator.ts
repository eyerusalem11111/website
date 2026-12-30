import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { MonthlyReport } from '../types';

export interface MonthlyReportFormValues {
  subjects?: string;
  attendance?: string;
  overallRating: string;
  academicProgress?: string;
  studentStrengths: string;
  areasForGrowth: string;
  tutorRemarks?: string;
  totalHours: number | string;
}

export interface MonthlyReportMetadata {
  reportId?: string;
  studentName: string;
  parentName?: string;
  parentEmail?: string;
  tutorName: string;
  tutorEmail?: string;
  grade?: string;
  month: string;
  status?: MonthlyReport['status'] | string;
  submittedDate?: string;
  dispatchedAt?: number;
  adminNotes?: string;
}

export interface MonthlyReportPdfInput {
  reportId?: string;
  studentName: string;
  parentName?: string;
  parentEmail?: string;
  tutorName: string;
  tutorEmail?: string;
  grade?: string;
  subject?: string;
  subjectsCovered?: string;
  month: string;
  totalHours: number | string;
  attendanceSummary?: string;
  overallScore: string;
  progressNotes?: string;
  strengths: string;
  improvements: string;
  tutorRemarks?: string;
  status?: MonthlyReport['status'] | string;
  submittedDate?: string;
  dispatchedAt?: number;
  adminNotes?: string;
}

export interface GeneratedMonthlyReportPdf {
  dataUrl: string;
  blob: Blob;
  bytes: Uint8Array;
  fileName: string;
  sizeMb: string;
}

const sanitizeSlug = (val: string, fallback: string): string => {
  const clean = String(val || '')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40);
  return clean || fallback;
};

export const buildMonthlyReportFileName = (
  studentName: string,
  month: string,
  dateStr?: string
): string => {
  const stuSlug = sanitizeSlug(studentName, 'Student');
  const monthSlug = sanitizeSlug(month, 'Monthly');
  const safeDate = (dateStr || new Date().toISOString().split('T')[0]).replace(/[^0-9-]/g, '');
  return `Ador_Monthly_Report_${stuSlug}_${monthSlug}_${safeDate}.pdf`;
};

/**
 * Returns true if a URL or filename points to a legacy static/predefined PDF template
 * or an ephemeral blob URL that should NOT be treated as a valid persisted form-backed PDF.
 */
export const isStaticTemplatePdfUrl = (rawUrl?: string, rawFileName?: string): boolean => {
  const url = String(rawUrl || '').trim().toLowerCase();
  const name = String(rawFileName || '').trim().toLowerCase();
  if (!url) return true;
  if (url.startsWith('blob:')) return true;
  if (
    url.includes('monthly report.pdf') ||
    url.includes('monthly%20report.pdf') ||
    url.includes('monthly report3.pdf') ||
    url.includes('monthly%20report3.pdf') ||
    url.includes('monthly-report3.pdf')
  ) {
    return true;
  }
  if (
    !url.startsWith('data:application/pdf') &&
    (name === 'monthly report.pdf' || name === 'monthly report3.pdf' || name === 'monthly-report3.pdf')
  ) {
    return true;
  }
  return false;
};

const hasNonWinAnsi = (text: string): boolean => /[^\x00-\xFF]/.test(text);

const rasterizeUnicodeLineToPng = async (
  text: string,
  fontSizePt: number,
  bold: boolean,
  invertedWhite: boolean
): Promise<{ bytes: Uint8Array; widthPt: number; heightPt: number } | null> => {
  if (typeof document === 'undefined') return null;
  try {
    const scale = 2.4;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const fontFamily =
      '"Noto Sans Ethiopic", "Noto Sans Arabic", "Noto Sans SC", "Segoe UI", Arial, sans-serif';
    ctx.font = `${bold ? '700' : '500'} ${fontSizePt * scale}px ${fontFamily}`;
    const measured = Math.ceil(ctx.measureText(text).width) + 10;
    const heightPx = Math.ceil(fontSizePt * scale * 1.48);
    canvas.width = Math.max(24, measured);
    canvas.height = Math.max(18, heightPx);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${bold ? '700' : '500'} ${fontSizePt * scale}px ${fontFamily}`;
    ctx.fillStyle = invertedWhite ? '#FFFFFF' : '#004AAD';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 2, canvas.height / 2);
    const dataUrl = canvas.toDataURL('image/png');
    const b64 = dataUrl.split(',')[1];
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return {
      bytes,
      widthPt: canvas.width / scale,
      heightPt: canvas.height / scale,
    };
  } catch {
    return null;
  }
};

let cachedLogoPngBytes: Uint8Array | null | undefined = undefined;

const fetchAdorLogoPngBytes = async (): Promise<Uint8Array | null> => {
  if (cachedLogoPngBytes !== undefined) return cachedLogoPngBytes;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    cachedLogoPngBytes = null;
    return null;
  }
  const candidates = [
    './ador-logo-mark.png',
    '/ador-logo-mark.png',
    './ador-logo.png',
    '/ador-logo.png',
  ];
  for (const url of candidates) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 2500) : null;
    try {
      const resp = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!resp.ok) continue;
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('image/png')) continue;
      const ab = await resp.arrayBuffer();
      if (ab.byteLength > 100) {
        cachedLogoPngBytes = new Uint8Array(ab);
        return cachedLogoPngBytes;
      }
    } catch {
      // continue trying next candidate
    } finally {
      if (timer !== null) window.clearTimeout(timer);
    }
  }
  cachedLogoPngBytes = null;
  return null;
};

const uint8ArrayToBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
};

const formatDisplayStatus = (status?: string): string => {
  const s = String(status || '').toLowerCase();
  if (s === 'approved_for_parent' || s === 'dispatched_to_parent') return 'Sent to Parent';
  if (s === 'rejected' || s === 'declined') return 'Revision Requested';
  return 'Pending Admin Review';
};

/**
 * Single shared dynamic PDF builder.
 * Always reads the live formValues & metadata provided at call time and renders every filled field
 * into a strictly #004AAD / #FFFFFF Ador Tutorial Center branded PDF.
 */
export const buildMonthlyReportPdf = async (
  formValues: MonthlyReportFormValues,
  metadata: MonthlyReportMetadata
): Promise<GeneratedMonthlyReportPdf> => {
  const ROYAL_BLUE = rgb(0 / 255, 74 / 255, 173 / 255); // #004AAD
  const WHITE = rgb(1, 1, 1); // #FFFFFF

  const PAGE_W = 595.28; // A4 width (pt)
  const PAGE_H = 841.89; // A4 height (pt)
  const MARGIN = 36;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const FOOTER_RESERVED = 44;

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const generatedDate = metadata.submittedDate || new Date().toISOString().split('T')[0];
  const fileName = buildMonthlyReportFileName(metadata.studentName, metadata.month, generatedDate);
  const displayStatus = formatDisplayStatus(metadata.status);
  const yearLabel = new Date().getFullYear().toString();
  const reportPeriod = metadata.month?.includes(yearLabel)
    ? metadata.month
    : `${metadata.month} (${yearLabel})`;
  const totalHoursNum = Number.parseInt(String(formValues.totalHours || 0), 10) || 0;

  const subjectsText = String(formValues.subjects || '').trim();
  const attendanceText = String(formValues.attendance || '').trim();
  const overallRatingText = String(formValues.overallRating || '').trim();
  const progressText = String(formValues.academicProgress || '').trim();
  const strengthsText = String(formValues.studentStrengths || '').trim();
  const growthText = String(formValues.areasForGrowth || '').trim();
  const remarksText = String(formValues.tutorRemarks || '').trim();
  const adminNotesText = String(metadata.adminNotes || '').trim();

  pdfDoc.setTitle(`Ador Monthly Academic Report - ${metadata.studentName || 'Student'}`);
  pdfDoc.setAuthor('Ador Tutorial Center');
  pdfDoc.setSubject(`Monthly Academic Progress Report - ${reportPeriod}`);
  pdfDoc.setCreator('adortutorial.com');

  let logoImage: any = null;
  const logoBytes = await fetchAdorLogoPngBytes();
  if (logoBytes) {
    try {
      logoImage = await pdfDoc.embedPng(logoBytes);
    } catch {
      logoImage = null;
    }
  }

  const measureSafe = (text: string, font: any, size: number): number => {
    if (!hasNonWinAnsi(text)) return font.widthOfTextAtSize(text, size);
    return text.length * size * 0.6;
  };

  const wrapLines = (text: string, font: any, size: number, maxWidth: number): string[] => {
    const clean = String(text || '').trim();
    if (!clean) return [];
    const paragraphs = clean.split(/\r?\n/);
    const out: string[] = [];
    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) {
        out.push('');
        continue;
      }
      const words = trimmed.split(/\s+/).filter(Boolean);
      let line = '';
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (measureSafe(candidate, font, size) <= maxWidth) {
          line = candidate;
        } else {
          if (line) out.push(line);
          if (measureSafe(word, font, size) > maxWidth) {
            let chunk = '';
            for (const ch of word) {
              if (measureSafe(chunk + ch, font, size) <= maxWidth) {
                chunk += ch;
              } else {
                if (chunk) out.push(chunk);
                chunk = ch;
              }
            }
            line = chunk;
          } else {
            line = word;
          }
        }
      }
      if (line) out.push(line);
    }
    return out;
  };

  const drawTextSafe = async (
    page: any,
    rawText: string,
    x: number,
    y: number,
    size: number,
    bold: boolean,
    invertedWhite = false,
    maxWidth?: number
  ) => {
    const text = String(rawText ?? '');
    if (!text) return;
    if (!hasNonWinAnsi(text)) {
      page.drawText(text, {
        x,
        y,
        size,
        font: bold ? fontBold : fontRegular,
        color: invertedWhite ? WHITE : ROYAL_BLUE,
      });
      return;
    }
    const raster = await rasterizeUnicodeLineToPng(text, size, bold, invertedWhite);
    if (raster) {
      const img = await pdfDoc.embedPng(raster.bytes);
      const scale = maxWidth && raster.widthPt > maxWidth ? maxWidth / raster.widthPt : 1;
      page.drawImage(img, {
        x,
        y: y - 2,
        width: raster.widthPt * scale,
        height: raster.heightPt * scale,
      });
      return;
    }
    const ascii = text.replace(/[^\x20-\x7E]/g, '').trim() || '-';
    page.drawText(ascii, {
      x,
      y,
      size,
      font: bold ? fontBold : fontRegular,
      color: invertedWhite ? WHITE : ROYAL_BLUE,
    });
  };

  const pages: any[] = [];
  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  pages.push(page);

  const drawHeader = async (targetPage: any, continued = false): Promise<number> => {
    const headerH = continued ? 56 : 82;
    const headerTop = PAGE_H - MARGIN;
    const headerBottom = headerTop - headerH;

    targetPage.drawRectangle({
      x: MARGIN,
      y: headerBottom,
      width: CONTENT_W,
      height: headerH,
      color: ROYAL_BLUE,
    });

    const logoBoxSize = continued ? 34 : 50;
    const logoBoxX = MARGIN + 14;
    const logoBoxY = headerBottom + (headerH - logoBoxSize) / 2;
    targetPage.drawRectangle({
      x: logoBoxX,
      y: logoBoxY,
      width: logoBoxSize,
      height: logoBoxSize,
      color: WHITE,
      borderColor: WHITE,
      borderWidth: 1,
    });

    if (logoImage) {
      const pad = 4;
      targetPage.drawImage(logoImage, {
        x: logoBoxX + pad,
        y: logoBoxY + pad,
        width: logoBoxSize - pad * 2,
        height: logoBoxSize - pad * 2,
      });
    } else {
      await drawTextSafe(
        targetPage,
        'ATC',
        logoBoxX + (continued ? 6 : 11),
        logoBoxY + (continued ? 12 : 19),
        continued ? 11 : 14,
        true,
        false
      );
    }

    const textX = logoBoxX + logoBoxSize + 14;
    await drawTextSafe(
      targetPage,
      'ADOR TUTORIAL CENTER',
      textX,
      headerTop - (continued ? 23 : 28),
      continued ? 12 : 16,
      true,
      true
    );
    await drawTextSafe(
      targetPage,
      continued
        ? `Monthly Academic Report (Continued) — ${metadata.studentName}`
        : 'OFFICIAL MONTHLY ACADEMIC REPORT',
      textX,
      headerTop - (continued ? 40 : 48),
      continued ? 9 : 11.5,
      true,
      true
    );
    if (!continued) {
      await drawTextSafe(
        targetPage,
        'Seniority Tutors for All  •  adortutorial.com',
        textX,
        headerTop - 65,
        8.5,
        false,
        true
      );
    }

    if (!continued) {
      const pillW = Math.min(148, Math.max(110, measureSafe(displayStatus, fontBold, 8.2) + 22));
      const pillH = 22;
      const pillX = MARGIN + CONTENT_W - pillW - 14;
      const pillY = headerBottom + (headerH - pillH) / 2;
      targetPage.drawRectangle({
        x: pillX,
        y: pillY,
        width: pillW,
        height: pillH,
        color: WHITE,
      });
      await drawTextSafe(
        targetPage,
        displayStatus,
        pillX + 10,
        pillY + 7.5,
        8.2,
        true,
        false,
        pillW - 20
      );
    }

    return headerBottom - 18;
  };

  let y = await drawHeader(page, false);

  const ensureSpace = async (needed: number) => {
    if (y - needed < MARGIN + FOOTER_RESERVED) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      pages.push(page);
      y = await drawHeader(page, true);
    }
  };

  // --- Metadata 2-Column Grid ---
  const metaRows: Array<[string, string, string, string]> = [
    ['REPORT PERIOD', reportPeriod, 'GENERATED DATE', generatedDate],
    ['STUDENT NAME', metadata.studentName || '-', 'GRADE LEVEL', metadata.grade || '-'],
    [
      'PARENT / FAMILY',
      metadata.parentName || metadata.parentEmail || '-',
      'TUTOR NAME',
      metadata.tutorName || '-',
    ],
  ];
  const cellW = CONTENT_W / 2;
  const rowH = 34;
  await ensureSpace(metaRows.length * rowH + 16);

  for (let i = 0; i < metaRows.length; i++) {
    const [k1, v1, k2, v2] = metaRows[i];
    const rowTop = y;
    const rowBottom = rowTop - rowH;

    page.drawRectangle({
      x: MARGIN,
      y: rowBottom,
      width: cellW,
      height: rowH,
      color: WHITE,
      borderColor: ROYAL_BLUE,
      borderWidth: 1,
    });
    await drawTextSafe(page, k1, MARGIN + 9, rowTop - 11.5, 6.8, true, false);
    await drawTextSafe(page, v1, MARGIN + 9, rowTop - 25, 9.5, true, false, cellW - 18);

    page.drawRectangle({
      x: MARGIN + cellW,
      y: rowBottom,
      width: cellW,
      height: rowH,
      color: WHITE,
      borderColor: ROYAL_BLUE,
      borderWidth: 1,
    });
    await drawTextSafe(page, k2, MARGIN + cellW + 9, rowTop - 11.5, 6.8, true, false);
    await drawTextSafe(page, v2, MARGIN + cellW + 9, rowTop - 25, 9.5, true, false, cellW - 18);

    y = rowBottom;
  }

  y -= 14;

  // --- Summary Highlight Boxes ---
  const summaryCards: Array<{ label: string; value: string }> = [
    { label: 'TOTAL HOURS', value: `${totalHoursNum} hrs` },
    { label: 'SUBJECTS', value: subjectsText || '-' },
    { label: 'OVERALL RATING', value: overallRatingText || '-' },
    {
      label: 'DISPATCH STATUS',
      value:
        displayStatus === 'Sent to Parent' && metadata.dispatchedAt
          ? `${displayStatus} (${new Date(metadata.dispatchedAt).toISOString().split('T')[0]})`
          : displayStatus,
    },
  ];
  const cardGap = 8;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cardH = 44;
  await ensureSpace(cardH + 14);

  for (let i = 0; i < summaryCards.length; i++) {
    const cx = MARGIN + i * (cardW + cardGap);
    const cy = y - cardH;
    page.drawRectangle({
      x: cx,
      y: cy,
      width: cardW,
      height: cardH,
      color: WHITE,
      borderColor: ROYAL_BLUE,
      borderWidth: 1.2,
    });
    page.drawRectangle({
      x: cx,
      y: cy + cardH - 14,
      width: cardW,
      height: 14,
      color: ROYAL_BLUE,
    });
    await drawTextSafe(page, summaryCards[i].label, cx + 6, cy + cardH - 10, 6.4, true, true, cardW - 12);
    await drawTextSafe(page, summaryCards[i].value, cx + 6, cy + 12, 8.2, true, false, cardW - 12);
  }

  y -= cardH + 18;

  // --- Dynamic Section Renderer (only draws sections with actual filled content) ---
  const drawSection = async (title: string, bodyText: string) => {
    const content = String(bodyText || '').trim();
    if (!content) return;

    const lineH = 13.5;
    const textMaxW = CONTENT_W - 24;
    const lines = wrapLines(content, fontRegular, 9.2, textMaxW);
    if (lines.length === 0) return;

    const headerBarH = 20;
    const bodyPadY = 10;
    const minBlockH = headerBarH + bodyPadY * 2 + lineH;
    await ensureSpace(minBlockH + 8);

    let barY = y - headerBarH;
    page.drawRectangle({
      x: MARGIN,
      y: barY,
      width: CONTENT_W,
      height: headerBarH,
      color: ROYAL_BLUE,
      borderColor: ROYAL_BLUE,
      borderWidth: 1,
    });
    await drawTextSafe(page, title.toUpperCase(), MARGIN + 10, barY + 6.5, 8.2, true, true);
    y = barY;

    let idx = 0;
    while (idx < lines.length) {
      const availH = y - (MARGIN + FOOTER_RESERVED) - bodyPadY * 2;
      const maxLinesHere = Math.max(1, Math.floor(availH / lineH));
      const chunk = lines.slice(idx, idx + maxLinesHere);
      const boxH = chunk.length * lineH + bodyPadY * 2;
      const boxBottom = y - boxH;

      page.drawRectangle({
        x: MARGIN,
        y: boxBottom,
        width: CONTENT_W,
        height: boxH,
        color: WHITE,
        borderColor: ROYAL_BLUE,
        borderWidth: 1,
      });

      let textY = y - bodyPadY - 9;
      for (const ln of chunk) {
        if (ln) {
          await drawTextSafe(page, ln, MARGIN + 12, textY, 9.2, false, false, textMaxW);
        }
        textY -= lineH;
      }

      y = boxBottom;
      idx += chunk.length;

      if (idx < lines.length) {
        page = pdfDoc.addPage([PAGE_W, PAGE_H]);
        pages.push(page);
        y = await drawHeader(page, true);
        barY = y - headerBarH;
        page.drawRectangle({
          x: MARGIN,
          y: barY,
          width: CONTENT_W,
          height: headerBarH,
          color: ROYAL_BLUE,
        });
        await drawTextSafe(
          page,
          `${title.toUpperCase()} (CONT.)`,
          MARGIN + 10,
          barY + 6.5,
          8.2,
          true,
          true
        );
        y = barY;
      }
    }

    y -= 12;
  };

  if (subjectsText) {
    await drawSection('Subjects & Topics Covered', subjectsText);
  }
  if (attendanceText) {
    await drawSection('Attendance & Punctuality', attendanceText);
  }
  if (progressText) {
    await drawSection('Academic Progress & Assessment Scores', progressText);
  }
  if (strengthsText) {
    await drawSection('Strengths Identified', strengthsText);
  }
  if (growthText) {
    await drawSection('Areas to Improve & Action Plan', growthText);
  }
  if (remarksText) {
    await drawSection('Tutor Remarks & Next Month Plan', remarksText);
  }
  if (adminNotesText) {
    await drawSection('Admin Review Feedback', adminNotesText);
  }

  // --- Verification Row ---
  const sigBoxH = 44;
  await ensureSpace(sigBoxH + 10);
  const sigTop = y - 6;
  const sigBottom = sigTop - sigBoxH;
  const sigColW = CONTENT_W / 2;

  page.drawRectangle({
    x: MARGIN,
    y: sigBottom,
    width: sigColW,
    height: sigBoxH,
    color: WHITE,
    borderColor: ROYAL_BLUE,
    borderWidth: 1,
  });
  await drawTextSafe(page, 'PREPARED BY (TUTOR)', MARGIN + 10, sigTop - 12, 6.8, true, false);
  await drawTextSafe(
    page,
    metadata.tutorName || '-',
    MARGIN + 10,
    sigTop - 27,
    9.2,
    true,
    false,
    sigColW - 20
  );
  if (metadata.tutorEmail) {
    await drawTextSafe(
      page,
      metadata.tutorEmail,
      MARGIN + 10,
      sigTop - 38,
      7.2,
      false,
      false,
      sigColW - 20
    );
  }

  page.drawRectangle({
    x: MARGIN + sigColW,
    y: sigBottom,
    width: sigColW,
    height: sigBoxH,
    color: WHITE,
    borderColor: ROYAL_BLUE,
    borderWidth: 1,
  });
  await drawTextSafe(page, 'VERIFIED & ISSUED BY', MARGIN + sigColW + 10, sigTop - 12, 6.8, true, false);
  await drawTextSafe(
    page,
    'Ador Tutorial Center — Academic Desk',
    MARGIN + sigColW + 10,
    sigTop - 27,
    9.2,
    true,
    false,
    sigColW - 20
  );
  await drawTextSafe(
    page,
    `Status: ${displayStatus}  •  ${generatedDate}`,
    MARGIN + sigColW + 10,
    sigTop - 38,
    7.2,
    false,
    false,
    sigColW - 20
  );

  // --- Footer on Every Page ---
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    const p = pages[i];
    p.drawLine({
      start: { x: MARGIN, y: 34 },
      end: { x: PAGE_W - MARGIN, y: 34 },
      thickness: 1,
      color: ROYAL_BLUE,
    });
    await drawTextSafe(
      p,
      `Generated: ${generatedDate}  •  Official Report — adortutorial.com`,
      MARGIN,
      21,
      7.5,
      false,
      false
    );
    const pageLabel = `Page ${i + 1} of ${totalPages}`;
    const pageLabelW = measureSafe(pageLabel, fontBold, 7.5);
    await drawTextSafe(p, pageLabel, PAGE_W - MARGIN - pageLabelW, 21, 7.5, true, false);
  }

  const bytes = await pdfDoc.save();
  if (!isValidPdfBytes(bytes)) {
    throw new Error('Generated PDF bytes are empty or invalid.');
  }
  const safeCopy = new Uint8Array(bytes.byteLength);
  safeCopy.set(bytes);
  const blob = new Blob([safeCopy], { type: 'application/pdf' });
  const base64 = uint8ArrayToBase64(bytes);
  const dataUrl = `data:application/pdf;base64,${base64}`;
  const sizeMb = `${(bytes.byteLength / (1024 * 1024)).toFixed(2)} MB`;

  return {
    dataUrl,
    blob,
    bytes,
    fileName,
    sizeMb,
  };
};

export const generateMonthlyReportPdf = async (
  input: MonthlyReportPdfInput
): Promise<GeneratedMonthlyReportPdf> => {
  return buildMonthlyReportPdf(
    {
      subjects: input.subjectsCovered || input.subject || '',
      attendance: input.attendanceSummary || '',
      overallRating: input.overallScore || '',
      academicProgress: input.progressNotes || '',
      studentStrengths: input.strengths || '',
      areasForGrowth: input.improvements || '',
      tutorRemarks: input.tutorRemarks || '',
      totalHours: input.totalHours,
    },
    {
      reportId: input.reportId,
      studentName: input.studentName,
      parentName: input.parentName,
      parentEmail: input.parentEmail,
      tutorName: input.tutorName,
      tutorEmail: input.tutorEmail,
      grade: input.grade,
      month: input.month,
      status: input.status,
      submittedDate: input.submittedDate,
      dispatchedAt: input.dispatchedAt,
      adminNotes: input.adminNotes,
    }
  );
};

export const generateMonthlyReportPdfFromRecord = async (
  report: MonthlyReport
): Promise<GeneratedMonthlyReportPdf> => {
  return buildMonthlyReportPdf(
    {
      subjects: report.subjectsCovered || report.subject || '',
      attendance: report.attendanceSummary || '',
      overallRating: report.overallScore || '',
      academicProgress: report.progressNotes || '',
      studentStrengths: report.strengths || '',
      areasForGrowth: report.improvements || '',
      tutorRemarks: report.tutorRemarks || '',
      totalHours: report.totalHours,
    },
    {
      reportId: report.id,
      studentName: report.studentName,
      parentName: report.parentName || report.targetParentName,
      parentEmail: report.parentEmail || report.targetParentEmail,
      tutorName: report.tutorName,
      tutorEmail: report.tutorEmail,
      grade: report.grade,
      month: report.month,
      status: report.status,
      submittedDate: report.submittedDate,
      dispatchedAt: report.dispatchedAt,
      adminNotes: report.adminNotes,
    }
  );
};

export const isValidPdfBytes = (bytes?: Uint8Array | null): bytes is Uint8Array => {
  if (!bytes || bytes.byteLength < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
};

const normalizePdfFileName = (fileName?: string): string => {
  const base = String(fileName || 'Ador-Monthly-Report.pdf')
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_')
    .trim();
  const clean = base || 'Ador-Monthly-Report.pdf';
  return clean.toLowerCase().endsWith('.pdf') ? clean : `${clean}.pdf`;
};

const decodePdfDataUrlToBytes = (dataUrl: string): Uint8Array | null => {
  try {
    const clean = String(dataUrl || '').trim();
    if (!clean.toLowerCase().startsWith('data:application/pdf')) return null;
    const commaIdx = clean.indexOf(',');
    if (commaIdx === -1) return null;
    const base64Part = clean.slice(commaIdx + 1).replace(/\s+/g, '');
    if (!base64Part) return null;
    const bin = atob(base64Part);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return isValidPdfBytes(bytes) ? bytes : null;
  } catch {
    return null;
  }
};

const tryFetchValidPdfBytes = async (
  url: string,
  timeoutMs = 5000
): Promise<Uint8Array | null> => {
  if (typeof fetch === 'undefined') return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!res.ok) return null;
    const ab = await res.arrayBuffer();
    const bytes = new Uint8Array(ab);
    return isValidPdfBytes(bytes) ? bytes : null;
  } catch {
    return null;
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
};

const fallbackPrintPdfBlob = (blobUrl: string): void => {
  if (typeof document === 'undefined') return;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.className = 'hidden';
  iframe.src = blobUrl;
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      // swallow if sandbox forbids programmatic print
    } finally {
      window.setTimeout(() => {
        try {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        } catch {
          // ignore
        }
      }, 10000);
    }
  };
  document.body.appendChild(iframe);
};

export const triggerPdfBlobDownload = (
  blobOrBytes: Blob | Uint8Array,
  fileName: string
): void => {
  const safeName = normalizePdfFileName(fileName);
  let pdfBlob: Blob;
  if (blobOrBytes instanceof Uint8Array) {
    if (!isValidPdfBytes(blobOrBytes)) {
      throw new Error('Cannot download invalid or empty PDF bytes.');
    }
    const copy = new Uint8Array(blobOrBytes.byteLength);
    copy.set(blobOrBytes);
    pdfBlob = new Blob([copy], { type: 'application/pdf' });
  } else {
    if (!blobOrBytes || blobOrBytes.size < 5) {
      throw new Error('Cannot download empty PDF file.');
    }
    pdfBlob =
      blobOrBytes.type === 'application/pdf'
        ? blobOrBytes
        : new Blob([blobOrBytes], { type: 'application/pdf' });
  }

  const blobUrl = URL.createObjectURL(pdfBlob);
  let usedPrintFallback = false;
  try {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = safeName;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    usedPrintFallback = true;
    fallbackPrintPdfBlob(blobUrl);
  } finally {
    window.setTimeout(
      () => {
        try {
          URL.revokeObjectURL(blobUrl);
        } catch {
          // ignore
        }
      },
      usedPrintFallback ? 12000 : 2500
    );
  }
};

export const triggerPdfDownload = (url: string, fileName: string): void => {
  const safeName = normalizePdfFileName(fileName);
  const cleanUrl = String(url || '').trim();
  if (!cleanUrl) {
    throw new Error('Missing PDF URL.');
  }
  const decodedBytes = decodePdfDataUrlToBytes(cleanUrl);
  if (decodedBytes) {
    triggerPdfBlobDownload(decodedBytes, safeName);
    return;
  }
  const a = document.createElement('a');
  a.href = cleanUrl;
  a.download = safeName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    if (a.parentNode) a.parentNode.removeChild(a);
  }
};

/**
 * Guaranteed non-empty, iframe-safe PDF download helper for Tutor, Admin, and Parent portals.
 * Uses valid persisted PDF bytes when available; automatically regenerates from saved form fields
 * if the stored URL is missing, revoked (blob:), invalid, or points to a static template.
 */
export const downloadMonthlyReportFromRecord = async (
  report: MonthlyReport,
  overrideTutorName?: string
): Promise<{ fileName: string; sizeMb: string }> => {
  const resolvedTutorName = overrideTutorName || report.tutorName || '';
  const rawUrl = String(report.reportPdfUrl || '').trim();
  const isFreshPreviewBlob =
    Boolean(rawUrl) &&
    rawUrl.startsWith('blob:') &&
    String(report.id || '').startsWith('preview-');
  const preferredFileName = normalizePdfFileName(
    report.reportPdfFileName &&
      !isStaticTemplatePdfUrl('https://valid.local/doc.pdf', report.reportPdfFileName)
      ? report.reportPdfFileName
      : buildMonthlyReportFileName(
          report.studentName || 'Student',
          report.month || 'Report',
          report.submittedDate
        )
  );

  let validBytes: Uint8Array | null = null;
  if (rawUrl && (!isStaticTemplatePdfUrl(rawUrl, report.reportPdfFileName) || isFreshPreviewBlob)) {
    if (rawUrl.toLowerCase().startsWith('data:application/pdf')) {
      validBytes = decodePdfDataUrlToBytes(rawUrl);
    } else if (/^(https?:\/\/|\/|\.\/|blob:)/i.test(rawUrl)) {
      validBytes = await tryFetchValidPdfBytes(rawUrl);
    }
  }

  if (validBytes && isValidPdfBytes(validBytes)) {
    const sizeMb = `${(validBytes.byteLength / (1024 * 1024)).toFixed(2)} MB`;
    triggerPdfBlobDownload(validBytes, preferredFileName);
    return { fileName: preferredFileName, sizeMb };
  }

  const generated = await generateMonthlyReportPdfFromRecord({
    ...report,
    tutorName: resolvedTutorName,
  });
  if (!isValidPdfBytes(generated.bytes)) {
    throw new Error('Regenerated PDF bytes are invalid.');
  }
  const finalName = normalizePdfFileName(generated.fileName || preferredFileName);
  triggerPdfBlobDownload(generated.bytes, finalName);
  return { fileName: finalName, sizeMb: generated.sizeMb };
};
