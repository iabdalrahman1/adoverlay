import { useState } from 'react';
import { Play, Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { playAlertSound } from '../../../utils/sound';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import type { StreamActionRule } from '../../../types/tikoverlay';

function emptyAction(): StreamActionRule {
  return {
    id: `act-${Date.now().toString(36)}`,
    name: '',
    triggerType: 'comment-match',
    keywords: '',
    threshold: 1000,
    actionType: 'text',
    displayText: '',
    soundUrl: '',
    videoUrl: '',
    durationSec: 5,
    volume: 70,
    countryFilter: '',
    userFilter: '',
    whitelist: '',
    blacklist: '',
    maxRuns: 50,
    cooldownSec: 15,
    enabled: true,
    runsCount: 0,
  };
}

export function ActionsSection() {
  const { locale, actions, saveAction, deleteAction, dispatchStreamEvent } = useApp();
  const [editing, setEditing] = useState<StreamActionRule | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const testRule = (rule: StreamActionRule) => {
    playAlertSound('sparkle', rule.volume / 100);
    dispatchStreamEvent({
      type: 'special',
      username: 'ActionTrigger',
      message: rule.displayText || rule.name,
      source: 'test',
    });
    saveAction({ ...rule, runsCount: rule.runsCount + 1 });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'الإجراءات التلقائية Actions', 'Automated Actions')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(locale, 'اربط أحداث البث بردود مرئية وصوتية وفلاتر متقدمة.', 'Connect stream triggers to automated text, media, sound, and visual responses.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyAction())}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          {tr(locale, 'إضافة إجراء جديد', 'New Action')}
        </button>
      </div>

      {editing && (
        <div className="rounded-2xl border border-violet-500/40 bg-white dark:bg-[#11131A] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder={tr(locale, 'اسم الإجراء', 'Action name')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <select
              value={editing.triggerType}
              onChange={(e) => setEditing({ ...editing, triggerType: e.target.value as StreamActionRule['triggerType'] })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="likes-reached">Likes Reached</option>
              <option value="comment-match">Comment Keyword</option>
              <option value="user-enter">User Enters</option>
              <option value="viewer-join">Viewer Joins</option>
              <option value="welcome">Welcome Event</option>
              <option value="emoji">Specific Emoji</option>
              <option value="custom">Custom Rule</option>
            </select>
            <select
              value={editing.actionType}
              onChange={(e) => setEditing({ ...editing, actionType: e.target.value as StreamActionRule['actionType'] })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="text">Display Text</option>
              <option value="sound">Play Sound</option>
              <option value="video">Play Video</option>
              <option value="image">Show Image</option>
              <option value="gif">Play GIF</option>
              <option value="visual-effect">Visual Effect</option>
            </select>
            <input
              type="text"
              value={editing.keywords}
              onChange={(e) => setEditing({ ...editing, keywords: e.target.value })}
              placeholder={tr(locale, 'الكلمات المفتاحية', 'Keywords (comma separated)')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.displayText}
              onChange={(e) => setEditing({ ...editing, displayText: e.target.value })}
              placeholder={tr(locale, 'النص المعروض', 'Display text')}
              className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="url"
              value={editing.soundUrl}
              onChange={(e) => setEditing({ ...editing, soundUrl: e.target.value })}
              placeholder={tr(locale, 'رابط ملف الصوت', 'Sound URL')}
              dir="ltr"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="url"
              value={editing.videoUrl}
              onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
              placeholder={tr(locale, 'رابط الفيديو / GIF', 'Video / GIF URL')}
              dir="ltr"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.countryFilter}
              onChange={(e) => setEditing({ ...editing, countryFilter: e.target.value })}
              placeholder={tr(locale, 'فلتر الدولة (مثال: SA, AE)', 'Country filter')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.whitelist}
              onChange={(e) => setEditing({ ...editing, whitelist: e.target.value })}
              placeholder={tr(locale, 'القائمة البيضاء', 'Whitelist users')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.blacklist}
              onChange={(e) => setEditing({ ...editing, blacklist: e.target.value })}
              placeholder={tr(locale, 'القائمة السوداء', 'Blacklist users')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={editing.durationSec}
                onChange={(e) => setEditing({ ...editing, durationSec: Number(e.target.value) })}
                title="Duration (s)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2 py-2 text-xs font-mono-num text-slate-900 dark:text-white"
              />
              <input
                type="number"
                value={editing.cooldownSec}
                onChange={(e) => setEditing({ ...editing, cooldownSec: Number(e.target.value) })}
                title="Cooldown (s)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2 py-2 text-xs font-mono-num text-slate-900 dark:text-white"
              />
              <input
                type="number"
                value={editing.maxRuns}
                onChange={(e) => setEditing({ ...editing, maxRuns: Number(e.target.value) })}
                title="Max runs"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2 py-2 text-xs font-mono-num text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                if (!editing.name.trim()) return;
                await saveAction(editing);
                setEditing(null);
              }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {tr(locale, 'حفظ الإجراء', 'Save Action')}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {tr(locale, 'إلغاء', 'Cancel')}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {actions.map((rule) => (
          <div key={rule.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs text-slate-500">
                {rule.triggerType} · {rule.actionType} · {rule.cooldownSec}s cooldown · {rule.runsCount}/{rule.maxRuns}
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mt-0.5">{rule.name}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">{rule.displayText || rule.keywords}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold me-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={() => saveAction({ ...rule, enabled: !rule.enabled })}
                  className="accent-violet-600"
                />
                {rule.enabled ? tr(locale, 'مفعل', 'On') : tr(locale, 'متوقف', 'Off')}
              </label>
              <button
                type="button"
                onClick={() => testRule(rule)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {tr(locale, 'اختبار', 'Test')}
              </button>
              <button
                type="button"
                onClick={() => setEditing(rule)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                {tr(locale, 'تعديل', 'Edit')}
              </button>
              <button
                type="button"
                onClick={() => setToDelete(rule.id)}
                className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={tr(locale, 'حذف الإجراء؟', 'Delete action?')}
        description={tr(locale, 'سيتم إيقاف هذا الإجراء التلقائي وإزالته نهائياً.', 'This automation rule will be removed.')}
        onConfirm={() => {
          if (toDelete) deleteAction(toDelete);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
