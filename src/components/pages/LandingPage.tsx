import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  ChevronDown,
  Download,
  Layers,
  LayoutGrid,
  Mic,
  Monitor,
  Music,
  Radio,
  Share2,
  Target,
  Trophy,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ASSETS, FAQ_LIST, TESTIMONIALS } from '../../data/catalog';
import { tr } from '../../i18n/translations';
import type { DashboardSection } from '../../types/tikoverlay';

export function LandingPage() {
  const { locale, setRoute, setSection, plans, events, changePlan, profile, notify } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const features: Array<{
    title: string;
    descAr: string;
    descEn: string;
    icon: typeof Layers;
    sec: DashboardSection;
    span?: string;
  }> = [
    {
      title: 'Overlays',
      descAr: '9 تراكبات احترافية قابلة للتخصيص الكامل مع معاينة فورية وروابط OBS شفافة.',
      descEn: '9 customizable live overlays with real-time preview and transparent OBS links.',
      icon: Layers,
      sec: 'overlays',
      span: 'lg:col-span-2',
    },
    {
      title: 'Alerts',
      descAr: 'متجر تنبيهات بصري مع مؤثرات صوتية وتخصيص كامل للمتابعات والهدايا.',
      descEn: 'Visual alert store with instant audio previews and gift alert customization.',
      icon: Bell,
      sec: 'alert-store',
    },
    {
      title: 'Widgets',
      descAr: 'ودجتات مرنة يمكنك دمجها في مشهد واحد داخل محرر Link Collection.',
      descEn: 'Flexible widgets unified into one browser source via Link Collection.',
      icon: LayoutGrid,
      sec: 'link-collection',
    },
    {
      title: 'Stream Goals',
      descAr: 'أهداف متعددة للإعجابات والمتابعين والتعليقات مع شريط تقدم متجدد تلقائياً.',
      descEn: 'Multiple goals for likes, followers, and comments with auto-updating progress bars.',
      icon: Target,
      sec: 'goals',
    },
    {
      title: 'TTS',
      descAr: 'تحويل التعليقات إلى صوت عربي وإنجليزي مع فلترة كلمات وقائمة انتظار.',
      descEn: 'Arabic & English text-to-speech reader with banned word filter and live queue.',
      icon: Mic,
      sec: 'tts',
    },
    {
      title: 'Bot Chat',
      descAr: 'بوت أوامر ذكي للرد التلقائي على أسئلة المتابعين وإدارة الأوامر المخصصة.',
      descEn: 'Automated command bot with cooldowns, permissions, and execution logs.',
      icon: Bot,
      sec: 'bot-chat',
    },
    {
      title: 'Music Player',
      descAr: 'مشغل موسيقى مرخص للبث المباشر مع قائمة انتظار وإعدادات طلب الأغاني.',
      descEn: 'Licensed live stream audio player with queue and song request controls.',
      icon: Music,
      sec: 'music',
    },
    {
      title: 'Leaderboards',
      descAr: 'تصنيف الداعمين والمتفاعلين يومياً وأسبوعياً وشهرياً برابط OBS مستقل.',
      descEn: 'Daily, weekly, and monthly supporter leaderboards with dedicated OBS links.',
      icon: Trophy,
      sec: 'leaderboard',
    },
    {
      title: 'OBS Integration',
      descAr: 'تزامن مباشر عبر WebSocket مع Browser Source بدون إعادة لصق الروابط.',
      descEn: 'Real-time WebSocket sync with OBS Browser Source without updating URLs.',
      icon: Monitor,
      sec: 'link-collection',
    },
    {
      title: 'Streamlabs Integration',
      descAr: 'لوحة ربط واضحة لمتابعة حالة API واختبار التنبيهات بصورة شفافة.',
      descEn: 'Clear OAuth status and event routing controls for Streamlabs alerts.',
      icon: Radio,
      sec: 'streamlabs',
    },
    {
      title: 'Statistics',
      descAr: 'رسوم بيانية تفاعلية لنشاط البث والمشاهدين والإعجابات خلال فترات متعددة.',
      descEn: 'Interactive charts tracking stream activity, viewers, likes, and comments.',
      icon: BarChart3,
      sec: 'statistics',
    },
    {
      title: 'Social Media',
      descAr: 'شريط متحرك لحسابات TikTok وInstagram وYouTube وKick وTwitch وX وDiscord.',
      descEn: 'Animated rotator for TikTok, Instagram, YouTube, Kick, Twitch, X, and Discord.',
      icon: Share2,
      sec: 'social',
    },
  ];

  const steps = [
    { ar: 'إنشاء حساب', en: 'Create Account', dAr: 'سجّل عبر Google أو البريد مع رمز تحقق OTP.', dEn: 'Sign in with Google or email OTP verification.' },
    { ar: 'إدخال اسم المستخدم', en: 'Enter Username', dAr: 'أضف اسم قناتك في البث المباشر.', dEn: 'Enter your live broadcast channel handle.' },
    { ar: 'الاتصال بالبث', en: 'Connect Stream', dAr: 'اختر الاتصال السحابي أو المحلي.', dEn: 'Choose cloud or local connection mode.' },
    { ar: 'اختيار الأدوات', en: 'Choose Tools', dAr: 'فعّل Overlays والأهداف وTTS وبوت الدردشة.', dEn: 'Configure overlays, goals, TTS, and bot commands.' },
    { ar: 'نسخ روابط OBS', en: 'Copy OBS Links', dAr: 'انسخ رابط واحد أو رابط كل تراكب.', dEn: 'Copy individual overlay URLs or one unified scene.' },
    { ar: 'بدء الاستخدام', en: 'Go Live', dAr: 'استقبل الأحداث المباشرة فوراً أثناء بثك.', dEn: 'Go live and trigger alerts in real time.' },
  ];

  const openTool = (sec: DashboardSection) => {
    setSection(sec);
    setRoute('dashboard');
  };

  return (
    <div className="bg-slate-50 dark:bg-[#08090D]">
      {/* Hero Section */}
      <section className="relative hero-grid border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-violet-600 dark:text-violet-400 mb-3">
                {tr(locale, 'منصة SaaS للبث المباشر · العربية والإنجليزية', 'Live Streaming SaaS · Arabic & English')}
              </p>
              <h1
                className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                {tr(locale, 'كل أدوات بثك المباشر في مكان واحد', 'All your live stream tools in one place')}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                {tr(
                  locale,
                  'تحكم في Overlays والتنبيهات والأهداف وTTS وبوت الدردشة ومشغل الموسيقى ومحرر مشاهد OBS من لوحة واحدة سريعة ومنظمة.',
                  'Manage Overlays, Alerts, Goals, TTS, Bot Chat, Music Player, and unified OBS Browser Source scenes from one clean workspace.'
                )}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRoute(profile ? 'dashboard' : 'register')}
                  className="px-6 py-3 rounded-xl bg-brand-gradient text-white text-sm font-bold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  {tr(locale, 'ابدأ الآن', 'Start Now')}
                </button>
                <a
                  href="#features"
                  className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] text-slate-800 dark:text-slate-200 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors whitespace-nowrap"
                >
                  {tr(locale, 'اكتشف المميزات', 'Explore Features')}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-stretch">
              <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-2xl">
                <img
                  src={ASSETS.heroShowcase}
                  alt={tr(locale, 'واجهة استوديو البث المباشر TikOverlay', 'TikOverlay live streaming studio dashboard')}
                  referrerPolicy="no-referrer"
                  className="w-full h-full min-h-[280px] object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-6">
                  <p className="text-sm font-bold text-white">
                    {tr(locale, 'تزامن فوري عبر WebSocket مع OBS Studio', 'Real-time WebSocket sync for OBS Studio')}
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    {tr(locale, '21 وحدة مترابطة لإدارة البث من شاشة واحدة', '21 connected workspace modules in one control panel')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column Platform Metrics Strip */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { value: '21', labelAr: 'قسم وأداة متكاملة', labelEn: 'Dashboard Modules' },
              { value: '9', labelAr: 'تراكبات OBS جاهزة', labelEn: 'OBS Overlays' },
              { value: '8', labelAr: 'تصنيفات متجر التنبيهات', labelEn: 'Alert Store Categories' },
              { value: 'AR / EN', labelAr: 'دعم RTL وLTR كامل', labelEn: 'Full RTL & LTR Support' },
            ].map((stat) => (
              <div
                key={stat.labelEn}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5"
              >
                <div className="font-mono-num text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {tr(locale, stat.labelAr, stat.labelEn)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {tr(locale, 'أدوات متكاملة لكل مرحلة من بثك', 'Everything you need before and during live streams')}
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            {tr(
              locale,
              'اختر أي أداة لفتحها مباشرة داخل لوحة التحكم وتخصيص إعداداتها ونسخ رابط OBS الخاص بها.',
              'Select any module to open it directly inside the Dashboard, customize its design, and copy its OBS URL.'
            )}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.title}
                type="button"
                onClick={() => openTool(f.sec)}
                className={`text-start group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 hover:border-violet-500/60 transition-colors cursor-pointer ${f.span || ''}`}
              >
                <div className="w-10 h-10 rounded-xl bg-violet-600/10 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tr(locale, f.descAr, f.descEn)}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-[#0B0D14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {tr(locale, 'طريقة العمل في 6 خطوات واضحة', 'How it works in 6 simple steps')}
          </h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {steps.map((step, idx) => (
              <div
                key={step.en}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6"
              >
                <span className="font-mono-num text-xs font-bold text-violet-600 dark:text-violet-400">
                  0{idx + 1}.
                </span>
                <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                  {tr(locale, step.ar, step.en)}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {tr(locale, step.dAr, step.dEn)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {tr(locale, 'الباقات والأسعار', 'Simple, transparent pricing')}
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              {tr(
                locale,
                'خطط مرنة تناسب كل صانع محتوى وقابلة للتعديل من لوحة الإدارة.',
                'Flexible plans for every creator, fully editable from the Admin Console.'
              )}
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.filter((p) => p.active).map((plan) => {
            const isPopular = plan.id === 'monthly';
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-6 bg-white dark:bg-[#11131A] ${
                  isPopular
                    ? 'border-violet-500 ring-1 ring-violet-500/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {tr(locale, plan.nameAr, plan.nameEn)}
                  </h3>
                  {isPopular && (
                    <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                      {tr(locale, 'الأكثر طلباً', 'Popular')}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-mono-num text-3xl font-extrabold text-slate-900 dark:text-white">
                    {plan.priceUsd === 0 ? tr(locale, 'مجانية', 'Free') : `$${plan.priceUsd.toFixed(2)}`}
                  </span>
                  {plan.priceUsd > 0 && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      / {tr(locale, plan.nameAr, plan.interval)}
                    </span>
                  )}
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-400 flex-1">
                  {(locale === 'ar' ? plan.featuresAr : plan.featuresEn).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <span className="text-violet-600 dark:text-violet-400 font-bold">·</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    if (!profile) {
                      setRoute('register');
                      return;
                    }
                    changePlan(plan.id);
                    setSection('account');
                    setRoute('dashboard');
                  }}
                  className={`mt-6 w-full py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isPopular
                      ? 'bg-brand-gradient text-white hover:opacity-95'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tr(locale, 'اختيار الباقة', 'Choose Plan')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Windows Desktop App & Live Activity */}
      <section className="border-y border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-[#0B0D14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {tr(locale, 'تطبيق سطح المكتب · Windows 10/11', 'Desktop Companion · Windows 10/11')}
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {tr(locale, 'حمّل تطبيق TikOverlay لنظام Windows', 'Download TikOverlay for Windows')}
              </h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {tr(
                  locale,
                  'تشغيل محلي مستقر مع دعم الوضع المحلي Local Mode ومزامنة فورية لروابط OBS وتشغيل المؤثرات الصوتية بأقل استهلاك للموارد.',
                  'Low-overhead local mode companion with instant OBS link sync, background audio routing, and fast hotkey triggers.'
                )}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setRoute('download')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {tr(locale, 'صفحة التحميل', 'Open Download Page')}
              </button>
              <button
                type="button"
                onClick={() =>
                  notify(
                    'info',
                    tr(
                      locale,
                      'تم تجهيز حزمة المعلومات — أضف رابط المثبت الرسمي من لوحة الإدارة.',
                      'Installer placeholder ready — configure your signed EXE URL in Admin Settings.'
                    )
                  )
                }
                className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {tr(locale, 'متطلبات النظام', 'System Requirements')}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-8 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-violet-500" />
                {tr(locale, 'آخر الأحداث والنشاط المباشر', 'Recent Live Activity')}
              </h2>
              <button
                type="button"
                onClick={() => openTool('recent-events')}
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
              >
                {tr(locale, 'فتح السجل الكامل', 'View full log')}
              </button>
            </div>
            {events.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl px-4">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {tr(locale, 'لا توجد أحداث مباشرة مسجلة بعد', 'No live events recorded yet')}
                </p>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                  {tr(
                    locale,
                    'نحرص على الشفافية: لا نعرض نشاطاً وهمياً. افتح لوحة التحكم لإرسال حدث اختبار مباشر عبر WebSocket.',
                    'We never display fake activity. Open the Dashboard to dispatch a real WebSocket test event.'
                  )}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {events.slice(0, 5).map((ev) => (
                  <div key={ev.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 dark:text-white">{ev.username}</span>
                      <span className="mx-2 text-slate-400">·</span>
                      <span className="text-slate-600 dark:text-slate-400 truncate">{ev.message || ev.type}</span>
                    </div>
                    <span className="font-mono-num text-xs text-slate-500 shrink-0">
                      {new Date(ev.timestamp).toLocaleTimeString(locale === 'ar' ? 'ar-SA' : 'en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {tr(locale, 'آراء صناع المحتوى', 'Trusted by live creators')}
        </h2>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item) => (
            <figure
              key={item.nameEn}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 flex flex-col justify-between"
            >
              <blockquote className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                “{tr(locale, item.quoteAr, item.quoteEn)}”
              </blockquote>
              <figcaption className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {tr(locale, item.nameAr, item.nameEn)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {tr(locale, item.roleAr, item.roleEn)}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-[#0B0D14]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-center">
            {tr(locale, 'الأسئلة الشائعة', 'Frequently Asked Questions')}
          </h2>
          <div className="mt-10 divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-hidden">
            {FAQ_LIST.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.qEn}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-start font-semibold text-sm text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <span>{tr(locale, item.qAr, item.qEn)}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {tr(locale, item.aAr, item.aEn)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
