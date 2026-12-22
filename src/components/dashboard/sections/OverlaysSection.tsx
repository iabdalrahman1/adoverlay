import { useState } from 'react';
import { Copy, Play, RotateCcw, Save } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { DEFAULT_OVERLAYS } from '../../../data/catalog';
import { tr } from '../../../i18n/translations';
import { playAlertSound } from '../../../utils/sound';
import type { OverlayConfig } from '../../../types/tikoverlay';

export function OverlaysSection() {
  const { locale, overlays, saveOverlay, getObsUrl, copyToClipboard, dispatchStreamEvent } = useApp();
  const [selectedId, setSelectedId] = useState(overlays[0]?.id || 'ov-like');
  const current = overlays.find((o) => o.id === selectedId) || overlays[0];
  const [draft, setDraft] = useState<OverlayConfig>(current);
  const [previewPulse, setPreviewPulse] = useState(false);

  const selectOverlay = (ov: OverlayConfig) => {
    setSelectedId(ov.id);
    setDraft(ov);
  };

  const triggerTest = () => {
    setPreviewPulse(true);
    playAlertSound(draft.soundEffect, 0.5);
    dispatchStreamEvent({
      type: draft.type === 'like' ? 'like' : draft.type === 'follow' ? 'follow' : draft.type === 'welcome' ? 'join' : 'special',
      username: 'TestViewer',
      message: `${draft.name} preview event`,
      amount: draft.type === 'like' ? 250 : undefined,
      source: 'test',
    });
    window.setTimeout(() => setPreviewPulse(false), 1800);
  };

  const resetCurrent = () => {
    const def = DEFAULT_OVERLAYS.find((o) => o.id === draft.id);
    if (def) setDraft(def);
  };

  const obsUrl = getObsUrl('overlay', draft.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'مكتبة التراكبات Overlays', 'Overlays Library')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(
            locale,
            'خصص جميع أنواع التراكبات التسعة، شاهد المعاينة الحية، وانسخ رابط OBS المباشر.',
            'Customize all 9 live overlay modules, inspect live previews, and copy OBS Browser Source URLs.'
          )}
        </p>
      </div>

      {/* Overlay selector row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {overlays.map((ov) => (
          <button
            key={ov.id}
            type="button"
            onClick={() => selectOverlay(ov)}
            className={`text-start px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              selectedId === ov.id
                ? 'border-violet-500 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            <div className="truncate">{ov.name}</div>
            <div className="text-[11px] font-normal text-slate-500 mt-0.5">
              {ov.enabled ? tr(locale, 'مفعل', 'On') : tr(locale, 'متوقف', 'Off')} · {ov.position}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Live Preview Stage */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(locale, 'المعاينة المباشرة', 'Live Preview')}
            </h2>
            <button
              type="button"
              onClick={triggerTest}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {tr(locale, 'اختبار التنبيه', 'Test Trigger')}
            </button>
          </div>

          <div className="relative h-72 rounded-xl overflow-hidden bg-[#0A0C12] border border-slate-800 flex items-center justify-center p-4 hero-grid">
            <div
              className={`rounded-xl px-5 py-4 text-white shadow-2xl transition-transform ${
                previewPulse ? 'animate-alert-pop scale-105' : ''
              }`}
              style={{
                width: Math.min(draft.width, 320),
                minHeight: Math.min(draft.height, 140),
                opacity: draft.opacity / 100,
                fontSize: draft.fontSize,
                fontFamily: draft.fontFamily,
                background:
                  draft.design === 'minimal'
                    ? 'rgba(15, 23, 42, 0.85)'
                    : `linear-gradient(135deg, ${draft.primaryColor}DD, ${draft.secondaryColor}CC)`,
                border:
                  draft.design === 'neon'
                    ? `2px solid ${draft.secondaryColor}`
                    : '1px solid rgba(255,255,255,0.2)',
              }}
            >
              <div className="text-xs opacity-80">{draft.name}</div>
              <div className="font-bold mt-1">
                {draft.enabled
                  ? tr(locale, 'مشاهد جديد تفاعل الآن!', 'Live viewer interaction!')
                  : tr(locale, 'التراكب متوقف حالياً', 'Overlay currently disabled')}
              </div>
              <div className="text-[11px] opacity-75 mt-1 font-mono-num">
                {draft.width}×{draft.height}px · {draft.durationSec}s · {draft.opacity}%
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              {tr(locale, 'رابط OBS Browser Source', 'OBS Browser Source URL')}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={obsUrl}
                dir="ltr"
                className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F16] px-3 py-2 text-xs font-mono-num text-slate-700 dark:text-slate-300"
              />
              <button
                type="button"
                onClick={() => copyToClipboard(obsUrl, tr(locale, 'تم نسخ رابط OBS', 'OBS URL copied'))}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {tr(locale, 'نسخ', 'Copy')}
              </button>
            </div>
          </div>
        </div>

        {/* Full Settings Panel */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {tr(locale, 'إعدادات التراكب', 'Overlay Settings')}
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                className="rounded accent-violet-600 w-4 h-4"
              />
              {draft.enabled ? tr(locale, 'مفعل', 'Enabled') : tr(locale, 'متوقف', 'Disabled')}
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'اسم التراكب', 'Overlay Name')}
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'التصميم', 'Design')}
              </label>
              <select
                value={draft.design}
                onChange={(e) => setDraft({ ...draft, design: e.target.value as OverlayConfig['design'] })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="glass">Glass</option>
                <option value="minimal">Minimal</option>
                <option value="neon">Neon Border</option>
                <option value="card">Card</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'اللون الأساسي', 'Primary Color')}
              </label>
              <input
                type="color"
                value={draft.primaryColor}
                onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'اللون الثانوي', 'Secondary Color')}
              </label>
              <input
                type="color"
                value={draft.secondaryColor}
                onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'الموضع', 'Position')}
              </label>
              <select
                value={draft.position}
                onChange={(e) => setDraft({ ...draft, position: e.target.value as OverlayConfig['position'] })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="top-left">Top Left</option>
                <option value="top-center">Top Center</option>
                <option value="top-right">Top Right</option>
                <option value="center">Center</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'نوع الخط', 'Font Family')}
              </label>
              <select
                value={draft.fontFamily}
                onChange={(e) => setDraft({ ...draft, fontFamily: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="Cairo">Cairo</option>
                <option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'حجم الخط', 'Font Size')} ({draft.fontSize}px)
              </label>
              <input
                type="range"
                min={12}
                max={32}
                value={draft.fontSize}
                onChange={(e) => setDraft({ ...draft, fontSize: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'التأثير الصوتي', 'Sound Effect')}
              </label>
              <select
                value={draft.soundEffect}
                onChange={(e) => setDraft({ ...draft, soundEffect: e.target.value as OverlayConfig['soundEffect'] })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="chime">Chime</option>
                <option value="pop">Pop</option>
                <option value="fanfare">Fanfare</option>
                <option value="sparkle">Sparkle</option>
                <option value="none">None</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'العرض (px)', 'Width (px)')}
              </label>
              <input
                type="number"
                min={120}
                max={1920}
                value={draft.width}
                onChange={(e) => setDraft({ ...draft, width: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'الارتفاع (px)', 'Height (px)')}
              </label>
              <input
                type="number"
                min={48}
                max={1080}
                value={draft.height}
                onChange={(e) => setDraft({ ...draft, height: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'حجم الصورة (px)', 'Image Size (px)')}
              </label>
              <input
                type="number"
                min={24}
                max={320}
                value={draft.imageSize}
                onChange={(e) => setDraft({ ...draft, imageSize: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'مدة الظهور (ث)', 'Duration (s)')}
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={draft.durationSec}
                onChange={(e) => setDraft({ ...draft, durationSec: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'سرعة الحركة', 'Anim Speed')} ({draft.animationSpeed}x)
              </label>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={draft.animationSpeed}
                onChange={(e) => setDraft({ ...draft, animationSpeed: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'الشفافية', 'Opacity')} ({draft.opacity}%)
              </label>
              <input
                type="range"
                min={20}
                max={100}
                value={draft.opacity}
                onChange={(e) => setDraft({ ...draft, opacity: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => saveOverlay(draft)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {tr(locale, 'حفظ التغييرات', 'Save Overlay')}
            </button>
            <button
              type="button"
              onClick={resetCurrent}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {tr(locale, 'استعادة الإعدادات', 'Reset Defaults')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
