import { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';

type TopTab = 'viewers' | 'likes' | 'comments' | 'followers' | 'shares' | 'gifters' | 'supporters';

export function TopSection() {
  const { locale, events, getObsUrl, copyToClipboard, openViewerEvents } = useApp();
  const [tab, setTab] = useState<TopTab>('supporters');
  const [layout, setLayout] = useState<'list' | 'podium' | 'compact'>('list');

  const rows = useMemo(() => {
    const map = new Map<string, { name: string; count: number; points: number; type: string }>();
    events.forEach((ev) => {
      if (tab === 'likes' && ev.type !== 'like') return;
      if (tab === 'comments' && ev.type !== 'comment') return;
      if (tab === 'followers' && ev.type !== 'follow') return;
      if (tab === 'shares' && ev.type !== 'share') return;
      if (tab === 'gifters' && ev.type !== 'gift') return;
      if (tab === 'viewers' && ev.type !== 'join') return;
      const cur = map.get(ev.username) || { name: ev.username, count: 0, points: 0, type: ev.type };
      cur.count += 1;
      cur.points += ev.amount || (ev.type === 'gift' ? 100 : ev.type === 'follow' ? 50 : ev.type === 'share' ? 25 : ev.type === 'like' ? 10 : 5);
      map.set(ev.username, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.points - a.points);
  }, [events, tab]);

  const tabs: Array<{ id: TopTab; label: string }> = [
    { id: 'viewers', label: tr(locale, 'الدخول', 'Top Viewers') },
    { id: 'likes', label: tr(locale, 'التكبيس', 'Top Likes') },
    { id: 'comments', label: tr(locale, 'الكومنتات', 'Top Comments') },
    { id: 'followers', label: tr(locale, 'الفولو', 'Top Followers') },
    { id: 'shares', label: tr(locale, 'الشير', 'Top Shares') },
    { id: 'gifters', label: tr(locale, 'الجيفت', 'Top Gifters') },
    { id: 'supporters', label: tr(locale, 'الداعمون', 'Top Supporters') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'أفضل المتفاعلين Top', 'Top Engagers')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(locale, 'تصنيف تلقائي مبني على التفاعلات المستلمة في الجلسة.', 'Automatically ranked from live events received in this session.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => copyToClipboard(getObsUrl('leaderboard', `top-${tab}`), tr(locale, 'تم نسخ رابط OBS', 'OBS URL copied'))}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Copy className="w-3.5 h-3.5" />
          {tr(locale, 'نسخ رابط OBS', 'Copy OBS Link')}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === t.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <select
          value={layout}
          onChange={(e) => setLayout(e.target.value as typeof layout)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] px-3 py-1.5 text-xs text-slate-900 dark:text-white"
        >
          <option value="list">List Layout</option>
          <option value="podium">Podium Cards</option>
          <option value="compact">Compact Ticker</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] p-12 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {tr(locale, 'لا يوجد متفاعلون مسجلون في هذا التصنيف بعد', 'No entries in this ranking yet')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {tr(locale, 'أرسل أحداث اختبار من قسم آخر الأحداث لرؤية الترتيب الحي.', 'Send test events from Recent Events to populate the live leaderboard.')}
          </p>
        </div>
      ) : layout === 'podium' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {rows.slice(0, 3).map((r, i) => (
            <div key={r.name} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 text-center">
              <div className="font-mono-num text-xs font-bold text-violet-600 dark:text-violet-400">#{i + 1}</div>
              <div className="mx-auto mt-3 w-12 h-12 rounded-2xl bg-brand-gradient text-white font-bold flex items-center justify-center">
                {r.name.charAt(0).toUpperCase()}
              </div>
              <button
                type="button"
                onClick={() => openViewerEvents(r.name)}
                className="mt-3 font-bold text-slate-900 dark:text-white hover:text-violet-500 hover:underline cursor-pointer"
              >
                {r.name}
              </button>
              <div className="font-mono-num text-xl font-extrabold text-slate-900 dark:text-white mt-1">{r.points.toLocaleString()}</div>
              <div className="text-xs text-slate-500 mt-0.5">{r.count} {tr(locale, 'تفاعل', 'actions')}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="text-start py-3 px-4">#</th>
                <th className="text-start py-3 px-4">{tr(locale, 'المستخدم', 'User')}</th>
                <th className="text-start py-3 px-4">{tr(locale, 'النشاط', 'Activity')}</th>
                <th className="text-end py-3 px-4">{tr(locale, 'التفاعلات', 'Interactions')}</th>
                <th className="text-end py-3 px-4">{tr(locale, 'النقاط', 'Points')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((r, idx) => (
                <tr key={r.name}>
                  <td className="py-3 px-4 font-mono-num font-bold text-violet-600 dark:text-violet-400">#{idx + 1}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                    <button
                      type="button"
                      onClick={() => openViewerEvents(r.name)}
                      className="hover:text-violet-500 hover:underline cursor-pointer"
                    >
                      {r.name}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">{r.type}</td>
                  <td className="py-3 px-4 text-end font-mono-num">{r.count}</td>
                  <td className="py-3 px-4 text-end font-mono-num font-bold">{r.points.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
