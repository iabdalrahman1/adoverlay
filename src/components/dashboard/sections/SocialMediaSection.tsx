import { useEffect, useState } from 'react';
import { Copy, Save } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import type { SocialLinkItem } from '../../../types/tikoverlay';

export function SocialMediaSection() {
  const { locale, socials, saveSocial, getObsUrl, copyToClipboard } = useApp();
  const enabledSocials = socials.filter((s) => s.enabled);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!enabledSocials.length) return;
    const t = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % enabledSocials.length);
    }, 3000);
    return () => window.clearInterval(t);
  }, [enabledSocials.length]);

  const current = enabledSocials[activeIdx % Math.max(1, enabledSocials.length)];

  const updateField = (item: SocialLinkItem, patch: Partial<SocialLinkItem>) => {
    saveSocial({ ...item, ...patch });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'حسابات السوشيال ميديا', 'Social Media Bar')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(locale, 'أضف حساباتك وعاين الشريط المتحرك كما سيظهر على البث.', 'Manage social handles and preview the animated lower-third rotator.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => copyToClipboard(getObsUrl('overlay', 'ov-social'), tr(locale, 'تم نسخ رابط الشريط', 'Social bar OBS URL copied'))}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Copy className="w-3.5 h-3.5" />
          {tr(locale, 'نسخ رابط OBS', 'Copy OBS Link')}
        </button>
      </div>

      {/* Animated live preview */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A0C12] p-8 flex items-center justify-center hero-grid">
        {current ? (
          <div
            key={current.id}
            className="animate-alert-pop inline-flex items-center gap-3 rounded-2xl px-6 py-3.5 bg-[#131620] border border-slate-700 text-white shadow-xl"
          >
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: current.color }} />
            <span className="text-xs uppercase font-bold tracking-wider text-slate-300">{current.platform}</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-num font-bold text-sm">{current.handle}</span>
          </div>
        ) : (
          <p className="text-xs text-slate-400">{tr(locale, 'فعّل منصة واحدة على الأقل للمعاينة.', 'Enable at least one platform to preview.')}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {socials.map((item) => (
          <div key={item.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="font-bold text-sm capitalize text-slate-900 dark:text-white">{item.platform}</span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={() => updateField(item, { enabled: !item.enabled })}
                  className="accent-violet-600"
                />
                {item.enabled ? tr(locale, 'ظاهر', 'Shown') : tr(locale, 'مخفي', 'Hidden')}
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                defaultValue={item.handle}
                onBlur={(e) => {
                  if (e.target.value !== item.handle) updateField(item, { handle: e.target.value });
                }}
                dir="ltr"
                placeholder="@handle"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="url"
                defaultValue={item.url}
                onBlur={(e) => {
                  if (e.target.value !== item.url) updateField(item, { url: e.target.value });
                }}
                dir="ltr"
                placeholder="https://..."
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <label className="flex items-center gap-2">
                {tr(locale, 'الترتيب:', 'Order:')}
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={item.order}
                  onChange={(e) => updateField(item, { order: Number(e.target.value) })}
                  className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2 py-1 font-mono-num text-slate-900 dark:text-white"
                />
              </label>
              <button
                type="button"
                onClick={() => saveSocial(item)}
                className="inline-flex items-center gap-1 text-violet-600 dark:text-violet-400 font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {tr(locale, 'حفظ', 'Save')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
