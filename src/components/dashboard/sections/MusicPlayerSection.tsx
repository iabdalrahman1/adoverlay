import { useEffect, useRef, useState } from 'react';
import {
  ListPlus,
  Loader2,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  Youtube,
} from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { ASSETS } from '../../../data/catalog';
import { tr } from '../../../i18n/translations';
import type { MusicTrack } from '../../../types/tikoverlay';

function isSafeAudioUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function MusicPlayerSection() {
  const {
    locale,
    musicTracks,
    setMusicTracks,
    musicQueue,
    setMusicQueue,
    musicTrackIndex,
    setMusicTrackIndex,
    musicPlaying,
    setMusicPlaying,
    musicCurrentTime,
    musicDuration,
    musicVolume,
    setMusicVolume,
    seekMusic,
    playYouTubeVideoDirect,
    requestSongFromYouTube,
    addMusicTrack,
    removeMusicTrack,
    playQueuedTrackNow,
    notify,
  } = useApp();

  const [sourceTab, setSourceTab] = useState<'youtube' | 'local'>('youtube');
  const [ytQuery, setYtQuery] = useState('');
  const [ytLoading, setYtLoading] = useState(false);

  // Local / URL inputs
  const [titleInput, setTitleInput] = useState('');
  const [artistInput, setArtistInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Song request settings
  const [allowRequests, setAllowRequests] = useState(true);
  const [requestCmd, setRequestCmd] = useState('!تشغيل');
  const [requestPerm, setRequestPerm] = useState('everyone');
  const [maxRequests, setMaxRequests] = useState(3);
  const [allowedList, setAllowedList] = useState('');
  const [blockedList, setBlockedList] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      // Keep object URLs alive only while inside the music player if desired;
      // local files stay playable until removed or page reloads.
      objectUrlsRef.current = [];
    };
  }, []);

  const current =
    musicTracks.length > 0 ? musicTracks[Math.min(musicTrackIndex, musicTracks.length - 1)] : null;
  const hasActivePlayback = Boolean(current && musicPlaying);

  const fmt = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleYouTubeSearch = async (action: 'auto' | 'play-now' | 'queue') => {
    setYtLoading(true);
    try {
      const ok = await requestSongFromYouTube(ytQuery, action);
      if (ok) setYtQuery('');
    } finally {
      setYtLoading(false);
    }
  };

  const resetLocalForm = () => {
    setTitleInput('');
    setArtistInput('');
    setUrlInput('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddLocal = (mode: 'auto' | 'play-now' | 'queue') => {
    let track: MusicTrack | null = null;
    if (selectedFile) {
      const objectUrl = URL.createObjectURL(selectedFile);
      objectUrlsRef.current.push(objectUrl);
      const cleanName = selectedFile.name.replace(/\.[^.]+$/, '');
      track = {
        id: `trk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title: titleInput.trim() || cleanName,
        artist: artistInput.trim() || tr(locale, 'ملف محلي', 'Local File'),
        durationSec: 0,
        bpm: 0,
        coverUrl: ASSETS.musicCover,
        keyFreq: 0,
        audioUrl: objectUrl,
        sourceType: 'file',
      };
    } else {
      const trimmedUrl = urlInput.trim();
      if (!trimmedUrl) {
        notify('error', tr(locale, 'اختر ملفاً صوتياً أو أدخل رابطاً مباشراً.', 'Select an audio file or enter a direct URL.'));
        return;
      }
      if (!isSafeAudioUrl(trimmedUrl)) {
        notify('error', tr(locale, 'الرابط يجب أن يبدأ بـ http:// أو https://.', 'URL must start with http:// or https://.'));
        return;
      }
      track = {
        id: `trk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title: titleInput.trim() || tr(locale, 'أغنية مضافة', 'Added Track'),
        artist: artistInput.trim() || tr(locale, 'رابط مباشر', 'Direct URL'),
        durationSec: 0,
        bpm: 0,
        coverUrl: ASSETS.musicCover,
        keyFreq: 0,
        audioUrl: trimmedUrl,
        sourceType: 'url',
      };
    }
    addMusicTrack(track, mode);
    resetLocalForm();
  };

  const handleNext = () => {
    if (musicQueue.length > 0) {
      playQueuedTrackNow(musicQueue[0].id, true);
      return;
    }
    if (musicTracks.length === 0) return;
    const remaining = musicTracks.filter((_, i) => i !== musicTrackIndex);
    if (remaining.length === 0) {
      setMusicTracks([]);
      setMusicTrackIndex(0);
      setMusicPlaying(false);
      return;
    }
    const nextIdx = musicTrackIndex < remaining.length ? musicTrackIndex : 0;
    const nextTrack = remaining[nextIdx];
    setMusicTracks(remaining);
    setMusicTrackIndex(nextIdx);
    setMusicPlaying(true);
    if (nextTrack?.sourceType === 'youtube' && nextTrack.youtubeId) {
      playYouTubeVideoDirect(nextTrack.youtubeId);
    }
  };

  const handlePrev = () => {
    if (musicTracks.length === 0) return;
    const prevIdx = (musicTrackIndex - 1 + musicTracks.length) % musicTracks.length;
    const prevTrack = musicTracks[prevIdx];
    setMusicTrackIndex(prevIdx);
    setMusicPlaying(true);
    if (prevTrack?.sourceType === 'youtube' && prevTrack.youtubeId) {
      playYouTubeVideoDirect(prevTrack.youtubeId);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {tr(locale, 'مشغل الموسيقى الصوتي', 'Audio Music Player')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {tr(
            locale,
            'تبدأ القائمة فارغة تماماً. اكتب اسم الأغنية أو اسم الفنان لتشغيل الصوت مباشرة من YouTube، أو اطلبها من شات البث باستخدام !تشغيل اسم الأغنية.',
            'Your playlist starts empty. Search by song or artist to play audio from YouTube, or request tracks in live chat using !تشغيل or !play.'
          )}
        </p>
      </div>

      {/* Add Song Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0D0F16]">
            <button
              type="button"
              onClick={() => setSourceTab('youtube')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                sourceTab === 'youtube'
                  ? 'bg-white dark:bg-[#1A1E2B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Youtube className="w-3.5 h-3.5 text-rose-500" />
              YouTube
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('local')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                sourceTab === 'local'
                  ? 'bg-white dark:bg-[#1A1E2B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              {tr(locale, 'ملف محلي / رابط', 'Local File / URL')}
            </button>
          </div>
          {sourceTab === 'youtube' && (
            <span className="text-[11px] text-slate-500">
              {tr(
                locale,
                'أمر البث المباشر: !تشغيل اسم الأغنية أو اسم الفنان',
                'Live chat command: !تشغيل <song> or !play <song>'
              )}
            </span>
          )}
        </div>

        {sourceTab === 'youtube' ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {tr(locale, 'اسم الأغنية أو اسم الفنان', 'Song or Artist Name')}
              </label>
              <input
                type="text"
                value={ytQuery}
                onChange={(e) => setYtQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleYouTubeSearch('auto');
                }}
                placeholder={tr(
                  locale,
                  'مثال: عمرو دياب، تملي معاك، عبدالمجيد عبدالله، The Weeknd...',
                  'e.g. Blinding Lights, The Weeknd, Amr Diab...'
                )}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={ytLoading}
                onClick={() => handleYouTubeSearch('auto')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-xs sm:text-sm font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {ytLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : hasActivePlayback ? (
                  <ListPlus className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {hasActivePlayback
                  ? tr(locale, 'إضافة لقائمة الانتظار', 'Add to Queue')
                  : tr(locale, 'بحث وتشغيل مباشرة', 'Search & Play Now')}
              </button>
              {hasActivePlayback ? (
                <button
                  type="button"
                  disabled={ytLoading}
                  onClick={() => handleYouTubeSearch('play-now')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {tr(locale, 'تشغيل الآن', 'Play Now')}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={ytLoading}
                  onClick={() => handleYouTubeSearch('queue')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  <ListPlus className="w-4 h-4" />
                  {tr(locale, 'إضافة لقائمة الانتظار', 'Add to Queue')}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={tr(locale, 'اسم الأغنية', 'Song title')}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={artistInput}
                onChange={(e) => setArtistInput(e.target.value)}
                placeholder={tr(locale, 'اسم الفنان', 'Artist name')}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="url"
                value={urlInput}
                disabled={Boolean(selectedFile)}
                onChange={(e) => setUrlInput(e.target.value)}
                dir="ltr"
                placeholder={tr(locale, 'رابط صوت مباشر (MP3 / WAV)', 'Direct audio URL')}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white disabled:opacity-50"
              />
              <label className="inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-violet-500/60 bg-violet-500/5 hover:bg-violet-500/10 px-3.5 py-2.5 text-xs font-semibold text-violet-700 dark:text-violet-300 cursor-pointer">
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {selectedFile ? selectedFile.name : tr(locale, 'رفع ملف صوتي', 'Upload Audio')}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setSelectedFile(file);
                    if (file && !titleInput.trim()) setTitleInput(file.name.replace(/\.[^.]+$/, ''));
                  }}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleAddLocal('auto')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {hasActivePlayback ? <ListPlus className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {hasActivePlayback
                  ? tr(locale, 'إضافة لقائمة الانتظار', 'Add to Queue')
                  : tr(locale, 'تشغيل وإضافة لقائمة التشغيل', 'Play & Add to Playlist')}
              </button>
              {hasActivePlayback ? (
                <button
                  type="button"
                  onClick={() => handleAddLocal('play-now')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {tr(locale, 'تشغيل الآن', 'Play Now')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleAddLocal('queue')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <ListPlus className="w-4 h-4" />
                  {tr(locale, 'إضافة لقائمة الانتظار', 'Add to Queue')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Active Audio Player + Playlist */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-6">
          {current ? (
            <>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative shrink-0">
                  <img
                    src={current.coverUrl}
                    alt={current.title}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-md"
                  />
                  {musicPlaying && (
                    <div
                      aria-hidden="true"
                      className="absolute bottom-2 inset-x-0 flex items-end justify-center gap-1 h-5"
                    >
                      <span className="w-1 h-3 rounded-full bg-white shadow animate-pulse" />
                      <span className="w-1 h-5 rounded-full bg-violet-400 shadow animate-bounce" />
                      <span className="w-1 h-2.5 rounded-full bg-white shadow animate-pulse" />
                      <span className="w-1 h-4 rounded-full bg-cyan-300 shadow animate-bounce" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 text-center sm:text-start">
                  <div className="text-xs text-violet-600 dark:text-violet-400 font-semibold">
                    {musicPlaying ? tr(locale, 'يعمل الآن (صوت)', 'Now Playing (Audio)') : tr(locale, 'متوقف مؤقتاً', 'Paused')}
                    {current.sourceType === 'youtube' ? ' · YouTube' : ''}
                  </div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                    {current.title}
                  </h2>
                  <p className="text-xs text-slate-500 truncate">
                    {current.artist}
                    {current.publishedText ? ` · ${current.publishedText}` : ''}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <input
                  type="range"
                  min={0}
                  max={musicDuration || 100}
                  step={0.5}
                  value={musicCurrentTime}
                  onChange={(e) => seekMusic(Number(e.target.value))}
                  className="w-full accent-violet-600"
                />
                <div className="flex justify-between font-mono-num text-xs text-slate-500">
                  <span>{fmt(musicCurrentTime)}</span>
                  <span>{fmt(musicDuration)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={musicTracks.length === 0}
                    onClick={handlePrev}
                    className="w-10 h-10 rounded-xl border border-slate-300 dark:border-slate-700 flex items-center justify-center cursor-pointer disabled:opacity-40"
                    aria-label="Previous"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicPlaying((v) => !v)}
                    className="w-12 h-12 rounded-xl bg-brand-gradient text-white flex items-center justify-center cursor-pointer"
                    aria-label={musicPlaying ? 'Pause' : 'Play'}
                  >
                    {musicPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </button>
                  <button
                    type="button"
                    disabled={musicTracks.length === 0}
                    onClick={handleNext}
                    className="w-10 h-10 rounded-xl border border-slate-300 dark:border-slate-700 flex items-center justify-center cursor-pointer disabled:opacity-40"
                    aria-label="Next"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 w-40">
                  <Volume2 className="w-4 h-4 text-slate-500 shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={musicVolume}
                    onChange={(e) => setMusicVolume(Number(e.target.value))}
                    className="w-full accent-violet-600"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-14 px-4 text-center space-y-2">
              <Music2 className="w-9 h-9 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {tr(locale, 'لا توجد أغنية قيد التشغيل حالياً', 'No track currently playing')}
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {tr(
                  locale,
                  'اكتب اسم أغنية أو اسم فنان بالأعلى أو اكتب !تشغيل اسم الأغنية في شات البث لتشغيلها تلقائياً.',
                  'Type a song or artist name above or send !تشغيل <song> in live chat to auto-play.'
                )}
              </p>
            </div>
          )}

          {/* Playlist */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="text-xs font-bold text-slate-500">
              {tr(locale, 'قائمة التشغيل', 'Playlist')} ({musicTracks.length})
            </h3>
            {musicTracks.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                {tr(locale, 'قائمة التشغيل فارغة.', 'Your playlist is empty.')}
              </p>
            ) : (
              <div className="space-y-1.5">
                {musicTracks.map((t, idx) => (
                  <div
                    key={t.id}
                    className={`px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-sm transition-colors ${
                      idx === musicTrackIndex
                        ? 'bg-violet-600/10 text-violet-700 dark:text-violet-300 font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMusicTrackIndex(idx);
                        setMusicPlaying(true);
                        if (t.sourceType === 'youtube' && t.youtubeId) {
                          playYouTubeVideoDirect(t.youtubeId);
                        }
                      }}
                      className="flex-1 min-w-0 text-start cursor-pointer"
                    >
                      <div className="truncate">{t.title}</div>
                      <div className="text-[11px] font-normal text-slate-500 truncate">
                        {t.artist}
                        {t.sourceType === 'youtube' ? ' · YouTube' : ''}
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-xs text-slate-500">
                        {t.durationSec > 0 ? fmt(t.durationSec) : '--:--'}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMusicTrack(t.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                        aria-label="Remove track"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Queue + Request Settings */}
        <div className="xl:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(locale, 'قائمة الانتظار', 'Up Next Queue')} ({musicQueue.length})
            </h2>
            {musicQueue.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                {tr(locale, 'لا توجد أغاني في الانتظار حالياً.', 'No songs waiting in the queue.')}
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {musicQueue.map((q, i) => (
                  <li
                    key={q.id}
                    className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {i + 1}. {q.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{q.artist}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => playQueuedTrackNow(q.id)}
                        className="text-violet-600 dark:text-violet-400 font-semibold cursor-pointer"
                      >
                        {tr(locale, 'تشغيل', 'Play')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMusicQueue((prev) => prev.filter((item) => item.id !== q.id));
                          setMusicTracks([...musicTracks, q]);
                        }}
                        className="text-slate-600 dark:text-slate-300 font-medium cursor-pointer"
                      >
                        {tr(locale, 'للقائمة', 'Playlist')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMusicQueue((prev) => prev.filter((item) => item.id !== q.id))}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                        aria-label="Remove from queue"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(locale, 'إعدادات طلب الأغاني', 'Song Request Settings')}
            </h2>
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span>{tr(locale, 'تفعيل طلب الأغاني', 'Enable song requests')}</span>
              <input type="checkbox" checked={allowRequests} onChange={(e) => setAllowRequests(e.target.checked)} className="accent-violet-600" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={requestCmd}
                onChange={(e) => setRequestCmd(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
              <select
                value={requestPerm}
                onChange={(e) => setRequestPerm(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers</option>
                <option value="subscribers">Subscribers</option>
              </select>
            </div>
            <input
              type="number"
              min={1}
              max={20}
              value={maxRequests}
              onChange={(e) => setMaxRequests(Number(e.target.value))}
              placeholder={tr(locale, 'الحد الأقصى للطلبات', 'Max requests')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={allowedList}
              onChange={(e) => setAllowedList(e.target.value)}
              placeholder={tr(locale, 'الأغاني المسموحة', 'Allowed tracks')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={blockedList}
              onChange={(e) => setBlockedList(e.target.value)}
              placeholder={tr(locale, 'الأغاني المحظورة', 'Blocked tracks')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
