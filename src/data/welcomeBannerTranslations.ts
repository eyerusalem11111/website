export const getWelcomeBannerTranslations = (lang: string) => {
  const l = (lang || 'en').trim().toLowerCase();
  switch (l) {
    case 'am':
      return {
        welcomePrefix: 'እንኳን ደህና መጡ፣',
        parentSubtitle: 'የወላጅ  ዳሽቦርድ • የልጅዎን የትምህርት ሂደት እና የክፍያ ሁኔታ ይከታተሉ',
        tutorSubtitle: 'የአስተማሪ የስራ ቦታ • የዕለት ተዕለት ሪፖርቶች እና የክፍያ ደረሰኞች',
        adminSubtitle: 'የአስተዳደር ማዕከል • የስርዓቱ አጠቃላይ ክትትል እና ማፅደቂያዎች',
        firstTimeBadge: 'አዲስ አካውንት እንኳን ደህና መጡ!',
        returningBadge: 'እንኳን በደህና ተመለሱ!',
      };
    case 'om':
      return {
        welcomePrefix: 'Baga nagaan dhuftan,',
        parentSubtitle: 'Daashboordi Maatii • Adeemsa barnootaa fi kaffalii ijoollee keessanii hordofaa',
        tutorSubtitle: 'Bakka Hojii Barsiisaa • Gabaasa guyyaa guyyaa fi galii kaffalii',
        adminSubtitle: 'Wiirtuu Bulchiinsaa • To’annoo fi mirkaneessaa sirnichaa',
        firstTimeBadge: 'Baga nagaan dhuftan!',
        returningBadge: 'Baga deebitan!',
      };
    case 'ti':
      return {
        welcomePrefix: 'እንኳዕ ብደሓን መጻእኩም፣',
        parentSubtitle: 'ዳሽቦርድ ወለዲ • ትምህርታዊ ከይዲን ክፍያን ውሉድኩም ተከታተሉ',
        tutorSubtitle: 'መደብ ስራሕ መምህር • መዓልታዊ ጸብጻባትን ክፍያታትን',
        adminSubtitle: 'ማዕከል ምምሕዳር • ጠቕላላ ቁፅፅርን ፍቓዳትን',
        firstTimeBadge: 'እንኳዕ ብደሓን መጻእኩም!',
        returningBadge: 'እንኳዕ ብደሓን ተመለስኩም!',
      };
    case 'so':
      return {
        welcomePrefix: 'Soo dhowow,',
        parentSubtitle: 'Dashboard-ka Waalidka • La soco horumarka waxbarashada iyo biilasha carruurtaada',
        tutorSubtitle: 'Goobta Macallinka • Warbixinnada maalinlaha ah iyo rasiidhada',
        adminSubtitle: 'Xarunta Maamulka • Kormeerka guud iyo ansixinta nidaamka',
        firstTimeBadge: 'Soo dhowow!',
        returningBadge: 'Ku soo dhawoow dib!',
      };
    case 'ar':
      return {
        welcomePrefix: 'مرحباً بك،',
        parentSubtitle: 'لوحة تحكم أولياء الأمور • تتبع تقدم أطفالك التعليمي وحالة المدفوعات',
        tutorSubtitle: 'مساحة عمل المعلم • التقارير اليومية وإيصالات الدفع',
        adminSubtitle: 'مركز الإدارة • المراقبة الشاملة واعتمادات النظام',
        firstTimeBadge: 'أهلاً بك في زيارتك الأولى!',
        returningBadge: 'مرحباً بعودتك!',
      };
    case 'fr':
      return {
        welcomePrefix: 'Bienvenue,',
        parentSubtitle: 'Tableau de bord Parent • Suivez la progression et les paiements',
        tutorSubtitle: 'Espace Tuteur • Rapports quotidiens et reçus de paiement',
        adminSubtitle: 'Console Admin • Surveillance globale et approbations',
        firstTimeBadge: 'Bienvenue pour votre première visite !',
        returningBadge: 'Bon retour parmi nous !',
      };
    case 'es':
      return {
        welcomePrefix: 'Bienvenido/a,',
        parentSubtitle: 'Panel de Padres • Monitorea el progreso y pagos de tus hijos',
        tutorSubtitle: 'Espacio de Tutor • Reportes diarios y recibos de pago',
        adminSubtitle: 'Consola de Admin • Supervisión global y aprobaciones',
        firstTimeBadge: '¡Bienvenido en tu primera visita!',
        returningBadge: '¡Bienvenido de nuevo!',
      };
    case 'de':
      return {
        welcomePrefix: 'Willkommen,',
        parentSubtitle: 'Eltern-Dashboard • Verfolgen Sie den Lernfortschritt und Zahlungen',
        tutorSubtitle: 'Tutor-Arbeitsbereich • Tägliche Berichte und Zahlungsbelege',
        adminSubtitle: 'Admin-Konsole • Globale Überwachung und Freigaben',
        firstTimeBadge: 'Willkommen bei Ihrem ersten Besuch!',
        returningBadge: 'Willkommen zurück!',
      };
    case 'zh':
      return {
        welcomePrefix: '欢迎，',
        parentSubtitle: '家长仪表盘 • 跟踪孩子的学习进度和缴费情况',
        tutorSubtitle: '导师工作区 • 日常报告与付款收据',
        adminSubtitle: '管理控制台 • 全局监控与系统审批',
        firstTimeBadge: '欢迎光临！',
        returningBadge: '欢迎回来！',
      };
    case 'sw':
      return {
        welcomePrefix: 'Karibu,',
        parentSubtitle: 'Dashibodi ya Mzazi • Fuatilia maendeleo ya mtoto na malipo',
        tutorSubtitle: 'Nafasi ya Mwalimu • Ripoti za kila siku na stakabadhi',
        adminSubtitle: 'Kituo cha Utawala • Usimamizi mkuu na uidhinishaji',
        firstTimeBadge: 'Karibu katika ziara yako ya kwanza!',
        returningBadge: 'Karibu tena!',
      };
    case 'en':
    default:
      return {
        welcomePrefix: 'Welcome,',
        parentSubtitle: 'Parent Dashboard • Monitor your child academic progress, attendance, and tuition payments',
        tutorSubtitle: 'Tutor Operational Workspace • Submit daily reports, view student assignments, and manage payout receipts',
        adminSubtitle: 'Executive Admin Console • Comprehensive platform oversight, accreditation reviews, and dual-portal management',
        firstTimeBadge: 'First-time Welcome Celebration!',
        returningBadge: 'Welcome back!',
      };
  }
};
