import { useEffect, useState } from 'react';
import { collection, doc, getDocs, limit, query, updateDoc } from 'firebase/firestore';
import { ArrowLeft, Plus, Save, Shield } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { db } from '../../firebase';
import { ASSETS } from '../../data/catalog';
import { tr } from '../../i18n/translations';
import type { AlertStoreItem, SupportTicket, UserProfile } from '../../types/tikoverlay';

type AdminTab = 'overview' | 'users' | 'plans' | 'content' | 'support';

export function AdminDashboard() {
  const { locale, authReady, isAdmin, setRoute, plans, savePlan, storeAlerts, saveStoreAlert, events, notify } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [newAlertTitle, setNewAlertTitle] = useState('');
  const [newAlertPrice, setNewAlertPrice] = useState(0);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      try {
        const uSnap = await getDocs(query(collection(db, 'users'), limit(100)));
        setUsers(uSnap.docs.map((d) => d.data() as UserProfile));
      } catch {
        // Admin may have no users yet
      }
      try {
        const tSnap = await getDocs(query(collection(db, 'supportTickets'), limit(100)));
        setTickets(tSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicket, 'id'>) })));
      } catch {
        // ignore
      }
    })();
  }, [isAdmin]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#08090D]">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#08090D] p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-8 text-center space-y-4">
          <Shield className="w-10 h-10 text-violet-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {tr(locale, 'صلاحية الإدارة مطلوبة', 'Administrator Access Required')}
          </h1>
          <p className="text-sm text-slate-500">
            {tr(locale, 'سجّل الدخول بحساب مدير المنصة للوصول إلى لوحة الإدارة.', 'Sign in with the platform admin account to manage users, plans, and tickets.')}
          </p>
          <button type="button" onClick={() => setRoute('dashboard')} className="px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer">
            {tr(locale, 'العودة للوحة التحكم', 'Back to Dashboard')}
          </button>
        </div>
      </div>
    );
  }

  const paidCount = users.filter((u) => u.planId !== 'free' && u.planStatus === 'active').length;
  const freeCount = users.filter((u) => u.planId === 'free').length;
  const expiredCount = users.filter((u) => u.planStatus === 'expired' || u.planStatus === 'canceled').length;
  const filteredUsers = users.filter((u) => u.email.toLowerCase().includes(userSearch.toLowerCase()));

  const replyTicket = async (t: SupportTicket) => {
    const reply = (replyDraft[t.id] || '').trim();
    if (!reply) return;
    try {
      await updateDoc(doc(db, 'supportTickets', t.id), {
        adminReply: reply,
        status: 'answered',
        updatedAt: new Date().toISOString(),
      });
      setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, adminReply: reply, status: 'answered' } : x)));
      notify('success', tr(locale, 'تم إرسال الرد وحفظه', 'Reply saved'));
    } catch {
      notify('error', tr(locale, 'تعذر حفظ الرد', 'Could not save reply'));
    }
  };

  const addStoreAlert = async () => {
    if (!newAlertTitle.trim()) return;
    const item: AlertStoreItem = {
      id: `alert-${Date.now().toString(36)}`,
      titleAr: newAlertTitle.trim(),
      titleEn: newAlertTitle.trim(),
      category: 'gifts',
      priceUsd: Math.max(0, newAlertPrice),
      previewUrl: ASSETS.cosmicDragon,
      descriptionAr: 'تنبيه جديد مضاف من لوحة الإدارة.',
      descriptionEn: 'New alert item added by platform admin.',
      soundType: 'chime',
    };
    await saveStoreAlert(item);
    setNewAlertTitle('');
    setNewAlertPrice(0);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08090D]">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 glass-surface px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setRoute('dashboard')} className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {tr(locale, 'لوحة تحكم الإدارة', 'TikOverlay Admin Console')}
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['overview', 'users', 'plans', 'content', 'support'] as AdminTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                tab === t ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {tab === 'overview' && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { labelAr: 'إجمالي المستخدمين', labelEn: 'Total Users', value: users.length },
              { labelAr: 'الاشتراكات المجانية', labelEn: 'Free Plans', value: freeCount },
              { labelAr: 'الاشتراكات المدفوعة', labelEn: 'Paid Plans', value: paidCount },
              { labelAr: 'المنتهية / الملغاة', labelEn: 'Expired / Canceled', value: expiredCount },
              { labelAr: 'عناصر المتجر', labelEn: 'Alert Store Items', value: storeAlerts.length },
              { labelAr: 'تذاكر الدعم', labelEn: 'Support Tickets', value: tickets.length },
              { labelAr: 'أحداث الجلسة', labelEn: 'Session Events', value: events.length },
              { labelAr: 'الباقات النشطة', labelEn: 'Active Plans', value: plans.filter((p) => p.active).length },
            ].map((k) => (
              <div key={k.labelEn} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5">
                <div className="text-xs text-slate-500">{tr(locale, k.labelAr, k.labelEn)}</div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">{k.value}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-4">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={tr(locale, 'بحث بالبريد الإلكتروني...', 'Search by email...')}
              className="w-full max-w-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="text-start py-3 px-4">{tr(locale, 'البريد', 'Email')}</th>
                    <th className="text-start py-3 px-4">{tr(locale, 'الباقة', 'Plan')}</th>
                    <th className="text-start py-3 px-4">{tr(locale, 'الدور', 'Role')}</th>
                    <th className="text-start py-3 px-4">{tr(locale, 'التسجيل', 'Joined')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4 font-mono-num text-xs">{u.email}</td>
                      <td className="py-3 px-4">{u.planId} ({u.planStatus})</td>
                      <td className="py-3 px-4">{u.role}</td>
                      <td className="py-3 px-4 font-mono-num text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                        {tr(locale, 'لا توجد حسابات مطابقة حالياً.', 'No matching users found yet.')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {plans.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 space-y-3">
                <div className="font-bold text-slate-900 dark:text-white">{tr(locale, p.nameAr, p.nameEn)}</div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    defaultValue={p.priceUsd}
                    onBlur={(e) => savePlan({ ...p, priceUsd: Math.max(0, Number(e.target.value)) })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
                  />
                </div>
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span>{tr(locale, 'مفعلة', 'Active')}</span>
                  <input type="checkbox" checked={p.active} onChange={() => savePlan({ ...p, active: !p.active })} className="accent-violet-600" />
                </label>
              </div>
            ))}
          </div>
        )}

        {tab === 'content' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 flex flex-wrap gap-3">
              <input
                type="text"
                value={newAlertTitle}
                onChange={(e) => setNewAlertTitle(e.target.value)}
                placeholder={tr(locale, 'اسم تنبيه جديد للمتجر...', 'New store alert title...')}
                className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="number"
                step="0.01"
                value={newAlertPrice}
                onChange={(e) => setNewAlertPrice(Number(e.target.value))}
                placeholder="USD"
                className="w-28 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
              <button type="button" onClick={addStoreAlert} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-4 h-4" />
                {tr(locale, 'إضافة للمتجر', 'Add Alert')}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {storeAlerts.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-4">
                  <div className="font-bold text-sm text-slate-900 dark:text-white">{tr(locale, a.titleAr, a.titleEn)}</div>
                  <div className="text-xs text-slate-500 mt-1">{a.category} · ${a.priceUsd.toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'support' && (
          <div className="space-y-4">
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                {tr(locale, 'لا توجد تذاكر دعم مفتوحة حالياً.', 'No support tickets submitted yet.')}
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 space-y-3">
                  <div className="flex justify-between gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white">{t.subject}</h3>
                    <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">{t.status}</span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{t.message}</p>
                  {t.adminReply && (
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                      {t.adminReply}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDraft[t.id] || ''}
                      onChange={(e) => setReplyDraft({ ...replyDraft, [t.id]: e.target.value })}
                      placeholder={tr(locale, 'اكتب رد الإدارة...', 'Write admin reply...')}
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-xs text-slate-900 dark:text-white"
                    />
                    <button type="button" onClick={() => replyTicket(t)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold cursor-pointer">
                      <Save className="w-3.5 h-3.5" />
                      {tr(locale, 'رد', 'Reply')}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
