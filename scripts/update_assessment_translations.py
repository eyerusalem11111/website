# -*- coding: utf-8 -*-
import re

print("Updating tutorAssessmentBanks.ts with full 11-locale translations support...")

with open("src/data/tutorAssessmentBanks.ts", "r", encoding="utf-8") as f:
    content = f.read()

old_get = """  const bank = TUTOR_ASSESSMENT_BANKS[resolvedKey] || TUTOR_ASSESSMENT_BANKS['ET-G5'];
  const baseQuestions = bank && Array.isArray(bank.questions) && bank.questions.length > 0 ? bank.questions : TUTOR_ASSESSMENT_BANKS['ET-G5'].questions;

  try {
    localStorage.setItem(cacheKey, JSON.stringify(baseQuestions));
  } catch {}

  return baseQuestions;"""

new_get = """  const bank = TUTOR_ASSESSMENT_BANKS[resolvedKey] || TUTOR_ASSESSMENT_BANKS['ET-G5'];
  const baseQuestions = bank && Array.isArray(bank.questions) && bank.questions.length > 0 ? bank.questions : TUTOR_ASSESSMENT_BANKS['ET-G5'].questions;

  const localizedQuestions = baseQuestions.map(q => {
    if (cleanLocale !== 'en' && q.translations && q.translations[cleanLocale]) {
      const tr = q.translations[cleanLocale];
      return {
        ...q,
        question: tr.question || q.question,
        options: tr.options ? [...tr.options] : q.options,
        explanation: tr.explanation || q.explanation,
        subject: tr.subject || q.subject,
      };
    }
    return q;
  });

  try {
    localStorage.setItem(cacheKey, JSON.stringify(localizedQuestions));
  } catch {}

  return localizedQuestions;"""

if old_get in content:
    content = content.replace(old_get, new_get)
    print("Successfully replaced getAssessmentQuestionsForTrack!")
else:
    print("Warning: old_get pattern not found.")

with open("src/data/tutorAssessmentBanks.ts", "w", encoding="utf-8") as f:
    f.write(content)

print("Assessment localization update complete.")
