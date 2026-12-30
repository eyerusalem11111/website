import type { SupportedLanguage } from '../types';

export interface ParentStep3Translations {
  servicesHeader: string;
  servicesSubDesc: string;
  curriculumTrackLabel: string;
  nationalTrackTitle: string;
  nationalTrackDesc: string;
  intlTrackTitle: string;
  intlTrackDesc: string;
  nationalGradesLabel: string;
  selectIntlCurrLabel: string;
  intlGradesLabelFor: (currName: string) => string;
  otherServiceLabel: string;
  otherServicePlaceholder: string;
  deliveryModeLabel: string;
  defaultDeliveryMode: string;
  otherLanguageLabel: string;
  otherLanguagePlaceholder: string;
  curriculumTrackField: string;
  selectedServicesField: string;
  intlCurriculumField: string;
  unlistedServiceField: string;
  nationalTrackName: string;
  intlTrackName: string;
  timeBlockLabels: Record<'Morning' | 'Afternoon' | 'Evening' | 'Other', string>;
}

const EN: ParentStep3Translations = {
  servicesHeader: 'Services & Categories',
  servicesSubDesc: 'Please select all required categories and sub-items:',
  curriculumTrackLabel: 'Curriculum Track',
  nationalTrackTitle: '1. National Curriculum',
  nationalTrackDesc: 'Ethiopian national education system and national exam preparation',
  intlTrackTitle: '2. International Curriculum / Check-point',
  intlTrackDesc: 'British, American, IB, and international school programs',
  nationalGradesLabel: 'Ethiopian National Grades & Exam Prep:',
  selectIntlCurrLabel: 'Select International Curriculum:',
  intlGradesLabelFor: (name) => `${name} Grades & Year Levels:`,
  otherServiceLabel: 'Other Service Not Listed (Please specify):',
  otherServicePlaceholder: 'Describe any unlisted service, coaching, or specialized academic requirement...',
  deliveryModeLabel: 'Delivery Mode',
  defaultDeliveryMode: "In-Person / Physical: Tutors go to the student's home",
  otherLanguageLabel: 'Other Language (Please specify):',
  otherLanguagePlaceholder: 'e.g. Spanish, Portuguese, Japanese...',
  curriculumTrackField: 'Curriculum Track',
  selectedServicesField: 'Selected Services & Categories',
  intlCurriculumField: 'Selected International Curriculum',
  unlistedServiceField: 'Other Unlisted Service',
  nationalTrackName: 'National Curriculum',
  intlTrackName: 'International Curriculum / Check-point',
  timeBlockLabels: {
    Morning: 'Morning',
    Afternoon: 'Afternoon',
    Evening: 'Evening',
    Other: 'Other',
  },
};

const AM: ParentStep3Translations = {
  servicesHeader: 'የአገልግሎት ዘርፎችና ንዑስ ክፍሎች',
  servicesSubDesc: 'እባክዎ የሚፈልጉትን ምድብና ንዑስ ክፍሎች ይምረጡ፡',
  curriculumTrackLabel: 'የትምህርት ካሪኩለም ዓይነት',
  nationalTrackTitle: '1. መደበኛ ካሪኩለም',
  nationalTrackDesc: 'ኢትዮጵያዊ የትምህርት ስርዓት እና የሀገር አቀፍ ፈተናዎች',
  intlTrackTitle: '2. ኢንተርናሽናል ካሪኩለም / ቼክፖይንት',
  intlTrackDesc: 'ብሪቲሽ፣ አሜሪካን፣ አይቢ እና ዓለም አቀፍ መርሃ ግብሮች',
  nationalGradesLabel: 'የኢትዮጵያ መደበኛ የክፍል ደረጃዎች እና የፈተና ዝግጅት፡',
  selectIntlCurrLabel: 'ዓለም አቀፍ የካሪኩለም ማዕቀፍ ይምረጡ፡',
  intlGradesLabelFor: (name) => `የ${name} የክፍል/ዓመት ደረጃዎች፡`,
  otherServiceLabel: 'ሌላ ያልተዘረዘረ አገልግሎት (እባክዎ ይግለጹ)፡',
  otherServicePlaceholder: 'ያልተዘረዘረ አገልግሎት ወይም ልዩ የትምህርት ፍላጎት ይግለጹ...',
  deliveryModeLabel: 'የትምህርት አሰጣጥ ዘዴ',
  defaultDeliveryMode: 'በአካል፡ መምህራን ቤትዎ ድረስ በመምጣት',
  otherLanguageLabel: 'ሌላ ቋንቋ (እባክዎ ይግለጹ)፡',
  otherLanguagePlaceholder: 'ለምሳሌ፡ ስፓንኛ፣ ፖርቱጋልኛ፣ ጃፓንኛ...',
  curriculumTrackField: 'የካሪኩለም መንገድ',
  selectedServicesField: 'የተመረጡ አገልግሎቶችና ዘርፎች',
  intlCurriculumField: 'የተመረጠ ዓለም አቀፍ ካሪኩለም',
  unlistedServiceField: 'ሌላ ያልተዘረዘረ አገልግሎት',
  nationalTrackName: 'መደበኛ ካሪኩለም (National Curriculum)',
  intlTrackName: 'ኢንተርናሽናል ካሪኩለም (International Curriculum / Check-point)',
  timeBlockLabels: {
    Morning: 'ጠዋት',
    Afternoon: 'ከሰዓት',
    Evening: 'ምሽት',
    Other: 'ሌላ',
  },
};

const OM: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'Tajaajiloota fi Ramaddiiwwan',
  servicesSubDesc: 'Maaloo ramaddiiwwanii fi gosoota tajaajilaa barbaaddan filadhaa:',
  curriculumTrackLabel: 'Sirna Barnootaa',
  nationalTrackTitle: '1. Sirna Barnootaa Biyyaalessaa',
  nationalTrackDesc: 'Sirna barnootaa Itoophiyaa fi qophii qormaata biyyaalessaa',
  intlTrackTitle: '2. Sirna Barnootaa Idil-addunyaa / Check-point',
  intlTrackDesc: 'Sagantaalee Biritish, Ameerikaa, IB fi idil-addunyaa',
  nationalGradesLabel: 'Sadarkaa Kutaa Biyyaalessaa fi Qophii Qormaataa:',
  selectIntlCurrLabel: 'Sirna Barnootaa Idil-addunyaa Filadhaa:',
  intlGradesLabelFor: (name) => `Sadarkaa Kutaa ${name}:`,
  otherServiceLabel: 'Tajaajila Biraa Hin Tarreeffamne (Ibsaa):',
  curriculumTrackField: 'Sirna Barnootaa',
  selectedServicesField: 'Tajaajiloota Filataman',
  intlCurriculumField: 'Sirna Barnootaa Idil-addunyaa Filatame',
  timeBlockLabels: { Morning: 'Ganama', Afternoon: 'Waaree booda', Evening: 'Galgala', Other: 'Kan biraa' },
};

const TI: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'ኣገልግሎታትን ምድባትን',
  servicesSubDesc: 'በጃኹም ዘድልዩኹም ምድባትን ንኡስ ክፍልታትን ምረጹ:',
  curriculumTrackLabel: 'ዓይነት ስርዓተ ትምህርቲ',
  nationalTrackTitle: '1. ሃገራዊ ስርዓተ ትምህርቲ',
  nationalTrackDesc: 'ስርዓተ ትምህርቲ ኢትዮጵያን ምድላው ሃገራዊ ፈተናን',
  intlTrackTitle: '2. ዓለምለኻዊ ስርዓተ ትምህርቲ / Check-point',
  intlTrackDesc: 'ብሪቲሽ፣ ኣመሪካዊ፣ IB ከምኡውን ዓለምለኻዊ መደባት',
  nationalGradesLabel: 'ሃገራዊ ደረጃታት ክፍሊን ምድላው ፈተናን:',
  selectIntlCurrLabel: 'ዓለምለኻዊ ስርዓተ ትምህርቲ ምረጹ:',
  intlGradesLabelFor: (name) => `ደረጃታት ክፍሊ ${name}:`,
  curriculumTrackField: 'ስርዓተ ትምህርቲ',
  selectedServicesField: 'ዝተመርጹ ኣገልግሎታት',
  intlCurriculumField: 'ዝተመርጸ ዓለምለኻዊ ስርዓተ ትምህርቲ',
  timeBlockLabels: { Morning: 'ንግሆ', Afternoon: 'ድሕሪ ቀትሪ', Evening: 'ምሸት', Other: 'ካልእ' },
};

const SO: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'Adeegyada & Qaybaha',
  servicesSubDesc: 'Fadlan dooro dhammaan qaybaha iyo adeegyada loo baahan yahay:',
  curriculumTrackLabel: 'Nooca Manhajka',
  nationalTrackTitle: '1. Manhajka Qaranka',
  nationalTrackDesc: 'Nidaamka waxbarashada Itoobiya iyo diyaarinta imtixaanka qaranka',
  intlTrackTitle: '2. Manhajka Caalamiga ah / Check-point',
  intlTrackDesc: 'Barnaamijyada British, American, IB, iyo dugsiyada caalamiga ah',
  nationalGradesLabel: 'Fasalada Qaranka Itoobiya & Diyaarinta Imtixaanka:',
  selectIntlCurrLabel: 'Dooro Manhajka Caalamiga ah:',
  intlGradesLabelFor: (name) => `Fasalada & Heerarka ${name}:`,
  curriculumTrackField: 'Nooca Manhajka',
  selectedServicesField: 'Adeegyada La Doortay',
  intlCurriculumField: 'Manhajka Caalamiga ah ee La Doortay',
  timeBlockLabels: { Morning: 'Subax', Afternoon: 'Galab', Evening: 'Fiid', Other: 'Kale' },
};

const AR: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'الخدمات والفئات',
  servicesSubDesc: 'يرجى تحديد جميع الفئات والخدمات المطلوبة:',
  curriculumTrackLabel: 'مسار المنهج الدراسي',
  nationalTrackTitle: '1. المنهج الوطني',
  nationalTrackDesc: 'النظام التعليمي الوطني الإثيوبي والتحضير للاختبارات الوطنية',
  intlTrackTitle: '2. المنهج الدولي / Check-point',
  intlTrackDesc: 'البرامج البريطانية والأمريكية و IB والمدارس الدولية',
  nationalGradesLabel: 'الصفوف الوطنية الإثيوبية والتحضير للاختبارات:',
  selectIntlCurrLabel: 'اختر المنهج الدولي:',
  intlGradesLabelFor: (name) => `صفوف ومستويات ${name}:`,
  otherServiceLabel: 'خدمة أخرى غير مدرجة (يرجى التوضيح):',
  otherServicePlaceholder: 'صف أي خدمة أو متطلب أكاديمي إضافي...',
  deliveryModeLabel: 'نمط تقديم الدروس',
  defaultDeliveryMode: 'حضوري: ينتقل المعلم إلى منزل الطالب',
  otherLanguageLabel: 'لغة أخرى (يرجى التوضيح):',
  otherLanguagePlaceholder: 'مثال: الإسبانية، البرتغالية، اليابانية...',
  curriculumTrackField: 'مسار المنهج',
  selectedServicesField: 'الخدمات والفئات المختارة',
  intlCurriculumField: 'المنهج الدولي المختار',
  unlistedServiceField: 'خدمة أخرى غير مدرجة',
  nationalTrackName: 'المنهج الوطني',
  intlTrackName: 'المنهج الدولي / Check-point',
  timeBlockLabels: { Morning: 'صباحاً', Afternoon: 'ظهراً / عصراً', Evening: 'مساءً', Other: 'أخرى' },
};

const FR: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'Services et catégories',
  servicesSubDesc: 'Veuillez sélectionner toutes les catégories et sous-options requises :',
  curriculumTrackLabel: 'Programme scolaire',
  nationalTrackTitle: '1. Programme national',
  nationalTrackDesc: 'Système éducatif éthiopien et préparation aux examens nationaux',
  intlTrackTitle: '2. Programme international / Check-point',
  intlTrackDesc: 'Programmes britannique, américain, IB et écoles internationales',
  nationalGradesLabel: 'Niveaux nationaux éthiopiens et préparation aux examens :',
  selectIntlCurrLabel: 'Sélectionner le programme international :',
  intlGradesLabelFor: (name) => `Niveaux et années (${name}) :`,
  otherServiceLabel: 'Autre service non listé (veuillez préciser) :',
  curriculumTrackField: 'Programme scolaire',
  selectedServicesField: 'Services et catégories sélectionnés',
  intlCurriculumField: 'Programme international sélectionné',
  timeBlockLabels: { Morning: 'Matin', Afternoon: 'Après-midi', Evening: 'Soir', Other: 'Autre' },
};

const ES: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'Servicios y categorías',
  servicesSubDesc: 'Seleccione todas las categorías y subopciones requeridas:',
  curriculumTrackLabel: 'Plan de estudios',
  nationalTrackTitle: '1. Currículo nacional',
  nationalTrackDesc: 'Sistema educativo nacional de Etiopía y preparación de exámenes',
  intlTrackTitle: '2. Currículo internacional / Check-point',
  intlTrackDesc: 'Programas británico, americano, IB y colegios internacionales',
  nationalGradesLabel: 'Grados nacionales de Etiopía y preparación de exámenes:',
  selectIntlCurrLabel: 'Seleccionar currículo internacional:',
  intlGradesLabelFor: (name) => `Grados y niveles (${name}):`,
  otherServiceLabel: 'Otro servicio no listado (especifique):',
  curriculumTrackField: 'Plan de estudios',
  selectedServicesField: 'Servicios y categorías seleccionados',
  intlCurriculumField: 'Currículo internacional seleccionado',
  timeBlockLabels: { Morning: 'Mañana', Afternoon: 'Tarde', Evening: 'Noche', Other: 'Otro' },
};

const DE: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'Dienstleistungen & Kategorien',
  servicesSubDesc: 'Bitte wählen Sie alle gewünschten Kategorien und Unterpunkte aus:',
  curriculumTrackLabel: 'Lehrplan / Track',
  nationalTrackTitle: '1. Nationales Curriculum',
  nationalTrackDesc: 'Äthiopisches Bildungssystem und Prüfungsvorbereitung',
  intlTrackTitle: '2. Internationales Curriculum / Check-point',
  intlTrackDesc: 'Britische, amerikanische, IB- und internationale Programme',
  nationalGradesLabel: 'Nationale Klassenstufen & Prüfungsvorbereitung:',
  selectIntlCurrLabel: 'Internationales Curriculum wählen:',
  intlGradesLabelFor: (name) => `Klassen- & Jahrgangsstufen (${name}):`,
  otherServiceLabel: 'Sonstiger Service (bitte angeben):',
  curriculumTrackField: 'Lehrplan / Track',
  selectedServicesField: 'Ausgewählte Services & Kategorien',
  intlCurriculumField: 'Ausgewähltes internationales Curriculum',
  timeBlockLabels: { Morning: 'Morgen', Afternoon: 'Nachmittag', Evening: 'Abend', Other: 'Andere' },
};

const ZH: ParentStep3Translations = {
  ...EN,
  servicesHeader: '服务与类别',
  servicesSubDesc: '请选择所有需要的服务类别和子项目：',
  curriculumTrackLabel: '课程体系',
  nationalTrackTitle: '1. 国家课程',
  nationalTrackDesc: '埃塞俄比亚国家教育体系与全国考试辅导',
  intlTrackTitle: '2. 国际课程 / Check-point',
  intlTrackDesc: '英国、美国、IB 及国际学校课程',
  nationalGradesLabel: '埃塞俄比亚国家年级与考试辅导：',
  selectIntlCurrLabel: '选择国际课程：',
  intlGradesLabelFor: (name) => `${name} 年级与学段：`,
  otherServiceLabel: '其他未列出服务（请说明）：',
  curriculumTrackField: '课程体系',
  selectedServicesField: '已选服务与类别',
  intlCurriculumField: '已选国际课程',
  timeBlockLabels: { Morning: '上午', Afternoon: '下午', Evening: '晚上', Other: '其他' },
};

const SW: ParentStep3Translations = {
  ...EN,
  servicesHeader: 'Huduma na Aina',
  servicesSubDesc: 'Tafadhali chagua aina na huduma zote zinazohitajika:',
  curriculumTrackLabel: 'Mtaala wa Elimu',
  nationalTrackTitle: '1. Mtaala wa Kitaifa',
  nationalTrackDesc: 'Mfumo wa elimu wa Ethiopia na maandalizi ya mitihani ya kitaifa',
  intlTrackTitle: '2. Mtaala wa Kimataifa / Check-point',
  intlTrackDesc: 'Programu za Kiingereza, Marekani, IB, na shule za kimataifa',
  nationalGradesLabel: 'Madarasa ya Kitaifa na Maandalizi ya Mitihani:',
  selectIntlCurrLabel: 'Chagua Mtaala wa Kimataifa:',
  intlGradesLabelFor: (name) => `Madarasa na Viwango (${name}):`,
  otherServiceLabel: 'Huduma Nyingine Isiyoorodheshwa (tafadhali fafanua):',
  curriculumTrackField: 'Mtaala wa Elimu',
  selectedServicesField: 'Huduma Zilizochaguliwa',
  intlCurriculumField: 'Mtaala wa Kimataifa Uliochaguliwa',
  timeBlockLabels: { Morning: 'Asubuhi', Afternoon: 'Mchana', Evening: 'Jioni', Other: 'Nyingine' },
};

const MAP: Record<SupportedLanguage, ParentStep3Translations> = {
  en: EN,
  am: AM,
  om: OM,
  ti: TI,
  so: SO,
  ar: AR,
  fr: FR,
  es: ES,
  de: DE,
  zh: ZH,
  sw: SW,
};

export function getParentStep3Translations(language?: SupportedLanguage): ParentStep3Translations {
  return MAP[language || 'en'] || EN;
}
