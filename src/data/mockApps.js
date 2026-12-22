export const STORE_WA = '201122479813';
export const CHANNEL = 'https://whatsapp.com/channel/0029Vb9Mis75EjxsglwZWx3u';
export const categories = ['تعليم', 'إسلاميات', 'ألعاب', 'أدوات'];

// لإضافة أي فيديو لتطبيق: حط رابط mp4 مباشر أو رابط YouTube في video.url
// مثال: video: { url: 'https://youtu.be/VIDEO_ID', poster: '/apps/studyquest/01_levels.jpg', title: 'فيديو تعريفي' }
const app = (o) => ({
  icon: null,
  apkUrl: '',
  video: null,
  updated: false,
  verified: true,
  type: 'free',
  contact: CHANNEL,
  dist: [0, 0, 0, 0, 0],
  downloads: 0,
  reviews: [],
  changelog: [],
  ...o,
  screenshots: (o.shots || []).map((s) => (typeof s === 'string' ? { src: null, title: s } : s)),
});

export const apps = [
  app({
    slug: 'studyquest',
    name: 'StudyQuest',
    category: 'تعليم',
    type: 'code',
    updated: true,
    developer: 'تكنو بلس | م. أحمد حسين',
    contact: `https://wa.me/${STORE_WA}`,
    color: '#8B5CF6',
    icon: '/apps/studyquest/icon.jpg',
    summary: 'حوّل محاضراتك PDF لمراحل وأسئلة ذكية وتحديات 1v1',
    description:
      'ارفع محاضراتك بصيغة PDF وخلي الذكاء الاصطناعي يحوّلها لخريطة مستويات تفاعلية، وأسئلة صح وغلط واختياري مع تصحيح وشرح فوري، وملخص بعد كل مرحلة، وتحديات لايف مع صحابك واحد ضد واحد.',
    version: '1.0.0',
    size: '—',
    downloads: 0,
    dist: [0, 0, 0, 0, 0],
    // ضيف رابط الفيديو الإعلاني هنا (mp4 مباشر أو YouTube) هيظهر تلقائي جنب الصور
    video: {
      url: '',
      poster: '/apps/studyquest/01_levels.jpg',
      title: 'فيديو تعريفي لـ StudyQuest',
    },
    shots: [
      { src: '/apps/studyquest/01_levels.jpg', title: 'خريطة المستويات' },
      { src: '/apps/studyquest/02_upload.jpg', title: 'رفع المحاضرات' },
      { src: '/apps/studyquest/03_quiz.jpg', title: 'أسئلة وتصحيح فوري' },
      { src: '/apps/studyquest/04_summary.jpg', title: 'ملخص المرحلة' },
      { src: '/apps/studyquest/05_battle.jpg', title: 'تحدي 1v1 لايف' },
      { src: '/apps/studyquest/06_badges.jpg', title: 'الأوسمة والمكافآت' },
    ],
    changelog: [
      {
        v: '1.0.0',
        date: '2026-12-15',
        notes: [
          'تحويل ملفات PDF لمستويات وأسئلة بالذكاء الاصطناعي',
          'وضع تحديات واحد ضد واحد مع صحابك',
          'نظام نقاط XP وأوسمة أسبوعية ولوحة متصدرين',
        ],
      },
    ],
    reviews: [],
  }),
  app({
    slug: 'quran',
    name: 'تطبيق القرآن',
    category: 'إسلاميات',
    developer: 'تكنو بلس | م. أحمد حسين',
    contact: `https://wa.me/${STORE_WA}`,
    color: '#10B981',
    summary: 'قراءة هادئة مع حفظ موضع التوقف (قريباً رابط الـ APK)',
    description:
      'واجهة قراءة واضحة ومريحة للعين، وعلامات حفظ، ووضع ليلي، ومجاني بالكامل بدون إعلانات.',
    version: '1.0.0',
    size: '—',
    downloads: 0,
    dist: [0, 0, 0, 0, 0],
    shots: [
      { src: null, title: 'صفحة القراءة' },
      { src: null, title: 'فهرس السور' },
      { src: null, title: 'العلامات' },
    ],
    changelog: [{ v: '1.0.0', date: '2026-12-22', notes: ['تجهيز النسخة الأولى للرفع على المتجر'] }],
    reviews: [],
  }),
];

export const upcoming = [
  {
    name: 'NIGHTSHIFT',
    category: 'ألعاب',
    note: 'لعبة سباق ليلية ثلاثية الأبعاد — قيد التطوير',
    color: '#06B6D4',
  },
];
