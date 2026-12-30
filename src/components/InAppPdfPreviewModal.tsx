import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Info,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  ParentRegistration19,
  SupportedLanguage,
  TutorProfile,
  TutorRegistration21,
} from '../types';
import {
  getLocalizedPersonName,
  getLocalizedStatusPill,
  getRtlLayoutAttrs,
} from '../data/dashboardLocalization';
import { getRegisteredParentsTranslations } from '../data/registeredParentsTranslations';
import { getRegisteredTutorsTableTranslations } from '../data/registeredTutorsTableTranslations';
import { getParentStep3Translations } from '../data/parentStep3Translations';
import { getDisplayParentId, getDisplayTutorId } from '../utils/idGenerator';
import { normalizeParentExportRecord } from '../utils/parentExportNormalizer';
import {
  resolveParentCurriculumSummary,
  resolvePreferredContactTime,
} from '../utils/parentDetailsPdf';
import { resolveTutorPhones } from '../utils/tutorDetailsPdf';
import {
  collectAllTutorFiles,
  resolveTutorAssessmentDisplay,
} from '../utils/tutorCvAndFiles';
import { UserAvatar } from './UserAvatar';

/**
 * Verifies that generated PDF bytes are non-empty and begin with the standard
 * ASCII `%PDF-` magic header (`0x25 0x50 0x44 0x46 0x2D`).
 */
export function hasPdfMagicHeader(bytes: Uint8Array | null | undefined): boolean {
  if (!bytes || bytes.byteLength < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

export type PdfPreviewData =
  | { kind: 'parent'; parent: ParentRegistration19; rowIndex?: number }
  | {
      kind: 'tutor';
      tutor: TutorProfile;
      regRecord?: TutorRegistration21 | null;
      rowIndex?: number;
    };

interface PdfPreviewLocaleCopy {
  openRawPdf: string;
  downloadPdf: string;
  printSheet: string;
  closeBtn: string;
  verifiedPdfBadge: string;
  orgHeader: string;
  parentSheetSubtitle: string;
  tutorSheetSubtitle: string;
  previewNote: string;
  missingDataFallback: string;
  officialRecordFooter: string;
  tutorSecContact: string;
  tutorSecQuals: string;
  tutorSecCvBio: string;
  tutorSecDocs: string;
  tutorFieldTelegram: string;
  tutorFieldLocation: string;
  tutorFieldGenderReligion: string;
  tutorFieldRegDate: string;
  tutorFieldOfStudy: string;
  tutorFieldStanding: string;
  tutorFieldTeachingScope: string;
  tutorFieldAvailability: string;
  tutorFieldNatExp: string;
  tutorFieldIntlExp: string;
  tutorFieldLeadership: string;
  tutorFieldLanguage: string;
  tutorFieldCompletedAt: string;
  tutorNoDocs: string;
  yesLabel: string;
  notSpecified: string;
}

const PDF_PREVIEW_COPY: Record<SupportedLanguage, PdfPreviewLocaleCopy> = {
  en: {
    openRawPdf: 'Raw PDF Stream (New Tab)',
    downloadPdf: 'Download PDF',
    printSheet: 'Print',
    closeBtn: 'Close',
    verifiedPdfBadge: 'Verified %PDF-1.4',
    orgHeader: 'ADOR TUTORIAL CENTER',
    parentSheetSubtitle: 'Official Parent Registration Detail Record',
    tutorSheetSubtitle: 'Official Tutor Registration & Step 4 CV Record',
    previewNote:
      'Rendered directly from the verified record to avoid browser PDF-plugin blocks. Use Raw PDF Stream (New Tab) or Download PDF for the standalone PDF file.',
    missingDataFallback:
      'Structured preview data is unavailable for this document. Use Raw PDF Stream (New Tab) or Download PDF.',
    officialRecordFooter: 'Official Ador Tutorial Center Document • adortutorial.com',
    tutorSecContact: '1. Tutor Profile & Contact Information',
    tutorSecQuals: '2. Qualifications, Subjects & Availability',
    tutorSecCvBio: '3. Step 4 CV / Bio & Statement of Motivation',
    tutorSecDocs: '4. Linked Uploaded Documents',
    tutorFieldTelegram: 'Telegram Handle',
    tutorFieldLocation: 'Address / Location',
    tutorFieldGenderReligion: 'Gender / Religion',
    tutorFieldRegDate: 'Registration Date',
    tutorFieldOfStudy: 'Field of Study',
    tutorFieldStanding: 'Academic Standing',
    tutorFieldTeachingScope: 'Grades / Teaching Scope',
    tutorFieldAvailability: 'Job Site & Preferred Locations',
    tutorFieldNatExp: 'National Curriculum Experience',
    tutorFieldIntlExp: 'International Curriculum Experience',
    tutorFieldLeadership: 'Leadership Experience',
    tutorFieldLanguage: 'Language Proficiency',
    tutorFieldCompletedAt: 'Assessment Completed',
    tutorNoDocs: 'No uploaded documents linked yet.',
    yesLabel: 'Yes',
    notSpecified: 'Not specified',
  },
  am: {
    openRawPdf: 'ጥሬ PDF (በአዲስ ትር)',
    downloadPdf: 'PDF አውርድ',
    printSheet: 'አትም',
    closeBtn: 'ዝጋ',
    verifiedPdfBadge: 'የተረጋገጠ %PDF-1.4',
    orgHeader: 'አዶር አስጠኚ ማዕከል',
    parentSheetSubtitle: 'ይፋዊ የወላጅ ምዝገባ ዝርዝር መዝገብ',
    tutorSheetSubtitle: 'ይፋዊ የመምህር ምዝገባ እና ደረጃ 4 CV መዝገብ',
    previewNote:
      'የአሳሽ PDF ገደቦችን ለማስቀረት ከተረጋገጠው መዝገብ በቀጥታ ታይቷል። ራሱን የቻለ PDF ለማግኘት ጥሬ PDF (በአዲስ ትር) ወይም PDF አውርድ ይጠቀሙ።',
    missingDataFallback:
      'ለዚህ ሰነድ ዝርዝር ቅድመ-ዕይታ መረጃ የለም። ጥሬ PDF (በአዲስ ትር) ወይም PDF አውርድ ይጠቀሙ።',
    officialRecordFooter: 'ይፋዊ የአዶር አስጠኚ ማዕከል ሰነድ • adortutorial.com',
    tutorSecContact: '1. የመምህር መገለጫ እና አድራሻ',
    tutorSecQuals: '2. ብቃቶች፣ ትምህርቶች እና ተገኝነት',
    tutorSecCvBio: '3. ደረጃ 4 CV / የሕይወት ታሪክ እና መግለጫ',
    tutorSecDocs: '4. የተያያዙ ሰነዶች',
    tutorFieldTelegram: 'ቴሌግራም',
    tutorFieldLocation: 'አድራሻ / ቦታ',
    tutorFieldGenderReligion: 'ጾታ / ሃይማኖት',
    tutorFieldRegDate: 'የምዝገባ ቀን',
    tutorFieldOfStudy: 'የትምህርት ዘርፍ',
    tutorFieldStanding: 'የትምህርት ደረጃ',
    tutorFieldTeachingScope: 'የክፍል ደረጃዎች',
    tutorFieldAvailability: 'የስራ ቦታ እና ተመራጭ አካባቢዎች',
    tutorFieldNatExp: 'የሀገር አቀፍ ካሪኩለም ልምድ',
    tutorFieldIntlExp: 'የዓለም አቀፍ ካሪኩለም ልምድ',
    tutorFieldLeadership: 'የአመራር ልምድ',
    tutorFieldLanguage: 'የቋንቋ ችሎታ',
    tutorFieldCompletedAt: 'ምዘና የተጠናቀቀበት ቀን',
    tutorNoDocs: 'እስካሁን የተያያዘ ሰነድ የለም።',
    yesLabel: 'አዎ',
    notSpecified: 'አልተገለጸም',
  },
  om: {
    openRawPdf: 'PDF Qulqulluu (Taabii Haaraa)',
    downloadPdf: 'PDF Buusi',
    printSheet: 'Maxxansi',
    closeBtn: 'Cufi',
    verifiedPdfBadge: 'Mirkanaa’e %PDF-1.4',
    orgHeader: 'GIDDUGALA BARNOOTA ADOR',
    parentSheetSubtitle: 'Galmee Bal’ina Galmee Maatii Seeraa',
    tutorSheetSubtitle: 'Galmee Barsiisaa fi CV Sadarkaa 4ffaa',
    previewNote:
      'Hanqina PDF biraawuzaraa hambisuuf galmee mirkanaa’e irraa kallattiin agarsiifame. Faayilii PDF of danda’eef PDF Qulqulluu ykn PDF Buusi fayyadamaa.',
    missingDataFallback:
      'Odeeffannoon mul’istuu hin argamne. PDF Qulqulluu (Taabii Haaraa) ykn PDF Buusi fayyadamaa.',
    officialRecordFooter: 'Sanada Seeraa Ador Tutorial Center • adortutorial.com',
    tutorSecContact: '1. Odeeffannoo Barsiisaa fi Quunnamtii',
    tutorSecQuals: '2. Gahumsa, Gosa Barnootaa fi Yeroo',
    tutorSecCvBio: '3. CV Sadarkaa 4ffaa / Seenaa fi Ibsa',
    tutorSecDocs: '4. Sanadoota Ol-kaa’aman',
    tutorFieldTelegram: 'Telegram',
    tutorFieldLocation: 'Teessoo / Bakka',
    tutorFieldGenderReligion: 'Saala / Amantaa',
    tutorFieldRegDate: 'Guyyaa Galmee',
    tutorFieldOfStudy: 'Damee Barnootaa',
    tutorFieldStanding: 'Sadarkaa Barnootaa',
    tutorFieldTeachingScope: 'Kutaa / Daangaa Barsiisuu',
    tutorFieldAvailability: 'Bakka Hojii fi Naannoo Filatamaa',
    tutorFieldNatExp: 'Muuxannoo Kaarikulamii Biyyaalessaa',
    tutorFieldIntlExp: 'Muuxannoo Kaarikulamii Idil-addunyaa',
    tutorFieldLeadership: 'Muuxannoo Hoggansaa',
    tutorFieldLanguage: 'Dandeettii Afaanii',
    tutorFieldCompletedAt: 'Guyyaa Madaallii',
    tutorNoDocs: 'Sanadni walitti hidhame hin jiru.',
    yesLabel: 'Eeyyee',
    notSpecified: 'Hin ibsamne',
  },
  ti: {
    openRawPdf: 'ጥረ PDF (ሓድሽ ትር)',
    downloadPdf: 'PDF ኣውርድ',
    printSheet: 'ሕተም',
    closeBtn: 'ዕጸው',
    verifiedPdfBadge: 'ዝተረጋገጸ %PDF-1.4',
    orgHeader: 'ኣዶር ማእከል ትምህርቲ',
    parentSheetSubtitle: 'ወግዓዊ መዝገብ ዝርዝር ምዝገባ ወላዲ',
    tutorSheetSubtitle: 'ወግዓዊ ምዝገባ መምህርን ደረጃ 4 CV መዝገብን',
    previewNote:
      'ገደብ መርበብ ሓበሬታ ንምውጋድ ካብ ዝተረጋገጸ መዝገብ ብቐጥታ ቀሪቡ ኣሎ። ንPDF ፋይል ጥረ PDF ወይ PDF ኣውርድ ተጠቐሙ።',
    missingDataFallback:
      'ንዚ ሰነድ ቅድመ-ርእይቶ መረዳእታ የለን። ጥረ PDF ወይ PDF ኣውርድ ተጠቐሙ።',
    officialRecordFooter: 'ወግዓዊ ሰነድ ኣዶር ማእከል ትምህርቲ • adortutorial.com',
    tutorSecContact: '1. መለለይ መምህርን ኣድራሻን',
    tutorSecQuals: '2. ብቕዓታት፣ ትምህርትታትን ተገኝነትን',
    tutorSecCvBio: '3. ደረጃ 4 CV / ታሪኽ ሕይወትን መግለጽን',
    tutorSecDocs: '4. ዝተኣሳሰሩ ሰነዳት',
    tutorFieldTelegram: 'ቴሌግራም',
    tutorFieldLocation: 'ኣድራሻ / ቦታ',
    tutorFieldGenderReligion: 'ጾታ / ሃይማኖት',
    tutorFieldRegDate: 'ዕለት ምዝገባ',
    tutorFieldOfStudy: 'ዓውዲ ትምህርቲ',
    tutorFieldStanding: 'ደረጃ ትምህርቲ',
    tutorFieldTeachingScope: 'ደረጃታት ክፍሊ',
    tutorFieldAvailability: 'ቦታ ስራሕን ዝምረጹ ቦታታትን',
    tutorFieldNatExp: 'ልምዲ ሀገራዊ ካሪኩለም',
    tutorFieldIntlExp: 'ልምዲ ዓለምለኸ ካሪኩለም',
    tutorFieldLeadership: 'ልምዲ መሪሕነት',
    tutorFieldLanguage: 'ክእለት ቋንቋ',
    tutorFieldCompletedAt: 'ዕለት ምዝገባ ፈተና',
    tutorNoDocs: 'ክሳብ ሕጂ ዝተሰቐለ ሰነድ የለን።',
    yesLabel: 'እወ',
    notSpecified: 'ኣይተገልጸን',
  },
  so: {
    openRawPdf: 'PDF Asli ah (Tab Cusub)',
    downloadPdf: 'Soo Deji PDF',
    printSheet: 'Daabac',
    closeBtn: 'Xir',
    verifiedPdfBadge: 'La Xaqiijiyay %PDF-1.4',
    orgHeader: 'XARUNTA ADOR TUTORIAL',
    parentSheetSubtitle: 'Diiwaanka Rasmiga ah ee Diiwaangelinta Waalidka',
    tutorSheetSubtitle: 'Diiwaanka Macallinka & CV-ga Heerka 4aad',
    previewNote:
      'Waxaa si toos ah looga soo saaray diiwaanka la xaqiijiyay si looga fogaado xannibaadda biraawsarka. Isticmaal PDF Asli ah ama Soo Deji PDF.',
    missingDataFallback:
      'Xogta muuqaalka lama heli karo. Isticmaal PDF Asli ah (Tab Cusub) ama Soo Deji PDF.',
    officialRecordFooter: 'Dukumeenti Rasmi ah oo Ador Tutorial Center • adortutorial.com',
    tutorSecContact: '1. Xogta Macallinka & Xiriirka',
    tutorSecQuals: '2. Shahaadooyinka, Maaddooyinka & Helitaanka',
    tutorSecCvBio: '3. CV-ga Heerka 4aad / Taariikhda & Bayaanka',
    tutorSecDocs: '4. Dukumeentiyada La Soo Geliyay',
    tutorFieldTelegram: 'Telegram',
    tutorFieldLocation: 'Cinwaanka / Goobta',
    tutorFieldGenderReligion: 'Jinsiga / Diinta',
    tutorFieldRegDate: 'Taariikhda Diiwaangelinta',
    tutorFieldOfStudy: 'Takhasuska Waxbarashada',
    tutorFieldStanding: 'Heerka Waxbarasho',
    tutorFieldTeachingScope: 'Fasallada / Baaxadda Baridda',
    tutorFieldAvailability: 'Goobta Shaqada & Meelaha La Door Bidayo',
    tutorFieldNatExp: 'Khibradda Manhajka Qaranka',
    tutorFieldIntlExp: 'Khibradda Manhajka Caalamiga',
    tutorFieldLeadership: 'Khibradda Hoggaaminta',
    tutorFieldLanguage: 'Awoodda Luqadda',
    tutorFieldCompletedAt: 'Taariikhda Qiimeynta',
    tutorNoDocs: 'Weli dukumeenti lama xirin.',
    yesLabel: 'Haa',
    notSpecified: 'Lama cayimin',
  },
  ar: {
    openRawPdf: 'ملف PDF الخام (تبويب جديد)',
    downloadPdf: 'تنزيل PDF',
    printSheet: 'طباعة',
    closeBtn: 'إغلاق',
    verifiedPdfBadge: 'موثق %PDF-1.4',
    orgHeader: 'مركز أدور التعليمي',
    parentSheetSubtitle: 'سجل تفاصيل تسجيل ولي الأمر الرسمي',
    tutorSheetSubtitle: 'سجل تسجيل المعلم والسيرة الذاتية (الخطوة 4)',
    previewNote:
      'يُعرض مباشرةً من السجل الموثق لتجنب قيود عارض PDF في المتصفح. استخدم ملف PDF الخام أو تنزيل PDF للملف المستقل.',
    missingDataFallback:
      'بيانات المعاينة التفصيلية غير متوفرة. استخدم ملف PDF الخام (تبويب جديد) أو تنزيل PDF.',
    officialRecordFooter: 'مستند رسمي من مركز أدور التعليمي • adortutorial.com',
    tutorSecContact: '1. ملف المعلم ومعلومات التواصل',
    tutorSecQuals: '2. المؤهلات والمواد والتوافر',
    tutorSecCvBio: '3. السيرة الذاتية للخطوة 4 ورسالة الدافع',
    tutorSecDocs: '4. المستندات المرفقة',
    tutorFieldTelegram: 'تيليجرام',
    tutorFieldLocation: 'العنوان / الموقع',
    tutorFieldGenderReligion: 'الجنس / الديانة',
    tutorFieldRegDate: 'تاريخ التسجيل',
    tutorFieldOfStudy: 'مجال الدراسة',
    tutorFieldStanding: 'المستوى الأكاديمي',
    tutorFieldTeachingScope: 'الصفوف / نطاق التدريس',
    tutorFieldAvailability: 'موقع العمل والأماكن المفضلة',
    tutorFieldNatExp: 'خبرة المنهج الوطني',
    tutorFieldIntlExp: 'خبرة المنهج الدولي',
    tutorFieldLeadership: 'خبرة القيادة',
    tutorFieldLanguage: 'إتقان اللغات',
    tutorFieldCompletedAt: 'تاريخ إتمام التقييم',
    tutorNoDocs: 'لا توجد مستندات مرفقة بعد.',
    yesLabel: 'نعم',
    notSpecified: 'غير محدد',
  },
  fr: {
    openRawPdf: 'Flux PDF brut (Nouvel onglet)',
    downloadPdf: 'Télécharger le PDF',
    printSheet: 'Imprimer',
    closeBtn: 'Fermer',
    verifiedPdfBadge: 'Vérifié %PDF-1.4',
    orgHeader: 'CENTRE ADOR TUTORIAL',
    parentSheetSubtitle: 'Dossier officiel d’inscription parent',
    tutorSheetSubtitle: 'Dossier officiel tuteur & CV Étape 4',
    previewNote:
      'Affiché directement depuis le dossier vérifié pour contourner les blocages PDF du navigateur. Utilisez Flux PDF brut ou Télécharger le PDF pour le fichier autonome.',
    missingDataFallback:
      'Aperçu structuré indisponible. Utilisez Flux PDF brut (Nouvel onglet) ou Télécharger le PDF.',
    officialRecordFooter: 'Document officiel Ador Tutorial Center • adortutorial.com',
    tutorSecContact: '1. Profil tuteur et coordonnées',
    tutorSecQuals: '2. Qualifications, matières et disponibilité',
    tutorSecCvBio: '3. CV Étape 4 / Bio et motivation',
    tutorSecDocs: '4. Documents joints',
    tutorFieldTelegram: 'Telegram',
    tutorFieldLocation: 'Adresse / Lieu',
    tutorFieldGenderReligion: 'Genre / Religion',
    tutorFieldRegDate: 'Date d’inscription',
    tutorFieldOfStudy: 'Domaine d’étude',
    tutorFieldStanding: 'Niveau académique',
    tutorFieldTeachingScope: 'Niveaux enseignés',
    tutorFieldAvailability: 'Lieu de travail et zones préférées',
    tutorFieldNatExp: 'Expérience programme national',
    tutorFieldIntlExp: 'Expérience programme international',
    tutorFieldLeadership: 'Expérience en leadership',
    tutorFieldLanguage: 'Maîtrise des langues',
    tutorFieldCompletedAt: 'Évaluation complétée',
    tutorNoDocs: 'Aucun document joint pour le moment.',
    yesLabel: 'Oui',
    notSpecified: 'Non précisé',
  },
  es: {
    openRawPdf: 'Flujo PDF original (Nueva pestaña)',
    downloadPdf: 'Descargar PDF',
    printSheet: 'Imprimir',
    closeBtn: 'Cerrar',
    verifiedPdfBadge: 'Verificado %PDF-1.4',
    orgHeader: 'CENTRO ADOR TUTORIAL',
    parentSheetSubtitle: 'Registro oficial de inscripción de padres',
    tutorSheetSubtitle: 'Registro oficial del tutor y CV Paso 4',
    previewNote:
      'Renderizado directamente desde el registro verificado para evitar bloqueos del visor PDF del navegador. Use Flujo PDF original o Descargar PDF.',
    missingDataFallback:
      'Vista estructurada no disponible. Use Flujo PDF original (Nueva pestaña) o Descargar PDF.',
    officialRecordFooter: 'Documento oficial Ador Tutorial Center • adortutorial.com',
    tutorSecContact: '1. Perfil y contacto del tutor',
    tutorSecQuals: '2. Calificaciones, materias y disponibilidad',
    tutorSecCvBio: '3. CV Paso 4 / Biografía y motivación',
    tutorSecDocs: '4. Documentos adjuntos',
    tutorFieldTelegram: 'Telegram',
    tutorFieldLocation: 'Dirección / Ubicación',
    tutorFieldGenderReligion: 'Género / Religión',
    tutorFieldRegDate: 'Fecha de registro',
    tutorFieldOfStudy: 'Campo de estudio',
    tutorFieldStanding: 'Nivel académico',
    tutorFieldTeachingScope: 'Grados / Alcance de enseñanza',
    tutorFieldAvailability: 'Sitio y ubicaciones preferidas',
    tutorFieldNatExp: 'Experiencia currículo nacional',
    tutorFieldIntlExp: 'Experiencia currículo internacional',
    tutorFieldLeadership: 'Experiencia de liderazgo',
    tutorFieldLanguage: 'Dominio de idiomas',
    tutorFieldCompletedAt: 'Evaluación completada',
    tutorNoDocs: 'Aún no hay documentos vinculados.',
    yesLabel: 'Sí',
    notSpecified: 'No especificado',
  },
  de: {
    openRawPdf: 'Original-PDF (Neuer Tab)',
    downloadPdf: 'PDF herunterladen',
    printSheet: 'Drucken',
    closeBtn: 'Schließen',
    verifiedPdfBadge: 'Verifiziert %PDF-1.4',
    orgHeader: 'ADOR TUTORIAL CENTER',
    parentSheetSubtitle: 'Offizielles Eltern-Registrierungsdokument',
    tutorSheetSubtitle: 'Offizielles Tutor-Profil & Schritt-4-Lebenslauf',
    previewNote:
      'Direkt aus dem verifizierten Datensatz gerendert, um Browser-PDF-Blockaden zu vermeiden. Nutzen Sie Original-PDF oder PDF herunterladen für die eigenständige Datei.',
    missingDataFallback:
      'Strukturierte Vorschau nicht verfügbar. Nutzen Sie Original-PDF (Neuer Tab) oder PDF herunterladen.',
    officialRecordFooter: 'Offizielles Dokument des Ador Tutorial Center • adortutorial.com',
    tutorSecContact: '1. Tutorprofil & Kontakt',
    tutorSecQuals: '2. Qualifikationen, Fächer & Verfügbarkeit',
    tutorSecCvBio: '3. Schritt 4 Lebenslauf / Bio & Motivation',
    tutorSecDocs: '4. Verknüpfte Dokumente',
    tutorFieldTelegram: 'Telegram',
    tutorFieldLocation: 'Adresse / Ort',
    tutorFieldGenderReligion: 'Geschlecht / Religion',
    tutorFieldRegDate: 'Registrierungsdatum',
    tutorFieldOfStudy: 'Studienfach',
    tutorFieldStanding: 'Akademischer Stand',
    tutorFieldTeachingScope: 'Klassenstufen / Unterrichtsbereich',
    tutorFieldAvailability: 'Einsatzort & bevorzugte Gebiete',
    tutorFieldNatExp: 'Erfahrung nationaler Lehrplan',
    tutorFieldIntlExp: 'Erfahrung internationaler Lehrplan',
    tutorFieldLeadership: 'Führungserfahrung',
    tutorFieldLanguage: 'Sprachkenntnisse',
    tutorFieldCompletedAt: 'Test abgeschlossen',
    tutorNoDocs: 'Noch keine Dokumente verknüpft.',
    yesLabel: 'Ja',
    notSpecified: 'Nicht angegeben',
  },
  zh: {
    openRawPdf: '原始 PDF 流（新标签页）',
    downloadPdf: '下载 PDF',
    printSheet: '打印',
    closeBtn: '关闭',
    verifiedPdfBadge: '已验证 %PDF-1.4',
    orgHeader: 'ADOR 辅导中心',
    parentSheetSubtitle: '官方家长注册详情档案',
    tutorSheetSubtitle: '官方导师注册与第 4 步简历档案',
    previewNote:
      '已直接从已验证记录渲染，避免浏览器 PDF 插件拦截。如需独立 PDF 文件，请点击“原始 PDF 流”或“下载 PDF”。',
    missingDataFallback: '当前文档无结构化预览数据。请使用“原始 PDF 流”或“下载 PDF”。',
    officialRecordFooter: 'Ador 辅导中心官方文件 • adortutorial.com',
    tutorSecContact: '1. 导师资料与联系方式',
    tutorSecQuals: '2. 资历、科目与时间安排',
    tutorSecCvBio: '3. 第 4 步简历 / 个人简介与动机陈述',
    tutorSecDocs: '4. 已关联上传文件',
    tutorFieldTelegram: 'Telegram',
    tutorFieldLocation: '地址 / 地区',
    tutorFieldGenderReligion: '性别 / 宗教',
    tutorFieldRegDate: '注册日期',
    tutorFieldOfStudy: '专业方向',
    tutorFieldStanding: '学历/年级状态',
    tutorFieldTeachingScope: '授课年级范围',
    tutorFieldAvailability: '授课地点与偏好区域',
    tutorFieldNatExp: '国内课程经验',
    tutorFieldIntlExp: '国际课程经验',
    tutorFieldLeadership: '领导经验',
    tutorFieldLanguage: '语言能力',
    tutorFieldCompletedAt: '测评完成时间',
    tutorNoDocs: '暂无已关联的上传文件。',
    yesLabel: '是',
    notSpecified: '未填写',
  },
  sw: {
    openRawPdf: 'PDF Halisi (Kichupo Kipya)',
    downloadPdf: 'Pakua PDF',
    printSheet: 'Chapisha',
    closeBtn: 'Funga',
    verifiedPdfBadge: 'Imethibitishwa %PDF-1.4',
    orgHeader: 'KITUO CHA ADOR TUTORIAL',
    parentSheetSubtitle: 'Rekodi Rasmi ya Usajili wa Mzazi',
    tutorSheetSubtitle: 'Rekodi Rasmi ya Mwalimu na CV ya Hatua ya 4',
    previewNote:
      'Imeonyeshwa moja kwa moja kutoka kwenye rekodi iliyothibitishwa ili kuepuka vizuizi vya kivinjari. Tumia PDF Halisi au Pakua PDF kwa faili kamili.',
    missingDataFallback:
      'Hakuna data ya mwonekano wa muundo. Tumia PDF Halisi (Kichupo Kipya) au Pakua PDF.',
    officialRecordFooter: 'Hati Rasmi ya Ador Tutorial Center • adortutorial.com',
    tutorSecContact: '1. Wasifu wa Mwalimu na Mawasiliano',
    tutorSecQuals: '2. Sifa, Masomo na Upatikanaji',
    tutorSecCvBio: '3. CV ya Hatua ya 4 / Maelezo na Motisha',
    tutorSecDocs: '4. Nyaraka Zilizounganishwa',
    tutorFieldTelegram: 'Telegram',
    tutorFieldLocation: 'Anwani / Eneo',
    tutorFieldGenderReligion: 'Jinsia / Dini',
    tutorFieldRegDate: 'Tarehe ya Usajili',
    tutorFieldOfStudy: 'Fani ya Masomo',
    tutorFieldStanding: 'Hali ya Kitaaluma',
    tutorFieldTeachingScope: 'Madarasa / Wigo wa Kufundisha',
    tutorFieldAvailability: 'Mahali pa Kazi na Maeneo Unayopendelea',
    tutorFieldNatExp: 'Uzoefu wa Mtaala wa Taifa',
    tutorFieldIntlExp: 'Uzoefu wa Mtaala wa Kimataifa',
    tutorFieldLeadership: 'Uzoefu wa Uongozi',
    tutorFieldLanguage: 'Ufasaha wa Lugha',
    tutorFieldCompletedAt: 'Tathmini Imekamilika',
    tutorNoDocs: 'Hakuna nyaraka zilizopakiwa bado.',
    yesLabel: 'Ndiyo',
    notSpecified: 'Haijatajwa',
  },
};

export interface InAppPdfPreviewModalProps {
  isOpen: boolean;
  previewUrl: string | null;
  title: string;
  recordId?: string;
  recordName?: string;
  fileName: string;
  language: SupportedLanguage;
  previewData?: PdfPreviewData | null;
  pdfByteLength?: number;
  isValidPdf?: boolean;
  onDownload: () => void;
  onClose: () => void;
}

const cleanDisplay = (val: unknown, fallback: string): string => {
  if (val === null || val === undefined || typeof val === 'boolean') return fallback;
  if (Array.isArray(val)) {
    const joined = val.map((x) => String(x ?? '').trim()).filter(Boolean).join(', ');
    return joined || fallback;
  }
  const s = String(val).replace(/\s+/g, ' ').trim();
  if (!s || ['n/a', 'na', 'null', 'undefined', 'not specified'].includes(s.toLowerCase())) {
    return fallback;
  }
  return s;
};

interface SheetRowProps {
  label: string;
  value: string;
  emphasize?: boolean;
}

const SheetRow: React.FC<SheetRowProps> = ({ label, value, emphasize = false }) => (
  <div
    className={`grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-1 sm:gap-4 px-3.5 py-2.5 border-b border-[#004AAD]/20 last:border-b-0 ${
      emphasize ? 'bg-[#004AAD]/5' : 'bg-white'
    }`}
  >
    <div className="text-xs font-black text-[#004AAD] uppercase tracking-wide">{label}</div>
    <div className={`text-xs sm:text-sm text-[#004AAD] break-words ${emphasize ? 'font-black' : 'font-semibold'}`}>
      <bdi>{value}</bdi>
    </div>
  </div>
);

interface SheetSectionProps {
  title: string;
  children: React.ReactNode;
}

const SheetSection: React.FC<SheetSectionProps> = ({ title, children }) => (
  <section className="rounded-xl border-2 border-[#004AAD] overflow-hidden bg-white break-inside-avoid">
    <h4 className="px-3.5 py-2 bg-[#004AAD] text-white text-xs sm:text-sm font-black uppercase tracking-wide">
      {title}
    </h4>
    <div>{children}</div>
  </section>
);

export const InAppPdfPreviewModal: React.FC<InAppPdfPreviewModalProps> = ({
  isOpen,
  previewUrl,
  title,
  recordId,
  recordName,
  fileName,
  language,
  previewData,
  pdfByteLength,
  isValidPdf,
  onDownload,
  onClose,
}) => {
  const copy = PDF_PREVIEW_COPY[language] || PDF_PREVIEW_COPY.en;
  const parentTr = useMemo(() => getRegisteredParentsTranslations(language), [language]);
  const tutorTr = useMemo(() => getRegisteredTutorsTableTranslations(language), [language]);
  const step3Tr = useMemo(() => getParentStep3Translations(language), [language]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const parentSheet = useMemo(() => {
    if (!previewData || previewData.kind !== 'parent') return null;
    const p = previewData.parent as ParentRegistration19 & Record<string, any>;
    const norm = normalizeParentExportRecord(p, previewData.rowIndex);
    const shortId = getDisplayParentId(p, previewData.rowIndex);
    const displayName = getLocalizedPersonName(
      cleanDisplay(p.parentFullName, norm.parentFullName),
      language
    );
    const avatarUrl =
      p.avatarUrl || p.profilePictureUrl || p.photoUrl || undefined;
    const preferredTime = resolvePreferredContactTime(p);
    const curriculum = resolveParentCurriculumSummary(p, language);
    const isIntlTrack = /international|check-?point|cambridge|british|ib|american/i.test(
      curriculum.curriculumTrack
    );
    const trackLabel = isIntlTrack ? step3Tr.intlTrackName : step3Tr.nationalTrackName;
    const statusRaw = String(p.status || norm.statusRaw || 'pending');
    const statusLabel = getLocalizedStatusPill(statusRaw, language);
    const monthlyFee = cleanDisplay(p.monthlyFee, parentTr.notSpecified);
    const nextDueDate = cleanDisplay(p.nextDueDate, parentTr.notSpecified);

    return {
      shortId,
      displayName,
      avatarUrl,
      statusLabel,
      preferredTime:
        preferredTime && preferredTime !== 'Not specified'
          ? preferredTime
          : parentTr.notSpecified,
      studentName: cleanDisplay(norm.studentFullName, parentTr.notSpecified),
      primaryPhone: cleanDisplay(norm.phoneNumber1, parentTr.notProvided),
      secondaryPhone: cleanDisplay(norm.phoneNumber2, parentTr.notProvided),
      email: cleanDisplay(norm.email, parentTr.notSpecified),
      telegram: cleanDisplay(norm.telegramUsername, parentTr.notSpecified),
      city: cleanDisplay(norm.city, parentTr.notSpecified),
      subcity: cleanDisplay(norm.subcity, parentTr.notSpecified),
      area: cleanDisplay(norm.specificArea, parentTr.notSpecified),
      landmark: cleanDisplay(norm.landmark, parentTr.notSpecified),
      fullLocation: cleanDisplay(norm.fullLocation, parentTr.notSpecified),
      deliveryMode: cleanDisplay(norm.deliveryMode, parentTr.notSpecified),
      registeredAt: cleanDisplay(norm.registrationTimestamp, parentTr.notSpecified),
      trackLabel,
      intlCurriculum: cleanDisplay(curriculum.intlCurriculumName, parentTr.notSpecified),
      selectedServices: cleanDisplay(curriculum.selectedServicesText, parentTr.notSpecified),
      unlistedService: cleanDisplay(curriculum.unlistedService, parentTr.notSpecified),
      grades: cleanDisplay(norm.gradeLevel, parentTr.notSpecified),
      school: cleanDisplay(norm.currentSchool, parentTr.notSpecified),
      subjects: cleanDisplay(norm.requestedSubjects, parentTr.notSpecified),
      specialNeeds: cleanDisplay(norm.specialNeeds, parentTr.notSpecified),
      preferredDays: cleanDisplay(norm.preferredDays, parentTr.notSpecified),
      timeSlots: cleanDisplay(norm.preferredTimeSlots, parentTr.notSpecified),
      sessionHours: cleanDisplay(norm.sessionHours, parentTr.notSpecified),
      commitment: cleanDisplay(norm.yearlyCommitment, parentTr.notSpecified),
      startDate: cleanDisplay(norm.startDate, parentTr.notSpecified),
      contactMethods: cleanDisplay(norm.preferredContactMethodsDisplay, parentTr.notSpecified),
      paymentMethod: cleanDisplay(norm.paymentMethod, parentTr.notSpecified),
      txRef: cleanDisplay(norm.transactionReference, parentTr.notSpecified),
      monthlyFee,
      nextDueDate,
      notes: cleanDisplay(norm.additionalNotes, parentTr.notSpecified),
    };
  }, [previewData, language, parentTr, step3Tr]);

  const tutorSheet = useMemo(() => {
    if (!previewData || previewData.kind !== 'tutor') return null;
    const t = previewData.tutor as TutorProfile & Record<string, any>;
    const r = (previewData.regRecord || {}) as Partial<TutorRegistration21> & Record<string, any>;
    const shortId = getDisplayTutorId(
      {
        id: t.id || r.id || 'TUTOR',
        displayId: t.displayId || r.displayId,
        code: t.code || r.code,
      },
      previewData.rowIndex
    );
    const displayName = getLocalizedPersonName(
      cleanDisplay(t.name || r.fullName, 'Tutor'),
      language
    );
    const avatarUrl =
      t.avatarUrl ||
      t.profilePictureUrl ||
      t.profilePhotoUrl ||
      t.photoUrl ||
      r.profilePictureUrl ||
      r.avatarUrl ||
      undefined;
    const phones = resolveTutorPhones(t, r);
    const assessment = resolveTutorAssessmentDisplay(previewData.tutor, previewData.regRecord);
    const linkedFiles = collectAllTutorFiles(previewData.tutor, previewData.regRecord);
    const statusRaw = String(t.profileStatus || t.accreditationStatus || r.status || 'pending');
    const statusLabel = getLocalizedStatusPill(statusRaw, language);

    const locationParts = [
      cleanDisplay(r.city, ''),
      cleanDisplay(r.specificArea, ''),
      cleanDisplay(r.landmark, ''),
    ].filter(Boolean);

    const subjectsStr =
      cleanDisplay(t.specialties, '') ||
      cleanDisplay(t.subjects, '') ||
      cleanDisplay(r.tutorTeachingPreferences, '') ||
      copy.notSpecified;

    const availabilityStr =
      [cleanDisplay(r.jobSitePreference, ''), cleanDisplay(r.preferredLocations, '')]
        .filter(Boolean)
        .join(' | ') || copy.notSpecified;

    const natExp =
      r.expNationalCurriculum === 'Yes'
        ? `${copy.yesLabel}${r.yearsOfExperience ? ` (${cleanDisplay(r.yearsOfExperience, '')})` : ''}`
        : cleanDisplay(r.expNationalCurriculum, copy.notSpecified);

    const intlList =
      cleanDisplay(r.internationalCurriculums, '') ||
      cleanDisplay(r.customInternationalCurriculum, '');
    const intlExp =
      r.expInternationalCurriculum === 'Yes'
        ? `${copy.yesLabel}${intlList ? ` (${intlList})` : ''}`
        : cleanDisplay(r.expInternationalCurriculum, copy.notSpecified);

    const coverBio =
      cleanDisplay(r.coverLetterText, '') ||
      cleanDisplay(t.coverLetterText, '') ||
      cleanDisplay(t.bio, '') ||
      tutorTr.noCvProvided;

    return {
      shortId,
      displayName,
      avatarUrl,
      statusLabel,
      primaryPhone: phones.primary || tutorTr.notProvided,
      secondaryPhone: phones.secondary || tutorTr.notProvided,
      email: cleanDisplay(t.email || r.email, copy.notSpecified),
      telegram: cleanDisplay(r.telegramUsername, copy.notSpecified),
      location: locationParts.join(', ') || copy.notSpecified,
      genderReligion:
        [cleanDisplay(r.gender, ''), cleanDisplay(r.customReligion || r.religion, '')]
          .filter(Boolean)
          .join(' | ') || copy.notSpecified,
      regDate: cleanDisplay(r.submittedAt || r.registrationDate, copy.notSpecified),
      education: cleanDisplay(r.qualificationTier || t.education, copy.notSpecified),
      fieldOfStudy: cleanDisplay(r.fieldOfStudy, copy.notSpecified),
      standing: cleanDisplay(r.studentAcademicYear, copy.notSpecified),
      subjects: subjectsStr,
      teachingScope: cleanDisplay(r.tutorTeachingPreferences, copy.notSpecified),
      availability: availabilityStr,
      natExp,
      intlExp,
      leadership: cleanDisplay(r.leadershipExperience, copy.notSpecified),
      languageProf: cleanDisplay(
        r.languageProficiencyNote || t.languageProficiencyNote,
        copy.notSpecified
      ),
      assessment,
      coverBio,
      linkedFiles,
    };
  }, [previewData, language, copy, tutorTr]);

  if (!isOpen || !previewUrl) return null;

  const sizeKbLabel =
    typeof pdfByteLength === 'number' && pdfByteLength > 0
      ? `${(pdfByteLength / 1024).toFixed(1)} KB`
      : null;

  const modalNode = (
    <div
      {...getRtlLayoutAttrs(language)}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100090] flex items-center justify-center p-2 sm:p-5 bg-[#004AAD]/80 backdrop-blur-xs print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[92vh] max-h-[92dvh] bg-white rounded-2xl border-2 border-[#004AAD] shadow-2xl overflow-hidden flex flex-col text-[#004AAD] print:h-auto print:max-h-none print:border-0 print:rounded-none print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-4 sm:px-5 py-3 bg-[#004AAD] text-white flex flex-wrap items-center justify-between gap-2.5 shrink-0 border-b-2 border-white print:hidden">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <FileText className="w-5 h-5 shrink-0 text-white" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black truncate">{title}</h3>
                {isValidPdf ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white text-[#004AAD] text-[10px] font-black whitespace-nowrap">
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                    <span>{copy.verifiedPdfBadge}</span>
                    {sizeKbLabel ? (
                      <>
                        <span>•</span>
                        <bdi>{sizeKbLabel}</bdi>
                      </>
                    ) : null}
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] font-semibold opacity-95 truncate mt-0.5">
                {recordId ? (
                  <>
                    <bdi>{recordId}</bdi>
                    {recordName ? ' • ' : ''}
                  </>
                ) : null}
                {recordName ? <bdi>{recordName}</bdi> : null}
                {recordId || recordName ? ' • ' : null}
                <bdi className="font-mono">{fileName}</bdi>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white text-[#004AAD] border border-white text-xs font-black inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{copy.openRawPdf}</span>
              <span className="md:hidden">PDF</span>
            </a>
            <button
              type="button"
              onClick={() => {
                try {
                  window.print();
                } catch {
                  // ignore print dialog failures in restricted frames
                }
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white text-[#004AAD] border border-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{copy.printSheet}</span>
            </button>
            <button
              type="button"
              onClick={onDownload}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white text-[#004AAD] border border-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{copy.downloadPdf}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeBtn}
              className="px-2.5 py-1.5 rounded-xl bg-[#004AAD] text-white border-2 border-white text-xs font-black inline-flex items-center gap-1 cursor-pointer hover:bg-white hover:text-[#004AAD] transition-colors whitespace-nowrap"
            >
              <X className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{copy.closeBtn}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Printable A4 Document Preview Sheet */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-white p-3 sm:p-6 print:overflow-visible print:p-0">
          <article className="mx-auto max-w-[820px] bg-white border-2 border-[#004AAD] rounded-2xl shadow-lg overflow-hidden print:max-w-none print:rounded-none print:shadow-none print:border-[#004AAD]">
            {/* Document Letterhead */}
            <header className="px-4 sm:px-6 py-4 sm:py-5 bg-[#004AAD] text-white border-b-2 border-[#004AAD]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-white/30">
                <div>
                  <p className="text-[11px] font-black tracking-[0.14em] uppercase opacity-95">
                    {copy.orgHeader}
                  </p>
                  <h2 className="text-base sm:text-lg font-black mt-0.5">
                    {parentSheet
                      ? copy.parentSheetSubtitle
                      : tutorSheet
                      ? copy.tutorSheetSubtitle
                      : title}
                  </h2>
                </div>
                <div className="text-end">
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-white text-[#004AAD] text-xs font-black font-mono">
                    <bdi>{parentSheet?.shortId || tutorSheet?.shortId || recordId || 'DOC'}</bdi>
                  </span>
                </div>
              </div>

              {(parentSheet || tutorSheet) && (
                <div className="flex items-center gap-3.5 sm:gap-4">
                  <div className="rounded-2xl border-2 border-white overflow-hidden shrink-0 bg-white">
                    <UserAvatar
                      avatarUrl={parentSheet?.avatarUrl || tutorSheet?.avatarUrl}
                      name={parentSheet?.displayName || tutorSheet?.displayName || ''}
                      role={parentSheet ? 'parent' : 'tutor'}
                      size="accessible"
                      cover
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg sm:text-xl font-black leading-tight break-words">
                      <bdi>{parentSheet?.displayName || tutorSheet?.displayName}</bdi>
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white text-[#004AAD] text-xs font-black">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <bdi>{parentSheet?.statusLabel || tutorSheet?.statusLabel}</bdi>
                      </span>
                      {parentSheet ? (
                        <span className="text-xs font-bold opacity-95">
                          <bdi>{parentSheet.primaryPhone}</bdi>
                        </span>
                      ) : tutorSheet ? (
                        <span className="text-xs font-bold opacity-95">
                          <bdi>{tutorSheet.primaryPhone}</bdi>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}
            </header>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 bg-white">
              {/* PARENT DOCUMENT SHEET */}
              {parentSheet && (
                <>
                  {/* Preferred Contact Time Spotlight */}
                  <div className="rounded-xl border-2 border-[#004AAD] bg-[#004AAD] text-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Clock className="w-5 h-5 shrink-0 text-white" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-black uppercase tracking-wider opacity-95">
                          {parentTr.preferredContactTimeLabel}
                        </p>
                        <p className="text-sm sm:text-base font-black break-words mt-0.5">
                          <bdi>{parentSheet.preferredTime}</bdi>
                        </p>
                      </div>
                    </div>
                  </div>

                  <SheetSection title={parentTr.sectionParentContact}>
                    <SheetRow label={parentTr.parentIdLabel} value={parentSheet.shortId} emphasize />
                    <SheetRow label={parentTr.parentNameLabel} value={parentSheet.displayName} />
                    <SheetRow label={parentTr.studentNameLabel} value={parentSheet.studentName} />
                    <SheetRow label={parentTr.primaryPhoneLabel} value={parentSheet.primaryPhone} emphasize />
                    <SheetRow label={parentTr.secondaryPhoneLabel} value={parentSheet.secondaryPhone} emphasize />
                    <SheetRow label={parentTr.emailLabel} value={parentSheet.email} />
                    <SheetRow label={parentTr.telegramLabel} value={parentSheet.telegram} />
                    <SheetRow label={parentTr.cityLabel} value={parentSheet.city} />
                    <SheetRow label={parentTr.subcityLabel} value={parentSheet.subcity} />
                    <SheetRow label={parentTr.specificAreaLabel} value={parentSheet.area} />
                    <SheetRow label={parentTr.landmarkLabel} value={parentSheet.landmark} />
                    <SheetRow label={parentTr.addressLabel} value={parentSheet.fullLocation} />
                    <SheetRow label={parentTr.deliveryModeLabel} value={parentSheet.deliveryMode} />
                    <SheetRow label={parentTr.registeredAtLabel} value={parentSheet.registeredAt} />
                  </SheetSection>

                  <SheetSection title={parentTr.sectionStudentAcademic}>
                    <SheetRow label={step3Tr.curriculumTrackField} value={parentSheet.trackLabel} emphasize />
                    <SheetRow label={step3Tr.intlCurriculumField} value={parentSheet.intlCurriculum} />
                    <SheetRow label={step3Tr.selectedServicesField} value={parentSheet.selectedServices} emphasize />
                    <SheetRow label={step3Tr.unlistedServiceField} value={parentSheet.unlistedService} />
                    <SheetRow label={parentTr.gradeLabel} value={parentSheet.grades} />
                    <SheetRow label={parentTr.schoolLabel} value={parentSheet.school} />
                    <SheetRow label={parentTr.subjectsLabel} value={parentSheet.subjects} />
                    <SheetRow label={parentTr.specialNeedsLabel} value={parentSheet.specialNeeds} />
                  </SheetSection>

                  <SheetSection title={parentTr.sectionScheduleContact}>
                    <SheetRow label={parentTr.preferredContactTimeLabel} value={parentSheet.preferredTime} emphasize />
                    <SheetRow label={parentTr.preferredDaysLabel} value={parentSheet.preferredDays} />
                    <SheetRow label={parentTr.tutoringTimeSlotLabel} value={parentSheet.timeSlots} />
                    <SheetRow label={parentTr.sessionHoursLabel} value={parentSheet.sessionHours} />
                    <SheetRow label={parentTr.yearlyCommitmentLabel} value={parentSheet.commitment} />
                    <SheetRow label={parentTr.startDateLabel} value={parentSheet.startDate} />
                    <SheetRow label={parentTr.contactMethodsLabel} value={parentSheet.contactMethods} />
                  </SheetSection>

                  <SheetSection title={parentTr.sectionPaymentNotes}>
                    <SheetRow label={parentTr.paymentMethodLabel} value={parentSheet.paymentMethod} />
                    <SheetRow label={parentTr.transactionRefLabel} value={parentSheet.txRef} />
                    <SheetRow label={parentTr.monthlyFeeLabel} value={parentSheet.monthlyFee} />
                    <SheetRow label={parentTr.nextDueDateLabel} value={parentSheet.nextDueDate} />
                    <SheetRow label={parentTr.notesLabel} value={parentSheet.notes} />
                  </SheetSection>
                </>
              )}

              {/* TUTOR DOCUMENT SHEET */}
              {tutorSheet && (
                <>
                  {/* 15-Question Assessment Score Spotlight */}
                  <div className="rounded-xl border-2 border-[#004AAD] bg-[#004AAD] text-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Award className="w-5 h-5 shrink-0 text-white" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-black uppercase tracking-wider opacity-95">
                          {tutorTr.assessmentScoreLabel}
                        </p>
                        <p className="text-sm sm:text-base font-black break-words mt-0.5">
                          {tutorSheet.assessment.taken ? (
                            <bdi>
                              {tutorSheet.assessment.score} / {tutorSheet.assessment.maxScore} (
                              {tutorSheet.assessment.pct}% •{' '}
                              {tutorSheet.assessment.passed
                                ? tutorTr.assessmentPassed
                                : tutorTr.assessmentReview}
                              )
                              {tutorSheet.assessment.trackKey
                                ? ` | ${tutorSheet.assessment.trackKey}`
                                : ''}
                            </bdi>
                          ) : (
                            <bdi>{tutorTr.assessmentNotTaken}</bdi>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <SheetSection title={copy.tutorSecContact}>
                    <SheetRow label={tutorTr.idCol} value={tutorSheet.shortId} emphasize />
                    <SheetRow label={tutorTr.nameCol} value={tutorSheet.displayName} />
                    <SheetRow label={tutorTr.primaryPhoneLabel} value={tutorSheet.primaryPhone} emphasize />
                    <SheetRow label={tutorTr.secondaryPhoneLabel} value={tutorSheet.secondaryPhone} emphasize />
                    <SheetRow label={tutorTr.emailCol} value={tutorSheet.email} />
                    <SheetRow label={copy.tutorFieldTelegram} value={tutorSheet.telegram} />
                    <SheetRow label={copy.tutorFieldLocation} value={tutorSheet.location} />
                    <SheetRow label={copy.tutorFieldGenderReligion} value={tutorSheet.genderReligion} />
                    <SheetRow label={tutorTr.statusLabel} value={tutorSheet.statusLabel} />
                    <SheetRow label={copy.tutorFieldRegDate} value={tutorSheet.regDate} />
                  </SheetSection>

                  <SheetSection title={copy.tutorSecQuals}>
                    <SheetRow label={tutorTr.educationLabel} value={tutorSheet.education} emphasize />
                    <SheetRow label={copy.tutorFieldOfStudy} value={tutorSheet.fieldOfStudy} />
                    <SheetRow label={copy.tutorFieldStanding} value={tutorSheet.standing} />
                    <SheetRow label={tutorTr.subjectsLabel} value={tutorSheet.subjects} />
                    <SheetRow label={copy.tutorFieldTeachingScope} value={tutorSheet.teachingScope} />
                    <SheetRow label={copy.tutorFieldAvailability} value={tutorSheet.availability} />
                    <SheetRow label={copy.tutorFieldNatExp} value={tutorSheet.natExp} />
                    <SheetRow label={copy.tutorFieldIntlExp} value={tutorSheet.intlExp} />
                    <SheetRow label={copy.tutorFieldLeadership} value={tutorSheet.leadership} />
                    <SheetRow label={copy.tutorFieldLanguage} value={tutorSheet.languageProf} />
                    <SheetRow
                      label={copy.tutorFieldCompletedAt}
                      value={cleanDisplay(tutorSheet.assessment.completedAt, copy.notSpecified)}
                    />
                  </SheetSection>

                  <SheetSection title={copy.tutorSecCvBio}>
                    <div className="p-4 bg-white text-[#004AAD] text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap break-words">
                      <bdi>{tutorSheet.coverBio}</bdi>
                    </div>
                  </SheetSection>

                  <SheetSection
                    title={`${copy.tutorSecDocs} (${tutorSheet.linkedFiles.length})`}
                  >
                    {tutorSheet.linkedFiles.length > 0 ? (
                      tutorSheet.linkedFiles.map((f) => (
                        <SheetRow
                          key={f.id}
                          label={f.label}
                          value={`${f.fileName}${f.status ? ` [${f.status}]` : ''}`}
                        />
                      ))
                    ) : (
                      <div className="px-3.5 py-3 text-xs sm:text-sm font-semibold text-[#004AAD]">
                        {copy.tutorNoDocs}
                      </div>
                    )}
                  </SheetSection>
                </>
              )}

              {/* Generic fallback when previewData wasn't supplied */}
              {!parentSheet && !tutorSheet && (
                <div className="rounded-xl border-2 border-[#004AAD] p-6 text-center space-y-3 bg-white text-[#004AAD]">
                  <p className="text-sm font-black">{copy.missingDataFallback}</p>
                  <p className="text-xs font-mono font-bold">
                    <bdi>{fileName}</bdi>
                    {sizeKbLabel ? (
                      <>
                        {' • '}
                        <bdi>{sizeKbLabel}</bdi>
                      </>
                    ) : null}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{copy.openRawPdf}</span>
                    </a>
                    <button
                      type="button"
                      onClick={onDownload}
                      className="px-4 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{copy.downloadPdf}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Sheet Footer */}
              <footer className="pt-3 border-t-2 border-[#004AAD] flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#004AAD]">
                <span>{copy.officialRecordFooter}</span>
                <span className="font-mono">
                  <bdi>{fileName}</bdi>
                  {sizeKbLabel ? (
                    <>
                      {' • '}
                      <bdi>{sizeKbLabel}</bdi>
                    </>
                  ) : null}
                </span>
              </footer>
            </div>
          </article>
        </div>

        {/* Action & Notice Footer Bar */}
        <div className="px-4 py-2.5 bg-white border-t-2 border-[#004AAD] flex flex-wrap items-center justify-between gap-2 shrink-0 text-[#004AAD] print:hidden">
          <p className="text-[11px] font-bold flex items-center gap-1.5 min-w-0 flex-1">
            <Info className="w-4 h-4 shrink-0 text-[#004AAD]" />
            <span>{copy.previewNote}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-[#004AAD] text-white text-[11px] font-black inline-flex items-center gap-1 hover:opacity-90 transition-opacity"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{copy.openRawPdf}</span>
            </a>
            <button
              type="button"
              onClick={onDownload}
              className="px-3 py-1.5 rounded-lg bg-white text-[#004AAD] border-2 border-[#004AAD] text-[11px] font-black inline-flex items-center gap-1 cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{copy.downloadPdf}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' && document.body
    ? createPortal(modalNode, document.body)
    : modalNode;
};

export default InAppPdfPreviewModal;
