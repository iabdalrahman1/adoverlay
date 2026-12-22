import { useState } from 'react';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { UI_COPY } from '../../i18n/translations';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import type { PublicRoute } from '../../types/tikoverlay';

export function Navbar() {
  const { locale, theme, toggleLocale, toggleTheme, route, setRoute, authReady, profile, isAdmin } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = UI_COPY[locale];

  const navItems: Array<{ label: string; target: PublicRoute }> = [
    { label: t.navFeatures, target: 'features' },
    { label: t.navPricing, target: 'pricing' },
    { label: t.navStore, target: 'alert-store' },
    { label: t.navGuides, target: 'guides' },
    { label: t.navFaq, target: 'faq' },
  ];

  const go = (target: PublicRoute) => {
    setRoute(target);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 glass-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <button type="button" onClick={() => go('landing')} className="cursor-pointer shrink-0">
          <BrandLogo />
        </button>

        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => go(item.target)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                route === item.target
                  ? 'text-violet-600 dark:text-violet-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton compact />

          <button
            type="button"
            onClick={toggleLocale}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Switch language"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{locale === 'ar' ? 'EN' : 'AR'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {profile ? (
            <div className="hidden sm:flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-violet-600 dark:hover:text-violet-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.adminPanel}
                </button>
              )}
              <button
                type="button"
                onClick={() => go('dashboard')}
                className="px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.dashboard}
              </button>
            </div>
          ) : authReady ? (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => go('login')}
                className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.login}
              </button>
              <button
                type="button"
                onClick={() => go('register')}
                className="px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.register}
              </button>
            </div>
          ) : (
            <div className="hidden sm:block w-28 h-8 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D0F16] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => go(item.target)}
              className="block w-full text-start px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={toggleLocale}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {locale === 'ar' ? 'English' : 'العربية'}
            </button>
            {profile ? (
              <button
                type="button"
                onClick={() => go('dashboard')}
                className="flex-1 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold text-center"
              >
                {t.dashboard}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => go('login')}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {t.login}
                </button>
                <button
                  type="button"
                  onClick={() => go('register')}
                  className="flex-1 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold"
                >
                  {t.register}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
