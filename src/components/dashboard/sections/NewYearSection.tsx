import { useEffect, useState } from 'react';
import { Copy, Save, Sparkles } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { ASSETS } from '../../../data/catalog';
import { tr } from '../../../i18n/translations';
import { playAlertSound } from '../../../utils/sound';

export function NewYearSection() {
  const { locale, newYearConfig, saveNewYearConfig, getObsUrl, copyToClipboard, dispatchStreamEvent } = useApp();
  const [draft, setDraft] = useState(newYearConfig);
  const [burstActive, setBurstActive] = useState(false);
  const [countdownText, setCountdownText] = useState('00:00:00:00');

  useEffect(() => {
    const tick = () => {
      const target = new Date(draft.targetDate).getTime();
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const pad = (n: number) => String(n).padStart(2, '0');
      setCountdownText(`${pad(d)}d : ${pad(h)}h : ${pad(m)}m : ${pad(s)}s`);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [draft.targetDate]);

  const triggerCelebration = () => {
    setBurstActive(true);
    playAlertSound('sparkle', 0.6);
    dispatchStreamEvent({
      type: 'newyear',
      username: 'TikOverlay',
      message: tr(locale, 'احتفالية رأس السنة بدأت!', 'New Year celebration triggered!'),
      source: 'test',
    });
    window.setTimeout(() => setBurstActive(false), Math.min(draft.durationSec, 6) * 1000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'تأثيرات الاحتفال ورأس السنة', 'New Year & Celebration Overlay')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(locale, 'عد تنازلي مباشر مع ثيمات احتفالية وألعاب نارية لـ OBS.', 'Live countdown timer, themed fireworks, and celebration bursts for OBS.')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-slate-800 bg-[#08090D] min-h-[320px] flex flex-col items-center justify-center p-8 text-center">
          <img
            src={ASSETS.fireworks}
            alt="New Year Fireworks"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              draft.fireworks ? (burstActive ? 'opacity-70' : 'opacity-35') : 'opacity-10'
            }`}
          />
          <div className="relative z-10 space-y-3">
            <p className="text-xs font-semibold tracking-wide text-violet-300">
              {draft.enabled ? tr(locale, 'التراكب مفعل', 'Overlay Active') : tr(locale, 'التراكب متوقف', 'Overlay Paused')}
            </p>
            {draft.countdownEnabled && (
              <div className="font-mono-num text-3xl sm:text-5xl font-extrabold text-white drop-shadow-lg">
                {countdownText}
              </div>
            )}
            <p className="text-sm text-slate-200">
              {draft.theme} · {draft.celebrationEffect} · {draft.durationSec}s
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={triggerCelebration}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-bold cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {tr(locale, 'تشغيل الألعاب النارية الآن', 'Trigger Celebration')}
              </button>
              <button
                type="button"
                onClick={() => copyToClipboard(getObsUrl('newyear', 'main'))}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer backdrop-blur-xs"
              >
                <Copy className="w-3.5 h-3.5" />
                {tr(locale, 'نسخ رابط OBS', 'Copy OBS URL')}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-4">
          <label className="flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white cursor-pointer">
            <span>{tr(locale, 'تفعيل تراكب رأس السنة', 'Enable New Year Overlay')}</span>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              className="accent-violet-600 w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>{tr(locale, 'تفعيل الألعاب النارية', 'Fireworks Effect')}</span>
            <input
              type="checkbox"
              checked={draft.fireworks}
              onChange={(e) => setDraft({ ...draft, fireworks: e.target.checked })}
              className="accent-violet-600 w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>{tr(locale, 'إظهار العد التنازلي', 'Countdown Timer')}</span>
            <input
              type="checkbox"
              checked={draft.countdownEnabled}
              onChange={(e) => setDraft({ ...draft, countdownEnabled: e.target.checked })}
              className="accent-violet-600 w-4 h-4"
            />
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {tr(locale, 'الثيم', 'Theme')}
            </label>
            <select
              value={draft.theme}
              onChange={(e) => setDraft({ ...draft, theme: e.target.value as typeof draft.theme })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="midnight">Midnight Indigo</option>
              <option value="aurora">Aurora Violet</option>
              <option value="royal-gold">Royal Gold</option>
              <option value="violet-spark">Violet Spark</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'اللون الأساسي', 'Primary')}
              </label>
              <input
                type="color"
                value={draft.primaryColor}
                onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'اللون الثانوي', 'Secondary')}
              </label>
              <input
                type="color"
                value={draft.secondaryColor}
                onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {tr(locale, 'تاريخ العد التنازلي', 'Target Date & Time')}
            </label>
            <input
              type="datetime-local"
              value={draft.targetDate.slice(0, 16)}
              onChange={(e) => setDraft({ ...draft, targetDate: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {tr(locale, 'مدة ظهور التأثير (ث)', 'Duration (sec)')}
            </label>
            <input
              type="number"
              min={2}
              max={60}
              value={draft.durationSec}
              onChange={(e) => setDraft({ ...draft, durationSec: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={() => saveNewYearConfig(draft)}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {tr(locale, 'حفظ إعدادات الاحتفال', 'Save Settings')}
          </button>
        </div>
      </div>
    </div>
  );
}
