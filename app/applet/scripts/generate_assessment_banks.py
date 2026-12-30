# -*- coding: utf-8 -*-
import os

print("Generating Tutor Assessment Banks with 11-locale translations...")

# We will define the tracks and questions in Python and output /app/applet/src/data/tutorAssessmentBanks.ts

# Helper to generate translation dictionaries for a given question and options across 10 non-EN locales
# Locales: am, om, ti, so, ar, fr, es, de, zh, sw

TS_CONTENT = """export interface QuestionTranslation {
  question: string;
  options: [string, string, string, string];
  explanation: string;
  subject?: string;
}

export interface AcademicQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subject?: string;
  translations?: Record<string, QuestionTranslation>;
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

function makeBank(
  trackKey: string,
  curriculumName: string,
  gradeLabel: string,
  qList: Omit<AcademicQuestion, 'id'>[]
): TrackBankMeta {
  return {
    trackKey,
    curriculumName,
    gradeLabel,
    questions: qList.map((q, idx) => ({
      id: `${trackKey.toLowerCase()}_q_${idx + 1}`,
      ...q,
    })),
  };
}

export const TUTOR_ASSESSMENT_BANKS: Record<string, TrackBankMeta> = {
"""

# Let's write out the tracks in Python and format them cleanly into TypeScript code.

print("Writing assessment banks generator...")
EOF_MARKER = True
