import { SupportedLanguage } from '../types';

export interface PendingApprovalTranslationSet {
  parentBannerBadge: string;
  parentHeadingPrefix: string;
  parentHeadingSuffix: string;
  parentIntroDesc: string;
  parentStep1Title: string;
  parentStep1Desc: string;
  parentStep2Title: string;
  parentStep2Desc: string;
  parentStep3Title: string;
  parentStep3Desc: string;
  parentQaTitle: string;
  parentQaDesc: string;
  parentTelegramBtn: string;

  tutorBannerBadge: string;
  tutorHeadingPrefix: string;
  tutorHeadingSuffix: string;
  tutorIntroDesc: string;
  tutorStep1Title: string;
  tutorStep1Desc: string;
  tutorStep2Title: string;
  tutorStep2Desc: string;
  tutorStep3Title: string;
  tutorStep3Desc: string;
  tutorQaTitle: string;
  tutorQaDesc: string;
  tutorTelegramBtn: string;

  checkApprovalStatusBtn: string;
  signOutSwitchAccountBtn: string;

  badgeDeclined: string;
  badgePending: string;
  titleDeclined: string;
  titlePending: string;
  subtitleDeclined: string;
  subtitlePending: string;
  protocolHeading: string;
  protocolBody: string;
  registeredParentLabel: string;
  statusDeclined: string;
  statusPending: string;
  studentLabel: string;
  locationLabel: string;
  dispatchContactTitle: string;
  checkingSystem: string;
  qualLabel: string;
  assignedStatusLabel: string;
  awaitingText: string;

  assessmentHeaderTitle: string;
  assessmentPendingPts: string;
  assessmentPrevBtn: string;
  assessmentNextBtn: string;
  assessmentSubmitBtn: string;
  assessmentReviewBtn: string;
  assessmentLockedNote: string;

  checkStatusBtn?: string;
  telegramBtn?: string;
  signOutBtn?: string;
  ruleTitle?: string;
  ruleDesc?: string;
  expeditedBadge?: string;
  confirmTelegramTitle?: string;
  confirmTelegramDesc?: string;
  openTelegramBtn?: string;
  checkingStatus?: string;
}

const translations: Record<SupportedLanguage, PendingApprovalTranslationSet> = {
  en: {
    parentBannerBadge: 'Account Verification In Progress',
    parentHeadingPrefix: 'Welcome,',
    parentHeadingSuffix: 'Your Parent Account Is Pending Admin Approval',
    parentIntroDesc:
      'Your student placement request and guardian profile have been securely received. To protect student safety and academic matching accuracy, our Academic Quality Desk verifies every parent account prior to unlocking full Parent Portal access.',
    parentStep1Title: '1. Guardian Profile Received',
    parentStep1Desc:
      'Your student grade level, curriculum preference, and neighborhood schedule have been logged in our placement queue.',
    parentStep2Title: '2. Telegram & Coordinator Review',
    parentStep2Desc:
      'Click the Telegram button below to message @adortutors with your pre-filled registration details for immediate approval.',
    parentStep3Title: '3. Instant Portal Unlock',
    parentStep3Desc:
      'Once approved by the Admin Desk, your Parent Portal unlocks with vetted tutor matches, session logs, and monthly reports.',
    parentQaTitle: 'Fast-Track Your Parent Account Approval via Official Telegram',
    parentQaDesc:
      'For immediate activation and tutor matching consultation, send your pre-formatted approval message directly to our Academic Coordinator on Telegram (@adortutors).',
    parentTelegramBtn: 'Message @adortutors on Telegram for Approval',

    tutorBannerBadge: 'Academic Credential Vetting In Progress',
    tutorHeadingPrefix: 'Welcome,',
    tutorHeadingSuffix: 'Your Educator Dossier Is Under Administrative Review',
    tutorIntroDesc:
      'Your academic credentials, national ID, and pedagogical profile have been submitted to the Ador Academic Vetting Desk. Full Tutor Workspace and Job Board access is unlocked immediately upon administrative verification.',
    tutorStep1Title: '1. Document & CGPA Audit',
    tutorStep1Desc:
      'Our academic team inspects your uploaded Degree/Tempo, Transcript, Entrance Exam Certificate, and National ID.',
    tutorStep2Title: '2. Telegram Terms Confirmation',
    tutorStep2Desc:
      'Message @adortutors on Telegram using the button below to confirm our educator code of conduct and placement terms.',
    tutorStep3Title: '3. Workspace & Job Board Unlock',
    tutorStep3Desc:
      'Once approved by Admin, you can apply for open 1-on-1 tutoring jobs, sign agreements, and log daily/monthly reports.',
    tutorQaTitle: 'Complete Your Final Onboarding Step on Telegram (@adortutors)',
    tutorQaDesc:
      'Click the button below to open Telegram with an automatic message containing your full name so our Academic Desk can finalize your verification immediately.',
    tutorTelegramBtn: 'Discuss Terms on Telegram (@adortutors)',

    checkApprovalStatusBtn: 'Check Approval Status',
    signOutSwitchAccountBtn: 'Sign Out / Switch Account',

    badgeDeclined: 'Registration Declined (Blocked)',
    badgePending: 'Intake Registration Under Review',
    titleDeclined: 'Registration Declined: Dashboard Access Blocked Forever',
    titlePending: 'Parent Account Locked: Pending Admin Verification',
    subtitleDeclined: 'Your registration has been reviewed and declined by Ador Administration. Dashboard access is blocked permanently.',
    subtitlePending: 'Your student intake is being verified by Ador Tutorial Center administration. Once verified, full dashboard access and tutor dispatch will be unlocked.',
    protocolHeading: 'Ador Quality Verification Protocol',
    protocolBody: 'All parent registrations and student profiles are verified by our Academic Coordination team prior to active tutor placement and dispatch.',
    registeredParentLabel: 'Registered Parent',
    statusDeclined: 'Declined (Blocked)',
    statusPending: 'Pending Approval',
    studentLabel: 'Student',
    locationLabel: 'Location',
    dispatchContactTitle: 'Approval & Dispatch Contact',
    checkingSystem: 'Checking System...',
    qualLabel: 'Academic Qualifications',
    assignedStatusLabel: 'Assigned Status',
    awaitingText: 'Awaiting Admin Verification in Admin Portal',

    assessmentHeaderTitle: 'Curriculum & Grade Assessment (15 Points)',
    assessmentPendingPts: 'Pending 15 Pts',
    assessmentPrevBtn: 'Previous',
    assessmentNextBtn: 'Next',
    assessmentSubmitBtn: 'Submit Assessment (15 Pts)',
    assessmentReviewBtn: 'Review Questions & Answers',
    assessmentLockedNote: 'Assessment result is permanently locked and visible to Ador Administration.',
  },
  am: {
    parentBannerBadge: 'የመለያ ማረጋገጫ በሂደት ላይ ነው',
    parentHeadingPrefix: 'እንኳን ደህና መጡ፣',
    parentHeadingSuffix: 'የወላጅ መለያዎ የአስተዳዳሪ ማረጋገጫ በመጠባበቅ ላይ ነው',
    parentIntroDesc:
      'የተማሪዎ የትምህርት ምደባ ጥያቄ እና የወላጅ መረጃ በተሳካ ሁኔታ ደርሶናል። የተማሪዎችን ደህንነት እና የትምህርት ጥራት ለመጠበቅ የአዶር አካዳሚክ ክፍል መለያዎን እንዳረጋገጠ የወላጅ ዳሽቦርድዎ ወዲያውኑ ይከፈታል።',
    parentStep1Title: '1. የወላጅ መረጃ ተመዝግቧል',
    parentStep1Desc:
      'የተማሪው የክፍል ደረጃ፣ ሥርዓተ ትምህርት እና የአካባቢ አድራሻ በምደባ ሰነዳችን ውስጥ ተካቷል።',
    parentStep2Title: '2. የቴሌግራም እና አስተባባሪ ግምገማ',
    parentStep2Desc:
      'ከታች ያለውን የቴሌግራም ቁልፍ በመጫን ለ @adortutors ራስ-ሰር መልዕክት በመላክ ፈጣን ማረጋገጫ ያግኙ።',
    parentStep3Title: '3. ፈጣን የዳሽቦርድ መከፈት',
    parentStep3Desc:
      'በአስተዳዳሪው እንደጸደቀ የተመረጡ መምህራንን፣ የክፍለ-ጊዜ ክትትል እና ወርሃዊ ሪፖርቶችን ማየት ይችላሉ።',
    parentQaTitle: 'በይፋዊ ቴሌግራም (@adortutors) የወላጅ መለያዎን በፍጥነት ያስጸድቁ',
    parentQaDesc:
      'መለያዎ ወዲያውኑ እንዲከፈት እና ተመጣጣኝ መምህር እንዲመደብልዎ ከታች ባለው የቴሌግራም ቁልፍ ለአስተባባሪያችን መልዕክት ይላኩ።',
    parentTelegramBtn: 'ለፈጣን ማረጋገጫ በቴሌግራም (@adortutors) መልዕክት ይላኩ',

    tutorBannerBadge: 'የትምህርት ማስረጃዎች ማረጋገጫ በሂደት ላይ',
    tutorHeadingPrefix: 'እንኳን ደህና መጡ፣',
    tutorHeadingSuffix: 'የመምህርነት ማህደርዎ በአስተዳዳሪ ግምገማ ላይ ነው',
    tutorIntroDesc:
      'የትምህርት ማስረጃዎችዎ፣ መታወቂያዎ እና የማስተማር ልምድዎ ለአዶር የጥራት ማረጋገጫ ክፍል ደርሷል። ማረጋገጫው እንደተጠናቀቀ የመምህራን የሥራ ሰሌዳ እና ዳሽቦርድ ይከፈታል።',
    tutorStep1Title: '1. የትምህርት ማስረጃ ምርመራ',
    tutorStep1Desc:
      'የላኩት ዲግሪ/ቴምፖ፣ ትራንስክሪፕት፣ የዩኒቨርሲቲ መግቢያ ውጤት እና መታወቂያ በባለሙያ ይገመገማል።',
    tutorStep2Title: '2. በቴሌግራም የውል ደንቦች ማረጋገጫ',
    tutorStep2Desc:
      'ከታች ያለውን የቴሌግራም ቁልፍ በመጫን ከ @adortutors ጋር የሥራ ደንቦችንና ሁኔታዎችን ያረጋግጡ።',
    tutorStep3Title: '3. የሥራ ሰሌዳ እና ዳሽቦርድ መከፈት',
    tutorStep3Desc:
      'በአስተዳዳሪው ሲጸድቅ ክፍት የማስተማር ስራዎች ላይ ማመልከትና ሪፖርቶችን መላክ ይችላሉ።',
    tutorQaTitle: 'የመጨረሻውን የማረጋገጫ ደረጃ በቴሌግራም (@adortutors) ያጠናቅቁ',
    tutorQaDesc:
      'ሙሉ ስምዎን የያዘ ራስ-ሰር መልዕክት ወደ አዶር አስተባባሪ ለመላክ ከታች ያለውን የቴሌግራም ቁልፍ ይጫኑ።',
    tutorTelegramBtn: 'በቴሌግራም (@adortutors) ውሎችን ይወያዩ',

    checkApprovalStatusBtn: 'የማረጋገጫ ሁኔታን ያረጋግጡ',
    signOutSwitchAccountBtn: 'ይውጡ / መለያ ይቀይሩ',

    badgeDeclined: 'ምዝገባ ውድቅ ተደርጓል (ታግዷል)',
    badgePending: 'የተማሪ ምዝገባ በግምገማ ላይ ነው',
    titleDeclined: 'የወላጅ መለያ በአስተዳዳሪ ውድቅ ተደርጓል (መዳረሻ ለዘላለም ታግዷል)',
    titlePending: 'የወላጅና ተማሪ መለያ በአስተዳዳሪ ማረጋገጫ በመጠባበቅ ላይ ነው',
    subtitleDeclined: 'የምዝገባ ጥያቄዎ በአስተዳዳሪ ውድቅ ተደርጓል፤ ዳሽቦርዱን የመጠቀም መብት በቋሚነት ታግዷል።',
    subtitlePending: 'የተማሪ ምዝገባዎ በአዶር ቱቶሪያል ሴንተር አስተዳደር ተገምግሞ እስካልጸደቀ ድረስ የወላጅ ፖርታልን መጠቀም አይቻልም።',
    protocolHeading: 'የአዶር ጥራት ማረጋገጫ ሂደት',
    protocolBody: 'ሁሉም የወላጆች ምዝገባ እና የቤት አስተማሪ ጥያቄዎች ከመስተናገዳቸው በፊት በአካዳሚክ አስተባባሪ ተረጋግጠው ይጸድቃሉ።',
    registeredParentLabel: 'የተመዘገበ ወላጅ',
    statusDeclined: 'ውድቅ ተደርጓል (ታግዷል)',
    statusPending: 'ማረጋገጫ በመጠባበቅ ላይ',
    studentLabel: 'ተማሪ',
    locationLabel: 'አድራሻ',
    dispatchContactTitle: 'የማረጋገጫ ሁኔታን ይፈትሹ',
    checkingSystem: 'በመፈተሽ ላይ...',
    qualLabel: 'የትምህርት ደረጃ',
    assignedStatusLabel: 'የአሁኑ ሁኔታ',
    awaitingText: 'በአድሚን ፖርታል የአስተዳዳሪ ማረጋገጫ በመጠባበቅ ላይ',

    assessmentHeaderTitle: 'የሲሪኩለም እና የክፍል ደረጃ ግምገማ (15 ነጥብ)',
    assessmentPendingPts: '15 ነጥብ በመጠባበቅ ላይ',
    assessmentPrevBtn: 'ቀድመው የነበሩ',
    assessmentNextBtn: 'ቀጣይ',
    assessmentSubmitBtn: 'ግምገማ አስገባ (15 ነጥብ)',
    assessmentReviewBtn: 'ጥያቄዎችን እና መልሶችን ይገግሙ',
    assessmentLockedNote: 'የግምገማ ውጤት ተቆልፎ ለአዶር አስተዳደር ብቻ ይታያል።',
  },
  om: {
    parentBannerBadge: 'Mirkaneessi Herregaa Adeemsarra Jira',
    parentHeadingPrefix: 'Baga Nagaan Dhuftan,',
    parentHeadingSuffix: 'Herregni Maatii Keessan Mirkaneessa Bulchiinsaa Eegaa Jira',
    parentIntroDesc:
      'Gaaffiin ramaddii barataa fi odeeffannoon maatii keessan nagaan nu gaheera. Nageenya barataa fi qulqullina barnootaa eeguuf, kutaa qulqullinaa keenya herrega keessan akkuma mirkaneesseen Poortaaliin Maatii ni banama.',
    parentStep1Title: '1. Odeeffannoon Maatii Galmaa\'eera',
    parentStep1Desc:
      'Sadarkaan kutaa barataa, sirni barnootaa fi teessoon naannoo keessan galmee ramaddii keessatti qabameera.',
    parentStep2Title: '2. Mirkaneessa Telegram & Qindeessaa',
    parentStep2Desc:
      'Qabduu Telegram armaan gadii cuqaasuun ergaa qophaa\'e gara @adortutors erguun mirkaneessa ariifachiisaa argadhaa.',
    parentStep3Title: '3. Banamuu Poortaalii Battalaa',
    parentStep3Desc:
      'Bulchiinsaan akkuma mirkanaa\'een, barsiisota filataman, hordoffii wayitii fi gabaasa ji\'aa ni argattu.',
    parentQaTitle: 'Mirkaneessa Herrega Maatii Keessan Telegram (@adortutors) Irratti Ariifachiisaa',
    parentQaDesc:
      'Tajaajila ariifachiisaa fi ramaddii barsiisaaf, ergaa maqaa keessan of keessaa qabu qindeessaa keenyaaf Telegram irratti ergaa.',
    parentTelegramBtn: 'Mirkaneessaaf Telegram (@adortutors) Irratti Ergaa Ergaa',

    tutorBannerBadge: 'Mirkaneessi Ragaa Barnootaa Adeemsarra Jira',
    tutorHeadingPrefix: 'Baga Nagaan Dhuftan,',
    tutorHeadingSuffix: 'Galmeen Barsiisummaa Keessan Gamaaggama Bulchiinsaa Jala Jira',
    tutorIntroDesc:
      'Ragaaleen barnootaa, waraqaan eenyummaa fi muuxannoon keessan kutaa mirkaneessa Ador gaheera. Akkuma mirkanaa\'een gabateen hojii fi poortaaliin barsiisaa ni banama.',
    tutorStep1Title: '1. Sakatta\'iinsa Ragaa & CGPA',
    tutorStep1Desc:
      'Digirii/Tempo, Tiraanskiriuptii, Ragaa Seensa Yuunivarsiitii fi Waraqaa Eenyummaa keessan ni sakatta\'ama.',
    tutorStep2Title: '2. Mirkaneessa Waliigaltee Telegram',
    tutorStep2Desc:
      'Qabduu Telegram armaan gadii fayyadamuun @adortutors waliin dambii fi haala hojii mirkaneessaa.',
    tutorStep3Title: '3. Banamuu Gabatee Hojii Barsiisaa',
    tutorStep3Desc:
      'Erga mirkanaa\'ee booda hojiiwwan barsiisummaa banaa ta\'an irratti iyyachuu fi gabaasa galchuu dandeessu.',
    tutorQaTitle: 'Sadarkaa Xumuraa Telegram (@adortutors) Irratti Xumuraa',
    tutorQaDesc:
      'Maqaa guutuu keessan of keessaa kan qabu ergaa qophaa\'e gara qindeessaa keenyaatti erguuf qabduu armaan gadii cuqaasaa.',
    tutorTelegramBtn: 'Telegram (@adortutors) Irratti Haala Hojii Mari\'adhaa',

    checkApprovalStatusBtn: 'Haala Mirkaneessaa Ilaalaa',
    signOutSwitchAccountBtn: 'Bahaa / Herrega Jijjiiraa',

    badgeDeclined: 'Galmeen Didameera (Dhorkame)',
    badgePending: 'Galmeen Barataa Qoratamaa Jira',
    titleDeclined: 'Galmeen Maatii Didameera: Seensi Daashboordii Dhorkameera',
    titlePending: 'Herregni Maatii Mirkaneessa Bulchaa Eegaa Jira',
    subtitleDeclined: 'Gaaffiin galmee keessan Bulchiinsa Ador-iin qoratamee didameera. Seensi daashboordii dhaabbataadhaan cufameera.',
    subtitlePending: 'Galmeen barataa keessan Bulchiinsa Giddugala Qo’annoo Ador-iin mirkanaa’aa jira. Erga mirkanaa’ee booda daashboordiin guutuun ni banama.',
    protocolHeading: 'Adeemsa Mirkaneessa Qulqullinaa Ador',
    protocolBody: 'Galmeen maatii fi gaaffiin barsiisaa dhuunfaa hundi osoo barsiisaan hin ramadamin dura Garee Qindeessituu Barnootaa keenyaan ni mirkanaa’u.',
    registeredParentLabel: 'Maatii Galmaa’e',
    statusDeclined: 'Didameera (Dhorkame)',
    statusPending: 'Mirkaneessa Eegaa Jira',
    studentLabel: 'Barataa',
    locationLabel: 'Teessoo',
    dispatchContactTitle: 'Haala Mirkaneessaa & Quunnamtii',
    checkingSystem: 'Qoratamaa Jira...',
    qualLabel: 'Sadarkaa Barnootaa',
    assignedStatusLabel: 'Haala Yeroo Ammaa',
    awaitingText: 'Daashboordii Bulchaa Keessatti Mirkaneessa Eegaa Jira',

    assessmentHeaderTitle: 'Madaallii Sirna Barnootaa & Kutaa (Qabxii 15)',
    assessmentPendingPts: 'Qabxii 15 Eegaa Jira',
    assessmentPrevBtn: 'Duraanii',
    assessmentNextBtn: 'Itti Aansu',
    assessmentSubmitBtn: 'Madaallii Galchaa (Qabxii 15)',
    assessmentReviewBtn: 'Gaaffiiwwan & Deebiiwwan Ilaalaa',
    assessmentLockedNote: 'Bu’aan madaallichaa cufamee Bulchiinsa Ador-f qofa mul’ata.',
  },
  ti: {
    parentBannerBadge: 'ምርግጋጽ ሕሳብ ኣብ መስርሕ ኣሎ',
    parentHeadingPrefix: 'እንቋዕ ብደሓን መጻእኩም፣',
    parentHeadingSuffix: 'ናይ ወላዲ ሕሳብኩም ናይ ኣመሓዳሪ ምርግጋጽ ይጽበ ኣሎ',
    parentIntroDesc:
      'ናይ ተምሃራይ ምደባ ሕቶኹምን ሓበሬታ ወላድን ብሰላም በጺሑና ኣሎ። ድሕንነት ተምሃሮን ፅሬት ትምህርትን ንምሕላው፣ ኣካዳሚክ ክፍልና ሕሳብኩም ምስ ኣረጋገጸ ናይ ወላዲ ፖርታል ብቕልጡፍ ክኽፈት እዩ።',
    parentStep1Title: '1. ሓበሬታ ወላዲ ተመዝጊቡ',
    parentStep1Desc:
      'ደረጃ ክፍሊ ተምሃራይ፣ ስርዓተ ትምህርትን ኣድራሻ ከባብን ኣብ መዝገብ ምደባ ተታሒዙ ኣሎ።',
    parentStep2Title: '2. ናይ ቴሌግራምን ኣተሓባባርን ግምገማ',
    parentStep2Desc:
      'ነቲ ኣብ ታሕቲ ዘሎ መጠወቒ ቴሌግራም ብምጥዋቕ ናብ @adortutors መልእኽቲ ይਸደዱ እሞ ቅልጡፍ ምርግጋጽ ይርከቡ።',
    parentStep3Title: '3. ቅልጡፍ ምኽፋት ፖርታል',
    parentStep3Desc:
      'ብኣመሓዳሪ ምስ ጸደቐ፣ ብቑዓት መምህራን፣ ክትትል ክፍለ-ግዜን ወርሓዊ ጸብጻባትን ክትርእዩ ትኽእሉ።',
    parentQaTitle: 'ብወግዓዊ ቴሌግራም (@adortutors) ምርግጋጽ ሕሳብ ወላዲ የቀላጥፉ',
    parentQaDesc:
      'ቅልጡፍ ኣገልግሎትን ምደባ መምህርን ንምርካብ፣ ነቲ ድሉው መልእኽቲ ብቴሌግራም ናብ ኣተሓባባሪና ይਸደዱ።',
    parentTelegramBtn: 'ንምርግጋጽ ብቴሌግራም (@adortutors) መልእኽቲ ይስደዱ',

    tutorBannerBadge: 'ምርግጋጽ መረዳእታ ትምህርቲ ኣብ መስርሕ ኣሎ',
    tutorHeadingPrefix: 'እንቋዕ ብደሓን መጻእኩም፣',
    tutorHeadingSuffix: 'ናይ መምህርነት ማህደርኩም ኣብ ግምገማ ኣመሓዳሪ ይርከብ',
    tutorIntroDesc:
      'ናይ ትምህርቲ መረዳእታኹም፣ መንነት ወረቐትን ፕሮፋይልን ናብ ክፍሊ ምርግጋጽ ኣዶር በጺሑ ኣሎ። ምርግጋጽ ምስ ተዛዘመ ናይ ስራሕ ሰሌዳን ፖርታል መምህራንን ብቕልጡፍ ይኽፈት።',
    tutorStep1Title: '1. መርመራ መረዳእታን CGPAን',
    tutorStep1Desc:
      'ዝሰደድኩምዎ ዲግሪ/ቴምፖ፣ ትራንስክሪፕት፣ መእተዊ ዩኒቨርሲቲ ውጽኢትን መንነት ወረቐትን ይምርመር።',
    tutorStep2Title: '2. ብቴሌግራም ውዕል ስራሕ ምርግጋጽ',
    tutorStep2Desc:
      'ነቲ ኣብ ታሕቲ ዘሎ መጠወቒ ቴሌግራም ተጠቒምኩም ምስ @adortutors ደንብታትን ኩነታትን ስራሕ ኣረጋግጹ።',
    tutorStep3Title: '3. ምኽፋት ሰሌዳ ስራሕ መምህራን',
    tutorStep3Desc:
      'ብኣመሓዳሪ ምስ ጸደቐ ኣብ ክፉታት ስራሕቲ ምምልካትን መዓልታዊ/ወርሓዊ ጸብጻብ ምሰዳድን ይከኣል።',
    tutorQaTitle: 'ናይ መወዳእታ ደረጃ ምርግጋጽ ብቴሌግራም (@adortutors) ዛዝሙ',
    tutorQaDesc:
      'ምሉእ ስምኩም ዝሓዘ ቀጥታዊ መልእኽቲ ናብ ክፍሊ ኣካዳሚክ ንምሰዳድ ነቲ ኣብ ታሕቲ ዘሎ መጠወቒ ቴሌግራም ጠውቑ።',
    tutorTelegramBtn: 'ብቴሌግራም (@adortutors) ውዕላት ተመያየጡ',

    checkApprovalStatusBtn: 'ኩነታት ምርግጋጽ ርአ',
    signOutSwitchAccountBtn: 'ውጻእ / ሕሳብ ቀይር',

    badgeDeclined: 'ምዝገባ ውድቅ ተደርጓል (ታግዷል)',
    badgePending: 'ምርግጋጽ በመጠባበቅ ላይ',
    titleDeclined: 'ምዝገባ ውድቅ ተደርጓል',
    titlePending: 'ሕሳብ ወላዲ ተቆሊፉ ኣሎ',
    subtitleDeclined: 'ምዝገባኹም ውድቅ ተገይሩ ኣሎ።',
    subtitlePending: 'ምርግጋጽ የድሊ።',
    protocolHeading: 'ፕሮቶኮል ምርግጋጽ',
    protocolBody: 'ኩሉ መዝገብ ይጻረ.',
    registeredParentLabel: 'ዝተመዝገበ ወላዲ',
    statusDeclined: 'ውድቅ ተገይሩ',
    statusPending: 'ምርግጋጽ ይጽበ',
    studentLabel: 'ተምሃራይ',
    locationLabel: 'ኣድራሻ',
    dispatchContactTitle: 'ርክብ ምርግጋጽ',
    checkingSystem: 'ይምርመር ኣሎ...',
    qualLabel: 'ብቕዓት ትምህርቲ',
    assignedStatusLabel: 'ናይ ሕጂ ኩነታት',
    awaitingText: 'ምርግጋጽ ይጽበ',

    assessmentHeaderTitle: 'ግምገማ ሲሪኩለምን ክፍልን (15 ነጥቢ)',
    assessmentPendingPts: '15 ነጥቢ ይጽበ',
    assessmentPrevBtn: 'ዝሓለፈ',
    assessmentNextBtn: 'ቀጻሊ',
    assessmentSubmitBtn: 'ግምገማ ኣእቱ (15 ነጥቢ)',
    assessmentReviewBtn: 'ሕቶታትን መልስታትን እንደገና ርአ',
    assessmentLockedNote: 'ውጽኢት ግምገማ ተቆሊፉ ንምሕደራ ኣዶር ጥራይ ይርአ።',
  },
  fr: {
    parentBannerBadge: 'Vérification du Compte en Cours',
    parentHeadingPrefix: 'Bienvenue,',
    parentHeadingSuffix: 'Votre Compte Parent Est en Attente d\'Approbation',
    parentIntroDesc:
      'Votre demande de placement d\'élève et votre profil parent ont bien été reçus. Pour garantir la sécurité des élèves et la qualité académique, notre bureau vérifie chaque compte avant d\'activer l\'accès complet au Portail Parent.',
    parentStep1Title: '1. Profil Parent Enregistré',
    parentStep1Desc:
      'Le niveau scolaire, le programme souhaité et votre quartier ont été enregistrés dans notre file d\'attente.',
    parentStep2Title: '2. Validation via Telegram',
    parentStep2Desc:
      'Cliquez sur le bouton Telegram ci-dessous pour envoyer vos informations pré-remplies à @adortutors.',
    parentStep3Title: '3. Accès Instantané au Portail',
    parentStep3Desc:
      'Dès l\'approbation par l\'administrateur, accédez aux profils des tuteurs, aux présences et aux rapports mensuels.',
    parentQaTitle: 'Accélérez l\'Approbation de Votre Compte via Telegram (@adortutors)',
    parentQaDesc:
      'Pour une activation immédiate, envoyez votre message automatique directement à notre coordinateur académique sur Telegram.',
    parentTelegramBtn: 'Contacter @adortutors sur Telegram pour Approbation',

    tutorBannerBadge: 'Vérification des Diplômes en Cours',
    tutorHeadingPrefix: 'Bienvenue,',
    tutorHeadingSuffix: 'Votre Dossier Tuteur Est en Cours d\'Examen',
    tutorIntroDesc:
      'Vos diplômes, pièces d\'identité et références pédagogiques ont été transmis à notre comité académique. L\'accès au tableau des offres est débloqué dès validation par l\'administrateur.',
    tutorStep1Title: '1. Audit des Documents & CGPA',
    tutorStep1Desc:
      'Notre équipe vérifie votre diplôme, relevé de notes, certificat d\'entrée à l\'université et pièce d\'identité.',
    tutorStep2Title: '2. Confirmation sur Telegram',
    tutorStep2Desc:
      'Contactez @adortutors sur Telegram via le bouton ci-dessous pour confirmer les conditions générales d\'enseignement.',
    tutorStep3Title: '3. Déblocage de l\'Espace Tuteur',
    tutorStep3Desc:
      'Une fois approuvé, postulez aux offres 1-on-1, signez vos contrats et soumettez vos rapports.',
    tutorQaTitle: 'Finalisez Votre Intégration sur Telegram (@adortutors)',
    tutorQaDesc:
      'Cliquez ci-dessous pour ouvrir Telegram avec un message pré-rempli contenant votre nom complet afin de finaliser votre validation.',
    tutorTelegramBtn: 'Discuter des Conditions sur Telegram (@adortutors)',

    checkApprovalStatusBtn: 'Vérifier le Statut',
    signOutSwitchAccountBtn: 'Déconnexion / Changer de Compte',

    badgeDeclined: 'Inscription Refusée (Bloqué)',
    badgePending: 'Inscription en Cours d\'Examen',
    titleDeclined: 'Inscription Refusée : Accès Bloqué Définitivement',
    titlePending: 'Compte Parent Verrouillé : En Attente de Vérification',
    subtitleDeclined: 'Votre inscription a été examinée et refusée par l\'administration Ador.',
    subtitlePending: 'Votre inscription est en cours de vérification par l\'administration Ador Tutorial Center.',
    protocolHeading: 'Protocole de Vérification Ador',
    protocolBody: 'Toutes les inscriptions et profils sont vérifiés par notre équipe de coordination académique.',
    registeredParentLabel: 'Parent Enregistré',
    statusDeclined: 'Refusé (Bloqué)',
    statusPending: 'En Attente d\'Approbation',
    studentLabel: 'Élève',
    locationLabel: 'Lieu',
    dispatchContactTitle: 'Contact d\'Approbation & Attribution',
    checkingSystem: 'Vérification du système...',
    qualLabel: 'Qualifications Académiques',
    assignedStatusLabel: 'Statut Attribué',
    awaitingText: 'En attente de vérification administrateur',

    assessmentHeaderTitle: 'Évaluation du Programme et du Niveau (15 Points)',
    assessmentPendingPts: 'En Attente (15 Pts)',
    assessmentPrevBtn: 'Précédent',
    assessmentNextBtn: 'Suivant',
    assessmentSubmitBtn: 'Soumettre l\'Évaluation (15 Pts)',
    assessmentReviewBtn: 'Réviser les Questions & Réponses',
    assessmentLockedNote: 'Le résultat de l\'évaluation est définitivement verrouillé et visible par l\'administration.',
  },
  ar: {
    parentBannerBadge: 'جارٍ التحقق من الحساب',
    parentHeadingPrefix: 'مرحباً،',
    parentHeadingSuffix: 'حساب ولي الأمر بانتظار موافقة الإدارة',
    parentIntroDesc:
      'تم استلام طلب تسجيل الطالب وبيانات ولي الأمر بنجاح. لضمان سلامة الطلاب وجودة المطابقة الأكاديمية، يقوم فريق الجودة بمراجعة الحساب قبل فتح بوابة أولياء الأمور بالكامل.',
    parentStep1Title: '1. تم استلام بيانات ولي الأمر',
    parentStep1Desc:
      'تم تسجيل المرحلة الدراسية والمنهج المطلوب والموقع الجغرافي في قائمة المطابقة الأكاديمية.',
    parentStep2Title: '2. المراجعة عبر تيليجرام',
    parentStep2Desc:
      'اضغط على زر تيليجرام أدناه لإرسال رسالة تلقائية تحتوي على اسمك إلى @adortutors للموافقة الفورية.',
    parentStep3Title: '3. فتح البوابة فوراً',
    parentStep3Desc:
      'بمجرد موافقة الإدارة، ستتمكن من عرض المعلمين المعتمدين وسجلات الحضور والتقارير الشهرية.',
    parentQaTitle: 'تسريع تفعيل حساب ولي الأمر عبر تيليجرام الرسمي (@adortutors)',
    parentQaDesc:
      'للتفعيل الفوري وتنسيق المعلم المناسب، أرسل رسالتك الجاهزة مباشرة إلى المنسق الأكاديمي عبر تيليجرام.',
    parentTelegramBtn: 'مراسلة @adortutors على تيليجرام للموافقة',

    tutorBannerBadge: 'جارٍ تدقيق الوثائق الأكاديمية',
    tutorHeadingPrefix: 'مرحباً،',
    tutorHeadingSuffix: 'ملف المعلم الخاص بك قيد المراجعة الإدارية',
    tutorIntroDesc:
      'تم استلام شهاداتك الأكاديمية وبطاقة الهوية وملفك التعليمي لدى مكتب التدقيق في أدور. سيتم فتح لوحة الوظائف فور اعتماد الإدارة.',
    tutorStep1Title: '1. فحص الشهادات والمعدل التراكمي',
    tutorStep1Desc:
      'يقوم فريقنا بمراجعة الشهادة الجامعية وكشف الدرجات وشهادة القبول والهوية الوطنية.',
    tutorStep2Title: '2. تأكيد الشروط عبر تيليجرام',
    tutorStep2Desc:
      'تواصل مع @adortutors عبر الزر أدناه لتأكيد شروط العمل وميثاق السلوك المهني.',
    tutorStep3Title: '3. فتح لوحة الوظائف والتقارير',
    tutorStep3Desc:
      'بعد الموافقة، يمكنك التقديم على وظائف التدريس الفردي وتوقيع العقود ورفع التقارير.',
    tutorQaTitle: 'أكمل خطوة التفعيل النهائية عبر تيليجرام (@adortutors)',
    tutorQaDesc:
      'اضغط على الزر أدناه لفتح تيليجرام برسالة تلقائية تتضمن اسمك الكامل لإتمام الاعتماد فوراً.',
    tutorTelegramBtn: 'مناقشة الشروط عبر تيليجرام (@adortutors)',

    checkApprovalStatusBtn: 'التحقق من حالة الموافقة',
    signOutSwitchAccountBtn: 'تسجيل الخروج / تبديل الحساب',

    badgeDeclined: 'تم رفض التسجيل (محظور)',
    badgePending: 'التسجيل قيد المراجعة',
    titleDeclined: 'تم رفض التسجيل: تم حظر الوصول إلى لوحة التحكم بشكل دائم',
    titlePending: 'حساب ولي الأمر مقفل: بانتظار التحقق الإداري',
    subtitleDeclined: 'تمت مراجعة تسجيلك ورفضه من قبل إدارة أدور.',
    subtitlePending: 'جاري التحقق من بيانات الطالب بواسطة إدارة مركز أدور.',
    protocolHeading: 'بروتوكول التحقق والاعتماد في أدور',
    protocolBody: 'يتم التحقق من جميع تسجيلات أولياء الأمور وملفات الطلاب قبل تعيين المعلمين.',
    registeredParentLabel: 'ولي الأمر المسجل',
    statusDeclined: 'مرفوض (محظور)',
    statusPending: 'بانتظار الموافقة',
    studentLabel: 'الطالب',
    locationLabel: 'الموقع',
    dispatchContactTitle: 'اتصال الاعتماد والتوزيع',
    checkingSystem: 'جاري التحقق من النظام...',
    qualLabel: 'المؤهلات الأكاديمية',
    assignedStatusLabel: 'الحالة المعينة',
    awaitingText: 'بانتظار التحقق الإداري في لوحة المشرف',

    assessmentHeaderTitle: 'تقييم المنهج والمستوى الدراسي (15 نقطة)',
    assessmentPendingPts: 'بانتظار 15 نقطة',
    assessmentPrevBtn: 'السابق',
    assessmentNextBtn: 'التالي',
    assessmentSubmitBtn: 'إرسال التقييم (15 نقطة)',
    assessmentReviewBtn: 'مراجعة الأسئلة والإجابات',
    assessmentLockedNote: 'نتيجة التقييم مقفلة بشكل دائم ومرئية لإدارة أدور فقط.',
  },
  zh: {
    parentBannerBadge: '账户审核进行中',
    parentHeadingPrefix: '欢迎，',
    parentHeadingSuffix: '您的家长账户正在等待管理员批准',
    parentIntroDesc:
      '您的学生课程匹配申请和家长资料已安全提交。为确保学生安全与教学匹配质量，我们的学术质量中心将在审核通过后立即为您开启家长门户访问权限。',
    parentStep1Title: '1. 家长资料已登记',
    parentStep1Desc:
      '学生的年级、课程体系要求及所在社区位置已录入我们的教学匹配队列。',
    parentStep2Title: '2. Telegram 与协调员审核',
    parentStep2Desc:
      '点击下方 Telegram 按钮，向 @adortutors 发送预填好您姓名的消息以获得快速批准。',
    parentStep3Title: '3. 门户权限即时开启',
    parentStep3Desc:
      '管理员批准后，您的家长门户将立即解锁，可查看认证导师、出勤记录和月度评估报告。',
    parentQaTitle: '通过官方 Telegram (@adortutors) 加速您的家长账户审批',
    parentQaDesc:
      '如需立即激活账户并安排导师匹配咨询，请直接通过 Telegram 向我们的学术协调员发送预填消息。',
    parentTelegramBtn: '在 Telegram 上联系 @adortutors 获取批准',

    tutorBannerBadge: '学术资质审核进行中',
    tutorHeadingPrefix: '欢迎，',
    tutorHeadingSuffix: '您的导师档案正在接受管理员审核',
    tutorIntroDesc:
      '您的学历证书、身份证件和教学履历已提交至 Ador 学术审核中心。管理员验证通过后，将立即为您解锁导师工作台与家教职位板。',
    tutorStep1Title: '1. 学历文件与 GPA 核验',
    tutorStep1Desc:
      '我们的学术团队正在核验您上传的学位证/临时证明、成绩单、高考成绩单及身份证件。',
    tutorStep2Title: '2. Telegram 条款确认',
    tutorStep2Desc:
      '请点击下方按钮在 Telegram 上联系 @adortutors，确认导师行为准则与教学服务条款。',
    tutorStep3Title: '3. 解锁导师工作台与职位板',
    tutorStep3Desc:
      '管理员批准后，您即可申请开放的一对一家教职位、签署协议并提交每日出勤与月度报告。',
    tutorQaTitle: '在 Telegram (@adortutors) 上完成最后的入驻确认',
    tutorQaDesc:
      '点击下方按钮打开 Telegram 并发送包含您全名的自动消息，以便学术中心立即完成您的资质认证。',
    tutorTelegramBtn: '在 Telegram (@adortutors) 上确认服务条款',

    checkApprovalStatusBtn: '检查审批状态',
    signOutSwitchAccountBtn: '退出登录 / 切换账户',

    badgeDeclined: '注册已被拒绝（已封禁）',
    badgePending: '注册审核中',
    titleDeclined: '注册已被拒绝：面板访问权限已被永久封禁',
    titlePending: '家长账户已锁定：等待管理员验证',
    subtitleDeclined: '您的注册已被 Ador 管理部门审核并拒绝。',
    subtitlePending: '您的注册正在由 Ador 辅导中心管理部门进行验证。',
    protocolHeading: 'Ador 质量验证协议',
    protocolBody: '所有家长注册和学生资料在导师分派前均需经学术协调团队核实。',
    registeredParentLabel: '已注册家长',
    statusDeclined: '已拒绝（已封禁）',
    statusPending: '待批准',
    studentLabel: '学生',
    locationLabel: '地址',
    dispatchContactTitle: '审批与分派联络',
    checkingSystem: '正在检查系统...',
    qualLabel: '学历资质',
    assignedStatusLabel: '指定状态',
    awaitingText: '在管理员面板中等待验证',

    assessmentHeaderTitle: '课程与年级能力评估（15分）',
    assessmentPendingPts: '待完成 15 分',
    assessmentPrevBtn: '上一题',
    assessmentNextBtn: '下一题',
    assessmentSubmitBtn: '提交评估（15分）',
    assessmentReviewBtn: '复查试题与答案',
    assessmentLockedNote: '评估结果已永久锁定，仅 Ador 管理员可见。',
  },
  so: {
    parentBannerBadge: 'Xaqiijinta Akoonka Waa Socotaa',
    parentHeadingPrefix: 'Kusoo Dhawoow,',
    parentHeadingSuffix: 'Akoonkaaga Waalidka Wuxuu Sugayaa Ansixinta Maamulka',
    parentIntroDesc:
      'Codsigaaga meelaynta ardayga iyo xogta waalidka si ammaan ah ayaa loo helay. Si loo ilaaliyo badqabka ardayda iyo tayada waxbarashada, Xafiiska Tayada Waxbarashada ayaa xaqiijiya akoon kasta ka hor inta aan la furin Boggaga Waalidka.',
    parentStep1Title: '1. Xogta Waalidka Waa La Diiwaangeliyay',
    parentStep1Desc:
      'Heerka fasalka ardayga, manhajka la rabo, iyo jadwalka xaafadda waxaa lagu daray liiska meelaynta.',
    parentStep2Title: '2. Dib-u-eegista Telegram & Iskuduwaha',
    parentStep2Desc:
      'Guji badhanka Telegram ee hoose si aad fariin diyaarsan ugu dirto @adortutors si degdeg ah loogu ansixiyo.',
    parentStep3Title: '3. Furitaanka Degdegga ah ee Portal-ka',
    parentStep3Desc:
      'Marka uu Maamulku ansixiyo, Portal-ka Waalidka wuxuu kuu furayaa macallimiinta la hubiyay iyo warbixinada.',
    parentQaTitle: 'Degdeg U Ansixi Akoonkaaga Waalidka adigoo isticmaalaya Telegram (@adortutors)',
    parentQaDesc:
      'Si degdeg ah loogu furo loona helo macallin ku habboon, u dir fariintaada diyaarsan Iskuduwaha Waxbarashada ee Telegram (@adortutors).',
    parentTelegramBtn: 'Kala Xiriir @adortutors Telegram si loo Ansixiyo',

    tutorBannerBadge: 'Hubinta Shahaadooyinka Waxbarashada Waa Socotaa',
    tutorHeadingPrefix: 'Kusoo Dhawoow,',
    tutorHeadingSuffix: 'Faylkaaga Macallinimo Wuxuu Ku Jiraa Dib-u-eegis Maamul',
    tutorIntroDesc:
      'Shahaadooyinkaaga waxbarasho, aqoonsiga qaranka, iyo xogtaada waxdhigista waxaa loo gudbiyay Xafiiska Hubinta Ador. Boggaga Macallinka iyo Shaqooyinka waxaa la furaa isla marka la xaqiijiyo.',
    tutorStep1Title: '1. Baaritaanka Dukumeentiga & CGPA',
    tutorStep1Desc:
      'Kooxdayada waxbarashada ayaa hubinaysa Shahaadadaada, Transcript-ka, Imtixaanka Gelitaanka, iyo Aqoonsiga.',
    tutorStep2Title: '2. Xaqiijinta Shuruudaha ee Telegram',
    tutorStep2Desc:
      'Kala xiriir @adortutors Telegram adigoo gujinaya badhanka hoose si aad u xaqiijiso xeerarka iyo shuruudaha shaqada.',
    tutorStep3Title: '3. Furitaanka Portal-ka & Gudiga Shaqada',
    tutorStep3Desc:
      'Marka la ansixiyo, waxaad codsan kartaa shaqooyinka waxbarasho ee furan oo aad gudbin kartaa warbixino.',
    tutorQaTitle: 'Dhammaystir Tallaabada Ugu Dambeysa ee Telegram (@adortutors)',
    tutorQaDesc:
      'Guji badhanka hoose si aad u furto Telegram fariin toos ah oo wadata magacaaga oo buuxa si loo dhammaystiro xaqiijintaada.',
    tutorTelegramBtn: 'Kala Hadal Shuruudaha Telegram (@adortutors)',

    checkApprovalStatusBtn: 'Hubi Xaaladda Ansixinta',
    signOutSwitchAccountBtn: 'Ka Bax / Beddel Akoonka',

    badgeDeclined: 'Diiwaangelinta waa la diiday (Xanniban)',
    badgePending: 'Diiwaangelinta waa la hubinayaa',
    titleDeclined: 'Diiwaangelinta waa la diiday: Helitaanka dashboard-ka waa la xiray weligeed',
    titlePending: 'Akoonka Waalidka waa la xiray: Wuxuu sugayaa xaqiijinta maamulka',
    subtitleDeclined: 'Diiwaangelintaada waxaa dib u eegis ku sameeyay maamulka Ador.',
    subtitlePending: 'Xogtaada ardayga waxaa xaqiijinaya maamulka Ador Tutorial Center.',
    protocolHeading: 'Nidaamka Xaqiijinta Ador',
    protocolBody: 'Diiwaangelinta oo dhan waxaa xaqiijiya kooxda iskuduwaha ka hor inta aan la meelayn.',
    registeredParentLabel: 'Waalidka Diiwaangashan',
    statusDeclined: 'Waa la diiday',
    statusPending: 'Sugaya Ansixinta',
    studentLabel: 'Ardayga',
    locationLabel: 'Goobta',
    dispatchContactTitle: 'Xiriirka Ansixinta & Meelaynta',
    checkingSystem: 'La hubinayaa nidaamka...',
    qualLabel: 'Shahaadooyinka Waxbarashada',
    assignedStatusLabel: 'Xaaladda Xilka',
    awaitingText: 'Sugaya xaqiijinta maamulka',

    assessmentHeaderTitle: 'Qiimeynta Manhajka & Fasalka (Dhibcaha 15)',
    assessmentPendingPts: 'Sugaya 15 Dhibcood',
    assessmentPrevBtn: 'Hore',
    assessmentNextBtn: 'Xiga',
    assessmentSubmitBtn: 'Gudbi Qiimeynta (15 Dhibcood)',
    assessmentReviewBtn: "Dib u eeg Su'aalaha & Jawaabaha",
    assessmentLockedNote: 'Natiijada qiimeynta waa la xiray waxaana arki kara maamulka Ador oo kaliya.',
  },
  es: {
    parentBannerBadge: 'Verificación de Cuenta en Curso',
    parentHeadingPrefix: 'Bienvenido,',
    parentHeadingSuffix: 'Su Cuenta de Padre Está Pendiente de Aprobación',
    parentIntroDesc:
      'Su solicitud de asignación estudiantil y perfil de tutor legal han sido recibidos. Para proteger la seguridad estudiantil y la calidad académica, nuestro equipo verifica cada cuenta antes de habilitar el Portal de Padres.',
    parentStep1Title: '1. Perfil de Padre Recibido',
    parentStep1Desc:
      'El grado escolar, plan de estudios y horario han sido registrados en nuestra cola de asignación.',
    parentStep2Title: '2. Revisión por Telegram y Coordinador',
    parentStep2Desc:
      'Haga clic en el botón de Telegram abajo para enviar sus datos a @adortutors para aprobación inmediata.',
    parentStep3Title: '3. Desbloqueo Instantáneo del Portal',
    parentStep3Desc:
      'Una vez aprobado por Administración, su portal mostrará tutores verificados, asistencias e informes mensuales.',
    parentQaTitle: 'Acelere la Aprobación de su Cuenta vía Telegram Oficial (@adortutors)',
    parentQaDesc:
      'Para activación inmediata y consulta de asignación de tutor, envíe su mensaje prellenado a nuestro Coordinador Académico en Telegram.',
    parentTelegramBtn: 'Enviar Mensaje a @adortutors en Telegram',

    tutorBannerBadge: 'Verificación de Credenciales Académicas en Curso',
    tutorHeadingPrefix: 'Bienvenido,',
    tutorHeadingSuffix: 'Su Expediente de Tutor Está Bajo Revisión Administrativa',
    tutorIntroDesc:
      'Sus credenciales académicas, identificación y perfil pedagógico han sido enviados al Comité Académico de Ador. El acceso a la Bolsa de Trabajo se desbloquea tras la verificación.',
    tutorStep1Title: '1. Auditoría de Documentos y Promedio',
    tutorStep1Desc:
      'Nuestro equipo revisa su Título/Certificado, Historial Académico, Examen de Admisión e Identificación.',
    tutorStep2Title: '2. Confirmación de Términos en Telegram',
    tutorStep2Desc:
      'Envíe un mensaje a @adortutors en Telegram usando el botón abajo para confirmar los términos de enseñanza.',
    tutorStep3Title: '3. Desbloqueo de Bolsa de Trabajo y Portal',
    tutorStep3Desc:
      'Una vez aprobado, podrá postularse a tutorías 1-a-1, firmar acuerdos y registrar informes.',
    tutorQaTitle: 'Complete su Paso Final de Incorporación en Telegram (@adortutors)',
    tutorQaDesc:
      'Haga clic abajo para abrir Telegram con un mensaje automático con su nombre completo para finalizar su verificación.',
    tutorTelegramBtn: 'Confirmar Términos en Telegram (@adortutors)',

    checkApprovalStatusBtn: 'Verificar Estado de Aprobación',
    signOutSwitchAccountBtn: 'Cerrar Sesión / Cambiar Cuenta',

    badgeDeclined: 'Registro Rechazado (Bloqueado)',
    badgePending: 'Registro en Revisión',
    titleDeclined: 'Registro Rechazado: Acceso al Panel Bloqueado Permanentemente',
    titlePending: 'Cuenta de Padre Bloqueada: Pendiente de Verificación',
    subtitleDeclined: 'Su registro ha sido revisado y rechazado por la administración de Ador.',
    subtitlePending: 'Su ingreso está siendo verificado por la administración de Ador Tutorial Center.',
    protocolHeading: 'Protocolo de Verificación Ador',
    protocolBody: 'Todos los registros son verificados por nuestro equipo de coordinación académica.',
    registeredParentLabel: 'Padre Registrado',
    statusDeclined: 'Rechazado (Bloqueado)',
    statusPending: 'Pendiente de Aprobación',
    studentLabel: 'Estudiante',
    locationLabel: 'Ubicación',
    dispatchContactTitle: 'Contacto de Aprobación y Asignación',
    checkingSystem: 'Comprobando sistema...',
    qualLabel: 'Cualificaciones Académicas',
    assignedStatusLabel: 'Estado Asignado',
    awaitingText: 'Esperando verificación del administrador',

    assessmentHeaderTitle: 'Evaluación de Currículo y Grado (15 Puntos)',
    assessmentPendingPts: 'Pendiente (15 Pts)',
    assessmentPrevBtn: 'Anterior',
    assessmentNextBtn: 'Siguiente',
    assessmentSubmitBtn: 'Enviar Evaluación (15 Pts)',
    assessmentReviewBtn: 'Revisar Preguntas y Respuestas',
    assessmentLockedNote: 'El resultado de la evaluación está bloqueado permanentemente y visible para la administración.',
  },
  de: {
    parentBannerBadge: 'Kontoüberprüfung läuft',
    parentHeadingPrefix: 'Willkommen,',
    parentHeadingSuffix: 'Ihr Elternkonto wartet auf die Freigabe durch den Administrator',
    parentIntroDesc:
      'Ihre Anfrage zur Schülervermittlung und Ihr Elternprofil sind sicher eingegangen. Um die Sicherheit der Schüler und die Qualität der Zuordnung zu gewährleisten, prüft unser Akademisches Büro jedes Konto vor der Freischaltung.',
    parentStep1Title: '1. Elternprofil erfasst',
    parentStep1Desc:
      'Klassenstufe, Lehrplanwunsch und Standort wurden in unserer Vermittlungsliste gespeichert.',
    parentStep2Title: '2. Telegram- & Koordinatorenprüfung',
    parentStep2Desc:
      'Klicken Sie unten auf die Telegram-Schaltfläche, um @adortutors für eine sofortige Freigabe zu kontaktieren.',
    parentStep3Title: '3. Sofortige Portalfreischaltung',
    parentStep3Desc:
      'Nach der Genehmigung erhalten Sie vollen Zugriff auf geprüfte Tutoren, Sitzungsprotokolle und Monatsberichte.',
    parentQaTitle: 'Beschleunigen Sie Ihre Kontofreigabe über Telegram (@adortutors)',
    parentQaDesc:
      'Für eine sofortige Aktivierung senden Sie Ihre vorausgefüllte Nachricht direkt an unseren Akademischen Koordinator auf Telegram.',
    parentTelegramBtn: '@adortutors auf Telegram kontaktieren',

    tutorBannerBadge: 'Prüfung der akademischen Nachweise läuft',
    tutorHeadingPrefix: 'Willkommen,',
    tutorHeadingSuffix: 'Ihr Tutorenprofil wird derzeit administrativ geprüft',
    tutorIntroDesc:
      'Ihre Studiennachweise, Ihr Ausweis und Ihr Lehrprofil wurden an das Prüfungsteam von Ador übermittelt. Der Zugriff auf das Job-Board wird sofort nach der Verifizierung freigeschaltet.',
    tutorStep1Title: '1. Dokumenten- & Notenprüfung',
    tutorStep1Desc:
      'Unser Team prüft Ihren Abschluss, Ihr Transcript, Ihr Aufnahmeprüfungszertifikat und Ihren Ausweis.',
    tutorStep2Title: '2. Bestätigung der Bedingungen via Telegram',
    tutorStep2Desc:
      'Kontaktieren Sie @adortutors über Telegram, um den Verhaltenskodex und die Vermittlungsbedingungen zu bestätigen.',
    tutorStep3Title: '3. Freischaltung von Arbeitsbereich & Job-Board',
    tutorStep3Desc:
      'Nach der Freigabe können Sie sich auf 1-zu-1-Stellen bewerben und Berichte einreichen.',
    tutorQaTitle: 'Schließen Sie Ihren letzten Onboarding-Schritt auf Telegram (@adortutors) ab',
    tutorQaDesc:
      'Klicken Sie unten, um Telegram mit einer vorausgefüllten Nachricht mit Ihrem Namen zu öffnen.',
    tutorTelegramBtn: 'Bedingungen auf Telegram (@adortutors) bestätigen',

    checkApprovalStatusBtn: 'Freigabestatus prüfen',
    signOutSwitchAccountBtn: 'Abmelden / Konto wechseln',

    badgeDeclined: 'Registrierung abgelehnt (Gesperrt)',
    badgePending: 'Registrierung wird geprüft',
    titleDeclined: 'Registrierung abgelehnt: Dashboard-Zugriff dauerhaft gesperrt',
    titlePending: 'Elternkonto gesperrt: Warten auf Admin-Verifizierung',
    subtitleDeclined: 'Ihre Registrierung wurde von der Ador-Verwaltung abgelehnt.',
    subtitlePending: 'Ihre Registrierung wird von der Verwaltung des Ador Tutorial Centers überprüft.',
    protocolHeading: 'Ador-Verifizierungsprotokoll',
    protocolBody: 'Alle Registrierungen werden vor der Vermittlung von unserem Team überprüft.',
    registeredParentLabel: 'Registrierter Elternteil',
    statusDeclined: 'Abgelehnt (Gesperrt)',
    statusPending: 'Ausstehende Genehmigung',
    studentLabel: 'Schüler',
    locationLabel: 'Standort',
    dispatchContactTitle: 'Genehmigungs- & Vermittlungskontakt',
    checkingSystem: 'System wird geprüft...',
    qualLabel: 'Akademische Qualifikationen',
    assignedStatusLabel: 'Zugewiesener Status',
    awaitingText: 'Warten auf Admin-Verifizierung',

    assessmentHeaderTitle: 'Lehrplan- und Klassenbewertung (15 Punkte)',
    assessmentPendingPts: 'Ausstehend (15 Pts)',
    assessmentPrevBtn: 'Zurück',
    assessmentNextBtn: 'Weiter',
    assessmentSubmitBtn: 'Bewertung absenden (15 Pts)',
    assessmentReviewBtn: 'Fragen & Antworten überprüfen',
    assessmentLockedNote: 'Das Bewertungsergebnis ist dauerhaft gesperrt und für die Verwaltung sichtbar.',
  },
  sw: {
    parentBannerBadge: 'Uthibitishaji wa Akaunti Unaendelea',
    parentHeadingPrefix: 'Karibu,',
    parentHeadingSuffix: 'Akaunti Yako ya Mzazi Inasubiri Idhini ya Msimamizi',
    parentIntroDesc:
      'Ombi lako la kumtafutia mwanafunzi mwalimu na wasifu wa mzazi vimepokelewa kwa usalama. Ili kulinda usalama wa mwanafunzi na ubora wa elimu, Dawati letu la Ubora linahakiki kila akaunti kabla ya kufungua Tovuti ya Mzazi.',
    parentStep1Title: '1. Wasifu wa Mzazi Umepokelewa',
    parentStep1Desc:
      'Ngazi ya darasa la mwanafunzi, mtaala unaopendelewa, na ratiba ya eneo vimeingizwa kwenye orodha yetu.',
    parentStep2Title: '2. Uhakiki wa Telegram na Mratibu',
    parentStep2Desc:
      'Bofya kitufe cha Telegram hapa chini ili kutuma ujumbe kwa @adortutors kwa idhini ya haraka.',
    parentStep3Title: '3. Kufunguliwa kwa Tovuti Mara Moja',
    parentStep3Desc:
      'Ikishaidhinishwa na Msimamizi, utaona walimu waliohakikiwa, kumbukumbu za vipindi na ripoti za kila mwezi.',
    parentQaTitle: 'Harakisha Idhini ya Akaunti Yako ya Mzazi kupitia Telegram (@adortutors)',
    parentQaDesc:
      'Kwa uwezeshaji wa haraka na ushauri wa kupata mwalimu, tuma ujumbe wako moja kwa moja kwa Mratibu wetu wa Taaluma kwenye Telegram.',
    parentTelegramBtn: 'Tuma Ujumbe kwa @adortutors kwenye Telegram',

    tutorBannerBadge: 'Uhakiki wa Vyeti vya Taaluma Unaendelea',
    tutorHeadingPrefix: 'Karibu,',
    tutorHeadingSuffix: 'Jalada Lako la Ualimu Linakaguliwa na Utawala',
    tutorIntroDesc:
      'Vyeti vyako vya taaluma, kitambulisho cha taifa, na wasifu wa kufundisha vimewasilishwa kwenye Dawati la Uhakiki la Ador. Ufikiaji wa Bodi ya Kazi utafunguliwa mara tu baada ya uthibitisho.',
    tutorStep1Title: '1. Ukaguzi wa Nyaraka na CGPA',
    tutorStep1Desc:
      'Timu yetu inakagua Shahada/Tempo, Nakala ya Matokeo, Cheti cha Mtihani wa Kuingia Chuo, na Kitambulisho.',
    tutorStep2Title: '2. Uthibitisho wa Masharti kwenye Telegram',
    tutorStep2Desc:
      'Wasiliana na @adortutors kwenye Telegram kwa kutumia kitufe kilicho hapa chini ili kuthibitisha masharti ya kazi.',
    tutorStep3Title: '3. Kufunguliwa kwa Bodi ya Kazi',
    tutorStep3Desc:
      'Ukishaidhinishwa, unaweza kuomba kazi za kufundisha mwanafunzi mmoja-kwa-mmoja na kuwasilisha ripoti.',
    tutorQaTitle: 'Kamilisha Hatua Yako ya Mwisho kwenye Telegram (@adortutors)',
    tutorQaDesc:
      'Bofya kitufe hapa chini kufungua Telegram ukiwa na ujumbe wenye jina lako kamili ili kukamilisha uhakiki.',
    tutorTelegramBtn: 'Jadili Masharti kwenye Telegram (@adortutors)',

    checkApprovalStatusBtn: 'Angalia Hali ya Idhini',
    signOutSwitchAccountBtn: 'Ondoka / Badilisha Akaunti',

    badgeDeclined: 'Usajili Umekataliwa (Umezuiwa)',
    badgePending: 'Usajili Unakaguliwa',
    titleDeclined: 'Usajili Umekataliwa: Ufikiaji wa Dashibodi Umezuiwa Milele',
    titlePending: 'Akaunti ya Mzazi Imefungwa: Inasubiri Uthibitisho',
    subtitleDeclined: 'Usajili wako umekaguliwa na kukataliwa na Utawala wa Ador.',
    subtitlePending: 'Usajili wako unathibitishwa na utawala wa Ador Tutorial Center.',
    protocolHeading: 'Utaratibu wa Uthibitisho wa Ador',
    protocolBody: 'Usajili wote unathibitishwa na timu yetu ya uratibu kabla ya kuwapangia walimu.',
    registeredParentLabel: 'Mzazi Aliyesajiliwa',
    statusDeclined: 'Imekataliwa (Umezuiwa)',
    statusPending: 'Inasubiri Idhini',
    studentLabel: 'Mwanafunzi',
    locationLabel: 'Mahali',
    dispatchContactTitle: 'Mawasiliano ya Idhini & Upangaji',
    checkingSystem: 'Inakagua mfumo...',
    qualLabel: 'Sifa za Kielimu',
    assignedStatusLabel: 'Hali Iliyopangwa',
    awaitingText: 'Inasubiri uthibitisho wa msimamizi',

    assessmentHeaderTitle: 'Tathmini ya Mtaala na Daraja (Alama 15)',
    assessmentPendingPts: 'Inasubiri Alama 15',
    assessmentPrevBtn: 'Iliyopita',
    assessmentNextBtn: 'Ifuatayo',
    assessmentSubmitBtn: 'Wasilisha Tathmini (Alama 15)',
    assessmentReviewBtn: 'Kagua Maswali & Majibu',
    assessmentLockedNote: 'Matokeo ya tathmini yamefungwa kabisa na yanaonekana kwa Utawala wa Ador pekee.',
  },
};

export function getPendingApprovalTranslations(
  language?: SupportedLanguage
): PendingApprovalTranslationSet {
  const set = (language && translations[language]) || translations.en;
  return {
    ...set,
    checkStatusBtn: set.checkApprovalStatusBtn,
    telegramBtn: set.parentTelegramBtn || set.tutorTelegramBtn,
    signOutBtn: set.signOutSwitchAccountBtn,
    checkingStatus: set.checkingSystem,
    ruleTitle: set.parentStep2Title || set.tutorStep2Title,
    ruleDesc: set.parentStep2Desc || set.tutorStep2Desc,
    expeditedBadge: set.parentBannerBadge || set.tutorBannerBadge,
    confirmTelegramTitle: set.parentQaTitle || set.tutorQaTitle,
    confirmTelegramDesc: set.parentQaDesc || set.tutorQaDesc,
    openTelegramBtn: set.parentTelegramBtn || set.tutorTelegramBtn,
  };
}
