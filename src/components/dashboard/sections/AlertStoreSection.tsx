import { useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { playAlertSound } from '../../../utils/sound';
import type { AlertStoreItem } from '../../../types/tikoverlay';

const CATEGORIES = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'followers', ar: 'المتابعون', en: 'Followers' },
  { id: 'subscriptions', ar: 'الاشتراكات', en: 'Subscriptions' },
  { id: 'support', ar: 'الدعم', en: 'Support' },
  { id: 'welcome', ar: 'الترحيب', en: 'Welcome' },
  { id: 'gifts', ar: 'الهدايا', en: 'Gifts' },
  { id: 'sfx', ar: 'مؤثرات صوتية', en: 'SFX' },
  { id: 'video', ar: 'فيديو', en: 'Video' },
  { id: 'gif', ar: 'GIF', en: 'GIF' },
];

export function AlertStoreSection() {
  const { locale, storeAlerts, savedAlertIds, toggleSavedAlert, dispatchStreamEvent } = useApp();
  const [category, setCategory] = useState('all');
  const [detail, setDetail] = useState<AlertStoreItem | null>(null);
  const [customTitle, setCustomTitle] = useState('');

  const filtered = category === 'all' ? storeAlerts : storeAlerts.filter((a) => a.category === category);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'متجر الأليرتات', 'Alert Store')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(
            locale,
            'تصفح التنبيهات البصرية والصوتية وعاينها وأضفها مباشرة إلى مكتبتك.',
            'Browse, preview, customize, and save alerts directly into your stream library.'
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              category === c.id
                ? 'bg-violet-600 text-white'
                : 'bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tr(locale, c.ar, c.en)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filtered.map((item) => {
          const isSaved = savedAlertIds.includes(item.id);
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => {
                  setDetail(item);
                  setCustomTitle(tr(locale, item.titleAr, item.titleEn));
                }}
                className="aspect-[4/3] bg-slate-900 overflow-hidden cursor-pointer text-start"
              >
                <img
                  src={item.previewUrl}
                  alt={tr(locale, item.titleAr, item.titleEn)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </button>
              <div className="p-4 flex flex-col flex-1">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {item.category} · {item.priceUsd === 0 ? tr(locale, 'مجاني', 'Free') : `$${item.priceUsd.toFixed(2)}`}
                </p>
                <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {tr(locale, item.titleAr, item.titleEn)}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 flex-1">
                  {tr(locale, item.descriptionAr, item.descriptionEn)}
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playAlertSound(item.soundType);
                      dispatchStreamEvent({
                        type: 'gift',
                        username: 'AlertPreview',
                        message: tr(locale, item.titleAr, item.titleEn),
                        source: 'test',
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {tr(locale, 'معاينة', 'Preview')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSavedAlert(item.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      isSaved
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-brand-gradient text-white'
                    }`}
                  >
                    {isSaved && <Check className="w-3.5 h-3.5" />}
                    {isSaved ? tr(locale, 'بالمكتبة', 'Saved') : tr(locale, 'إضافة', 'Add')}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-hidden shadow-2xl">
            <div className="relative aspect-[16/9] bg-slate-900">
              <img
                src={detail.previewUrl}
                alt={tr(locale, detail.titleAr, detail.titleEn)}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="absolute top-3 end-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {tr(locale, detail.titleAr, detail.titleEn)}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  {tr(locale, detail.descriptionAr, detail.descriptionEn)}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {tr(locale, 'عنوان التنبيه المخصص', 'Custom Alert Message')}
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    playAlertSound(detail.soundType);
                    dispatchStreamEvent({
                      type: 'gift',
                      username: 'StreamVIP',
                      message: customTitle || detail.titleEn,
                      source: 'test',
                    });
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  {tr(locale, 'تشغيل المعاينة', 'Play Preview')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleSavedAlert(detail.id);
                    setDetail(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
                >
                  {savedAlertIds.includes(detail.id)
                    ? tr(locale, 'إزالة من مكتبتي', 'Remove from Library')
                    : tr(locale, 'إضافة إلى مكتبتي', 'Add to My Library')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
