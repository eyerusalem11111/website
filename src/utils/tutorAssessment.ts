import {
  safeStorage,
  buildUidScopedKey,
  getActiveOwnerUid,
  normalizeOwnerUid,
} from './safeStorage';

export interface AcademicQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TrackBankMeta {
  trackKey: string;
  curriculumName: string;
  gradeLabel: string;
  questions: AcademicQuestion[];
}

export interface TutorTrackInfo {
  trackKey: string;
  curriculumName: string;
  gradeLabel: string;
  departmentName: string;
  lowestGradeLabel: string;
  languageLabel: string;
  isQueued: false;
}

export type TutorAssessmentQuestion = AcademicQuestion;

export function resolveTrackKeyFromMetadata(curriculum?: string, gradeOrYear?: string): string {
  const curr = (curriculum || '').toLowerCase();
  const grade = (gradeOrYear || '').toLowerCase();
  const combined = `${curr} ${grade}`;

  if (combined.includes('terminale')) return 'CAM-Y13';
  if (combined.includes('1ère') || combined.includes('premiere')) return 'CAM-Y12';
  if (combined.includes('2nde') || combined.includes('seconde')) return 'CAM-Y11';
  if (combined.includes('3ème') || combined.includes('3e')) return 'CAM-Y10';
  if (combined.includes('4ème') || combined.includes('4e')) return 'CAM-Y9';
  if (combined.includes('5ème') || combined.includes('5e')) return 'CAM-Y8';
  if (combined.includes('6ème') || combined.includes('6e')) return 'CAM-Y7';
  if (combined.includes('cm2')) return 'CAM-Y6';
  if (combined.includes('cm1')) return 'CAM-Y5';
  if (combined.includes('ce2')) return 'CAM-Y4';
  if (combined.includes('ce1')) return 'CAM-Y3';
  if (combined.includes('cp')) return 'CAM-Y2';

  if (combined.includes('ib') || combined.includes('international baccalaureate')) {
    if (combined.includes('dp') || combined.includes('diploma') || combined.includes('11') || combined.includes('12')) return 'IB-DP';
    if (combined.includes('myp') || combined.includes('middle') || combined.includes('6') || combined.includes('7') || combined.includes('8') || combined.includes('9') || combined.includes('10')) return 'IB-MYP';
    return 'IB-PYP';
  }

  if (combined.includes('american') || combined.includes('us ') || combined.includes('common core') || combined.includes('sat') || combined.includes('ap ')) {
    if (combined.includes('high') || combined.includes('9') || combined.includes('10') || combined.includes('11') || combined.includes('12') || combined.includes('ap') || combined.includes('sat')) return 'US-HIGH';
    if (combined.includes('middle') || combined.includes('6') || combined.includes('7') || combined.includes('8')) return 'US-MID';
    return 'US-ELEM';
  }

  if (combined.includes('key stage 3') || combined.includes('ks3')) return 'CAM-Y8';
  if (combined.includes('key stage 2') || combined.includes('ks2')) return 'CAM-Y5';
  if (combined.includes('key stage 1') || combined.includes('ks1')) return 'CAM-Y2';
  if (combined.includes('form 6') || combined.includes('a-level') || combined.includes('as-level') || combined.includes('a level')) return 'CAM-Y13';
  if (combined.includes('form 5') || combined.includes('form 4') || combined.includes('igcse') || combined.includes('o-level')) return 'CAM-Y11';
  if (combined.includes('form 3')) return 'CAM-Y10';
  if (combined.includes('form 2')) return 'CAM-Y9';
  if (combined.includes('form 1')) return 'CAM-Y8';

  if (curr.includes('cambridge') || curr.includes('igcse') || curr.includes('british') || curr.includes('o-level') || curr.includes('a-level') || curr.includes('as-level')) {
    if (combined.includes('13') || combined.includes('a level') || combined.includes('a-level')) return 'CAM-Y13';
    if (combined.includes('12') || combined.includes('as level') || combined.includes('as-level')) return 'CAM-Y12';
    if (combined.includes('11') || combined.includes('igcse') || combined.includes('upper')) return 'CAM-Y11';
    if (combined.includes('10')) return 'CAM-Y10';
    if (combined.includes('9') || combined.includes('checkpoint')) return 'CAM-Y9';
    if (combined.includes('8')) return 'CAM-Y8';
    if (combined.includes('7')) return 'CAM-Y7';
    if (combined.includes('6')) return 'CAM-Y6';
    if (combined.includes('5')) return 'CAM-Y5';
    if (combined.includes('4')) return 'CAM-Y4';
    if (combined.includes('3')) return 'CAM-Y3';
    if (combined.includes('2')) return 'CAM-Y2';
    return 'CAM-Y1';
  }

  const gradeMatches = combined.match(/(?:grade|year|class|standard|std|g|y|form)\s*(\d+)/gi);
  if (gradeMatches && gradeMatches.length > 0) {
    const numbers = gradeMatches
      .map((m) => {
        const numMatch = m.match(/\d+/);
        return numMatch ? parseInt(numMatch[0], 10) : 999;
      })
      .filter((n) => !isNaN(n) && n >= 1 && n <= 13);
    
    if (numbers.length > 0) {
      const lowestNum = Math.min(...numbers);
      if (lowestNum <= 1) return combined.includes('cambridge') ? 'CAM-Y1' : 'ET-G1';
      if (lowestNum === 2) return combined.includes('cambridge') ? 'CAM-Y2' : 'ET-G2';
      if (lowestNum === 3) return combined.includes('cambridge') ? 'CAM-Y3' : 'ET-G3';
      if (lowestNum === 4) return combined.includes('cambridge') ? 'CAM-Y4' : 'ET-G4';
      if (lowestNum === 5) return combined.includes('cambridge') ? 'CAM-Y5' : 'ET-G5';
      if (lowestNum === 6) return combined.includes('cambridge') ? 'CAM-Y6' : 'ET-G6';
      if (lowestNum === 7) return combined.includes('cambridge') ? 'CAM-Y7' : 'ET-G7';
      if (lowestNum === 8) return combined.includes('cambridge') ? 'CAM-Y8' : 'ET-G8';
      if (lowestNum === 9) return combined.includes('cambridge') ? 'CAM-Y9' : 'ET-G9';
      if (lowestNum === 10) return combined.includes('cambridge') ? 'CAM-Y10' : 'ET-G10';
      if (lowestNum === 11) return combined.includes('cambridge') ? 'CAM-Y11' : 'ET-G11';
      if (lowestNum === 12) return combined.includes('cambridge') ? 'CAM-Y12' : 'ET-G12';
      if (lowestNum >= 13) return 'CAM-Y13';
    }
  }

  if (combined.includes('kg') || combined.includes('kindergarten') || combined.includes('reception') || combined.includes('pre-k') || combined.includes('early years')) return 'ET-KG';
  if (combined.includes('grade 1') || combined.includes('g1') || combined.includes('grade1')) return 'ET-G1';
  if (combined.includes('grade 2') || combined.includes('g2') || combined.includes('grade2')) return 'ET-G2';
  if (combined.includes('grade 3') || combined.includes('g3') || combined.includes('grade3')) return 'ET-G3';
  if (combined.includes('grade 4') || combined.includes('g4') || combined.includes('grade4')) return 'ET-G4';
  if (combined.includes('grade 5') || combined.includes('g5') || combined.includes('grade5')) return 'ET-G5';
  if (combined.includes('grade 6') || combined.includes('g6') || combined.includes('grade6')) return 'ET-G6';
  if (combined.includes('grade 7') || combined.includes('g7') || combined.includes('grade7')) return 'ET-G7';
  if (combined.includes('grade 8') || combined.includes('g8') || combined.includes('grade8')) return 'ET-G8';
  if (combined.includes('grade 9') || combined.includes('g9') || combined.includes('grade9')) return 'ET-G9';
  if (combined.includes('grade 10') || combined.includes('g10') || combined.includes('grade10')) return 'ET-G10';
  if (combined.includes('grade 11') || combined.includes('g11') || combined.includes('grade11')) return 'ET-G11';
  if (combined.includes('grade 12') || combined.includes('g12') || combined.includes('prep') || combined.includes('entrance') || combined.includes('grade12')) return 'ET-G12';
  if (combined.includes('uni') || combined.includes('bsc') || combined.includes('ba') || combined.includes('llb') || combined.includes('degree') || combined.includes('master') || combined.includes('software')) return 'ET-UNI';

  return 'ET-G5';
}

export interface TutorAssessmentResult {
  tutorId: string;
  tutorEmail?: string;
  curriculum: string;
  gradeOrYear: string;
  trackKey: string;
  score: number;
  maxScore: number; // 15
  answers: Record<string, number>; // questionId -> selectedOptionIndex
  completedAt: string;
  status: 'completed';
  departmentName?: string;
  lowestGradeLabel?: string;
  languageLabel?: string;
  locale?: string;
  regionCode?: string;
  fallbackUsed?: boolean;
}

export function normalizeTutorTrackKey(
  curriculum?: string,
  gradeOrYear?: string,
  subjectsOrSpecialties?: string[] | string
): TutorTrackInfo {
  const currText = `${curriculum || ''} ${
    Array.isArray(subjectsOrSpecialties)
      ? subjectsOrSpecialties.join(' ')
      : typeof subjectsOrSpecialties === 'string'
      ? subjectsOrSpecialties
      : ''
  }`.toLowerCase();
  const gradeText = `${gradeOrYear || ''}`.toLowerCase();
  const combinedText = `${currText} ${gradeText}`;

  // 1. Automatic Lowest Grade & International Alias Parsing via resolveTrackKeyFromMetadata
  let baseTrackKey = resolveTrackKeyFromMetadata(curriculum, gradeOrYear);
  if (Array.isArray(subjectsOrSpecialties)) {
    const subStr = subjectsOrSpecialties.join(' ');
    const resolvedFromSub = resolveTrackKeyFromMetadata(curriculum, subStr);
    if (resolvedFromSub && resolvedFromSub !== 'ET-G5') {
      baseTrackKey = resolvedFromSub;
    }
  } else if (typeof subjectsOrSpecialties === 'string' && subjectsOrSpecialties.trim()) {
    const resolvedFromSub = resolveTrackKeyFromMetadata(curriculum, subjectsOrSpecialties);
    if (resolvedFromSub && resolvedFromSub !== 'ET-G5') {
      baseTrackKey = resolvedFromSub;
    }
  }

  let lowestGradeLabel = baseTrackKey;
  if (baseTrackKey.startsWith('ET-G')) {
    lowestGradeLabel = `Ethiopian Curriculum - Grade ${baseTrackKey.replace('ET-G', '')}`;
  } else if (baseTrackKey.startsWith('CAM-Y')) {
    lowestGradeLabel = `Cambridge International - Year ${baseTrackKey.replace('CAM-Y', '')}`;
  } else if (baseTrackKey.startsWith('IB-')) {
    lowestGradeLabel = `IB Curriculum (${baseTrackKey.replace('IB-', '')})`;
  } else if (baseTrackKey.startsWith('US-')) {
    lowestGradeLabel = `American Curriculum (${baseTrackKey.replace('US-', '')})`;
  } else if (baseTrackKey === 'ET-KG') {
    lowestGradeLabel = 'Kindergarten / Early Years';
  } else if (baseTrackKey === 'ET-UNI') {
    lowestGradeLabel = 'University / Degree Level';
  }

  // 2. Department & Field Detection
  let departmentName = 'General Academic Tutoring & Pedagogy';
  if (
    combinedText.includes('software') ||
    combinedText.includes('computer') ||
    combinedText.includes('cs') ||
    combinedText.includes('it') ||
    combinedText.includes('engineering') ||
    combinedText.includes('bsc')
  ) {
    departmentName = 'Software Engineering & Computer Science';
  } else if (
    combinedText.includes('physics') ||
    combinedText.includes('chemistry') ||
    combinedText.includes('biology') ||
    combinedText.includes('science')
  ) {
    departmentName = 'Natural Sciences & STEM';
  } else if (
    combinedText.includes('law') ||
    combinedText.includes('llb') ||
    combinedText.includes('justice')
  ) {
    departmentName = 'Law & Legal Studies (LLB)';
  } else if (
    combinedText.includes('health') ||
    combinedText.includes('medicine') ||
    combinedText.includes('nursing') ||
    combinedText.includes('pharmacy')
  ) {
    departmentName = 'Health Sciences & Medicine';
  } else if (
    combinedText.includes('business') ||
    combinedText.includes('economics') ||
    combinedText.includes('accounting') ||
    combinedText.includes('management') ||
    combinedText.includes('ba')
  ) {
    departmentName = 'Business, Economics & Social Sciences';
  } else if (combinedText.includes('math')) {
    departmentName = 'Advanced Mathematics & Statistics';
  } else if (combinedText.includes('amharic')) {
    departmentName = 'Amharic Language & Literature';
  } else if (combinedText.includes('oromoo') || combinedText.includes('afaan')) {
    departmentName = 'Afaan Oromoo Language & Literature';
  } else if (combinedText.includes('english')) {
    departmentName = 'English Language & Literature';
  }

  // 3. Language of Instruction Detection
  let languageLabel = 'English (Medium of Instruction)';
  if (combinedText.includes('amharic')) {
    languageLabel = 'Amharic (ቋንቋ ትምህርት)';
  } else if (combinedText.includes('oromoo') || combinedText.includes('afaan')) {
    languageLabel = 'Afaan Oromoo';
  }

  const curriculumName = currText.includes('cambridge')
    ? 'Cambridge International Curriculum'
    : currText.includes('ib')
    ? 'International Baccalaureate (IB)'
    : currText.includes('american')
    ? 'American Curriculum'
    : 'Ethiopian National Curriculum & All Curricula';

  return {
    trackKey: baseTrackKey,
    curriculumName,
    gradeLabel: lowestGradeLabel,
    departmentName,
    lowestGradeLabel,
    languageLabel,
    isQueued: false,
  };
}



function getScopedAssessmentKey(uid?: string | null, locale: string = 'en'): string {
  const cleanUid = normalizeOwnerUid(uid) || getActiveOwnerUid();
  if (!cleanUid) return '';
  return buildUidScopedKey(cleanUid, 'tutor', locale || 'en', 'assessment_result');
}

export function getStoredAssessmentResult(
  tutorId: string,
  tutorEmail?: string,
  tutorRecord?: any
): TutorAssessmentResult | null {
  if (tutorRecord) {
    if (tutorRecord.assessment && typeof tutorRecord.assessment === 'object') {
      return tutorRecord.assessment;
    }
    if (tutorRecord.assessmentScore !== undefined) {
      return {
        tutorId: tutorRecord.id || tutorId,
        tutorEmail: tutorRecord.email || tutorEmail,
        curriculum: tutorRecord.curriculum || 'All Curricula',
        gradeOrYear: tutorRecord.gradeOrYear || '',
        trackKey: tutorRecord.trackKey || 'ET-G5',
        score: Number(tutorRecord.assessmentScore),
        maxScore: Number(tutorRecord.assessmentTotal || 15),
        answers: tutorRecord.assessmentAnswers || {},
        completedAt: tutorRecord.assessmentCompletedAt || new Date().toLocaleString(),
        status: 'completed',
        locale: tutorRecord.assessmentLocale || 'en',
      };
    }
  }
  const cleanId = (tutorId || '').trim().toLowerCase();
  const cleanEmail = (tutorEmail || '').trim().toLowerCase();
  const activeUid = getActiveOwnerUid();
  if (!activeUid && !cleanId) return null;
  try {
    // Only read UID-scoped key matching the requested tutorId and active ownerUid
    const expectedUid = normalizeOwnerUid(tutorId) || activeUid;
    if (activeUid && expectedUid && activeUid !== expectedUid) {
      return null;
    }
    const scopedKey = getScopedAssessmentKey(expectedUid, tutorRecord?.assessmentLocale || 'en');
    if (scopedKey) {
      const scopedRaw = safeStorage.getItem(scopedKey);
      if (scopedRaw) {
        const parsed = JSON.parse(scopedRaw);
        if (parsed && normalizeOwnerUid(parsed.ownerUid) === normalizeOwnerUid(expectedUid) && parsed.result) {
          return parsed.result as TutorAssessmentResult;
        }
        safeStorage.removeItem(scopedKey);
      }
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export function saveAssessmentResultToStorage(
  result: TutorAssessmentResult
): void {
  try {
    const cleanUid = normalizeOwnerUid(result?.tutorId) || getActiveOwnerUid();
    if (!cleanUid) return;
    const scopedKey = getScopedAssessmentKey(cleanUid, result?.locale || 'en');
    if (!scopedKey) return;
    safeStorage.setItem(
      scopedKey,
      JSON.stringify({
        ownerUid: cleanUid,
        updatedAt: Date.now(),
        result,
      })
    );
  } catch {
    // Ignore
  }
}

export function clearAssessmentResultFromStorage(
  tutorId: string,
  _tutorEmail?: string
): void {
  try {
    const cleanUid = normalizeOwnerUid(tutorId) || getActiveOwnerUid();
    if (cleanUid) {
      const scopedKey = getScopedAssessmentKey(cleanUid, 'en');
      if (scopedKey) safeStorage.removeItem(scopedKey);
    }
    safeStorage.removeItem('ADOR_TUTOR_ASSESSMENT_RESULTS');
  } catch {}
}

export function getAllAssessmentResultsMap(): Record<
  string,
  TutorAssessmentResult
> {
  // Never expose cross-user assessment records from global localStorage
  return {};
}
