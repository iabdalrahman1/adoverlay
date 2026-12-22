import { useState } from 'react';
import { Download, Play, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import type { RecordingEntry } from '../../../types/tikoverlay';

export function RecordingsSection() {
  const { locale, recordings, saveRecording, deleteRecording } = useApp();
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('01:15:00');
  const [size, setSize] = useState('420 MB');
  const [playing, setPlaying] = useState<RecordingEntry | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const filtered = recordings.filter((r) => {
    const matchText = r.title.toLowerCase().includes(search.toLowerCase());
    const matchDate = !dateFilter || r.date.startsWith(dateFilter);
    return matchText && matchDate;
  });

  const addEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveRecording({
      id: `rec-${Date.now().toString(36)}`,
      title: title.trim(),
      date: new Date().toISOString().slice(0, 10),
      duration: duration || '00:30:00',
      status: 'ready',
      fileSize: size || '180 MB',
    });
    setTitle('');
  };

  const downloadSummary = (rec: RecordingEntry) => {
    const blob = new Blob([JSON.stringify(rec, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'تسجيلات البث والجلسات', 'Stream Recordings')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(locale, 'أرشفة وإدارة بيانات جلسات البث المسجلة.', 'Manage and archive your recorded live broadcast sessions.')}
        </p>
      </div>

      <form
        onSubmit={addEntry}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={tr(locale, 'عنوان التسجيل الجديد...', 'New recording title...')}
          className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
        />
        <input
          type="text"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          placeholder="01:15:00"
          dir="ltr"
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold px-4 py-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {tr(locale, 'إضافة تسجيل', 'Add Session')}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr(locale, 'بحث بعنوان التسجيل...', 'Search recordings...')}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] ps-9 pe-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
        />
        <input
          type="text"
          value={size}
          onChange={(e) => setSize(e.target.value)}
          placeholder="420 MB"
          dir="ltr"
          className="w-28 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs font-mono-num text-slate-700 dark:text-slate-300"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] p-12 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {tr(locale, 'لا توجد تسجيلات محفوظة بعد', 'No recordings saved yet')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {tr(locale, 'أضف أول جلسة بث أعلاه لمتابعتها وتصدير ملخصها.', 'Add your first recorded broadcast session above.')}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'العنوان', 'Title')}</th>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'التاريخ', 'Date')}</th>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'المدة', 'Duration')}</th>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'الحالة', 'Status')}</th>
                <th className="text-start py-3 px-4 font-semibold">{tr(locale, 'الحجم', 'Size')}</th>
                <th className="text-end py-3 px-4 font-semibold">{tr(locale, 'الإجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">{rec.title}</td>
                  <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-400">{rec.date}</td>
                  <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-400">{rec.duration}</td>
                  <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-medium">{rec.status}</td>
                  <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-400">{rec.fileSize}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPlaying(rec)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title={tr(locale, 'تشغيل', 'Play')}
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadSummary(rec)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title={tr(locale, 'تحميل', 'Download')}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setToDelete(rec.id)}
                        className="p-2 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title={tr(locale, 'حذف', 'Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {playing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#11131A] p-6 text-white space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">{playing.title}</h3>
              <button type="button" onClick={() => setPlaying(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              {playing.date} · {playing.duration} · {playing.fileSize}
            </p>
            <div className="rounded-xl bg-black/60 border border-slate-800 py-10 text-center text-xs text-slate-400">
              {tr(locale, 'تمت أرشفة البيانات الوصفية للتسجيل. اربط مخزن فيديو سحابي لتشغيل البث المسجل.', 'Recording metadata archived. Connect a cloud video bucket to stream playback.')}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={tr(locale, 'حذف التسجيل؟', 'Delete recording?')}
        description={tr(locale, 'سيتم إزالة سجل الجلسة نهائياً من حسابك.', 'This session entry will be permanently removed.')}
        onConfirm={() => {
          if (toDelete) deleteRecording(toDelete);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
