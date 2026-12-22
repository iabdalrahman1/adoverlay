import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';

export function StatisticsSection() {
  const { locale, events, goals, streamConnected, streamTotalLikes, streamTotalShares } = useApp();
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'custom'>('today');

  const stats = useMemo(() => {
    const localLikes = events.filter((e) => e.type === 'like').reduce((acc, e) => acc + (e.amount || 1), 0);
    const localShares = events.filter((e) => e.type === 'share').length;
    const likes = Math.max(streamTotalLikes, localLikes);
    const shares = Math.max(streamTotalShares, localShares);
    const comments = events.filter((e) => e.type === 'comment').length;
    const joins = events.filter((e) => e.type === 'join').length;
    const follows = events.filter((e) => e.type === 'follow').length;
    const gifts = events.filter((e) => e.type === 'gift').length;
    const uniqueUsers = new Set(events.map((e) => e.username)).size;
    return { likes, shares, comments, joins, follows, gifts, uniqueUsers, total: events.length };
  }, [events, streamTotalLikes, streamTotalShares]);

  const chartData = useMemo(() => {
    const buckets: Record<string, { label: string; likes: number; comments: number; shares: number; events: number }> = {};
    events.forEach((ev) => {
      const label = new Date(ev.timestamp).toLocaleTimeString(locale === 'ar' ? 'ar-SA' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
      if (!buckets[label]) buckets[label] = { label, likes: 0, comments: 0, shares: 0, events: 0 };
      buckets[label].events += 1;
      if (ev.type === 'like') buckets[label].likes += ev.amount || 1;
      if (ev.type === 'comment') buckets[label].comments += 1;
      if (ev.type === 'share') buckets[label].shares += ev.amount || 1;
    });
    const rows = Object.values(buckets);
    return rows.length ? rows : [{ label: '--:--', likes: 0, comments: 0, shares: 0, events: 0 }];
  }, [events, locale]);

  const kpis = [
    { labelAr: 'كامل تكبيس البث', labelEn: 'Total Likes', value: stats.likes },
    { labelAr: 'إجمالي الشير', labelEn: 'Total Shares', value: stats.shares },
    { labelAr: 'عدد التعليقات', labelEn: 'Comments', value: stats.comments },
    { labelAr: 'المتابعون الجدد', labelEn: 'New Followers', value: stats.follows },
    { labelAr: 'عدد المشاركين', labelEn: 'Unique Participants', value: stats.uniqueUsers },
    { labelAr: 'إجمالي الأحداث', labelEn: 'Total Events', value: stats.total },
    { labelAr: 'الأهداف النشطة', labelEn: 'Active Goals', value: goals.filter((g) => !g.paused).length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'الإحصائيات Statistics', 'Stream Statistics')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {streamConnected
              ? tr(locale, 'تحليل مباشر مبني على الأحداث المستلمة فعلياً.', 'Live analytics computed strictly from real session events.')
              : tr(locale, 'غير متصل بالبث حالياً — تعكس الأرقام الأحداث المسجلة في الجلسة.', 'Disconnected — figures reflect actual events recorded in this session.')}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'today', ar: 'اليوم', en: 'Today' },
              { id: '7d', ar: 'آخر 7 أيام', en: 'Last 7 days' },
              { id: '30d', ar: 'آخر 30 يوماً', en: 'Last 30 days' },
              { id: 'custom', ar: 'مخصص', en: 'Custom' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                range === r.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tr(locale, r.ar, r.en)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map((k) => (
          <div key={k.labelEn} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-4">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{tr(locale, k.labelAr, k.labelEn)}</div>
            <div className="font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
              {k.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
            {tr(locale, 'نشاط البث عبر الوقت', 'Stream Activity Over Time')}
          </h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#11131A', borderColor: '#334155', borderRadius: 12 }} />
                <Area type="monotone" dataKey="events" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.22} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
            {tr(locale, 'الإعجابات والتعليقات', 'Likes & Comments Breakdown')}
          </h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#11131A', borderColor: '#334155', borderRadius: 12 }} />
                <Bar dataKey="likes" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="comments" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                <Bar dataKey="shares" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
