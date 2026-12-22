import { useState } from 'react';
import { Link2, Play, Unlink } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { playAlertSound } from '../../../utils/sound';

export function StreamlabsSection() {
  const { locale, integrations, dispatchStreamEvent, events, notify } = useApp();
  const [connected, setConnected] = useState(false);
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['follow', 'subscription', 'donation', 'merch']);

  const toggleEvent = (evt: string) => {
    setSelectedEvents((prev) => (prev.includes(evt) ? prev.filter((e) => e !== evt) : [...prev, evt]));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'ربط Streamlabs', 'Streamlabs Integration')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {integrations.streamlabsOAuth
            ? tr(locale, 'مفاتيح Streamlabs OAuth الرسمية مهيأة وجاهزة للربط.', 'Official Streamlabs OAuth credentials are configured.')
            : tr(
                locale,
                'غير متصل — لم يتم إضافة STREAMLABS_CLIENT_ID في البيئة بعد. يمكنك اختبار مسار التنبيهات محلياً.',
                'Disconnected — STREAMLABS_CLIENT_ID is not configured yet. You can still test local alert routing below.'
              )}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">{tr(locale, 'حالة الربط', 'Connection Status')}</div>
          <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {connected
              ? tr(locale, 'وضع الاختبار المحلي نشط', 'Local Routing Test Active')
              : tr(locale, 'غير مربوط', 'Not Connected')}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (!integrations.streamlabsOAuth && !connected) {
                notify(
                  'info',
                  tr(
                    locale,
                    'لا توجد مفاتيح OAuth رسمية في الخادم — تم تفعيل وضع اختبار التوجيه فقط.',
                    'No OAuth keys configured — enabled local routing test mode only.'
                  )
                );
              }
              setConnected((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
          >
            {connected ? <Unlink className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            {connected ? tr(locale, 'فصل الحساب', 'Disconnect') : tr(locale, 'ربط الحساب', 'Connect Account')}
          </button>
          <button
            type="button"
            onClick={() => {
              playAlertSound('chime');
              dispatchStreamEvent({
                type: 'special',
                username: 'StreamlabsTest',
                message: 'Streamlabs routing test event',
                source: 'streamlabs',
              });
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {tr(locale, 'اختبار الاتصال', 'Test Alert')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {tr(locale, 'أنواع الأحداث المستقبلة', 'Subscribed Event Types')}
          </h2>
          {['follow', 'subscription', 'donation', 'superchat', 'merch', 'raid'].map((evt) => (
            <label key={evt} className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <span className="capitalize">{evt}</span>
              <input
                type="checkbox"
                checked={selectedEvents.includes(evt)}
                onChange={() => toggleEvent(evt)}
                className="accent-violet-600"
              />
            </label>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            {tr(locale, 'سجل آخر أحداث Streamlabs', 'Recent Streamlabs Events')}
          </h2>
          {events.filter((e) => e.source === 'streamlabs').length === 0 ? (
            <p className="text-xs text-slate-500">{tr(locale, 'لا توجد أحداث من Streamlabs بعد.', 'No Streamlabs events received yet.')}</p>
          ) : (
            <div className="space-y-2">
              {events
                .filter((e) => e.source === 'streamlabs')
                .slice(0, 8)
                .map((ev) => (
                  <div key={ev.id} className="text-xs py-2 border-b border-slate-100 dark:border-slate-800 flex justify-between">
                    <span className="font-semibold">{ev.username}</span>
                    <span className="text-slate-500">{ev.message}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
