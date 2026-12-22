import { useApp } from '../../contexts/AppContext';
import { tr } from '../../i18n/translations';
import { BrandLogo } from './BrandLogo';
import type { PublicRoute } from '../../types/tikoverlay';

export function Footer() {
  const { locale, setRoute } = useApp();

  const links: Array<{ label: string; target: PublicRoute }> = [
    { label: tr(locale, 'المميزات', 'Features'), target: 'features' },
    { label: tr(locale, 'الأسعار', 'Pricing'), target: 'pricing' },
    { label: tr(locale, 'متجر التنبيهات', 'Alert Store'), target: 'alert-store' },
    { label: tr(locale, 'الأدلة', 'Guides'), target: 'guides' },
    { label: tr(locale, 'الأسئلة الشائعة', 'FAQ'), target: 'faq' },
    { label: tr(locale, 'تحميل Windows', 'Windows App'), target: 'download' },
  ];

  const legal: Array<{ label: string; target: PublicRoute }> = [
    { label: tr(locale, 'سياسة الخصوصية', 'Privacy Policy'), target: 'privacy' },
    { label: tr(locale, 'الشروط والأحكام', 'Terms of Service'), target: 'terms' },
    { label: tr(locale, 'سياسة الاسترداد', 'Refund Policy'), target: 'refund' },
    { label: tr(locale, 'الدعم الفني', 'Support'), target: 'support' },
  ];

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#08090D]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1 space-y-3">
            <button type="button" onClick={() => setRoute('landing')} className="cursor-pointer">
              <BrandLogo />
            </button>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              {tr(
                locale,
                'منصة متكاملة لأدوات البث المباشر والتراكبات وروابط OBS المصممة لصناع المحتوى في العالم العربي والعالم.',
                'Complete live-streaming overlays, alerts, goals, and OBS tooling built for modern creators.'
              )}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              {tr(locale, 'المنصة', 'Platform')}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              {links.map((l) => (
                <li key={l.target}>
                  <button
                    type="button"
                    onClick={() => setRoute(l.target)}
                    className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors cursor-pointer"
                  >
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              {tr(locale, 'السياسات والدعم', 'Legal & Support')}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              {legal.map((l) => (
                <li key={l.target}>
                  <button
                    type="button"
                    onClick={() => setRoute(l.target)}
                    className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors cursor-pointer"
                  >
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              {tr(locale, 'تواصل معنا', 'Contact')}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a
                  href="https://t.me/tikoverlay"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                >
                  Telegram · @tikoverlay
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com/tikoverlay.live"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                >
                  Instagram · @tikoverlay.live
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setRoute('support')}
                  className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors cursor-pointer"
                >
                  {tr(locale, 'فتح تذكرة دعم فني', 'Open Support Ticket')}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} TikOverlay. {tr(locale, 'جميع الحقوق محفوظة.', 'All rights reserved.')}</p>
          <p>{tr(locale, 'دعم كامل للغة العربية (RTL) والإنجليزية (LTR)', 'Full Arabic (RTL) & English (LTR) support')}</p>
        </div>
      </div>
    </footer>
  );
}
