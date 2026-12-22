import { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';

export function LeaderboardSection() {
  const { locale, events, getObsUrl, copyToClipboard, openViewerEvents } = useApp();
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all'>('today');
  const [accent, setAccent] = useState('#7c3aed');
  const [design, setDesign] = useState<'glass' | 'clean' | 'bold'>('glass');
  const [limitCount, setLimitCount] = useState(10);
  const [fontSize, setFontSize] = useState(14);
  const [anim, setAnim] = useState('slide');

  const ranked = useMemo(() => {
    const map = new Map<string, { name: string; points: number; count: number; type: string }>();
    events.forEach((ev) => {
      if (ev.type !== 'gift' && ev.type !== 'like' && ev.type !== 'follow') return;
      const cur = map.get(ev.username) || { name: ev.username, points: 0, count: 0, type: ev.type };
      cur.count += 1;
      cur.points += ev.amount || (ev.type === 'gift' ? 200 : ev.type === 'follow' ? 50 : 10);
      map.set(ev.username, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.points - a.points)
      .slice(0, limitCount);
  }, [events, limitCount]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'تصنيف الداعمين Leaderboard', 'Supporter Leaderboard')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {tr(locale, 'خصص لوحة الداعمين وانسخ رابط OBS المباشر.', 'Customize the supporter ranking overlay and copy its OBS URL.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => copyToClipboard(getObsUrl('leaderboard', period), tr(locale, 'تم نسخ رابط OBS', 'OBS URL copied'))}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Copy className="w-3.5 h-3.5" />
          {tr(locale, 'نسخ رابط OBS', 'Copy OBS Link')}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'today', ar: 'اليوم', en: 'Today' },
            { id: 'week', ar: 'الأسبوع', en: 'Week' },
            { id: 'month', ar: 'الشهر', en: 'Month' },
            { id: 'all', ar: 'إجمالي النشاط', en: 'All Time' },
          ] as const
        ).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              period === p.id
                ? 'bg-violet-600 text-white'
                : 'bg-white dark:bg-[#11131A] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tr(locale, p.ar, p.en)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">{tr(locale, 'التخصيص', 'Appearance')}</h2>
          <div>
            <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'لون التمييز', 'Accent Color')}</label>
            <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] p-1" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'التصميم', 'Style')}</label>
            <select value={design} onChange={(e) => setDesign(e.target.value as typeof design)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white">
              <option value="glass">Glass</option>
              <option value="clean">Clean</option>
              <option value="bold">Bold</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'عدد المعروضين', 'Max Rows')} ({limitCount})</label>
            <input type="range" min={3} max={20} value={limitCount} onChange={(e) => setLimitCount(Number(e.target.value))} className="w-full accent-violet-600" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'حجم الخط', 'Font Size')} ({fontSize}px)</label>
            <input type="range" min={12} max={22} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-violet-600" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'الحركة', 'Animation')}</label>
            <select value={anim} onChange={(e) => setAnim(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white">
              <option value="slide">Slide</option>
              <option value="fade">Fade</option>
              <option value="none">None</option>
            </select>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6">
          {ranked.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {tr(locale, 'لا يوجد داعمون مسجلون لهذه الفترة بعد', 'No supporter entries yet for this period')}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {tr(locale, 'أرسل هدية أو إعجاب اختبار من آخر الأحداث لمعاينة لوحة التصنيف الحية.', 'Dispatch a gift or like test event to preview the ranked board.')}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5" style={{ fontSize }}>
              {ranked.map((r, i) => (
                <div
                  key={r.name}
                  className="flex items-center justify-between rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-800"
                  style={design === 'bold' ? { backgroundColor: `${accent}1A` } : undefined}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-extrabold" style={{ color: accent }}>#{i + 1}</span>
                    <button
                      type="button"
                      onClick={() => openViewerEvents(r.name)}
                      className="font-bold text-slate-900 dark:text-white hover:text-violet-500 hover:underline cursor-pointer"
                    >
                      {r.name}
                    </button>
                    <span className="text-xs text-slate-500">{r.type} · {r.count}×</span>
                  </div>
                  <span className="font-mono-num font-bold text-slate-900 dark:text-white">{r.points.toLocaleString()} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
