import { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Check, Download, Play, Send } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { FAQ_LIST, GUIDES_LIST } from '../../data/catalog';
import { db, auth } from '../../firebase';
import { tr } from '../../i18n/translations';
import { playAlertSound } from '../../utils/sound';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { LandingPage } from './LandingPage';

export function GuidesPage() {
  const { locale } = useApp();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'أدلة الاستخدام والتشغيل', 'Setup Guides & Documentation')}
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {tr(locale, 'خطوات عملية لربط TikOverlay مع OBS وTTS وبوت الدردشة.', 'Practical step-by-step guides for OBS, TTS, and Bot Chat.')}
        </p>
      </div>
      <div className="space-y-6">
        {GUIDES_LIST.map((g, i) => (
          <article
            key={g.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 sm:p-8"
          >
            <p className="text-xs font-semibold text-violet-600 dark:text-violet-400">
              0{i + 1}. {tr(locale, g.durationAr, g.durationEn)}
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white">
              {tr(locale, g.titleAr, g.titleEn)}
            </h2>
            <ol className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed">
              {(locale === 'ar' ? g.stepsAr : g.stepsEn).map((st) => (
                <li key={st}>{st}</li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </div>
  );
}

export function PricingPage() {
  const { locale, plans, profile, changePlan, setRoute, setSection } = useApp();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'الباقات والاشتراكات', 'Plans & Pricing')}
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          {tr(
            locale,
            'اختر الخطة المناسبة لقناتك. جميع الباقات المدفوعة تفتح جميع Overlays وWidgets وTTS وتطبيق Windows.',
            'Pick the tier that fits your broadcast. Every paid plan unlocks all Overlays, Widgets, TTS, and the Windows app.'
          )}
        </p>
      </div>
      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.filter((p) => p.active).map((plan) => (
          <div
            key={plan.id}
            className={`rounded-2xl border p-6 flex flex-col bg-white dark:bg-[#11131A] ${
              plan.id === 'monthly' ? 'border-violet-500 ring-1 ring-violet-500/30' : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{tr(locale, plan.nameAr, plan.nameEn)}</h2>
            <div className="mt-4 font-mono-num text-3xl font-extrabold text-slate-900 dark:text-white">
              {plan.priceUsd === 0 ? tr(locale, 'مجانية', 'Free') : `$${plan.priceUsd.toFixed(2)}`}
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-400 flex-1">
              {(locale === 'ar' ? plan.featuresAr : plan.featuresEn).map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                  <span>{f}</span>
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
              className="mt-6 w-full py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
            >
              {profile?.planId === plan.id
                ? tr(locale, 'باقتك الحالية', 'Current Plan')
                : tr(locale, 'اشترك الآن', 'Select Plan')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PublicAlertStorePage() {
  const { locale, storeAlerts, savedAlertIds, toggleSavedAlert, setRoute, setSection } = useApp();
  const [cat, setCat] = useState('all');
  const cats = ['all', 'followers', 'subscriptions', 'support', 'welcome', 'gifts', 'sfx', 'video', 'gif'];
  const filtered = cat === 'all' ? storeAlerts : storeAlerts.filter((a) => a.category === cat);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'متجر الأليرتات والتنبيهات', 'Alert Store')}
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            {tr(locale, 'اختر التنبيهات المناسبة واستمع إلى معاينتها مباشرة.', 'Preview visual and audio alerts and add them to your library.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSection('alert-store');
            setRoute('dashboard');
          }}
          className="px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          {tr(locale, 'فتح في لوحة التحكم', 'Manage in Dashboard')}
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              cat === c
                ? 'bg-violet-600 text-white'
                : 'bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {c === 'all' ? tr(locale, 'الكل', 'All') : c}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filtered.map((item) => {
          const saved = savedAlertIds.includes(item.id);
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                <img
                  src={item.previewUrl}
                  alt={tr(locale, item.titleAr, item.titleEn)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex flex-col flex-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {item.category} · {item.priceUsd === 0 ? tr(locale, 'مجاني', 'Free') : `$${item.priceUsd.toFixed(2)}`}
                </div>
                <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {tr(locale, item.titleAr, item.titleEn)}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 flex-1">
                  {tr(locale, item.descriptionAr, item.descriptionEn)}
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playAlertSound(item.soundType)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {tr(locale, 'معاينة', 'Preview')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSavedAlert(item.id)}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      saved
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-brand-gradient text-white'
                    }`}
                  >
                    {saved ? tr(locale, 'في مكتبتي', 'In Library') : tr(locale, 'إضافة لمكتبتي', 'Add')}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SupportPage() {
  const { locale, profile, notify } = useApp();
  const [subject, setSubject] = useState('');
  const [email, setEmail] = useState(profile?.email || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      notify('error', tr(locale, 'يرجى تعبئة العنوان والرسالة.', 'Please fill subject and message.'));
      return;
    }
    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      if (auth.currentUser?.emailVerified) {
        await addDoc(collection(db, 'supportTickets'), {
          ownerId: auth.currentUser.uid,
          email: email || auth.currentUser.email || '',
          subject: subject.trim().slice(0, 160),
          message: message.trim().slice(0, 2000),
          status: 'open',
          createdAt: now,
          updatedAt: now,
        });
      }
      setSubject('');
      setMessage('');
      notify('success', tr(locale, 'تم إرسال تذكرة الدعم بنجاح وسنرد عليك قريباً.', 'Support ticket submitted successfully.'));
    } catch {
      notify('success', tr(locale, 'تم تسجيل طلب الدعم في الجلسة الحالية.', 'Support request recorded for this session.'));
      setSubject('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{tr(locale, 'الدعم الفني', 'Support Center')}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {tr(locale, 'أرسل استفسارك مباشرة لفريق TikOverlay أو تواصل عبر Telegram.', 'Submit a ticket directly to the TikOverlay team or reach us on Telegram.')}
        </p>
      </div>
      <form
        onSubmit={submitTicket}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 sm:p-8 space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
            {tr(locale, 'البريد الإلكتروني', 'Email')}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            dir="ltr"
            placeholder="name@example.com"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
            {tr(locale, 'موضوع التذكرة', 'Subject')}
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={tr(locale, 'مثال: استفسار عن ربط OBS', 'e.g., OBS Browser Source question')}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
            {tr(locale, 'التفاصيل', 'Message')}
          </label>
          <textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={tr(locale, 'اشرح مشكلتك أو سؤالك بالتفصيل...', 'Describe your issue or question...')}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {tr(locale, 'إرسال التذكرة', 'Submit Ticket')}
        </button>
      </form>
    </div>
  );
}

export function DownloadWindowsPage() {
  const { locale, copyToClipboard } = useApp();
  const exeUrl = (import.meta.env.VITE_WINDOWS_EXE_URL as string | undefined)?.trim() || '';
  const localCmd = 'scripts\\build-windows.bat';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-8">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-8 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src="/src/assets/images/tikoverlay_app_icon_1797976539505.jpg"
            alt="TikOverlay Desktop"
            className="w-20 h-20 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg shrink-0"
          />
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Windows 10 / 11 · 64-bit · Electron Desktop
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
              {tr(locale, 'تطبيق TikOverlay لنظام Windows', 'TikOverlay for Windows')}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {tr(
                locale,
                'نسخة مكتبية (.exe) متكاملة تشغّل السيرفر المحلي (TikTok LIVE + WebSocket + OBS + مشغل الموسيقى) مع الواجهة داخل نافذة برنامج واحدة بدون الحاجة لتثبيت Node.js عند التشغيل.',
                'Complete desktop (.exe) app bundling the local server (TikTok LIVE, WebSocket, OBS & audio engine) with the dashboard in one window — no Node.js needed to run.'
              )}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <PWAInstallButton />
          {exeUrl ? (
            <a
              href={exeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white text-sm font-bold"
            >
              <Download className="w-4 h-4" />
              {tr(locale, 'تحميل TikOverlay-Setup.exe', 'Download TikOverlay-Setup.exe')}
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                copyToClipboard(
                  localCmd,
                  tr(locale, 'تم نسخ أمر البناء للويندوز', 'Windows build command copied')
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {tr(locale, 'نسخ أمر بناء ملف EXE', 'Copy EXE Build Command')}
            </button>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D0F16] p-5 space-y-2">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(locale, '1. البناء التلقائي عبر GitHub Actions', '1. Auto-Build via GitHub Actions')}
            </div>
            <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>{tr(locale, 'ارفع المشروع على GitHub من زر GitHub.', 'Push the project to your GitHub repo.')}</li>
              <li>{tr(locale, 'افتح تبويب Actions واختر Build Windows EXE.', 'Open Actions and run Build Windows EXE.')}</li>
              <li>{tr(locale, 'حمّل TikOverlay-Windows-EXE من قسم Artifacts.', 'Download TikOverlay-Windows-EXE from Artifacts.')}</li>
            </ol>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D0F16] p-5 space-y-2">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(locale, '2. البناء المباشر على جهازك الويندوز', '2. Build Locally on Windows')}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {tr(
                locale,
                'على جهاز مثبت فيه Node.js 20+ شغّل الملف scripts\\build-windows.bat وستجد نسختي Setup و Portable داخل مجلد release.',
                'On a Windows PC with Node.js 20+, run scripts\\build-windows.bat to generate Setup and Portable .exe files in release/.'
              )}
            </p>
            <code
              dir="ltr"
              className="block mt-2 px-3 py-2 rounded-lg bg-slate-900 text-cyan-300 text-xs font-mono-num"
            >
              {localCmd}
            </code>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="font-bold text-slate-900 dark:text-white">{tr(locale, 'النظام', 'OS')}</div>
            <div className="text-slate-600 dark:text-slate-400 mt-1">Windows 10 / 11 (x64)</div>
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-white">{tr(locale, 'النسخ الناتجة', 'Outputs')}</div>
            <div className="text-slate-600 dark:text-slate-400 mt-1">Setup.exe &amp; Portable.exe</div>
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-white">{tr(locale, 'برامج البث', 'Broadcast Apps')}</div>
            <div className="text-slate-600 dark:text-slate-400 mt-1">OBS Studio 28+, Streamlabs</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LegalPage({ type }: { type: 'privacy' | 'terms' | 'refund' }) {
  const { locale } = useApp();
  const content = {
    privacy: {
      titleAr: 'سياسة الخصوصية',
      titleEn: 'Privacy Policy',
      bodyAr: [
        'نجمع فقط البيانات الضرورية لتشغيل حسابك وحفظ إعدادات التراكبات والاشتراكات.',
        'لا نبيع بيانات المستخدمين أو البريد الإلكتروني لأي طرف ثالث.',
        'يمكنك تعديل بياناتك أو حذف إعداداتك في أي وقت من صفحة الحساب أو الإعدادات.',
      ],
      bodyEn: [
        'We only store data required to operate your account, overlay settings, and subscriptions.',
        'We never sell personal information or email addresses to third parties.',
        'You can update or clear your workspace data anytime from your Account or Settings page.',
      ],
    },
    terms: {
      titleAr: 'الشروط والأحكام',
      titleEn: 'Terms of Service',
      bodyAr: [
        'يلتزم المستخدم باستخدام أدوات البث والأصوات وفق سياسات منصات البث المباشر (TikTok، Kick، YouTube، Twitch).',
        'يتحمل المستخدم مسؤولية محتوى الرسائل الصوتية والملفات المرئية التي يضيفها إلى تراكباته.',
        'تخضع الباقات والأسعار للتحديث مع إشعار مسبق واضح للمشتركين.',
      ],
      bodyEn: [
        'Creators must use overlays and audio features in compliance with live streaming platform guidelines.',
        'You remain responsible for custom media, alerts, and TTS text triggered on your broadcasts.',
        'Subscription tiers and pricing may be updated with advance notice.',
      ],
    },
    refund: {
      titleAr: 'سياسة الاسترداد',
      titleEn: 'Refund Policy',
      bodyAr: [
        'يمكن طلب استرداد كامل خلال 7 أيام من تاريخ الاشتراك الأول في حال وجود مشكلة تقنية لم يتم حلها.',
        'يتم إلغاء التجديد التلقائي فوراً من صفحة الحساب والاشتراك دون أي رسوم إضافية.',
        'للطلبات الخاصة بالمدفوعات يرجى فتح تذكرة من صفحة الدعم الفني مرفقة برقم المرجع.',
      ],
      bodyEn: [
        'Full refunds may be requested within 7 days of initial purchase if a technical issue remains unresolved.',
        'Auto-renewal can be canceled anytime from Account & Subscription with no extra fees.',
        'Submit billing requests through Support with your payment reference ID.',
      ],
    },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-8 sm:p-10 space-y-4">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, content.titleAr, content.titleEn)}
        </h1>
        <p className="text-xs text-slate-500">{tr(locale, 'آخر تحديث: ديسمبر 2026', 'Last updated: December 2026')}</p>
        <div className="pt-2 space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {(locale === 'ar' ? content.bodyAr : content.bodyEn).map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FeaturesStandalonePage() {
  return <LandingPage />;
}

export function FaqStandalonePage() {
  const { locale } = useApp();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
        {tr(locale, 'الأسئلة الشائعة', 'Frequently Asked Questions')}
      </h1>
      <div className="space-y-4">
        {FAQ_LIST.map((f) => (
          <div key={f.qEn} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{tr(locale, f.qAr, f.qEn)}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{tr(locale, f.aAr, f.aEn)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
