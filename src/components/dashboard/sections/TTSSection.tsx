import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { tr } from '../../../i18n/translations';
import { speakTextTTS } from '../../../utils/sound';

export function TTSSection() {
  const { locale, ttsQueue, setTtsQueue, notify } = useApp();
  const [lang, setLang] = useState(locale === 'ar' ? 'ar-SA' : 'en-US');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState('');
  const [persona, setPersona] = useState('natural');
  const [text, setText] = useState(
    locale === 'ar' ? 'أهلاً وسهلاً بكم في بث TikOverlay المباشر!' : 'Welcome to the TikOverlay live stream!'
  );
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(0.9);
  const [pitch, setPitch] = useState(1);
  const [maxWords, setMaxWords] = useState(25);
  const [bannedWords, setBannedWords] = useState('');
  const [allowUsers, setAllowUsers] = useState('');
  const [blockUsers, setBlockUsers] = useState('');
  const [filterEnabled, setFilterEnabled] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const handleTest = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const words = trimmed.split(/\s+/);
    if (words.length > maxWords) {
      notify('error', tr(locale, `النص يتجاوز الحد الأقصى (${maxWords} كلمة).`, `Text exceeds max limit (${maxWords} words).`));
      return;
    }
    if (filterEnabled && bannedWords.trim()) {
      const banned = bannedWords
        .split(',')
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean);
      if (banned.some((b) => trimmed.toLowerCase().includes(b))) {
        notify('error', tr(locale, 'تم حظر الرسالة لاحتوائها على كلمة ممنوعة.', 'Message blocked by banned words filter.'));
        return;
      }
    }

    const id = `tts-${Date.now().toString(36)}`;
    setTtsQueue((prev) => [
      { id, username: 'Preview', text: trimmed, language: lang, timestamp: new Date().toISOString(), status: 'speaking' },
      ...prev.slice(0, 29),
    ]);

    const ok = speakTextTTS(trimmed, { lang, rate, pitch, volume, voiceURI: voiceURI || undefined }, () => {
      setTtsQueue((prev) => prev.map((item) => (item.id === id ? { ...item, status: 'done' } : item)));
    });
    if (!ok) {
      notify('error', tr(locale, 'المتصفح الحالي لا يدعم تحويل النص إلى صوت.', 'Speech synthesis is not supported in this browser.'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'تحويل النص إلى صوت TTS', 'Text-to-Speech (TTS)')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(locale, 'محرك قراءة صوتية مباشر عبر المتصفح مع فلترة الكلمات وقائمة الانتظار.', 'Real browser Speech Synthesis engine with banned-word filtering and live queue.')}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'اللغة', 'Language')}
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="ar-SA">العربية (ar-SA)</option>
                <option value="en-US">English (en-US)</option>
                <option value="en-GB">English (en-GB)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'الصوت', 'Voice')}
              </label>
              <select
                value={voiceURI}
                onChange={(e) => setVoiceURI(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="">{tr(locale, 'الافتراضي للنظام', 'System default')}</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'الشخصية', 'Persona')}
              </label>
              <select
                value={persona}
                onChange={(e) => {
                  const p = e.target.value;
                  setPersona(p);
                  if (p === 'deep') setPitch(0.75);
                  else if (p === 'bright') setPitch(1.25);
                  else setPitch(1);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="natural">Natural</option>
                <option value="deep">Deep Host</option>
                <option value="bright">Bright</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {tr(locale, 'النص المراد تحويله', 'Text to Speak')}
            </label>
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'السرعة', 'Rate')} ({rate.toFixed(1)}x)</label>
              <input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-violet-600" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'مستوى الصوت', 'Volume')} ({Math.round(volume * 100)}%)</label>
              <input type="range" min={0.1} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-violet-600" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{tr(locale, 'درجة الصوت', 'Pitch')} ({pitch.toFixed(2)})</label>
              <input type="range" min={0.5} max={1.8} step={0.05} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full accent-violet-600" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={bannedWords}
              onChange={(e) => setBannedWords(e.target.value)}
              placeholder={tr(locale, 'كلمات محظورة (مفصولة بفاصلة)', 'Banned words (comma separated)')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="number"
              min={5}
              max={100}
              value={maxWords}
              onChange={(e) => setMaxWords(Number(e.target.value))}
              placeholder={tr(locale, 'الحد الأقصى للكلمات', 'Max words')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={allowUsers}
              onChange={(e) => setAllowUsers(e.target.value)}
              placeholder={tr(locale, 'السماح للمستخدمين', 'Allowed users')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={blockUsers}
              onChange={(e) => setBlockUsers(e.target.value)}
              placeholder={tr(locale, 'منع المستخدمين', 'Blocked users')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={filterEnabled} onChange={(e) => setFilterEnabled(e.target.checked)} className="accent-violet-600" />
              {tr(locale, 'تفعيل فلترة الرسائل', 'Enable message filtering')}
            </label>
            <button
              type="button"
              onClick={handleTest}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              {tr(locale, 'تجربة الصوت الآن', 'Speak Preview')}
            </button>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
            {tr(locale, 'قائمة الانتظار وسجل الرسائل الصوتية', 'TTS Queue & History')}
          </h2>
          {ttsQueue.length === 0 ? (
            <p className="text-xs text-slate-500">{tr(locale, 'لم يتم تشغيل أي رسالة صوتية بعد.', 'No voice messages queued yet.')}</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {ttsQueue.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{item.username}</span>
                    <span>{item.status} · {item.language}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{item.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
