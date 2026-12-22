import { useEffect, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Bot, Gift, Heart, LogIn, MessageSquare, Share2, Sparkles, UserPlus } from 'lucide-react';
import { db } from '../../firebase';
import type { SceneWidget, StreamEvent, StreamEventType } from '../../types/tikoverlay';

const TYPE_STYLE: Partial<Record<StreamEventType, { label: string; icon: typeof MessageSquare; accent: string }>> = {
  comment: { label: 'تعليق', icon: MessageSquare, accent: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  like: { label: 'تكبيس', icon: Heart, accent: 'bg-rose-500/20 text-rose-200 border-rose-400/40' },
  join: { label: 'دخول', icon: LogIn, accent: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  follow: { label: 'فولو', icon: UserPlus, accent: 'bg-violet-500/20 text-violet-200 border-violet-400/40' },
  share: { label: 'شير', icon: Share2, accent: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
  gift: { label: 'جيفت', icon: Gift, accent: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  special: { label: 'خاص', icon: Sparkles, accent: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40' },
  bot: { label: 'بوت', icon: Bot, accent: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
};

export function ObsOverlayView() {
  const parts = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean) : [];
  const overlayKind = parts[1] || 'scene';
  const token = parts[2] || 'default';

  const [config, setConfig] = useState<Record<string, unknown> | null>(null);
  const [liveEvents, setLiveEvents] = useState<StreamEvent[]>([]);
  const [totalLikes, setTotalLikes] = useState(0);
  const [totalShares, setTotalShares] = useState(0);
  const [liveAlert, setLiveAlert] = useState<StreamEvent | null>(null);
  const alertTimerRef = useRef<number | null>(null);

  useEffect(() => {
    fetch(`/api/scene/${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.config) setConfig(data.config as Record<string, unknown>);
      })
      .catch(() => {});

    getDoc(doc(db, 'publicOverlays', token))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as { config?: Record<string, unknown> };
          if (data.config) setConfig(data.config);
        }
      })
      .catch(() => {});

    const roomId = token.split('-')[0] || token;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'join', roomId }));
    };
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
        if (msg.type === 'init') {
          if (Array.isArray(msg.recentEvents)) {
            setLiveEvents((msg.recentEvents as StreamEvent[]).slice(0, 10));
          }
          if (typeof msg.totalLikes === 'number') setTotalLikes(msg.totalLikes);
          if (typeof msg.totalShares === 'number') setTotalShares(msg.totalShares);
        } else if (msg.type === 'stream:stats') {
          if (typeof msg.totalLikes === 'number') setTotalLikes(msg.totalLikes);
          if (typeof msg.totalShares === 'number') setTotalShares(msg.totalShares);
        } else if (msg.type === 'overlay:config' && msg.config) {
          setConfig(msg.config as Record<string, unknown>);
        } else if (msg.type === 'chat:clear') {
          setLiveEvents([]);
          setLiveAlert(null);
          setTotalLikes(0);
          setTotalShares(0);
        } else if (msg.type === 'stream:event' && msg.event) {
          const incoming = msg.event as StreamEvent;
          setLiveEvents((prev) => {
            if (prev.some((e) => e.id === incoming.id)) return prev;
            return [incoming, ...prev].slice(0, 10);
          });
          if (
            incoming.type === 'gift' ||
            incoming.type === 'follow' ||
            incoming.type === 'share' ||
            incoming.type === 'special'
          ) {
            setLiveAlert(incoming);
            if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
            alertTimerRef.current = window.setTimeout(() => setLiveAlert(null), 5000);
          }
        }
      } catch {
        // ignore malformed frame
      }
    };
    return () => {
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      ws.close();
    };
  }, [token]);

  const widgets = Array.isArray(config?.widgets) ? (config.widgets as SceneWidget[]) : [];
  const showEventFeed =
    overlayKind === 'events' ||
    overlayKind === 'chat' ||
    overlayKind === 'activity' ||
    overlayKind === 'overlay' ||
    overlayKind === 'scene';

  return (
    <div className="fixed inset-0 overflow-hidden bg-transparent text-white p-4">
      {overlayKind === 'scene' && widgets.length > 0 && (
        <div className="relative w-full h-full">
          {widgets
            .filter((w) => w.visible)
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((w) => (
              <div
                key={w.id}
                className="absolute rounded-xl p-3 shadow-2xl border border-white/20 flex flex-col justify-between"
                style={{
                  left: w.x,
                  top: w.y,
                  width: w.width,
                  height: w.height,
                  opacity: w.opacity / 100,
                  zIndex: w.zIndex,
                  background: `linear-gradient(135deg, ${w.accentColor}DD, rgba(15,23,42,0.88))`,
                }}
              >
                <span className="text-[11px] opacity-80">{w.label}</span>
                <span className="text-sm font-bold">{w.title}</span>
              </div>
            ))}
        </div>
      )}

      {overlayKind === 'goal' && config && (
        <div className="max-w-md rounded-2xl p-4 shadow-2xl" style={{ backgroundColor: String(config.bgColor || '#1e2230') }}>
          <div className="flex justify-between text-sm font-bold mb-2">
            <span>{String(config.mainText || config.name || 'Stream Goal')}</span>
            <span className="font-mono-num">
              {Number(config.current || 0).toLocaleString()} / {Number(config.target || 1000).toLocaleString()}
            </span>
          </div>
          <div className="h-3 rounded-full bg-black/40 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, Math.round((Number(config.current || 0) / Math.max(1, Number(config.target || 1))) * 100))}%`,
                backgroundColor: String(config.barColor || '#7c3aed'),
              }}
            />
          </div>
        </div>
      )}

      {/* Stacked Live Events Feed (Comments, Likes, Joins, Follows, Shares, Gifts) */}
      {showEventFeed && (liveEvents.length > 0 || totalLikes > 0 || totalShares > 0) && (
        <div
          dir="rtl"
          className="fixed bottom-4 start-4 w-full max-w-sm flex flex-col gap-2 pointer-events-none z-20"
        >
          {(totalLikes > 0 || totalShares > 0) && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/85 backdrop-blur-md border border-white/15 px-3.5 py-2 text-xs font-mono-num shadow-xl">
              <span className="inline-flex items-center gap-1.5 text-rose-300 font-bold">
                <Heart className="w-3.5 h-3.5" />
                تكبيس: {totalLikes.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1.5 text-cyan-300 font-bold">
                <Share2 className="w-3.5 h-3.5" />
                شير: {totalShares.toLocaleString()}
              </span>
            </div>
          )}
          <div className="flex flex-col-reverse gap-2">
          {liveEvents.slice(0, 8).map((ev) => {
            const st = TYPE_STYLE[ev.type] || TYPE_STYLE.special!;
            const Icon = st.icon;
            return (
              <div
                key={ev.id}
                className="animate-alert-pop flex items-center gap-2.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15 px-3 py-2 shadow-xl"
              >
                {ev.avatar ? (
                  <img
                    src={ev.avatar}
                    alt={ev.username}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0"
                  />
                ) : (
                  <span className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${st.accent}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-white truncate">{ev.username}</span>
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold shrink-0 ${st.accent}`}>
                      {st.label}
                    </span>
                  </div>
                  {ev.message && (
                    <div className="text-xs text-slate-200 truncate mt-0.5">{ev.message}</div>
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {liveAlert && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 animate-alert-pop rounded-2xl px-6 py-4 bg-brand-gradient shadow-2xl border border-white/20 text-center min-w-[280px] z-30">
          <div className="text-xs opacity-85 uppercase">
            {(TYPE_STYLE[liveAlert.type]?.label) || liveAlert.type}
          </div>
          <div className="text-lg font-extrabold mt-0.5">{liveAlert.username}</div>
          {liveAlert.message && <div className="text-sm mt-0.5">{liveAlert.message}</div>}
        </div>
      )}
    </div>
  );
}
