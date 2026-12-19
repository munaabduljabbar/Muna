import type { ImpactMeasurement, ProgramConfig, ProgramTrack } from '../types/program';

export const BOOTSTRAPPED_ADMIN_EMAIL = 't9713962@rg.moe.gov.sa';

export const ASSET_IMAGES = {
  hero: '/src/assets/images/hero_digital_safety_1797432585244.jpg',
  protectionShield: '/src/assets/images/track_protection_shield_1797432585328.jpg',
  internetHeroes: '/src/assets/images/track_internet_heroes_1797432585561.jpg',
  safeDigitalJourney: '/src/assets/images/track_safe_journey_1797432586839.jpg',
} as const;

export const TRACK_IMAGE_MAP: Record<string, string> = {
  'protection-shield': ASSET_IMAGES.protectionShield,
  'internet-heroes': ASSET_IMAGES.internetHeroes,
  'safe-digital-journey': ASSET_IMAGES.safeDigitalJourney,
};

/**
 * Initial institutional framework configuration.
 * Strictly NO fabricated numbers, NO mock achievements, and NO fake evidences.
 */
export const DEFAULT_PROGRAM_CONFIG: ProgramConfig = {
  isPublic: true,
  programTitle: 'برنامج السلامة الرقمية — نحو بيئة رقمية آمنة وواعية',
  programSlogan: 'نحو جيل واعٍ رقميًا',
  schoolName: 'الابتدائية 396 بالرياض',
  educationRegion: 'الإدارة العامة للتعليم بمنطقة الرياض',
  academicYear: '1448هـ',
  coordinatorName: 'أ/ منى العبدالجبار',
  principalName: '',
  targetAudience: 'طالبات المرحلة الابتدائية',
  overview:
    'مبادرة تربوية وتوعوية متكاملة تُنفّذ في المدرسة الابتدائية 396 بالرياض خلال العام الدراسي 1448هـ؛ تهدف إلى بناء وعي رقمي مبكر لدى طالبات المرحلة الابتدائية، وتمكينهن من مهارات الاستخدام الآمن والمسؤول للأجهزة الذكية والإنترنت عبر مسارات تربوية وتفاعلية موثّقة بالشواهد.',
  vision:
    'إعداد جيل طلابي واعٍ رقميًا، قادر على استثمار التقنية بأمان وإيجابية، وحماية خصوصيته وقيمه في الفضاء الرقمي.',
  mission:
    'تقديم برامج ومبادرات توعوية وتفاعلية مبسطة وملائمة لخصائص طالبات المرحلة الابتدائية، بالتكامل بين المدرسة والأسرة لتعزيز السلوك الرقمي الآمن والمواطنة الرقمية المسؤولة.',
  generalObjectives: [
    'تنمية الوعي بمفاهيم السلامة الرقمية وحماية البيانات الشخصية لدى طالبات المرحلة الابتدائية.',
    'إكساب الطالبات مهارات التمييز بين المحتوى الآمن وغير الآمن وطرق التصرف السليم عند مواجهة أي خطر رقمي.',
    'تعزيز قيم المواطنة الرقمية الإيجابية واحترام الآخرين ومكافحة التنمر الإلكتروني.',
    'توظيف التعلم التفاعلي الرقمي لتثبيت قواعد الأمان الإلكتروني بأسلوب شيّق ومناسب للفئة العمرية.',
    'إشراك الأسرة وتعزيز دورها الإرشادي في متابعة الاستخدام المتوازن والآمن للتقنية.',
  ],
  metrics: {
    initiativesCount: null,
    activitiesCount: null,
    beneficiariesCount: null,
    digitalParticipationsCount: null,
    evidencesCount: null,
  },
  closingReport: {
    keyAchievements: [],
    expectedImpact:
      'يُتوقع أن يسهم البرنامج في رفع مستوى الوعي الوقائي لدى طالبات المرحلة الابتدائية حول حماية الخصوصية، وترسيخ قواعد التعامل الآمن مع المنصات والألعاب الرقمية، وبناء ثقافة الإبلاغ الفوري للوالدين أو المعلمة عند التعرض لأي موقف غير آمن.',
    achievedImpact: '',
    challenges: [],
    recommendations: [],
    developmentOpportunities: [],
  },
};

export const DEFAULT_TRACKS: ProgramTrack[] = [
  {
    id: 'protection-shield',
    isPublic: true,
    order: 1,
    slug: 'protection-shield',
    title: 'درع الحماية',
    subtitle: 'التوعية الوقائية وحماية الخصوصية الرقمية',
    description:
      'مسار توعوي تأسيسي يركّز على بناء خط الدفاع الأول لدى الطالبة لحماية خصوصيتها وبياناتها الشخصية، وفهم قواعد الأمان الأساسية أثناء استخدام الأجهزة الذكية والإنترنت.',
    objectives: [
      'تعريف الطالبات بمفهوم البيانات الشخصية وأهمية عدم مشاركتها مع الغرباء.',
      'توعية الطالبات بأسس اختيار كلمات المرور القوية والحفاظ على سرية الحسابات.',
      'تدريب الطالبات على خطوات التصرف الآمن وطلب المساعدة من الوالدين أو إدارة المدرسة عند مواجهة أي محتوى مقلق.',
    ],
    topics: [
      'حماية المعلومات والصور الشخصية',
      'كلمات المرور القوية وأمان الحسابات',
      'التحقق من الروابط والرسائل المجهولة',
      'الاستخدام المتوازن والصحي للشاشات',
    ],
    implementationMechanism:
      'يُنفّذ المسار عبر لقاءات توعوية مبسطة داخل الفصول، وإذاعات مدرسية هادفة، وعروض مرئية إرشادية، ورسائل تثقيفية موجهة للطالبات وأولياء الأمور مع توثيق كل فعالية بالشواهد في المكتبة الإلكترونية.',
    activities: [
      'ورش عمل صفية مبسطة حول حماية الخصوصية',
      'فقرات توعوية في الإذاعة المدرسية',
      'بطاقات ومطويات إرشادية للسلامة الرقمية',
    ],
    platformUrl: '',
    platformStations: [],
    participationMethod: '',
    participationResultsSummary: '',
  },
  {
    id: 'internet-heroes',
    isPublic: true,
    order: 2,
    slug: 'internet-heroes',
    title: 'أبطال الإنترنت',
    subtitle: 'المواطنة الرقمية الإيجابية والسلوك المسؤول',
    description:
      'مسار تربوي تطبيقي يغرس قيم المواطنة الرقمية واللطف الإلكتروني، ويُحوّل الطالبة من مستخدمة متلقية إلى قدوة إيجابية تتعامل بمسؤولية واحترام في البيئات والألعاب الرقمية.',
    objectives: [
      'ترسيخ آداب التواصل الرقمي واللطف في التعامل مع الآخرين عبر الإنترنت.',
      'تمكين الطالبات من التعرف على صور التنمر الإلكتروني وكيفية الوقاية منه والإبلاغ عنه.',
      'تنمية التفكير الناقد المبسط للتمييز بين المعلومات الموثوقة والشائعات الرقمية.',
    ],
    topics: [
      'آداب الحوار واللطف الرقمي',
      'الوقاية من التنمر الإلكتروني',
      'الأمان في الألعاب الإلكترونية والتطبيقات',
      'البصمة الرقمية الإيجابية',
    ],
    implementationMechanism:
      'يُقدّم المسار من خلال مواقف تمثيلية تعليمية، ومسابقات صفية تحفيزية، وحلقات نقاش موجهة تستند إلى سيناريوهات واقعية قريبة من عالم الطالبات اليومي.',
    activities: [
      'سيناريوهات ومواقف تطبيقية لاتخاذ القرار الرقمي الصحيح',
      'مبادرة ميثاق اللطف الرقمي داخل الفصل',
      'مسابقات وأنشطة تفاعلية لاختبار الوعي الرقمي',
    ],
    platformUrl: '',
    platformStations: [],
    participationMethod: '',
    participationResultsSummary: '',
  },
  {
    id: 'safe-digital-journey',
    isPublic: true,
    order: 3,
    slug: 'safe-digital-journey',
    title: 'رحلتي الرقمية الآمنة',
    subtitle: 'منصة تعليمية تفاعلية لتطبيق مهارات السلامة الرقمية',
    description:
      'منصة تعليمية تفاعلية مصممة باستخدام Lovable خصيصًا لدعم طالبات المرحلة الابتدائية في تعلّم قواعد السلامة الرقمية عبر محطات تعليمية ممتعة ومواقف تفاعلية شيّقة تعزز الفهم والتطبيق العملي.',
    objectives: [
      'تقديم تجربة تعلم رقمية تفاعلية آمنة تجذب طالبات المرحلة الابتدائية وتثبّت المفاهيم الوقائية.',
      'قياس استيعاب الطالبات لمواقف السلامة الرقمية من خلال محطات وأنشطة تطبيقية فورية.',
      'تعزيز التعلم الذاتي بإشراف المدرسة ومشاركة الأسرة عبر رابط إلكتروني مباشر وسهل الوصول.',
    ],
    topics: [
      'التعلم باللعب والمحطات الرقمية الآمنة',
      'اتخاذ القرار السليم في المواقف الإلكترونية اليومية',
      'تعزيز مهارات الحماية الذاتية والتفاعل المسؤول',
    ],
    implementationMechanism:
      'إتاحة رابط المنصة التفاعلية للطالبات وأولياء الأمور وتفعيلها خلال الحصص الإثرائية والأنشطة اللاصفية، ثم توثيق مشاركات الطالبات وصور التنفيذ في مكتبة الشواهد.',
    activities: [
      'جولات تعليمية موجّهة داخل محطات المنصة',
      'تطبيقات تفاعلية فردية وجماعية في معمل الحاسب أو المنزل بإشراف الأسرة',
      'توثيق مشاركات الطالبات ونتائج الإنجاز الفعلي',
    ],
    platformUrl: 'https://amanah-digital-adventures.lovable.app',
    platformStations: [
      'محطة التعرف على الهوية والخصوصية الرقمية',
      'محطة الحماية من الروابط والمحتوى غير الآمن',
      'محطة اللطف الإلكتروني والمواطنة الرقمية',
      'محطة التحديات التفاعلية وتقييم الفهم',
    ],
    participationMethod:
      'تدخل الطالبة إلى المنصة عبر الرابط المباشر من الجهاز المدرسي أو بإشراف ولي الأمر في المنزل، ثم تتنقل عبر المحطات التعليمية التفاعلية خطوة بخطوة وتجيب عن المواقف التطبيقية لإتمام رحلتها الرقمية الآمنة.',
    participationResultsSummary: '',
  },
];

export const DEFAULT_IMPACT_MEASUREMENT: ImpactMeasurement = {
  isPublic: true,
  beforeAwarenessPercent: null,
  afterAwarenessPercent: null,
  beforeAwarenessLevel: '',
  afterAwarenessLevel: '',
  improvementPercent: null,
  impactResultsSummary: '',
  actualImpact: '',
  acquiredSkills: [],
  recommendations: [],
};
