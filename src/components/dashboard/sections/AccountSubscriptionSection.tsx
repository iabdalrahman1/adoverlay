import { useState } from 'react';
import { Check, Save } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';

export function AccountSubscriptionSection() {
  const { locale, setLocale, profile, updateProfile, plans, payments, changePlan, setRoute } = useApp();
  const [name, setName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [timezone, setTimezone] = useState(profile?.timezone || 'Asia/Riyadh');
  const [notifications, setNotifications] = useState(profile?.notificationsEnabled ?? true);

  const activePlan = plans.find((p) => p.id === (profile?.planId || 'free')) || plans[0];
  const remainingDays = profile?.planExpiresAt
    ? Math.max(0, Math.ceil((new Date(profile.planExpiresAt).getTime() - Date.now()) / 86400000))
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'الحساب والاشتراك', 'Account & Subscription')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(locale, 'إدارة بيانات حسابك وتفاصيل الباقة وسجل المدفوعات.', 'Manage your profile details, subscription tier, and payment history.')}
        </p>
      </div>

      {/* Account Form */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{tr(locale, 'بيانات الحساب', 'Profile Details')}</h2>
        {!profile ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {tr(locale, 'سجّل الدخول لحفظ بياناتك واشتراكك بشكل دائم.', 'Sign in to persist your profile and active plan.')}
            </p>
            <button type="button" onClick={() => setRoute('login')} className="px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer">
              {tr(locale, 'تسجيل الدخول', 'Sign In')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr(locale, 'الاسم', 'Name')} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white" />
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} dir="ltr" placeholder="username" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white" />
            <select value={locale} onChange={(e) => setLocale(e.target.value as 'ar' | 'en')} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white">
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
            </select>
            <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white">
              <option value="Asia/Riyadh">Asia/Riyadh</option>
              <option value="Asia/Dubai">Asia/Dubai</option>
              <option value="Africa/Cairo">Africa/Cairo</option>
              <option value="UTC">UTC</option>
            </select>
            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} className="accent-violet-600" />
              {tr(locale, 'تفعيل إشعارات الحساب والتحديثات', 'Enable account notifications')}
            </label>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={() => updateProfile({ displayName: name, username, timezone, language: locale, notificationsEnabled: notifications })}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {tr(locale, 'حفظ البيانات', 'Save Profile')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Current Subscription Summary */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <div className="text-xs text-slate-500">{tr(locale, 'الباقة الحالية', 'Active Plan')}</div>
          <div className="text-lg font-extrabold text-violet-600 dark:text-violet-400 mt-0.5">
            {tr(locale, activePlan.nameAr, activePlan.nameEn)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">{tr(locale, 'حالة الدفع', 'Status')}</div>
          <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{profile?.planStatus || 'active'}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">{tr(locale, 'الأيام المتبقية', 'Days Remaining')}</div>
          <div className="font-mono-num text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {remainingDays !== null ? remainingDays : '∞'}
          </div>
        </div>
        <div className="flex items-center justify-end">
          {profile && profile.planId !== 'free' && (
            <button
              type="button"
              onClick={() => updateProfile({ planStatus: 'canceled' })}
              className="px-4 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer"
            >
              {tr(locale, 'إلغاء الاشتراك', 'Cancel Plan')}
            </button>
          )}
        </div>
      </div>

      {/* Upgrade Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.filter((p) => p.active).map((plan) => {
          const isCurrent = profile?.planId === plan.id;
          return (
            <div key={plan.id} className={`rounded-2xl border p-5 flex flex-col bg-white dark:bg-[#11131A] ${isCurrent ? 'border-violet-500' : 'border-slate-200 dark:border-slate-800'}`}>
              <h3 className="font-bold text-slate-900 dark:text-white">{tr(locale, plan.nameAr, plan.nameEn)}</h3>
              <div className="font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {plan.priceUsd === 0 ? tr(locale, 'مجانية', 'Free') : `$${plan.priceUsd.toFixed(2)}`}
              </div>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 flex-1">
                {(locale === 'ar' ? plan.featuresAr : plan.featuresEn).slice(0, 4).map((f) => (
                  <li key={f} className="flex items-start gap-1.5"><Check className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />{f}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => changePlan(plan.id)}
                className={`mt-4 w-full py-2 rounded-xl text-xs font-semibold cursor-pointer ${isCurrent ? 'border border-violet-500 text-violet-600 dark:text-violet-400' : 'bg-brand-gradient text-white'}`}
              >
                {isCurrent ? tr(locale, 'باقتك الحالية', 'Current') : tr(locale, 'ترقية الباقة', 'Upgrade')}
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment History */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">{tr(locale, 'سجل المدفوعات', 'Payment History')}</h2>
        {payments.length === 0 ? (
          <p className="text-xs text-slate-500">{tr(locale, 'لا توجد عمليات دفع مسجلة حتى الآن.', 'No payment records yet.')}</p>
        ) : (
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="text-start py-2">{tr(locale, 'المرجع', 'Reference')}</th>
                <th className="text-start py-2">{tr(locale, 'الباقة', 'Plan')}</th>
                <th className="text-start py-2">{tr(locale, 'التاريخ', 'Date')}</th>
                <th className="text-end py-2">{tr(locale, 'المبلغ', 'Amount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 font-mono-num font-semibold">{p.reference}</td>
                  <td className="py-2">{p.planId}</td>
                  <td className="py-2 font-mono-num">{new Date(p.date).toLocaleDateString()}</td>
                  <td className="py-2 text-end font-mono-num font-bold">${p.amountUsd.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
