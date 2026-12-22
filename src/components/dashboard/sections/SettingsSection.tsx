import { Download } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';

export function SettingsSection() {
  const {
    locale,
    setLocale,
    theme,
    setTheme,
    connectionMode,
    setConnectionMode,
    overlays,
    goals,
    actions,
    botCommands,
    socials,
    sceneWidgets,
    notify,
  } = useApp();

  const exportConfig = () => {
    const payload = { overlays, goals, actions, botCommands, socials, sceneWidgets, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tikoverlay-config.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('success', tr(locale, 'تم تصدير إعدادات المنصة', 'Workspace config exported'));
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'الإعدادات العامة', 'Workspace Settings')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(locale, 'تفضيلات المظهر واللغة ووضع الاتصال وتصدير الإعدادات.', 'Appearance, language, connection defaults, and configuration export.')}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{tr(locale, 'المظهر', 'Appearance')}</div>
            <div className="text-xs text-slate-500">{tr(locale, 'التبديل بين الوضع الداكن والفاتح.', 'Toggle between Dark and Light mode.')}</div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setTheme('dark')} className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${theme === 'dark' ? 'bg-violet-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}>
              {tr(locale, 'داكن', 'Dark')}
            </button>
            <button type="button" onClick={() => setTheme('light')} className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${theme === 'light' ? 'bg-violet-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}>
              {tr(locale, 'فاتح', 'Light')}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{tr(locale, 'اللغة والاتجاه', 'Language & Direction')}</div>
            <div className="text-xs text-slate-500">{tr(locale, 'العربية (RTL) أو الإنجليزية (LTR).', 'Arabic (RTL) or English (LTR).')}</div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setLocale('ar')} className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${locale === 'ar' ? 'bg-violet-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}>
              العربية
            </button>
            <button type="button" onClick={() => setLocale('en')} className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${locale === 'en' ? 'bg-violet-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}>
              English
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{tr(locale, 'وضع الاتصال الافتراضي', 'Default Connection Mode')}</div>
            <div className="text-xs text-slate-500">{tr(locale, 'اختر بين الاتصال السحابي أو المحلي.', 'Choose Cloud or Local companion mode.')}</div>
          </div>
          <select value={connectionMode} onChange={(e) => setConnectionMode(e.target.value as 'cloud' | 'local')} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white">
            <option value="cloud">{tr(locale, 'سحابي Cloud', 'Cloud Mode')}</option>
            <option value="local">{tr(locale, 'محلي Local', 'Local Mode')}</option>
          </select>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{tr(locale, 'تصدير نسخة احتياطية', 'Export Configuration')}</div>
            <div className="text-xs text-slate-500">{tr(locale, 'تنزيل ملف JSON يحتوي على جميع التراكبات والأهداف والأوامر.', 'Download JSON backup of overlays, goals, actions, and bot commands.')}</div>
          </div>
          <button type="button" onClick={exportConfig} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            {tr(locale, 'تصدير JSON', 'Export JSON')}
          </button>
        </div>
      </div>
    </div>
  );
}
