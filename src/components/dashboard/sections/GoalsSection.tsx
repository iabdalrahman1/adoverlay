import { useState } from 'react';
import { Copy, Pause, Play, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import type { StreamGoal } from '../../../types/tikoverlay';

function emptyGoal(): StreamGoal {
  return {
    id: `goal-${Date.now().toString(36)}`,
    name: '',
    type: 'likes',
    current: 0,
    target: 10000,
    mainText: '',
    completeMessage: '',
    barColor: '#7c3aed',
    bgColor: '#1e2230',
    style: 'glow',
    width: 420,
    position: 'top-center',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    paused: false,
  };
}

export function GoalsSection() {
  const { locale, goals, saveGoal, deleteGoal, getObsUrl, copyToClipboard } = useApp();
  const [editing, setEditing] = useState<StreamGoal | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'أهداف البث Goals', 'Stream Goals')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(locale, 'أنشئ أهدافاً متعددة برابط OBS مستقل لكل هدف.', 'Create multiple interactive stream goals with dedicated OBS links.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyGoal())}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          {tr(locale, 'إضافة هدف جديد', 'Add Goal')}
        </button>
      </div>

      {editing && (
        <div className="rounded-2xl border border-violet-500/40 bg-white dark:bg-[#11131A] p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {tr(locale, 'تحرير الهدف', 'Goal Configuration')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder={tr(locale, 'اسم الهدف', 'Goal Name')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <select
              value={editing.type}
              onChange={(e) => setEditing({ ...editing, type: e.target.value as StreamGoal['type'] })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="likes">Likes Goal</option>
              <option value="followers">Followers Goal</option>
              <option value="comments">Comments Goal</option>
              <option value="viewers">Viewers Goal</option>
              <option value="custom">Custom Goal</option>
            </select>
            <select
              value={editing.style}
              onChange={(e) => setEditing({ ...editing, style: e.target.value as StreamGoal['style'] })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="sleek">Sleek</option>
              <option value="glow">Glow</option>
              <option value="segmented">Segmented</option>
            </select>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">{tr(locale, 'الرقم الحالي', 'Current')}</label>
              <input
                type="number"
                value={editing.current}
                onChange={(e) => setEditing({ ...editing, current: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">{tr(locale, 'الرقم المستهدف', 'Target')}</label>
              <input
                type="number"
                value={editing.target}
                onChange={(e) => setEditing({ ...editing, target: Math.max(1, Number(e.target.value)) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">{tr(locale, 'لون الشريط', 'Bar')}</label>
                <input
                  type="color"
                  value={editing.barColor}
                  onChange={(e) => setEditing({ ...editing, barColor: e.target.value })}
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">{tr(locale, 'الخلفية', 'Track')}</label>
                <input
                  type="color"
                  value={editing.bgColor}
                  onChange={(e) => setEditing({ ...editing, bgColor: e.target.value })}
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1"
                />
              </div>
            </div>
            <input
              type="text"
              value={editing.mainText}
              onChange={(e) => setEditing({ ...editing, mainText: e.target.value })}
              placeholder={tr(locale, 'النص الرئيسي', 'Main label')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.completeMessage}
              onChange={(e) => setEditing({ ...editing, completeMessage: e.target.value })}
              placeholder={tr(locale, 'رسالة الاكتمال', 'Completion message')}
              className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="date"
              value={editing.startDate}
              onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="date"
              value={editing.endDate}
              onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="number"
              value={editing.width}
              onChange={(e) => setEditing({ ...editing, width: Number(e.target.value) })}
              placeholder="Width px"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={async () => {
                if (!editing.name.trim()) return;
                await saveGoal(editing);
                setEditing(null);
              }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {tr(locale, 'حفظ الهدف', 'Save Goal')}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {tr(locale, 'إلغاء', 'Cancel')}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
          return (
            <div key={g.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {g.type} · {g.paused ? tr(locale, 'متوقف مؤقتاً', 'Paused') : tr(locale, 'نشط', 'Active')} · {g.endDate}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{g.name}</h3>
                </div>
                <span className="font-mono-num text-sm font-bold text-violet-600 dark:text-violet-400">{pct}%</span>
              </div>

              <div className="rounded-xl p-4" style={{ backgroundColor: g.bgColor }}>
                <div className="flex items-center justify-between text-xs text-white mb-2">
                  <span>{g.mainText || g.name}</span>
                  <span className="font-mono-num">
                    {g.current.toLocaleString()} / {g.target.toLocaleString()}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-black/40 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: g.barColor }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => saveGoal({ ...g, paused: !g.paused })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  {g.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {g.paused ? tr(locale, 'استئناف', 'Resume') : tr(locale, 'إيقاف', 'Pause')}
                </button>
                <button
                  type="button"
                  onClick={() => saveGoal({ ...g, current: 0 })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {tr(locale, 'إعادة تعيين', 'Reset')}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(g)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  {tr(locale, 'تعديل', 'Edit')}
                </button>
                <button
                  type="button"
                  onClick={() => copyToClipboard(getObsUrl('goal', g.id), tr(locale, 'تم نسخ رابط الهدف', 'Goal OBS URL copied'))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  OBS
                </button>
                <button
                  type="button"
                  onClick={() => setToDelete(g.id)}
                  className="ms-auto p-1.5 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={tr(locale, 'حذف الهدف؟', 'Delete goal?')}
        description={tr(locale, 'سيتم إزالة الهدف ورابط OBS الخاص به.', 'This goal and its settings will be deleted.')}
        onConfirm={() => {
          if (toDelete) deleteGoal(toDelete);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
