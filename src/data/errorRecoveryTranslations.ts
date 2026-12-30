import type { SupportedLanguage } from '../types';

export interface ErrorRecoveryStrings {
  title: string;
  sectionTitle: string;
  description: string;
  sectionDescription: string;
  reloadBtn: string;
  reloadViewBtn: string;
  homeBtn: string;
  bootFailedTitle: string;
  bootFailedDesc: string;
  errorRefLabel: string;
  noScriptText: string;
}

const VALID_LOCALES: SupportedLanguage[] = [
  'en',
  'am',
  'om',
  'ti',
  'so',
  'ar',
  'fr',
  'es',
  'de',
  'zh',
  'sw',
];

export const ERROR_RECOVERY_TRANSLATIONS: Record<SupportedLanguage, ErrorRecoveryStrings> = {
  en: {
    title: 'Ador Tutorial Center Recovery',
    sectionTitle: 'Unable to Display Section',
    description: 'The page encountered an unexpected loading error. Reload cleanly or return to Home without losing your saved data.',
    sectionDescription: 'A temporary loading issue interrupted this view. Reload cleanly or return to Home to continue.',
    reloadBtn: 'Reload Page',
    reloadViewBtn: 'Reload View',
    homeBtn: 'Return Home',
    bootFailedTitle: 'Page Could Not Finish Loading',
    bootFailedDesc: 'Please check your mobile connection and tap Reload to reopen Ador Tutorial Center.',
    errorRefLabel: 'Reference:',
    noScriptText: 'Please enable JavaScript in your browser to use Ador Tutorial Center.',
  },
  am: {
    title: 'የአዶር ቱቶሪያል ማዕከል መልሶ ማግኛ',
    sectionTitle: 'ክፍሉን ማሳየት አልተቻለም',
    description: 'ገጹ ያልተጠበቀ የመጫን ስህተት አጋጥሞታል። የተቀመጠ መረጃዎ ሳይጠፋ በንጽህና እንደገና ይጫኑ ወይም ወደ መነሻ ገጽ ይመለሱ።',
    sectionDescription: 'ጊዜያዊ የመጫን ችግር ይህንን ክፍል አቋርጦታል። ለመቀጠል እንደገና ይጫኑ ወይም ወደ መነሻ ይመለሱ።',
    reloadBtn: 'ገጹን እንደገና ጫን',
    reloadViewBtn: 'ክፍሉን እንደገና ጫን',
    homeBtn: 'ወደ መነሻ ተመለስ',
    bootFailedTitle: 'ገጹ መጫን አልጨረሰም',
    bootFailedDesc: 'እባክዎ የሞባይል ኢንተርኔት ግንኙነትዎን ያረጋግጡ እና አዶር ቱቶሪያል ማዕከልን ለመክፈት እንደገና ጫንን ይንኩ።',
    errorRefLabel: 'ማጣቀሻ:',
    noScriptText: 'አዶር ቱቶሪያል ማዕከልን ለመጠቀም እባክዎ በአሳሽዎ ውስጥ JavaScript ያንቁ።',
  },
  om: {
    title: 'Deebisuu Giddugala Tiitooriyaalaa Ador',
    sectionTitle: 'Kutaa Agarsiisuun Hin Danda’amne',
    description: 'Fuulli dogoggora fe’umsaa hin eegamne mudate. Odeeffannoon keessan osoo hin badin irra deebi’aa fe’aa ykn gara Manaatti deebi’aa.',
    sectionDescription: 'Rakkinni fe’umsaa yeroo gabaabaa mul’ata kana addaan kute. Itti fufuuf irra deebi’aa fe’aa ykn gara Manaatti deebi’aa.',
    reloadBtn: 'Fuula Irra Deebi’i Fe’i',
    reloadViewBtn: 'Mul’ata Irra Deebi’i Fe’i',
    homeBtn: 'Gara Manaatti Deebi’i',
    bootFailedTitle: 'Fuulli Fe’umsa Hin Xumurre',
    bootFailedDesc: 'Maaloo qunnamtii mobaayilaa keessan mirkaneessaa fi Ador Tutorial Center banuuf Irra Deebi’i Fe’i tuqaa.',
    errorRefLabel: 'Wabii:',
    noScriptText: 'Ador Tutorial Center fayyadamuuf maaloo biraawzarii keessan keessatti JavaScript banaa.',
  },
  ti: {
    title: 'መመለሲ ማእከል ቱቶሪያል ኣዶር',
    sectionTitle: 'ነቲ ክፋል ምርኣይ ኣይተኻእለን',
    description: 'እቲ ገጽ ዘይተጸበዮ ጸገም ምጽዓን ኣጋጢምዎ። ዝተዓቀበ ሓበሬታኹም ከይጠፍአ እንደገና ጽዓንዎ ወይ ናብ መበገሲ ተመለሱ።',
    sectionDescription: 'ግዜያዊ ጸገም ምጽዓን ነዚ ትርኢት ኣቋሪጽዎ። ንምቕጻል እንደገና ጽዓንዎ ወይ ናብ መበገሲ ተመለሱ።',
    reloadBtn: 'ገጽ እንደገና ጽዓን',
    reloadViewBtn: 'ትርኢት እንደገና ጽዓን',
    homeBtn: 'ናብ መበገሲ ተመለስ',
    bootFailedTitle: 'እቲ ገጽ ምጽዓን ኣይወድአን',
    bootFailedDesc: 'በጃኹም ናይ ሞባይል ኢንተርኔት ምትእስሳርኩም ኣረጋግጹ እሞ ንምኽፋት እንደገና ጽዓን ጠውቑ።',
    errorRefLabel: 'መወከሲ:',
    noScriptText: 'ማእከል ቱቶሪያል ኣዶር ንምጥቃም በጃኹም JavaScript ኣንቅሑ።',
  },
  so: {
    title: 'Soo Celinta Xarunta Waxbarashada Ador',
    sectionTitle: 'Lama Muujin Karo Qaybta',
    description: 'Boggu wuxuu la kulmay cilad raris oo aan la filayn. Dib u rar ama ku laabo Hoyga adiga oo aan lumin xogtaada kaydsan.',
    sectionDescription: 'Cillad ku meel gaar ah ayaa hakisay qaybtan. Dib u rar ama ku laabo Hoyga si aad u sii wadato.',
    reloadBtn: 'Dib u Rar Bogga',
    reloadViewBtn: 'Dib u Rar Qaybta',
    homeBtn: 'Ku Laabo Hoyga',
    bootFailedTitle: 'Boggu Wuu Dhammaystiri Waayay Rarista',
    bootFailedDesc: 'Fadlan hubi xiriirka internetka mobaylkaaga ka dibna taabo Dib u Rar si aad u furto Ador Tutorial Center.',
    errorRefLabel: 'Tixraac:',
    noScriptText: 'Fadlan ku shid JavaScript biraawsarkaaga si aad u isticmaasho Ador Tutorial Center.',
  },
  ar: {
    title: 'استعادة مركز أدور التعليمي',
    sectionTitle: 'تعذر عرض هذا القسم',
    description: 'واجهت الصفحة خطأً غير متوقع أثناء التحميل. أعد التحميل أو عُد إلى الصفحة الرئيسية دون فقدان بياناتك المحفوظة.',
    sectionDescription: 'أوقف خطأ تحميل مؤقت عرض هذا القسم. أعد التحميل أو عُد إلى الرئيسية للمتابعة.',
    reloadBtn: 'إعادة تحميل الصفحة',
    reloadViewBtn: 'إعادة تحميل القسم',
    homeBtn: 'العودة للرئيسية',
    bootFailedTitle: 'لم يكتمل تحميل الصفحة',
    bootFailedDesc: 'يرجى التحقق من اتصال الهاتف ثم الضغط على إعادة التحميل لفتح مركز أدور التعليمي.',
    errorRefLabel: 'المرجع:',
    noScriptText: 'يرجى تفعيل JavaScript في المتصفح لاستخدام مركز أدور التعليمي.',
  },
  fr: {
    title: 'Récupération Ador Tutorial Center',
    sectionTitle: 'Impossible d’afficher la section',
    description: 'La page a rencontré une erreur de chargement inattendue. Rechargez ou revenez à l’accueil sans perdre vos données.',
    sectionDescription: 'Un problème temporaire a interrompu cette vue. Rechargez ou revenez à l’accueil pour continuer.',
    reloadBtn: 'Recharger la page',
    reloadViewBtn: 'Recharger la vue',
    homeBtn: 'Retour à l’accueil',
    bootFailedTitle: 'La page n’a pas pu finir de charger',
    bootFailedDesc: 'Veuillez vérifier votre connexion mobile puis appuyer sur Recharger pour ouvrir Ador Tutorial Center.',
    errorRefLabel: 'Référence :',
    noScriptText: 'Veuillez activer JavaScript dans votre navigateur pour utiliser Ador Tutorial Center.',
  },
  es: {
    title: 'Recuperación de Ador Tutorial Center',
    sectionTitle: 'No se puede mostrar la sección',
    description: 'La página encontró un error inesperado de carga. Recarga o vuelve al Inicio sin perder tus datos guardados.',
    sectionDescription: 'Un problema temporal interrumpió esta vista. Recarga o vuelve al Inicio para continuar.',
    reloadBtn: 'Recargar página',
    reloadViewBtn: 'Recargar vista',
    homeBtn: 'Volver al Inicio',
    bootFailedTitle: 'La página no pudo terminar de cargar',
    bootFailedDesc: 'Verifica tu conexión móvil y pulsa Recargar para abrir Ador Tutorial Center.',
    errorRefLabel: 'Referencia:',
    noScriptText: 'Activa JavaScript en tu navegador para usar Ador Tutorial Center.',
  },
  de: {
    title: 'Ador Tutorial Center Wiederherstellung',
    sectionTitle: 'Bereich kann nicht angezeigt werden',
    description: 'Beim Laden der Seite ist ein unerwarteter Fehler aufgetreten. Lade neu oder kehre ohne Datenverlust zur Startseite zurück.',
    sectionDescription: 'Ein vorübergehendes Ladeproblem hat diese Ansicht unterbrochen. Lade neu oder kehre zur Startseite zurück.',
    reloadBtn: 'Seite neu laden',
    reloadViewBtn: 'Ansicht neu laden',
    homeBtn: 'Zur Startseite',
    bootFailedTitle: 'Seite konnte nicht vollständig geladen werden',
    bootFailedDesc: 'Bitte prüfe deine mobile Verbindung und tippe auf Neu laden, um Ador Tutorial Center zu öffnen.',
    errorRefLabel: 'Referenz:',
    noScriptText: 'Bitte aktiviere JavaScript in deinem Browser, um Ador Tutorial Center zu nutzen.',
  },
  zh: {
    title: 'Ador 辅导中心恢复页面',
    sectionTitle: '无法显示此部分',
    description: '页面加载时发生意外错误。请重新加载或返回首页，已保存的数据不会丢失。',
    sectionDescription: '临时加载问题中断了此视图。请重新加载或返回首页以继续。',
    reloadBtn: '重新加载页面',
    reloadViewBtn: '重新加载视图',
    homeBtn: '返回首页',
    bootFailedTitle: '页面未能完成加载',
    bootFailedDesc: '请检查移动网络连接，然后点击重新加载以打开 Ador 辅导中心。',
    errorRefLabel: '参考编号：',
    noScriptText: '请在浏览器中启用 JavaScript 以使用 Ador 辅导中心。',
  },
  sw: {
    title: 'Uokoaji wa Kituo cha Ador Tutorial',
    sectionTitle: 'Imeshindwa Kuonyesha Sehemu Hii',
    description: 'Ukurasa umepata hitilafu ya kupakia isiyotarajiwa. Pakia upya au rudi Nyumbani bila kupoteza data yako iliyohifadhiwa.',
    sectionDescription: 'Tatizo la muda la kupakia limesitisha mwonekano huu. Pakia upya au rudi Nyumbani kuendelea.',
    reloadBtn: 'Pakia Upya Ukurasa',
    reloadViewBtn: 'Pakia Upya Sehemu',
    homeBtn: 'Rudi Nyumbani',
    bootFailedTitle: 'Ukurasa Haukumaliza Kupakia',
    bootFailedDesc: 'Tafadhali kagua mtandao wako wa simu kisha gusa Pakia Upya kufungua Ador Tutorial Center.',
    errorRefLabel: 'Kumbukumbu:',
    noScriptText: 'Tafadhali washa JavaScript kwenye kivinjari chako ili kutumia Ador Tutorial Center.',
  },
};

export function resolveRecoveryLocale(explicitLocale?: SupportedLanguage): SupportedLanguage {
  if (explicitLocale && VALID_LOCALES.includes(explicitLocale)) {
    return explicitLocale;
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem('ador_lang') || '';
      if (VALID_LOCALES.includes(saved as SupportedLanguage)) {
        return saved as SupportedLanguage;
      }
    }
  } catch {
    // Ignore storage access errors in private/restricted WebViews
  }
  try {
    if (typeof document !== 'undefined' && document.documentElement?.lang) {
      const docLang = document.documentElement.lang.slice(0, 2).toLowerCase();
      if (VALID_LOCALES.includes(docLang as SupportedLanguage)) {
        return docLang as SupportedLanguage;
      }
    }
  } catch {
    // Ignore DOM access errors
  }
  return 'en';
}

export function getErrorRecoveryTranslations(locale?: SupportedLanguage): ErrorRecoveryStrings {
  const resolved = resolveRecoveryLocale(locale);
  return ERROR_RECOVERY_TRANSLATIONS[resolved] || ERROR_RECOVERY_TRANSLATIONS.en;
}
