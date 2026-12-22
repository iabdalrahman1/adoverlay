import { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Gift,
  Heart,
  Loader2,
  LogIn,
  MessageSquare,
  Share2,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { tr } from '../../i18n/translations';
import type { StreamEvent, StreamEventType } from '../../types/tikoverlay';

interface ServerUserTotals {
  comments: number;
  likes: number;
  shares: number;
  gifts: number;
  giftAmount: number;
  follows: number;
  joins: number;
  other: number;
}

const EMPTY_TOTALS: ServerUserTotals = {
  comments: 0,
  likes: 0,
  shares: 0,
  gifts: 0,
  giftAmount: 0,
  follows: 0,
  joins: 0,
  other: 0,
};

const TYPE_META: Record<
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
  share: {
    ar: 'شير',
    en: 'Share',
    icon: Share2,
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
  },
  gift: {
    ar: 'هدية',
    en: 'Gift',
    icon: Gift,
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
  follow: {
    ar: 'فولو',
    en: 'Follow',
    icon: UserPlus,
    badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
  },
  join: {
    ar: 'دخول',
    en: 'Join',
    icon: LogIn,
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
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

const FILTER_TABS: Array<{ id: 'all' | 'comment' | 'like' | 'share' | 'gift' | 'follow' | 'join'; ar: string; en: string }> = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'comment', ar: 'التعليقات', en: 'Comments' },
  { id: 'like', ar: 'التكبيس', en: 'Likes' },
  { id: 'share', ar: 'الشير', en: 'Shares' },
  { id: 'gift', ar: 'الهدايا', en: 'Gifts' },
  { id: 'follow', ar: 'الفولو', en: 'Follows' },
  { id: 'join', ar: 'الدخول', en: 'Joins' },
];

export function ViewerEventsModal() {
  const { locale, events, wsRoomId, selectedViewerUsername, closeViewerEvents } = useApp();
  const [filter, setFilter] = useState<'all' | 'comment' | 'like' | 'share' | 'gift' | 'follow' | 'join'>('all');
  const [loading, setLoading] = useState(false);
  const [serverEvents, setServerEvents] = useState<StreamEvent[]>([]);
  const [serverTotals, setServerTotals] = useState<ServerUserTotals>(EMPTY_TOTALS);
  const [serverAvatar, setServerAvatar] = useState<string | null>(null);

  // Close with Escape
  useEffect(() => {
    if (!selectedViewerUsername) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewerEvents();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedViewerUsername, closeViewerEvents]);

  // Fetch full recorded history for this viewer from the server
  useEffect(() => {
    if (!selectedViewerUsername) return;
    let cancelled = false;
    setFilter('all');
    setLoading(true);
    setServerEvents([]);
    setServerTotals(EMPTY_TOTALS);
    setServerAvatar(null);

    const params = new URLSearchParams({
      roomId: wsRoomId,
      username: selectedViewerUsername,
    });
    fetch(`/api/stream/user-events?${params.toString()}`)
      .then((r) => r.json())
      .then((data: {
        ok?: boolean;
        avatar?: string | null;
        totals?: ServerUserTotals;
        events?: StreamEvent[];
      }) => {
        if (cancelled) return;
        if (data.ok) {
          setServerAvatar(data.avatar || null);
          setServerTotals(data.totals || EMPTY_TOTALS);
          setServerEvents(Array.isArray(data.events) ? data.events : []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedViewerUsername, wsRoomId]);

  const { mergedEvents, displayTotals, avatar } = useMemo(() => {
    if (!selectedViewerUsername) {
      return { mergedEvents: [] as StreamEvent[], displayTotals: EMPTY_TOTALS, avatar: null as string | null };
    }
    const targetKey = selectedViewerUsername.trim().toLowerCase();
    const map = new Map<string, StreamEvent>();

    for (const ev of serverEvents) {
      if (ev?.id) map.set(ev.id, ev);
    }
    for (const ev of events) {
      if (ev?.id && ev.username.trim().toLowerCase() === targetKey) {
        map.set(ev.id, ev);
      }
    }

    const combined = Array.from(map.values()).sort((a, b) => {
      const ta = new Date(a.timestamp).getTime() || 0;
      const tb = new Date(b.timestamp).getTime() || 0;
      return tb - ta;
    });

    // Compute totals from merged list and take max against server authoritative totals
    const local: ServerUserTotals = { ...EMPTY_TOTALS };
    let foundAvatar: string | null = serverAvatar;
    for (const ev of combined) {
      if (!foundAvatar && ev.avatar) foundAvatar = ev.avatar;
      const amt = typeof ev.amount === 'number' && ev.amount > 0 ? ev.amount : 1;
      if (ev.type === 'comment') local.comments += 1;
      else if (ev.type === 'like') local.likes += amt;
      else if (ev.type === 'share') local.shares += amt;
      else if (ev.type === 'gift') {
        local.gifts += 1;
        local.giftAmount += typeof ev.amount === 'number' && ev.amount > 0 ? ev.amount : 0;
      } else if (ev.type === 'follow') local.follows += 1;
      else if (ev.type === 'join') local.joins += 1;
      else local.other += 1;
    }

    const finalTotals: ServerUserTotals = {
      comments: Math.max(serverTotals.comments, local.comments),
      likes: Math.max(serverTotals.likes, local.likes),
      shares: Math.max(serverTotals.shares, local.shares),
      gifts: Math.max(serverTotals.gifts, local.gifts),
      giftAmount: Math.max(serverTotals.giftAmount, local.giftAmount),
      follows: Math.max(serverTotals.follows, local.follows),
      joins: Math.max(serverTotals.joins, local.joins),
      other: Math.max(serverTotals.other, local.other),
    };

    return { mergedEvents: combined, displayTotals: finalTotals, avatar: foundAvatar };
  }, [events, selectedViewerUsername, serverAvatar, serverEvents, serverTotals]);

  if (!selectedViewerUsername) return null;

  const filtered =
    filter === 'all' ? mergedEvents : mergedEvents.filter((ev) => ev.type === filter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      onClick={closeViewerEvents}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {avatar ? (
              <img
                src={avatar}
                alt={selectedViewerUsername}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-brand-gradient text-white font-extrabold text-base flex items-center justify-center shrink-0">
                {selectedViewerUsername.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                {selectedViewerUsername}
              </h2>
              <p className="text-xs text-slate-500">
                {tr(
                  locale,
                  `سجل جميع أحداث المستخدم (${mergedEvents.length} حدث مسجل)`,
                  `All recorded activity (${mergedEvents.length} events)`
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeViewerEvents}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label={tr(locale, 'إغلاق', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D0F16] shrink-0">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-2.5 py-2 text-center">
            <div className="text-[10px] font-medium text-slate-500">{tr(locale, 'التعليقات', 'Comments')}</div>
            <div className="font-mono-num text-sm font-extrabold text-sky-500 mt-0.5">
              {displayTotals.comments.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-2.5 py-2 text-center">
            <div className="text-[10px] font-medium text-slate-500">{tr(locale, 'التكبيس', 'Likes')}</div>
            <div className="font-mono-num text-sm font-extrabold text-rose-500 mt-0.5">
              {displayTotals.likes.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-2.5 py-2 text-center">
            <div className="text-[10px] font-medium text-slate-500">{tr(locale, 'الشير', 'Shares')}</div>
            <div className="font-mono-num text-sm font-extrabold text-cyan-500 mt-0.5">
              {displayTotals.shares.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-2.5 py-2 text-center">
            <div className="text-[10px] font-medium text-slate-500">{tr(locale, 'الهدايا', 'Gifts')}</div>
            <div className="font-mono-num text-sm font-extrabold text-amber-500 mt-0.5">
              {displayTotals.gifts.toLocaleString()}
              {displayTotals.giftAmount > 0 && (
                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 ms-1">
                  ({displayTotals.giftAmount.toLocaleString()})
                </span>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-2.5 py-2 text-center">
            <div className="text-[10px] font-medium text-slate-500">{tr(locale, 'الفولو', 'Follows')}</div>
            <div className="font-mono-num text-sm font-extrabold text-violet-500 mt-0.5">
              {displayTotals.follows.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] px-2.5 py-2 text-center">
            <div className="text-[10px] font-medium text-slate-500">{tr(locale, 'الدخول', 'Joins')}</div>
            <div className="font-mono-num text-sm font-extrabold text-emerald-500 mt-0.5">
              {displayTotals.joins.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 py-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === t.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-[#181B26] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {tr(locale, t.ar, t.en)}
            </button>
          ))}
        </div>

        {/* Timeline */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
          {loading && mergedEvents.length === 0 ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              {tr(locale, 'جارٍ تحميل سجل أحداث المستخدم...', 'Loading user events...')}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {tr(locale, 'لا توجد أحداث من هذا النوع لهذا المستخدم بعد.', 'No events of this type recorded for this user yet.')}
            </div>
          ) : (
            filtered.map((ev) => {
              const meta = TYPE_META[ev.type] || TYPE_META.special;
              const Icon = meta.icon;
              return (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0D0F16] px-3.5 py-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold shrink-0 mt-0.5 ${meta.badgeClass}`}
                    >
                      <Icon className="w-3 h-3" />
                      {tr(locale, meta.ar, meta.en)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-slate-800 dark:text-slate-200 break-words">
                        {ev.message || tr(locale, meta.ar, meta.en)}
                      </p>
                      {typeof ev.amount === 'number' && ev.amount > 0 && (
                        <span className="inline-block text-[11px] font-mono-num font-semibold text-slate-500 mt-0.5">
                          {ev.type === 'gift'
                            ? `${ev.amount.toLocaleString()} 💎`
                            : `×${ev.amount.toLocaleString()}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-400 whitespace-nowrap shrink-0 mt-0.5">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
