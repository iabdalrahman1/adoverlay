import { useEffect, useState } from 'react';
import {
  Bot,
  Gift,
  Heart,
  LogIn,
  MessageSquare,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import type { StreamEventType } from '../../../types/tikoverlay';

const FILTERS: Array<{ id: string; ar: string; en: string }> = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'comment', ar: 'التعليقات', en: 'Comments' },
  { id: 'like', ar: 'التكبيس / الإعجابات', en: 'Likes / Taps' },
  { id: 'join', ar: 'الدخول', en: 'Joins' },
  { id: 'follow', ar: 'الفولو', en: 'Follows' },
  { id: 'share', ar: 'الشير / المشاركات', en: 'Shares' },
  { id: 'gift', ar: 'الجيفت / الهدايا', en: 'Gifts' },
  { id: 'special', ar: 'أحداث خاصة', en: 'Special' },
];

const EVENT_META: Record<
  StreamEventType,
  { ar: string; en: string; icon: typeof MessageSquare; badgeClass: string }
> = {
  comment: {
    ar: 'تعليق',
    en: 'Comment',
    icon: MessageSquare,
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
  },
  like: {
    ar: 'تكبيس',
    en: 'Like',
    icon: Heart,
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  },
  join: {
    ar: 'دخول',
    en: 'Join',
    icon: LogIn,
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  },
  follow: {
    ar: 'فولو',
    en: 'Follow',
    icon: UserPlus,
    badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
  },
  gift: {
    ar: 'جيفت',
    en: 'Gift',
    icon: Gift,
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
  share: {
    ar: 'شير',
    en: 'Share',
    icon: Share2,
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
  },
  special: {
    ar: 'خاص',
    en: 'Special',
    icon: Sparkles,
    badgeClass: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 border-fuchsia-500/30',
  },
  goal: {
    ar: 'هدف',
    en: 'Goal',
    icon: Sparkles,
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30',
  },
  newyear: {
    ar: 'احتفال',
    en: 'New Year',
    icon: Sparkles,
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
  bot: {
    ar: 'بوت',
    en: 'Bot',
    icon: Bot,
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
  },
  tts: {
    ar: 'TTS',
    en: 'TTS',
    icon: Sparkles,
    badgeClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  },
};

export function RecentEventsSection() {
  const { locale, events, streamTotalLikes, streamTotalShares, clearEvents, dispatchStreamEvent, openViewerEvents } = useApp();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [pausedSnapshot, setPausedSnapshot] = useState(events);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (autoRefresh) setPausedSnapshot(events);
  }, [autoRefresh, events]);

  const sourceList = autoRefresh ? events : pausedSnapshot;

  const localLikesSum = sourceList
    .filter((e) => e.type === 'like')
    .reduce((acc, e) => acc + (e.amount || 1), 0);
  const localSharesCount = sourceList.filter((e) => e.type === 'share').length;

  const counts = {
    all: sourceList.length,
    comment: sourceList.filter((e) => e.type === 'comment').length,
    like: Math.max(streamTotalLikes, localLikesSum),
    join: sourceList.filter((e) => e.type === 'join').length,
    follow: sourceList.filter((e) => e.type === 'follow').length,
    share: Math.max(streamTotalShares, localSharesCount),
    gift: sourceList.filter((e) => e.type === 'gift').length,
  };

  const visible = sourceList.filter((ev) => {
    const typeOk = filter === 'all' || ev.type === filter;
    const q = search.trim().toLowerCase();
    const textOk =
      !q ||
      ev.username.toLowerCase().includes(q) ||
      ev.message.toLowerCase().includes(q) ||
      ev.type.toLowerCase().includes(q);
    return typeOk && textOk;
  });

  const fireSample = (type: StreamEventType) => {
    const samples: Record<string, { username: string; message: string; amount?: number }> = {
      comment: { username: 'Sami_Live', message: tr(locale, 'بث رائع ما شاء الله!', 'Great live stream!') },
      like: { username: 'Reem_K', message: tr(locale, 'أرسل 100 تكبيس', 'Sent 100 likes'), amount: 100 },
      join: { username: 'Faisal', message: tr(locale, 'انضم إلى البث', 'Joined the broadcast') },
      gift: { username: 'Nora_VIP', message: tr(locale, 'أرسل هدية كريستال ×1 (500 💎)', 'Sent Crystal Gift x1 (500 diamonds)'), amount: 500 },
      follow: { username: 'Khaled_99', message: tr(locale, 'بدأ بمتابعة الحساب', 'Followed the channel') },
      share: { username: 'Omar_S', message: tr(locale, 'شارك البث المباشر', 'Shared the live stream'), amount: 1 },
    };
    const s = samples[type] || { username: 'Viewer', message: type };
    dispatchStreamEvent({ type, ...s, source: 'test' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'آخر الأحداث Recent Events', 'Recent Events')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(
              locale,
              'سجل مباشر لجميع التعليقات والتكبيس والدخول والفولو والجيفت الواردة من البث وWebSocket.',
              'Live feed for all comments, likes/taps, joins, follows, and gifts synced over WebSocket.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fireSample('gift')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {tr(locale, 'اختبار جيفت', 'Test Gift')}
          </button>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {tr(locale, 'مسح السجل', 'Clear Log')}
          </button>
        </div>
      </div>

      {/* Live Counters by Event Type */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { id: 'all', ar: 'الكل', en: 'Total', value: counts.all, color: 'text-slate-900 dark:text-white' },
          { id: 'comment', ar: 'التعليقات', en: 'Comments', value: counts.comment, color: 'text-sky-500' },
          { id: 'like', ar: 'كامل التكبيس', en: 'Total Likes', value: counts.like, color: 'text-rose-500' },
          { id: 'join', ar: 'الدخول', en: 'Joins', value: counts.join, color: 'text-emerald-500' },
          { id: 'follow', ar: 'الفولو', en: 'Follows', value: counts.follow, color: 'text-violet-500' },
          { id: 'share', ar: 'الشير', en: 'Shares', value: counts.share, color: 'text-cyan-500' },
          { id: 'gift', ar: 'الجيفت', en: 'Gifts', value: counts.gift, color: 'text-amber-500' },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setFilter(card.id)}
            className={`rounded-2xl border p-3.5 text-start transition-colors cursor-pointer ${
              filter === card.id
                ? 'border-violet-500 bg-violet-500/10'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A]'
            }`}
          >
            <div className="text-[11px] font-medium text-slate-500">{tr(locale, card.ar, card.en)}</div>
            <div className={`font-mono-num text-xl font-extrabold mt-0.5 ${card.color}`}>
              {card.value.toLocaleString()}
            </div>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === f.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tr(locale, f.ar, f.en)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs flex items-center gap-1.5 text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => {
                const next = e.target.checked;
                setAutoRefresh(next);
                if (!next) setPausedSnapshot(events);
              }}
              className="accent-violet-600"
            />
            {tr(locale, 'تحديث مباشر', 'Live Sync')}
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(locale, 'بحث...', 'Search...')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] ps-8 pe-3 py-1.5 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { type: 'comment', ar: 'تعليق', en: 'Comment' },
            { type: 'like', ar: 'تكبيس', en: 'Like' },
            { type: 'join', ar: 'دخول', en: 'Join' },
            { type: 'follow', ar: 'فولو', en: 'Follow' },
            { type: 'share', ar: 'شير', en: 'Share' },
            { type: 'gift', ar: 'جيفت', en: 'Gift' },
          ] as Array<{ type: StreamEventType; ar: string; en: string }>
        ).map((item) => (
          <button
            key={item.type}
            type="button"
            onClick={() => fireSample(item.type)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-violet-500 cursor-pointer"
          >
            + {tr(locale, item.ar, item.en)}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] p-12 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {tr(locale, 'سجل الأحداث فارغ حالياً', 'No events in the log yet')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {tr(
              locale,
              'اتصل ببث مباشر من الشريط العلوي أو اضغط على أزرار الاختبار أعلاه لمشاهدة وصول جميع الأحداث فوراً.',
              'Connect to a live stream above or click any test trigger button to inspect real-time events.'
            )}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'النوع', 'Type')}</th>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'المستخدم', 'User')}</th>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'الرسالة / التفاصيل', 'Message / Details')}</th>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'الكمية', 'Amount')}</th>
                <th className="text-end py-3 px-4 font-semibold">{tr(locale, 'الوقت', 'Time')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {visible.map((ev) => {
                const meta = EVENT_META[ev.type] || EVENT_META.special;
                const Icon = meta.icon;
                return (
                  <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tr(locale, meta.ar, meta.en)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => openViewerEvents(ev.username)}
                        title={tr(locale, 'اضغط لعرض جميع أحداث هذا الشخص', 'Click to view all events for this user')}
                        className="flex items-center gap-2.5 group cursor-pointer text-start"
                      >
                        {ev.avatar ? (
                          <img
                            src={ev.avatar}
                            alt={ev.username}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 text-xs font-bold flex items-center justify-center shrink-0">
                            {ev.username.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <span className="font-semibold text-slate-900 dark:text-white group-hover:text-violet-500 group-hover:underline truncate max-w-[160px]">
                          {ev.username}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 break-words max-w-md">
                      {ev.message}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {typeof ev.amount === 'number' && ev.amount > 0 ? ev.amount.toLocaleString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-end font-mono-num text-xs text-slate-500 whitespace-nowrap">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title={tr(locale, 'مسح سجل الأحداث؟', 'Clear event log?')}
        description={tr(
          locale,
          'سيتم مسح جميع الأحداث المعروضة في الجلسة الحالية وفي OBS.',
          'All events in the current session log and connected OBS views will be cleared.'
        )}
        onConfirm={() => {
          clearEvents();
          setPausedSnapshot([]);
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
