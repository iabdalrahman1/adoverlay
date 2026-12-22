import { useState } from 'react';
import { Download, ExternalLink, Laptop, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { tr } from '../../i18n/translations';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { locale, setRoute } = useApp();
  const { isInstallable, isInstalled, isIOS, inIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={tr(locale, 'تثبيت TikOverlay كتطبيق مستقل على سطح المكتب', 'Install TikOverlay as a Desktop App')}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer shrink-0'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{tr(locale, 'تثبيت التطبيق', 'Install App')}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-gradient text-white flex items-center justify-center shrink-0">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {isIOS
                      ? tr(locale, 'تثبيت التطبيق على الآيفون / الآيباد', 'Install on iPhone / iPad')
                      : tr(locale, 'تثبيت TikOverlay كتطبيق على جهازك', 'Install TikOverlay App')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {tr(locale, 'يعمل كبرنامج مستقل بأيقونة على سطح المكتب', 'Runs as a standalone desktop window')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                <li>{tr(locale, 'اضغط على زر المشاركة (Share) في شريط Safari.', 'Tap the Share button in Safari toolbar.')}</li>
                <li>{tr(locale, 'اختر إضافة إلى الشاشة الرئيسية (Add to Home Screen).', 'Scroll down and tap Add to Home Screen.')}</li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {inIframe && (
                  <p className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-violet-700 dark:text-violet-300">
                    {tr(
                      locale,
                      'لأنك تتصفح من نافذة المعاينة، افتح التطبيق في تبويب متصفح مستقل أولاً ليظهر خيار التثبيت الفوري في Chrome / Edge.',
                      'Open the app in a standalone browser tab first so Chrome/Edge can display the one-click Install prompt.'
                    )}
                  </p>
                )}
                <ol className="space-y-1.5 list-decimal list-inside">
                  <li>{tr(locale, 'افتح التطبيق في Chrome أو Edge على الويندوز.', 'Open the app in Chrome or Microsoft Edge on Windows.')}</li>
                  <li>
                    {tr(
                      locale,
                      'اضغط أيقونة التثبيت في يمين شريط العنوان (أو القائمة ⋮ ← تثبيت TikOverlay).',
                      'Click the Install icon in the address bar (or Menu ⋮ → Install TikOverlay).'
                    )}
                  </li>
                  <li>{tr(locale, 'سيظهر البرنامج بأيقونته مباشرة على سطح المكتب.', 'TikOverlay will be added to your Desktop & Start Menu.')}</li>
                </ol>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {!isIOS && (
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setShowGuide(false)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {tr(locale, 'فتح في تبويب مستقل للتثبيت', 'Open Standalone Tab')}
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowGuide(false);
                  setRoute('download');
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {tr(locale, 'بناء ملف EXE', 'Windows EXE Guide')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const { locale } = useApp();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      {tr(locale, 'وضع عدم الاتصال — يتم عرض البيانات المخزنة', 'Offline Mode — Cached data active')}
    </div>
  );
}
