import { useState } from 'react';
import {
  Bot,
  Gift,
  Heart,
  LogIn,
  MessageSquare,
  Pin,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import type { StreamEventType } from '../../../types/tikoverlay';

const BADGES: Partial<Record<StreamEventType, { ar: string; en: string; icon: typeof MessageSquare; cls: string }>> = {
  comment: { ar: 'تعليق', en: 'Comment', icon: MessageSquare, cls: 'text-sky-500 bg-sky-500/10' },
  like: { ar: 'تكبيس', en: 'Like', icon: Heart, cls: 'text-rose-500 bg-rose-500/10' },
  join: { ar: 'دخول', en: 'Join', icon: LogIn, cls: 'text-emerald-500 bg-emerald-500/10' },
  follow: { ar: 'فولو', en: 'Follow', icon: UserPlus, cls: 'text-violet-500 bg-violet-500/10' },
  share: { ar: 'شير', en: 'Share', icon: Share2, cls: 'text-cyan-500 bg-cyan-500/10' },
  gift: { ar: 'جيفت', en: 'Gift', icon: Gift, cls: 'text-amber-500 bg-amber-500/10' },
  special: { ar: 'خاص', en: 'Special', icon: Sparkles, cls: 'text-fuchsia-500 bg-fuchsia-500/10' },
  bot: { ar: 'بوت', en: 'Bot', icon: Bot, cls: 'text-cyan-500 bg-cyan-500/10' },
};

export function ChatSection() {
  const { locale, events, pinEvent, hideEvent, dispatchStreamEvent, botCommands, addBotLog, openViewerEvents } = useApp();
  const [search, setSearch] = useState('');
  const [wordFilter, setWordFilter] = useState('');
  const [msgText, setMsgText] = useState('');
  const [sender, setSender] = useState('Moderator');
  const [showAllEvents, setShowAllEvents] = useState(true);

  const blocked = wordFilter
    .split(',')
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);

  const visibleItems = events.filter((e) => {
    if (!showAllEvents && e.type !== 'comment' && e.type !== 'bot') return false;
    if (
      search.trim() &&
      !e.message.toLowerCase().includes(search.toLowerCase()) &&
      !e.username.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    if (blocked.some((b) => e.message.toLowerCase().includes(b))) return false;
    return true;
  });

  const pinned = visibleItems.filter((c) => c.pinned);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = msgText.trim();
    if (!clean) return;
    dispatchStreamEvent({ type: 'comment', username: sender.trim() || 'Viewer', message: clean, source: 'chat' });

    const match = botCommands.find((cmd) => cmd.enabled && clean.startsWith(cmd.command));
    if (match) {
      addBotLog(match.command, sender || 'Viewer', match.reply);
      window.setTimeout(() => {
        dispatchStreamEvent({ type: 'bot', username: 'TikBot', message: match.reply, source: 'bot' });
      }, 250);
    }
    setMsgText('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'التعليقات والأحداث المباشرة', 'Live Chat & Events')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(
            locale,
            'تابع التعليقات والتكبيس والدخول والفولو والجيفت في مكان واحد، وجرّب أمر !تشغيل اسم الأغنية.',
            'Track comments, likes/taps, joins, follows, and gifts live, or try !play <song>.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <div className="relative">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr(locale, 'بحث في التعليقات والأحداث...', 'Search chat & events...')}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] ps-9 pe-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <input
          type="text"
          value={wordFilter}
          onChange={(e) => setWordFilter(e.target.value)}
          placeholder={tr(locale, 'إخفاء كلمات (فاصلة)', 'Filter words (comma)')}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
        />
        <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <span>
            {tr(
              locale,
              'إظهار كل الأحداث (تكبيس، شير، دخول، فولو، جيفت)',
              'Show all events (likes, shares, joins, follows, gifts)'
            )}
          </span>
          <input
            type="checkbox"
            checked={showAllEvents}
            onChange={(e) => setShowAllEvents(e.target.checked)}
            className="accent-violet-600 shrink-0"
          />
        </label>
      </div>

      {pinned.length > 0 && (
        <div className="rounded-2xl border border-violet-500/40 bg-violet-500/10 p-4 space-y-1">
          <div className="text-xs font-bold text-violet-600 dark:text-violet-300">
            {tr(locale, 'المثبت', 'Pinned')}
          </div>
          {pinned.map((p) => (
            <div key={p.id} className="text-sm text-slate-900 dark:text-white flex items-center justify-between gap-3">
              <span>
                <button
                  type="button"
                  onClick={() => openViewerEvents(p.username)}
                  className="font-bold hover:text-violet-500 hover:underline cursor-pointer"
                >
                  {p.username}:
                </button>{' '}
                {p.message}
              </span>
              <button type="button" onClick={() => pinEvent(p.id)} className="text-xs text-violet-500 cursor-pointer">
                {tr(locale, 'إلغاء التثبيت', 'Unpin')}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 min-h-[280px] max-h-[460px] overflow-y-auto space-y-2.5">
        {visibleItems.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-xs text-slate-500 text-center">
            {tr(
              locale,
              'لا توجد تعليقات أو أحداث بعد. اتصل بالبث أو أرسل رسالة بالأسفل مثل !تشغيل اسم الأغنية.',
              'No comments or events yet. Connect to a live stream or send a message below.'
            )}
          </div>
        ) : (
          visibleItems.map((c) => {
            const b = BADGES[c.type] || BADGES.special!;
            const Icon = b.icon;
            return (
              <div
                key={c.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-2.5"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {c.avatar ? (
                    <img
                      src={c.avatar}
                      alt={c.username}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 mt-0.5"
                    />
                  ) : (
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${b.cls}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => openViewerEvents(c.username)}
                        title={tr(locale, 'اضغط لعرض جميع أحداث هذا الشخص', 'Click to view all events for this user')}
                        className="font-bold text-slate-900 dark:text-white hover:text-violet-500 hover:underline cursor-pointer"
                      >
                        {c.username}
                      </button>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${b.cls}`}>
                        {tr(locale, b.ar, b.en)}
                      </span>
                      <span className="font-mono-num text-slate-400">
                        {new Date(c.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 break-words">{c.message}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => pinEvent(c.id)}
                    className={`p-1.5 rounded-lg cursor-pointer ${c.pinned ? 'text-violet-500 bg-violet-500/10' : 'text-slate-400 hover:text-slate-700'}`}
                    title={tr(locale, 'تثبيت', 'Pin')}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => hideEvent(c.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                    title={tr(locale, 'حذف من العرض', 'Remove')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={sendMessage} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          className="sm:w-40 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] px-3 py-2.5 text-sm text-slate-900 dark:text-white"
        />
        <input
          type="text"
          value={msgText}
          onChange={(e) => setMsgText(e.target.value)}
          placeholder={tr(locale, 'اكتب تعليقاً أو أمراً مثل !تشغيل تملي معاك ...', 'Write a message or command like !play ...')}
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {tr(locale, 'إرسال', 'Send')}
        </button>
      </form>
    </div>
  );
}
