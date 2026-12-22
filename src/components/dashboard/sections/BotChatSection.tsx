import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import type { BotCommand } from '../../../types/tikoverlay';

function emptyCmd(): BotCommand {
  return {
    id: `cmd-${Date.now().toString(36)}`,
    name: '',
    command: '!',
    reply: '',
    keywords: '',
    permission: 'everyone',
    cooldownSec: 15,
    usageCount: 0,
    enabled: true,
  };
}

export function BotChatSection() {
  const { locale, botCommands, saveBotCommand, deleteBotCommand, botLogs, addBotLog, dispatchStreamEvent } = useApp();
  const [botName, setBotName] = useState('TikBot');
  const [botActive, setBotActive] = useState(true);
  const [editing, setEditing] = useState<BotCommand | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'بوت الدردشة Bot Chat', 'Bot Chat')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(locale, 'إدارة أوامر البوت والردود التلقائية وسجل التنفيذ.', 'Configure automated chat commands, permissions, cooldowns, and logs.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyCmd())}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          {tr(locale, 'أمر جديد', 'Add Command')}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={botName}
            onChange={(e) => setBotName(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white"
          />
          <span className="text-xs text-slate-500">
            {botActive ? tr(locale, 'البوت يعمل', 'Bot Active') : tr(locale, 'متوقف', 'Bot Paused')}
          </span>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input type="checkbox" checked={botActive} onChange={(e) => setBotActive(e.target.checked)} className="accent-violet-600 w-4 h-4" />
          {tr(locale, 'تفعيل البوت', 'Enable Bot')}
        </label>
      </div>

      {editing && (
        <div className="rounded-2xl border border-violet-500/40 bg-white dark:bg-[#11131A] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder={tr(locale, 'اسم الأمر', 'Command label')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.command}
              onChange={(e) => setEditing({ ...editing, command: e.target.value })}
              dir="ltr"
              placeholder="!command"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
            <select
              value={editing.permission}
              onChange={(e) => setEditing({ ...editing, permission: e.target.value as BotCommand['permission'] })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers</option>
              <option value="moderators">Moderators</option>
              <option value="owner">Owner</option>
            </select>
            <input
              type="number"
              value={editing.cooldownSec}
              onChange={(e) => setEditing({ ...editing, cooldownSec: Number(e.target.value) })}
              placeholder="Cooldown (s)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.reply}
              onChange={(e) => setEditing({ ...editing, reply: e.target.value })}
              placeholder={tr(locale, 'الرد التلقائي', 'Auto reply message')}
              className="sm:col-span-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={editing.keywords}
              onChange={(e) => setEditing({ ...editing, keywords: e.target.value })}
              placeholder={tr(locale, 'كلمات مفتاحية', 'Keywords')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!editing.command.trim() || !editing.reply.trim()) return;
                await saveBotCommand(editing);
                setEditing(null);
              }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {tr(locale, 'حفظ الأمر', 'Save Command')}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm cursor-pointer">
              {tr(locale, 'إلغاء', 'Cancel')}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-3">
          {botCommands.map((cmd) => (
            <div key={cmd.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-sm font-bold text-violet-600 dark:text-violet-400">{cmd.command}</span>
                  <span className="text-xs text-slate-500">· {cmd.permission} · {cmd.cooldownSec}s · {cmd.usageCount}x</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{cmd.reply}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    addBotLog(cmd.command, 'TestUser', cmd.reply);
                    dispatchStreamEvent({ type: 'bot', username: botName, message: cmd.reply, source: 'bot' });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
                >
                  {tr(locale, 'تشغيل', 'Run')}
                </button>
                <button type="button" onClick={() => setEditing(cmd)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                  {tr(locale, 'تعديل', 'Edit')}
                </button>
                <button type="button" onClick={() => deleteBotCommand(cmd.id)} className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            {tr(locale, 'سجل تنفيذ الأوامر', 'Execution Log')}
          </h2>
          {botLogs.length === 0 ? (
            <p className="text-xs text-slate-500">{tr(locale, 'لم يُنفذ أي أمر بعد.', 'No command executions logged yet.')}</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {botLogs.map((log) => (
                <div key={log.id} className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div className="font-mono-num font-semibold text-violet-600 dark:text-violet-400">
                    {log.command} · {log.user}
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">{log.reply}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
