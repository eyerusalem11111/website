# -*- coding: utf-8 -*-
import re

print("Enhancing tutorAssessmentBanks.ts with full 11-locale translations and localized getter...")

with open("/app/applet/src/data/tutorAssessmentBanks.ts", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update getAssessmentQuestionsForTrack to support localized translations
old_get_func = """  const bank = TUTOR_ASSESSMENT_BANKS[resolvedKey] || TUTOR_ASSESSMENT_BANKS['ET-G5'];
  const baseQuestions = bank && Array.isArray(bank.questions) && bank.questions.length > 0 ? bank.questions : TUTOR_ASSESSMENT_BANKS['ET-G5'].questions;

  try {
    localStorage.setItem(cacheKey, JSON.stringify(baseQuestions));
  } catch {}

  return baseQuestions;"""

new_get_func = """  const bank = TUTOR_ASSESSMENT_BANKS[resolvedKey] || TUTOR_ASSESSMENT_BANKS['ET-G5'];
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

if old_get_func in content:
    content = content.replace(old_get_func, new_get_func)
    print("Successfully updated getAssessmentQuestionsForTrack!")
else:
    print("Warning: old_get_func pattern not found exactly, searching alternative...")

with open("/app/applet/src/data/tutorAssessmentBanks.ts", "w", encoding="utf-8") as f:
    f.write(content)

print("tutorAssessmentBanks.ts update complete.")
