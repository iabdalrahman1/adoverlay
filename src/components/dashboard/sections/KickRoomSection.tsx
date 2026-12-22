import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';

interface KickStatus {
  connected: boolean;
  status: string;
  username: string;
  title: string | null;
  viewers: number;
  isLive: boolean;
  lastUpdated: string;
  message?: string;
}

export function KickRoomSection() {
  const { locale, streamUsername, events, notify } = useApp();
  const [kickUser, setKickUser] = useState(streamUsername || 'tikoverlay');
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<KickStatus | null>(null);
  const [showViewers, setShowViewers] = useState(true);
  const [showTitle, setShowTitle] = useState(true);

  const checkKick = async () => {
    const clean = kickUser.trim().replace(/^@/, '');
    if (!clean) return;
    setLoading(true);
    try {
      const resp = await fetch(`/api/stream/kick/${encodeURIComponent(clean)}`);
      const data = (await resp.json()) as KickStatus;
      setInfo(data);
      notify(data.connected ? 'success' : 'info', data.message || `Kick status: ${data.status}`);
    } catch {
      notify('error', tr(locale, 'تعذر الوصول إلى واجهة Kick.', 'Could not reach Kick lookup route.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'غرفة البث Kick', 'Kick Broadcast Room')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(
            locale,
            'فحص حالة القناة الحقيقية على Kick وعرض عنوان البث وعدد المشاهدين وآخر تحديث.',
            'Real public Kick channel lookup showing honest live/offline status without simulated metrics.'
          )}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={kickUser}
          onChange={(e) => setKickUser(e.target.value)}
          dir="ltr"
          placeholder="kick-username"
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-4 py-2.5 text-sm text-slate-900 dark:text-white"
        />
        <button
          type="button"
          disabled={loading}
          onClick={checkKick}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {tr(locale, 'فحص حالة القناة', 'Check Channel')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
          <div className="text-xs text-slate-500">{tr(locale, 'اسم المستخدم', 'Username')}</div>
          <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">{info?.username || kickUser}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
          <div className="text-xs text-slate-500">{tr(locale, 'حالة البث', 'Broadcast Status')}</div>
          <div className="text-lg font-bold mt-1 text-slate-900 dark:text-white">
            {info ? (info.isLive ? tr(locale, 'مباشر الآن', 'Live') : info.status) : tr(locale, 'غير متصل', 'Disconnected')}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
          <div className="text-xs text-slate-500">{tr(locale, 'عدد المشاهدين', 'Viewers')}</div>
          <div className="font-mono-num text-2xl font-bold mt-1 text-slate-900 dark:text-white">
            {showViewers ? (info?.viewers ?? 0).toLocaleString() : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
          <div className="text-xs text-slate-500">{tr(locale, 'آخر تحديث', 'Last Updated')}</div>
          <div className="font-mono-num text-sm font-semibold mt-2 text-slate-700 dark:text-slate-300">
            {info ? new Date(info.lastUpdated).toLocaleTimeString() : '—'}
          </div>
        </div>
      </div>

      {showTitle && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6">
          <div className="text-xs text-slate-500">{tr(locale, 'عنوان البث', 'Stream Title')}</div>
          <p className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
            {info?.title || info?.message || tr(locale, 'لا يوجد عنوان بث نشط حالياً.', 'No active livestream title retrieved yet.')}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {tr(locale, 'إعدادات عرض المعلومات', 'Display Options')}
          </h2>
          <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>{tr(locale, 'إظهار عدد المشاهدين', 'Show viewer count')}</span>
            <input type="checkbox" checked={showViewers} onChange={(e) => setShowViewers(e.target.checked)} className="accent-violet-600" />
          </label>
          <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>{tr(locale, 'إظهار عنوان البث', 'Show stream title')}</span>
            <input type="checkbox" checked={showTitle} onChange={(e) => setShowTitle(e.target.checked)} className="accent-violet-600" />
          </label>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            {tr(locale, 'سجل أحداث الغرفة', 'Room Event Log')}
          </h2>
          {events.length === 0 ? (
            <p className="text-xs text-slate-500">{tr(locale, 'لا توجد أحداث مستلمة بعد.', 'No events received yet.')}</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {events.slice(0, 8).map((ev) => (
                <div key={ev.id} className="text-xs flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{ev.username}</span>
                  <span className="text-slate-500 truncate flex-1">{ev.message || ev.type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
