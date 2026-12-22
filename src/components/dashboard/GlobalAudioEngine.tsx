import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { ASSETS } from '../../data/catalog';
import { tr } from '../../i18n/translations';
import type { MusicTrack } from '../../types/tikoverlay';

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  unMute: () => void;
  setVolume: (vol: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState?: () => number;
  getIframe?: () => HTMLIFrameElement;
  destroy: () => void;
}

interface YTWindow extends Window {
  YT?: {
    Player: new (
      el: HTMLElement | string,
      opts: {
        videoId?: string;
        playerVars?: Record<string, number | string>;
        events?: {
          onReady?: () => void;
          onStateChange?: (e: { data: number }) => void;
          onError?: () => void;
        };
      }
    ) => YTPlayerInstance;
  };
  onYouTubeIframeAPIReady?: () => void;
}

/**
 * Persistent off-screen audio engine mounted inside DashboardLayout so YouTube
 * audio, local audio files, FIFO queue playback, and !تشغيل / !play chat commands
 * keep working seamlessly across all dashboard sections.
 */
export function GlobalAudioEngine() {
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
    setMusicCurrentTime,
    setMusicDuration,
    musicVolume,
    musicSeekRequest,
    registerYouTubeDirectPlay,
    ytFallbackRef,
    notify,
  } = useApp();

  const [ytApiReady, setYtApiReady] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const pendingYtVideoIdRef = useRef<string | null>(null);
  const lastLoadAtRef = useRef(0);
  const activeYtIdRef = useRef<string | null>(null);
  const playingRef = useRef(musicPlaying);
  const volumeRef = useRef(musicVolume);
  const onEndedRef = useRef<() => void>(() => {});
  const onYtErrorRef = useRef<() => void>(() => {});
  const tracksRef = useRef(musicTracks);
  const queueRef = useRef(musicQueue);
  const trackIndexRef = useRef(musicTrackIndex);
  const lastEndedAtRef = useRef(0);

  playingRef.current = musicPlaying;
  volumeRef.current = musicVolume;
  tracksRef.current = musicTracks;
  queueRef.current = musicQueue;
  trackIndexRef.current = musicTrackIndex;

  const current =
    musicTracks.length > 0 ? musicTracks[Math.min(musicTrackIndex, musicTracks.length - 1)] : null;
  const isYouTubeTrack = current?.sourceType === 'youtube' && Boolean(current.youtubeId);

  const playYouTubeVideoNow = (videoId: string) => {
    lastLoadAtRef.current = Date.now();
    activeYtIdRef.current = videoId;
    if (!ytPlayerRef.current || !ytReadyRef.current) {
      pendingYtVideoIdRef.current = videoId;
      return;
    }
    try {
      pendingYtVideoIdRef.current = null;
      ytPlayerRef.current.unMute();
      ytPlayerRef.current.setVolume(volumeRef.current);
      ytPlayerRef.current.loadVideoById(videoId);
      ytPlayerRef.current.playVideo();
    } catch {
      pendingYtVideoIdRef.current = videoId;
    }
  };

  useEffect(() => {
    registerYouTubeDirectPlay(playYouTubeVideoNow);
    return () => registerYouTubeDirectPlay(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registerYouTubeDirectPlay]);

  // Load YouTube IFrame API script once
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as YTWindow;
    if (w.YT?.Player) {
      setYtApiReady(true);
      return;
    }
    const existing = document.getElementById('yt-iframe-api-script');
    const prevCallback = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      setYtApiReady(true);
    };
    if (!existing) {
      const script = document.createElement('script');
      script.id = 'yt-iframe-api-script';
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  // Pre-warm off-screen YouTube audio player on mount
  useEffect(() => {
    const w = window as YTWindow;
    if (!ytApiReady || !w.YT?.Player || !ytContainerRef.current || ytPlayerRef.current) return;

    ytContainerRef.current.innerHTML = '';
    const mountEl = document.createElement('div');
    mountEl.style.width = '100%';
    mountEl.style.height = '100%';
    ytContainerRef.current.appendChild(mountEl);

    const player = new w.YT.Player(mountEl, {
      playerVars: {
        autoplay: 1,
        controls: 0,
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          ytReadyRef.current = true;
          try {
            const iframe = player.getIframe?.();
            if (iframe) iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
            player.unMute();
            player.setVolume(volumeRef.current);
            const waitingId = pendingYtVideoIdRef.current;
            if (waitingId) {
              pendingYtVideoIdRef.current = null;
              lastLoadAtRef.current = Date.now();
              activeYtIdRef.current = waitingId;
              player.loadVideoById(waitingId);
              if (playingRef.current) player.playVideo();
            }
          } catch {
            // ignore readiness edge case
          }
        },
        onStateChange: (e) => {
          if (e.data === 0) onEndedRef.current();
          else if (e.data === 1) setMusicPlaying(true);
          else if (e.data === 2 && Date.now() - lastLoadAtRef.current > 1500) setMusicPlaying(false);
        },
        onError: () => onYtErrorRef.current(),
      },
    });
    ytPlayerRef.current = player;
    try {
      const iframe = player.getIframe?.();
      if (iframe) iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    } catch {
      // also applied onReady
    }

    return () => {
      ytReadyRef.current = false;
      pendingYtVideoIdRef.current = null;
      activeYtIdRef.current = null;
      try {
        player.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ytApiReady]);

  const advanceAfterFinish = (bypassGuard = false) => {
    const now = Date.now();
    if (!bypassGuard && now - lastEndedAtRef.current < 800) return;
    lastEndedAtRef.current = now;
    ytFallbackRef.current = [];

    const curTracks = tracksRef.current;
    const finishedIdx =
      curTracks.length > 0 ? Math.min(trackIndexRef.current, curTracks.length - 1) : -1;
    const remainingTracks =
      finishedIdx >= 0 ? curTracks.filter((_, i) => i !== finishedIdx) : [];

    const curQueue = queueRef.current;
    if (curQueue.length > 0) {
      const [nextFromQueue, ...rest] = curQueue;
      const nextList = [...remainingTracks, nextFromQueue];
      const nextIdx = nextList.length - 1;

      queueRef.current = rest;
      tracksRef.current = nextList;
      trackIndexRef.current = nextIdx;

      setMusicQueue(rest);
      setMusicTracks(nextList);
      setMusicTrackIndex(nextIdx);
      setMusicCurrentTime(0);
      setMusicDuration(nextFromQueue.durationSec || 0);
      setMusicPlaying(true);
      if (nextFromQueue.sourceType === 'youtube' && nextFromQueue.youtubeId) {
        playYouTubeVideoNow(nextFromQueue.youtubeId);
      } else {
        activeYtIdRef.current = null;
      }
      return;
    }

    if (remainingTracks.length > 0) {
      const nextIdx = finishedIdx < remainingTracks.length ? finishedIdx : 0;
      const nextTrack = remainingTracks[nextIdx];

      tracksRef.current = remainingTracks;
      trackIndexRef.current = nextIdx;

      setMusicTracks(remainingTracks);
      setMusicTrackIndex(nextIdx);
      setMusicCurrentTime(0);
      setMusicDuration(nextTrack?.durationSec || 0);
      setMusicPlaying(true);
      if (nextTrack?.sourceType === 'youtube' && nextTrack.youtubeId) {
        playYouTubeVideoNow(nextTrack.youtubeId);
      } else {
        activeYtIdRef.current = null;
      }
      return;
    }

    // Both playlist and waiting queue are now empty
    tracksRef.current = [];
    trackIndexRef.current = 0;
    activeYtIdRef.current = null;

    setMusicTracks([]);
    setMusicTrackIndex(0);
    setMusicPlaying(false);
    setMusicCurrentTime(0);
    setMusicDuration(0);
  };

  onEndedRef.current = () => advanceAfterFinish(false);

  onYtErrorRef.current = () => {
    const nextCandidate = ytFallbackRef.current.shift();
    if (nextCandidate) {
      const updatedTrack: MusicTrack = {
        id: `yt-${nextCandidate.videoId}-${Date.now().toString(36)}`,
        title: nextCandidate.title,
        artist: nextCandidate.channelTitle,
        durationSec: nextCandidate.durationSec,
        bpm: 0,
        coverUrl: nextCandidate.thumbnail || ASSETS.musicCover,
        keyFreq: 0,
        sourceType: 'youtube',
        youtubeId: nextCandidate.videoId,
        publishedText: nextCandidate.publishedText,
      };
      const curList = tracksRef.current;
      const idx = Math.min(trackIndexRef.current, Math.max(0, curList.length - 1));
      setMusicTracks(curList.map((t, i) => (i === idx ? updatedTrack : t)));
      setMusicCurrentTime(0);
      setMusicDuration(nextCandidate.durationSec || 0);
      setMusicPlaying(true);
      playYouTubeVideoNow(nextCandidate.videoId);
      return;
    }
    notify(
      'error',
      tr(
        locale,
        'هذا المقطع لا يسمح بالتشغيل المضمن. تم تخطيه وتشغيل التالي.',
        'This YouTube track disables embedded playback. Skipping to next track.'
      )
    );
    advanceAfterFinish(true);
  };

  // Sync HTML audio element (for local files / direct URLs)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!current || isYouTubeTrack || !current.audioUrl) {
      audio.pause();
      delete audio.dataset.trackId;
      if (audio.getAttribute('src')) {
        audio.removeAttribute('src');
        audio.load();
      }
      return;
    }

    if (audio.dataset.trackId !== current.id) {
      audio.src = current.audioUrl;
      audio.dataset.trackId = current.id;
      audio.load();
      setMusicCurrentTime(0);
      setMusicDuration(current.durationSec || 0);
    }

    audio.volume = musicVolume / 100;
    if (musicPlaying) {
      audio.play().catch(() => {
        setMusicPlaying(false);
        notify(
          'error',
          tr(
            locale,
            'تعذر تشغيل ملف الصوت. تأكد من الرابط أو ارفع ملفاً صوتياً من جهازك.',
            'Could not play this audio source. Verify the URL or upload a local file.'
          )
        );
      });
    } else {
      audio.pause();
    }
  }, [current, isYouTubeTrack, musicPlaying, musicVolume, locale, notify, setMusicCurrentTime, setMusicDuration, setMusicPlaying]);

  // Sync YouTube volume independently so slider drags never restart playback
  useEffect(() => {
    const p = ytPlayerRef.current;
    if (!p || !ytReadyRef.current) return;
    try {
      p.unMute();
      p.setVolume(musicVolume);
    } catch {
      // ignore
    }
  }, [musicVolume]);

  // Sync YouTube player track & play/pause state
  useEffect(() => {
    const p = ytPlayerRef.current;
    if (!p || !ytReadyRef.current) {
      if (isYouTubeTrack && current?.youtubeId) {
        pendingYtVideoIdRef.current = current.youtubeId;
      }
      return;
    }

    if (!current || !isYouTubeTrack || !current.youtubeId) {
      try {
        p.stopVideo();
      } catch {
        // ignore
      }
      activeYtIdRef.current = null;
      return;
    }

    try {
      if (activeYtIdRef.current !== current.youtubeId) {
        setMusicCurrentTime(0);
        setMusicDuration(current.durationSec || 0);
        if (musicPlaying) {
          playYouTubeVideoNow(current.youtubeId);
        } else {
          activeYtIdRef.current = current.youtubeId;
          p.loadVideoById(current.youtubeId);
          p.pauseVideo();
        }
      } else if (Date.now() - lastLoadAtRef.current > 1500) {
        if (musicPlaying) p.playVideo();
        else p.pauseVideo();
      }
    } catch {
      // ignore during transitions
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, isYouTubeTrack, musicPlaying]);

  // Apply seek requests from MusicPlayerSection
  useEffect(() => {
    if (!musicSeekRequest) return;
    if (isYouTubeTrack) {
      try {
        ytPlayerRef.current?.seekTo(musicSeekRequest.seconds, true);
      } catch {
        // ignore
      }
    } else if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
      audioRef.current.currentTime = musicSeekRequest.seconds;
    }
  }, [musicSeekRequest, isYouTubeTrack]);

  // Poll YouTube progress while playing & catch ENDED state even if iframe misses event
  useEffect(() => {
    if (!isYouTubeTrack || !musicPlaying) return;
    const t = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p) return;
      try {
        const state = p.getPlayerState?.();
        if (state === 0 && Date.now() - lastLoadAtRef.current > 2000) {
          onEndedRef.current();
          return;
        }
        const ct = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(ct)) setMusicCurrentTime(ct);
        if (Number.isFinite(dur) && dur > 0) setMusicDuration(dur);
        if (
          Date.now() - lastLoadAtRef.current > 3000 &&
          Number.isFinite(dur) &&
          dur > 5 &&
          Number.isFinite(ct) &&
          ct >= dur - 0.5
        ) {
          onEndedRef.current();
        }
      } catch {
        // ignore
      }
    }, 500);
    return () => window.clearInterval(t);
  }, [isYouTubeTrack, musicPlaying, setMusicCurrentTime, setMusicDuration]);

  return (
    <>
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setMusicCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setMusicDuration(d);
            if (current && current.durationSec === 0) {
              setMusicTracks(
                musicTracks.map((t) => (t.id === current.id ? { ...t, durationSec: Math.round(d) } : t))
              );
            }
          }
        }}
        onEnded={() => onEndedRef.current()}
        className="hidden"
      />
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] bottom-0 w-px h-px overflow-hidden opacity-0 pointer-events-none"
      >
        <div ref={ytContainerRef} className="w-full h-full" />
      </div>
    </>
  );
}
