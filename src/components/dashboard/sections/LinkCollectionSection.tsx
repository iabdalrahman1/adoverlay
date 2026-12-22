import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Plus, Save, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import type { SceneWidget } from '../../../types/tikoverlay';

const PALETTE: Array<{ type: SceneWidget['type']; label: string; color: string; w: number; h: number }> = [
  { type: 'alert', label: 'Alert Box', color: '#7c3aed', w: 280, h: 100 },
  { type: 'goal', label: 'Goal Bar', color: '#2563eb', w: 260, h: 68 },
  { type: 'likes', label: 'Likes Counter', color: '#ec4899', w: 180, h: 68 },
  { type: 'chat', label: 'Chat Feed', color: '#6366f1', w: 220, h: 180 },
  { type: 'social', label: 'Social Bar', color: '#3b82f6', w: 240, h: 52 },
  { type: 'leaderboard', label: 'Leaderboard', color: '#f59e0b', w: 220, h: 160 },
  { type: 'music', label: 'Music Card', color: '#10b981', w: 230, h: 72 },
  { type: 'countdown', label: 'Countdown', color: '#a855f7', w: 210, h: 72 },
];

export function LinkCollectionSection() {
  const { locale, sceneWidgets, setSceneWidgets, saveScene, getObsUrl, copyToClipboard } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(sceneWidgets[0]?.id || null);
  const [zoom, setZoom] = useState(1);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  const selected = sceneWidgets.find((w) => w.id === selectedId) || null;
  const obsUrl = getObsUrl('scene', 'main');

  const addWidget = (tpl: (typeof PALETTE)[number]) => {
    const newW: SceneWidget = {
      id: `w-${Date.now().toString(36)}`,
      type: tpl.type,
      label: tpl.label,
      title: tpl.label,
      x: 40 + (sceneWidgets.length % 5) * 28,
      y: 40 + (sceneWidgets.length % 5) * 28,
      width: tpl.w,
      height: tpl.h,
      zIndex: sceneWidgets.length + 1,
      visible: true,
      opacity: 94,
      accentColor: tpl.color,
    };
    setSceneWidgets([...sceneWidgets, newW]);
    setSelectedId(newW.id);
  };

  const updateWidget = (id: string, patch: Partial<SceneWidget>) => {
    setSceneWidgets(sceneWidgets.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  const removeWidget = (id: string) => {
    setSceneWidgets(sceneWidgets.filter((w) => w.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const onPointerDown = (e: React.PointerEvent, w: SceneWidget) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedId(w.id);
    dragRef.current = { id: w.id, startX: e.clientX, startY: e.clientY, origX: w.x, origY: w.y };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    updateWidget(drag.id, {
      x: Math.max(0, Math.min(720, Math.round(drag.origX + dx))),
      y: Math.max(0, Math.min(400, Math.round(drag.origY + dy))),
    });
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'تجميع الروابط Link Collection', 'Link Collection Scene Editor')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(
              locale,
              'اجمع عدة Widgets داخل رابط OBS واحد مع السحب والإفلات والتحكم بالطبقات.',
              'Combine multiple widgets into one unified OBS Browser Source URL with drag-and-drop.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))} className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label="Zoom out">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono-num text-xs text-slate-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(1)))} className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label="Zoom in">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => saveScene()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {tr(locale, 'حفظ المشهد', 'Save Scene')}
          </button>
          <button
            type="button"
            onClick={() => copyToClipboard(obsUrl, tr(locale, 'تم نسخ رابط OBS الموحد', 'Unified OBS link copied'))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {tr(locale, 'نسخ رابط واحد', 'Copy Single URL')}
          </button>
        </div>
      </div>

      {/* Widget Palette */}
      <div className="flex flex-wrap gap-2">
        {PALETTE.map((tpl) => (
          <button
            key={tpl.type}
            type="button"
            onClick={() => addWidget(tpl)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-violet-500 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" style={{ color: tpl.color }} />
            {tpl.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Canvas Stage */}
        <div className="xl:col-span-8 rounded-2xl border border-slate-800 bg-[#080A10] p-4 overflow-auto">
          <div
            className="relative mx-auto rounded-xl border border-slate-700/80 bg-[#0E1119] hero-grid overflow-hidden select-none"
            style={{
              width: 780,
              height: 440,
              transform: `scale(${zoom})`,
              transformOrigin: 'top center',
            }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          >
            {sceneWidgets
              .filter((w) => w.visible)
              .sort((a, b) => a.zIndex - b.zIndex)
              .map((w) => (
                <div
                  key={w.id}
                  onPointerDown={(e) => onPointerDown(e, w)}
                  className={`absolute rounded-xl p-3 text-white cursor-move flex flex-col justify-between transition-shadow ${
                    selectedId === w.id ? 'ring-2 ring-violet-400 shadow-2xl' : 'border border-white/20'
                  }`}
                  style={{
                    left: w.x,
                    top: w.y,
                    width: w.width,
                    height: w.height,
                    zIndex: w.zIndex,
                    opacity: w.opacity / 100,
                    background: `linear-gradient(135deg, ${w.accentColor}CC, rgba(15,23,42,0.88))`,
                  }}
                >
                  <div className="flex items-center justify-between text-[11px] opacity-80">
                    <span>{w.label}</span>
                    <span className="font-mono-num">z:{w.zIndex}</span>
                  </div>
                  <div className="text-xs font-bold truncate">{w.title}</div>
                </div>
              ))}
          </div>
        </div>

        {/* Layers & Inspector */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-4 space-y-2">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide">{tr(locale, 'الطبقات', 'Layers')}</h2>
            {sceneWidgets.length === 0 && (
              <p className="text-xs text-slate-500">{tr(locale, 'أضف عنصراً من الأعلى.', 'Add a widget from the palette above.')}</p>
            )}
            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {[...sceneWidgets]
                .sort((a, b) => b.zIndex - a.zIndex)
                .map((w) => (
                  <div
                    key={w.id}
                    onClick={() => setSelectedId(w.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                      selectedId === w.id
                        ? 'border-violet-500 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="font-semibold truncate">{w.title}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={(e) => { e.stopPropagation(); updateWidget(w.id, { zIndex: w.zIndex + 1 }); }} className="p-1"><ArrowUp className="w-3 h-3" /></button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); updateWidget(w.id, { zIndex: Math.max(0, w.zIndex - 1) }); }} className="p-1"><ArrowDown className="w-3 h-3" /></button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); updateWidget(w.id, { visible: !w.visible }); }} className="p-1">
                        {w.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-50" />}
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); removeWidget(w.id); }} className="p-1 text-rose-500"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {selected && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-4 space-y-3">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide">{tr(locale, 'إعدادات العنصر', 'Inspector')}</h2>
              <input
                type="text"
                value={selected.title}
                onChange={(e) => updateWidget(selected.id, { title: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={selected.width}
                  onChange={(e) => updateWidget(selected.id, { width: Math.max(80, Number(e.target.value)) })}
                  title="Width"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2.5 py-1.5 text-xs font-mono-num text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  value={selected.height}
                  onChange={(e) => updateWidget(selected.id, { height: Math.max(40, Number(e.target.value)) })}
                  title="Height"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2.5 py-1.5 text-xs font-mono-num text-slate-900 dark:text-white"
                />
              </div>
              <input
                type="color"
                value={selected.accentColor}
                onChange={(e) => updateWidget(selected.id, { accentColor: e.target.value })}
                className="w-full h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1"
              />
              <label className="block text-[11px] text-slate-500">
                {tr(locale, 'الشفافية', 'Opacity')} ({selected.opacity}%)
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={selected.opacity}
                  onChange={(e) => updateWidget(selected.id, { opacity: Number(e.target.value) })}
                  className="w-full accent-violet-600"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
