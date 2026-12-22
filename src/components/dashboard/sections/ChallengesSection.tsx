import { useState } from 'react';
import { Minus, Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { playAlertSound } from '../../../utils/sound';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import type { StreamChallenge } from '../../../types/tikoverlay';

export function ChallengesSection() {
  const { locale, challenges, saveChallenge, deleteChallenge, dispatchStreamEvent } = useApp();
  const [editing, setEditing] = useState<StreamChallenge | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const adjustProgress = (c: StreamChallenge, delta: number) => {
    const next = Math.max(0, Math.min(c.target, c.current + delta));
    const reached = next >= c.target && c.status !== 'completed';
    if (reached) {
      playAlertSound('fanfare', 0.6);
      dispatchStreamEvent({
        type: 'special',
        username: 'Challenge',
        message: c.successMessage || c.name,
        source: 'test',
      });
    }
    saveChallenge({ ...c, current: next, status: reached ? 'completed' : c.status });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'التحديات التفاعلية Challenges', 'Audience Challenges')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(locale, 'أنشئ تحديات مباشرة للجمهور مع مؤثرات نجاح تلقائية.', 'Create live community challenges with automatic completion effects.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `ch-${Date.now().toString(36)}`,
              name: '',
              description: '',
              target: 100,
              current: 0,
              remainingMinutes: 15,
              status: 'active',
              successMessage: tr(locale, 'أحستم! اكتمل التحدي.', 'Challenge completed!'),
              effect: 'fireworks',
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          {tr(locale, 'إضافة تحدي جديد', 'New Challenge')}
        </button>
      </div>

      {editing && (
        <div className="rounded-2xl border border-violet-500/40 bg-white dark:bg-[#11131A] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder={tr(locale, 'اسم التحدي', 'Challenge name')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="number"
              value={editing.target}
              onChange={(e) => setEditing({ ...editing, target: Math.max(1, Number(e.target.value)) })}
              placeholder="Target"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
            <input
              type="number"
              value={editing.remainingMinutes}
              onChange={(e) => setEditing({ ...editing, remainingMinutes: Number(e.target.value) })}
              placeholder="Minutes"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder={tr(locale, 'وصف التحدي', 'Description')}
              className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <select
              value={editing.effect}
              onChange={(e) => setEditing({ ...editing, effect: e.target.value as StreamChallenge['effect'] })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="fireworks">Fireworks</option>
              <option value="confetti">Confetti</option>
              <option value="flash">Flash</option>
              <option value="sound">Sound</option>
            </select>
            <input
              type="text"
              value={editing.successMessage}
              onChange={(e) => setEditing({ ...editing, successMessage: e.target.value })}
              placeholder={tr(locale, 'رسالة النجاح', 'Success message')}
              className="sm:col-span-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!editing.name.trim()) return;
                await saveChallenge(editing);
                setEditing(null);
              }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {tr(locale, 'حفظ', 'Save')}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm cursor-pointer">
              {tr(locale, 'إلغاء', 'Cancel')}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {challenges.map((c) => {
          const pct = Math.min(100, Math.round((c.current / Math.max(1, c.target)) * 100));
          return (
            <div key={c.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">
                    {c.status} · {c.remainingMinutes} min · {c.effect}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{c.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{c.description}</p>
                </div>
                <span className="font-mono-num text-sm font-bold text-violet-600 dark:text-violet-400">{pct}%</span>
              </div>
              <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-brand-gradient transition-all duration-300" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-xs text-slate-600 dark:text-slate-300">
                  {c.current.toLocaleString()} / {c.target.toLocaleString()}
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => adjustProgress(c, -10)} className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => adjustProgress(c, 50)} className="px-2.5 py-1 rounded-lg bg-brand-gradient text-white text-xs font-semibold cursor-pointer">
                    +50
                  </button>
                  <button type="button" onClick={() => setEditing(c)} className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                    {tr(locale, 'تعديل', 'Edit')}
                  </button>
                  <button type="button" onClick={() => setToDelete(c.id)} className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={tr(locale, 'حذف التحدي؟', 'Delete challenge?')}
        description={tr(locale, 'سيتم إزالة هذا التحدي نهائياً.', 'This challenge will be deleted.')}
        onConfirm={() => {
          if (toDelete) deleteChallenge(toDelete);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
