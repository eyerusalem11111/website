import type { SupportedLanguage } from '../types';

export interface RegisteredParentsTranslations {
  addParentBtn: string;
  detailsBtn: string;
  viewPdfBtn: string;
  downloadPdfBtn: string;
  editParentBtn: string;
  deleteParentBtn: string;
  createParentBtn: string;
  saveParentBtn: string;
  cancelBtn: string;
  closeBtn: string;
  addParentTitle: string;
  editParentTitle: string;
  detailModalTitle: string;
  preferredContactTimeLabel: string;
  preferredContactTimeShort: string;
  tutoringTimeSlotLabel: string;
  preferredDaysLabel: string;
  contactMethodsLabel: string;
  notSpecified: string;
  sectionParentContact: string;
  sectionStudentAcademic: string;
  sectionScheduleContact: string;
  sectionPaymentNotes: string;
  parentIdLabel: string;
  parentNameLabel: string;
  studentNameLabel: string;
  primaryPhoneLabel: string;
  secondaryPhoneLabel: string;
  primaryPhoneShort: string;
  secondaryPhoneShort: string;
  notProvided: string;
  emailLabel: string;
  telegramLabel: string;
  cityLabel: string;
  subcityLabel: string;
  specificAreaLabel: string;
  landmarkLabel: string;
  addressLabel: string;
  deliveryModeLabel: string;
  gradeLabel: string;
  schoolLabel: string;
  subjectsLabel: string;
  curriculumLabel: string;
  specialNeedsLabel: string;
  startDateLabel: string;
  sessionHoursLabel: string;
  yearlyCommitmentLabel: string;
  paymentMethodLabel: string;
  transactionRefLabel: string;
  monthlyFeeLabel: string;
  nextDueDateLabel: string;
  statusLabel: string;
  notesLabel: string;
  registeredAtLabel: string;
  customContactTimePlaceholder: string;
  pdfReadyNotice: string;
  pdfRefreshedNotice: string;
  pdfGeneratedToast: string;
  pdfErrorToast: string;
  parentCreatedToast: string;
  parentUpdatedToast: string;
  parentDeletedToast: string;
  deleteConfirmTitle: string;
  deleteConfirmMessage: string;
  searchPlaceholder: string;
  emptyState: string;
  pdfPreviewTitle: string;
  openInViewerBtn: string;
}

const EN: RegisteredParentsTranslations = {
  addParentBtn: 'Add Parent',
  detailsBtn: 'Details',
  viewPdfBtn: 'View PDF',
  downloadPdfBtn: 'Download PDF',
  editParentBtn: 'Edit',
  deleteParentBtn: 'Delete',
  createParentBtn: 'Create Parent Record',
  saveParentBtn: 'Save & Refresh PDF',
  cancelBtn: 'Cancel',
  closeBtn: 'Close',
  addParentTitle: 'Add Registered Parent',
  editParentTitle: 'Edit Parent Registration Details',
  detailModalTitle: 'Parent Registration Detail & PDF Record',
  preferredContactTimeLabel: 'Preferred Contact Time (Best Time to Reach)',
  preferredContactTimeShort: 'Contact Time',
  tutoringTimeSlotLabel: 'Preferred Tutoring Time Slot',
  preferredDaysLabel: 'Preferred Tutoring Days',
  contactMethodsLabel: 'Preferred Contact Method',
  notSpecified: 'Not specified',
  sectionParentContact: 'Parent & Contact Information',
  sectionStudentAcademic: 'Student & Academic Profile',
  sectionScheduleContact: 'Schedule & Preferred Contact Time',
  sectionPaymentNotes: 'Payment Plan & Notes',
  parentIdLabel: 'Parent ID',
  parentNameLabel: 'Parent Full Name',
  studentNameLabel: 'Student Full Name',
  primaryPhoneLabel: 'Primary Phone',
  secondaryPhoneLabel: 'Secondary Phone',
  primaryPhoneShort: 'Primary',
  secondaryPhoneShort: 'Secondary',
  notProvided: 'Not provided',
  emailLabel: 'Email Address',
  telegramLabel: 'Telegram Handle',
  cityLabel: 'City / Region',
  subcityLabel: 'Subcity / Zone',
  specificAreaLabel: 'Specific Area',
  landmarkLabel: 'Landmark',
  addressLabel: 'Full Address / Region',
  deliveryModeLabel: 'Delivery Mode',
  gradeLabel: 'Grade Level',
  schoolLabel: 'Current School',
  subjectsLabel: 'Requested Subjects',
  curriculumLabel: 'Curriculum / Programs',
  specialNeedsLabel: 'Special Needs Support',
  startDateLabel: 'Preferred Start Date',
  sessionHoursLabel: 'Hours per Day / Tier',
  yearlyCommitmentLabel: 'Plan Commitment',
  paymentMethodLabel: 'Payment Method',
  transactionRefLabel: 'Transaction Reference',
  monthlyFeeLabel: 'Monthly Fee (ETB)',
  nextDueDateLabel: 'Next Due Date',
  statusLabel: 'Status',
  notesLabel: 'Additional Notes',
  registeredAtLabel: 'Registration Date',
  customContactTimePlaceholder: 'Custom preferred contact time (e.g. Weekdays 4:00 - 6:00 PM)',
  pdfReadyNotice: 'Dynamic PDF record is generated live from all saved parent registration fields.',
  pdfRefreshedNotice: 'Parent details updated and PDF snapshot refreshed.',
  pdfGeneratedToast: 'Parent registration PDF downloaded.',
  pdfErrorToast: 'Could not generate parent registration PDF.',
  parentCreatedToast: 'Parent registration created and PDF record ready.',
  parentUpdatedToast: 'Parent registration updated and PDF refreshed.',
  parentDeletedToast: 'Parent registration deleted and cached PDF cleared.',
  deleteConfirmTitle: 'Delete Parent Registration',
  deleteConfirmMessage: 'Delete this parent record and clear its cached PDF? This action cannot be undone.',
  searchPlaceholder: 'Search parent ID, name, student, phone, email, or contact time...',
  emptyState: 'No registered parents found.',
  pdfPreviewTitle: 'Parent Registration PDF Preview',
  openInViewerBtn: 'Open PDF Preview',
};

const AM: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'ወላጅ ጨምር',
  detailsBtn: 'ዝርዝር',
  viewPdfBtn: 'PDF እይ',
  downloadPdfBtn: 'PDF አውርድ',
  editParentBtn: 'አርትዕ',
  deleteParentBtn: 'ሰርዝ',
  createParentBtn: 'የወላጅ መዝገብ ፍጠር',
  saveParentBtn: 'አስቀምጥ እና PDF አድስ',
  cancelBtn: 'ሰርዝ',
  closeBtn: 'ዝጋ',
  addParentTitle: 'የተመዘገበ ወላጅ ጨምር',
  editParentTitle: 'የወላጅ ምዝገባ ዝርዝር አርትዕ',
  detailModalTitle: 'የወላጅ ምዝገባ ዝርዝር እና PDF መዝገብ',
  preferredContactTimeLabel: 'የተመረጠ የመገናኛ ሰዓት',
  preferredContactTimeShort: 'የመገናኛ ሰዓት',
  tutoringTimeSlotLabel: 'የትምህርት ሰዓት ምርጫ',
  preferredDaysLabel: 'የትምህርት ቀናት',
  contactMethodsLabel: 'የመገናኛ መንገድ',
  notSpecified: 'አልተገለጸም',
  sectionParentContact: 'የወላጅ እና የመገናኛ መረጃ',
  sectionStudentAcademic: 'የተማሪ እና የትምህርት መረጃ',
  sectionScheduleContact: 'መርሃ ግብር እና የመገናኛ ሰዓት',
  sectionPaymentNotes: 'የክፍያ እቅድ እና ማስታወሻዎች',
  parentIdLabel: 'የወላጅ መለያ',
  parentNameLabel: 'የወላጅ ሙሉ ስም',
  studentNameLabel: 'የተማሪ ሙሉ ስም',
  primaryPhoneLabel: 'ዋና ስልክ',
  secondaryPhoneLabel: 'ተጨማሪ ስልክ',
  primaryPhoneShort: 'ዋና',
  secondaryPhoneShort: 'ተጨማሪ',
  notProvided: 'አልተሰጠም',
  emailLabel: 'ኢሜይል',
  addressLabel: 'አድራሻ / ክልል',
  gradeLabel: 'ክፍል',
  schoolLabel: 'ትምህርት ቤት',
  subjectsLabel: 'የተጠየቁ ትምህርቶች',
  statusLabel: 'ሁኔታ',
  notesLabel: 'ተጨማሪ ማስታወሻዎች',
  pdfGeneratedToast: 'የወላጅ ምዝገባ PDF ወርዷል።',
  parentCreatedToast: 'የወላጅ መዝገብ ተፈጥሮ PDF ተዘጋጅቷል።',
  parentUpdatedToast: 'የወላጅ መዝገብ ተዘምኖ PDF ታድሷል።',
  parentDeletedToast: 'የወላጅ መዝገብ እና PDF ተሰርዘዋል።',
  deleteConfirmTitle: 'የወላጅ ምዝገባ ሰርዝ',
  emptyState: 'ምንም የተመዘገቡ ወላጆች አልተገኙም።',
  pdfPreviewTitle: 'የወላጅ ምዝገባ PDF ቅድመ-እይታ',
};

const OM: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'Maatii Dabali',
  detailsBtn: 'Balʼina',
  viewPdfBtn: 'PDF Ilaali',
  downloadPdfBtn: 'PDF Buusi',
  editParentBtn: 'Gulaali',
  deleteParentBtn: 'Haqi',
  createParentBtn: 'Galmee Maatii Uumi',
  saveParentBtn: 'Olkaaʼi & PDF Haaromsi',
  cancelBtn: 'Dhiisi',
  closeBtn: 'Cufi',
  addParentTitle: 'Maatii Galmaaʼe Dabali',
  editParentTitle: 'Balʼina Galmee Maatii Gulaali',
  detailModalTitle: 'Balʼina Galmee Maatii fi PDF',
  preferredContactTimeLabel: 'Yeroo Quunnamtii Filatame',
  preferredContactTimeShort: 'Yeroo Quunnamtii',
  tutoringTimeSlotLabel: 'Yeroo Barnootaa Filatame',
  preferredDaysLabel: 'Guyyoota Barnootaa',
  contactMethodsLabel: 'Karaa Quunnamtii',
  notSpecified: 'Hin ibsamne',
  sectionParentContact: 'Odeeffannoo Maatii fi Quunnamtii',
  sectionStudentAcademic: 'Odeeffannoo Barataa fi Barnootaa',
  sectionScheduleContact: 'Sagantaa fi Yeroo Quunnamtii',
  sectionPaymentNotes: 'Karoora Kaffaltii fi Yaadannoo',
  parentIdLabel: 'ID Maatii',
  parentNameLabel: 'Maqaa Guutuu Maatii',
  studentNameLabel: 'Maqaa Guutuu Barataa',
  primaryPhoneLabel: 'Bilbila Jalqabaa',
  secondaryPhoneLabel: 'Bilbila Lammaffaa',
  primaryPhoneShort: 'Jalqabaa',
  secondaryPhoneShort: 'Lammaffaa',
  notProvided: 'Hin kennamne',
  emailLabel: 'Imeelii',
  statusLabel: 'Haala',
  emptyState: 'Maatiin galmaaʼe hin argamne.',
};

const TI: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'ወላዲ ወስኽ',
  detailsBtn: 'ዝርዝር',
  viewPdfBtn: 'PDF ርአ',
  downloadPdfBtn: 'PDF ኣውርድ',
  editParentBtn: 'ኣርም',
  deleteParentBtn: 'ሰርዝ',
  createParentBtn: 'መዝገብ ወላዲ ፍጠር',
  saveParentBtn: 'ዓቅብን PDF ኣሐድስን',
  cancelBtn: 'ሰርዝ',
  closeBtn: 'ዕጾ',
  addParentTitle: 'ዝተመዝገበ ወላዲ ወስኽ',
  editParentTitle: 'ዝርዝር ምዝገባ ወላዲ ኣርም',
  detailModalTitle: 'ዝርዝር ምዝገባ ወላዲን PDFን',
  preferredContactTimeLabel: 'ዝተመርጸ ሰዓት ርክብ',
  preferredContactTimeShort: 'ሰዓት ርክብ',
  tutoringTimeSlotLabel: 'ሰዓት ትምህርቲ',
  preferredDaysLabel: 'መዓልታት ትምህርቲ',
  contactMethodsLabel: 'ኣገባብ ርክብ',
  notSpecified: 'ኣይተገልጸን',
  sectionParentContact: 'ሓበሬታ ወላድን ርክብን',
  sectionStudentAcademic: 'ሓበሬታ ተምሃራይን ትምህርትን',
  sectionScheduleContact: 'መደብን ሰዓት ርክብን',
  sectionPaymentNotes: 'መደብ ክፍሊትን መዘክርን',
  parentIdLabel: 'መለለዪ ወላዲ',
  primaryPhoneShort: 'ቀዳማይ',
  secondaryPhoneShort: 'ካልኣይ',
  notProvided: 'ኣይተዋህበን',
  statusLabel: 'ኩነታት',
  emptyState: 'ዝተመዝገቡ ወለዲ ኣይተረኽቡን።',
};

const SO: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'Ku dar Waalid',
  detailsBtn: 'Faahfaahin',
  viewPdfBtn: 'Eeg PDF',
  downloadPdfBtn: 'Soo deji PDF',
  editParentBtn: 'Wax ka beddel',
  deleteParentBtn: 'Tirtir',
  createParentBtn: 'Abuur Diiwaan Waalid',
  saveParentBtn: 'Keydi & Cusbooneysii PDF',
  cancelBtn: 'Jooji',
  closeBtn: 'Xir',
  addParentTitle: 'Ku dar Waalid Diiwaangashan',
  editParentTitle: 'Wax ka beddel Diiwaanka Waalidka',
  detailModalTitle: 'Faahfaahinta Diiwaanka Waalidka & PDF',
  preferredContactTimeLabel: 'Waqtiga La Doorbiday ee Xiriirka',
  preferredContactTimeShort: 'Waqtiga Xiriirka',
  tutoringTimeSlotLabel: 'Waqtiga Waxbarashada',
  preferredDaysLabel: 'Maalmaha Waxbarashada',
  contactMethodsLabel: 'Habka Xiriirka',
  notSpecified: 'Lama sheegin',
  sectionParentContact: 'Macluumaadka Waalidka & Xiriirka',
  sectionStudentAcademic: 'Macluumaadka Ardayga & Waxbarashada',
  sectionScheduleContact: 'Jadwalka & Waqtiga Xiriirka',
  sectionPaymentNotes: 'Qorshaha Lacag-bixinta & Xusuusin',
  statusLabel: 'Xaalad',
  primaryPhoneShort: 'Kowaad',
  secondaryPhoneShort: 'Labaad',
  notProvided: 'Lama bixin',
  emptyState: 'Lama helin waalidiin diiwaangashan.',
};

const AR: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'إضافة ولي أمر',
  detailsBtn: 'التفاصيل',
  viewPdfBtn: 'عرض PDF',
  downloadPdfBtn: 'تحميل PDF',
  editParentBtn: 'تعديل',
  deleteParentBtn: 'حذف',
  createParentBtn: 'إنشاء سجل ولي أمر',
  saveParentBtn: 'حفظ وتحديث PDF',
  cancelBtn: 'إلغاء',
  closeBtn: 'إغلاق',
  addParentTitle: 'إضافة ولي أمر مسجل',
  editParentTitle: 'تعديل بيانات تسجيل ولي الأمر',
  detailModalTitle: 'تفاصيل تسجيل ولي الأمر وملف PDF',
  preferredContactTimeLabel: 'وقت التواصل المفضل',
  preferredContactTimeShort: 'وقت التواصل',
  tutoringTimeSlotLabel: 'فترة الدروس المفضلة',
  preferredDaysLabel: 'الأيام المفضلة',
  contactMethodsLabel: 'طريقة التواصل المفضلة',
  notSpecified: 'غير محدد',
  sectionParentContact: 'بيانات ولي الأمر والتواصل',
  sectionStudentAcademic: 'بيانات الطالب والملف الدراسي',
  sectionScheduleContact: 'الجدول الزمني ووقت التواصل المفضل',
  sectionPaymentNotes: 'خطة الدفع والملاحظات',
  parentIdLabel: 'معرف ولي الأمر',
  parentNameLabel: 'اسم ولي الأمر الكامل',
  studentNameLabel: 'اسم الطالب الكامل',
  primaryPhoneLabel: 'الهاتف الأساسي',
  secondaryPhoneLabel: 'الهاتف الثانوي',
  primaryPhoneShort: 'أساسي',
  secondaryPhoneShort: 'ثانوي',
  notProvided: 'غير متوفر',
  emailLabel: 'البريد الإلكتروني',
  telegramLabel: 'معرف تيليجرام',
  addressLabel: 'العنوان / المنطقة',
  deliveryModeLabel: 'نمط التدريس',
  gradeLabel: 'الصف الدراسي',
  schoolLabel: 'المدرسة الحالية',
  subjectsLabel: 'المواد المطلوبة',
  curriculumLabel: 'المنهج / البرامج',
  paymentMethodLabel: 'طريقة الدفع',
  transactionRefLabel: 'مرجع المعاملة',
  monthlyFeeLabel: 'الرسوم الشهرية (ETB)',
  statusLabel: 'الحالة',
  notesLabel: 'ملاحظات إضافية',
  pdfGeneratedToast: 'تم تحميل ملف PDF لولي الأمر.',
  parentCreatedToast: 'تم إنشاء سجل ولي الأمر وتجهيز PDF.',
  parentUpdatedToast: 'تم تحديث السجل وتحديث ملف PDF.',
  parentDeletedToast: 'تم حذف سجل ولي الأمر ومسح ملف PDF المؤقت.',
  deleteConfirmTitle: 'حذف سجل ولي الأمر',
  emptyState: 'لا يوجد أولياء أمور مسجلون.',
  pdfPreviewTitle: 'معاينة PDF لتسجيل ولي الأمر',
};

const FR: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'Ajouter un parent',
  detailsBtn: 'Détails',
  viewPdfBtn: 'Voir PDF',
  downloadPdfBtn: 'Télécharger PDF',
  editParentBtn: 'Modifier',
  deleteParentBtn: 'Supprimer',
  createParentBtn: 'Créer le dossier',
  saveParentBtn: 'Enregistrer & actualiser PDF',
  cancelBtn: 'Annuler',
  closeBtn: 'Fermer',
  addParentTitle: 'Ajouter un parent inscrit',
  editParentTitle: 'Modifier les détails du parent',
  detailModalTitle: 'Détails d’inscription du parent & PDF',
  preferredContactTimeLabel: 'Heure de contact préférée',
  preferredContactTimeShort: 'Heure contact',
  tutoringTimeSlotLabel: 'Créneau de cours préféré',
  preferredDaysLabel: 'Jours préférés',
  contactMethodsLabel: 'Méthode de contact',
  notSpecified: 'Non précisé',
  sectionParentContact: 'Parent & Coordonnées',
  sectionStudentAcademic: 'Élève & Profil académique',
  sectionScheduleContact: 'Horaires & Heure de contact préférée',
  sectionPaymentNotes: 'Paiement & Notes',
  statusLabel: 'Statut',
  primaryPhoneShort: 'Principal',
  secondaryPhoneShort: 'Secondaire',
  notProvided: 'Non fourni',
  emptyState: 'Aucun parent inscrit trouvé.',
};

const ES: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'Agregar padre',
  detailsBtn: 'Detalles',
  viewPdfBtn: 'Ver PDF',
  downloadPdfBtn: 'Descargar PDF',
  editParentBtn: 'Editar',
  deleteParentBtn: 'Eliminar',
  createParentBtn: 'Crear registro',
  saveParentBtn: 'Guardar y actualizar PDF',
  cancelBtn: 'Cancelar',
  closeBtn: 'Cerrar',
  addParentTitle: 'Agregar padre registrado',
  editParentTitle: 'Editar registro del padre',
  detailModalTitle: 'Detalle de registro del padre y PDF',
  preferredContactTimeLabel: 'Horario de contacto preferido',
  preferredContactTimeShort: 'Hora contacto',
  tutoringTimeSlotLabel: 'Horario de tutoría preferido',
  preferredDaysLabel: 'Días preferidos',
  contactMethodsLabel: 'Método de contacto',
  notSpecified: 'No especificado',
  sectionParentContact: 'Padre y contacto',
  sectionStudentAcademic: 'Estudiante y perfil académico',
  sectionScheduleContact: 'Horario y hora de contacto preferida',
  sectionPaymentNotes: 'Plan de pago y notas',
  statusLabel: 'Estado',
  primaryPhoneShort: 'Principal',
  secondaryPhoneShort: 'Secundario',
  notProvided: 'No proporcionado',
  emptyState: 'No se encontraron padres registrados.',
};

const DE: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'Elternteil hinzufügen',
  detailsBtn: 'Details',
  viewPdfBtn: 'PDF ansehen',
  downloadPdfBtn: 'PDF herunterladen',
  editParentBtn: 'Bearbeiten',
  deleteParentBtn: 'Löschen',
  createParentBtn: 'Eintrag erstellen',
  saveParentBtn: 'Speichern & PDF aktualisieren',
  cancelBtn: 'Abbrechen',
  closeBtn: 'Schließen',
  addParentTitle: 'Registrierten Elternteil hinzufügen',
  editParentTitle: 'Elternregistrierung bearbeiten',
  detailModalTitle: 'Elternregistrierungsdetails & PDF',
  preferredContactTimeLabel: 'Bevorzugte Kontaktzeit',
  preferredContactTimeShort: 'Kontaktzeit',
  tutoringTimeSlotLabel: 'Bevorzugte Nachhilfezeit',
  preferredDaysLabel: 'Bevorzugte Tage',
  contactMethodsLabel: 'Kontaktmethode',
  notSpecified: 'Nicht angegeben',
  sectionParentContact: 'Elternteil & Kontakt',
  sectionStudentAcademic: 'Schüler & Akademieprofil',
  sectionScheduleContact: 'Zeitplan & Bevorzugte Kontaktzeit',
  sectionPaymentNotes: 'Zahlungsplan & Notizen',
  statusLabel: 'Status',
  primaryPhoneShort: 'Primär',
  secondaryPhoneShort: 'Sekundär',
  notProvided: 'Nicht angegeben',
  emptyState: 'Keine registrierten Eltern gefunden.',
};

const ZH: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: '添加家长',
  detailsBtn: '详情',
  viewPdfBtn: '查看 PDF',
  downloadPdfBtn: '下载 PDF',
  editParentBtn: '编辑',
  deleteParentBtn: '删除',
  createParentBtn: '创建家长记录',
  saveParentBtn: '保存并更新 PDF',
  cancelBtn: '取消',
  closeBtn: '关闭',
  addParentTitle: '添加已注册家长',
  editParentTitle: '编辑家长注册详情',
  detailModalTitle: '家长注册详情与 PDF 记录',
  preferredContactTimeLabel: '首选联系时间',
  preferredContactTimeShort: '联系时间',
  tutoringTimeSlotLabel: '首选辅导时段',
  preferredDaysLabel: '首选上课日期',
  contactMethodsLabel: '首选联系方式',
  notSpecified: '未指定',
  sectionParentContact: '家长与联系信息',
  sectionStudentAcademic: '学生与学业信息',
  sectionScheduleContact: '时间安排与首选联系时间',
  sectionPaymentNotes: '付款方案与备注',
  statusLabel: '状态',
  primaryPhoneShort: '主号码',
  secondaryPhoneShort: '备用号码',
  notProvided: '未提供',
  emptyState: '未找到已注册家长。',
};

const SW: RegisteredParentsTranslations = {
  ...EN,
  addParentBtn: 'Ongeza Mzazi',
  detailsBtn: 'Maelezo',
  viewPdfBtn: 'Tazama PDF',
  downloadPdfBtn: 'Pakua PDF',
  editParentBtn: 'Hariri',
  deleteParentBtn: 'Futa',
  createParentBtn: 'Unda Rekodi ya Mzazi',
  saveParentBtn: 'Hifadhi & Sasisha PDF',
  cancelBtn: 'Ghairi',
  closeBtn: 'Funga',
  addParentTitle: 'Ongeza Mzazi Aliyesajiliwa',
  editParentTitle: 'Hariri Usajili wa Mzazi',
  detailModalTitle: 'Maelezo ya Usajili wa Mzazi & PDF',
  preferredContactTimeLabel: 'Muda Unaopendelewa wa Mawasiliano',
  preferredContactTimeShort: 'Muda wa Mawasiliano',
  tutoringTimeSlotLabel: 'Muda wa Masomo',
  preferredDaysLabel: 'Siku za Masomo',
  contactMethodsLabel: 'Njia ya Mawasiliano',
  notSpecified: 'Haijabainishwa',
  sectionParentContact: 'Taarifa za Mzazi & Mawasiliano',
  sectionStudentAcademic: 'Taarifa za Mwanafunzi & Masomo',
  sectionScheduleContact: 'Ratiba & Muda wa Mawasiliano',
  sectionPaymentNotes: 'Mpango wa Malipo & Maelezo',
  statusLabel: 'Hali',
  primaryPhoneShort: 'Kuu',
  secondaryPhoneShort: 'Ya pili',
  notProvided: 'Haijatolewa',
  emptyState: 'Hakuna wazazi waliosajiliwa.',
};

const MAP: Record<SupportedLanguage, RegisteredParentsTranslations> = {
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

export function getRegisteredParentsTranslations(
  language?: SupportedLanguage
): RegisteredParentsTranslations {
  return MAP[language || 'en'] || EN;
}
