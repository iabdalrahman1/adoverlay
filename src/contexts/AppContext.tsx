import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testFirestoreConnection } from '../firebase';
import {
  ASSETS,
  DEFAULT_ACTIONS,
  DEFAULT_BOT_COMMANDS,
  DEFAULT_CHALLENGES,
  DEFAULT_GOALS,
  DEFAULT_MUSIC_TRACKS,
  DEFAULT_NEW_YEAR_CONFIG,
  DEFAULT_OVERLAYS,
  DEFAULT_PLANS,
  DEFAULT_RECORDINGS,
  DEFAULT_SCENE_WIDGETS,
  DEFAULT_SOCIALS,
  DEFAULT_STORE_ALERTS,
} from '../data/catalog';
import {
  parsePlayChatCommand,
  pickClosestYouTubeMatch,
  type YouTubeSearchItem,
} from '../utils/youtubeMatch';
import type {
  AlertStoreItem,
  BotCommand,
  ConnectionMode,
  DashboardSection,
  Locale,
  MusicTrack,
  NewYearConfig,
  OverlayConfig,
  PaymentRecord,
  PlanId,
  PublicRoute,
  RecordingEntry,
  SceneWidget,
  SocialLinkItem,
  StreamActionRule,
  StreamChallenge,
  StreamEvent,
  StreamGoal,
  StreamLiveStatus,
  StreamPlatform,
  SubscriptionPlan,
  ThemeMode,
  ToastItem,
  TTSQueueItem,
  UserProfile,
} from '../types/tikoverlay';

interface AppContextValue {
  // Navigation & Theme
  route: PublicRoute;
  setRoute: (r: PublicRoute) => void;
  section: DashboardSection;
  setSection: (s: DashboardSection) => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  toggleLocale: () => void;

  // Auth
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  completeOtpSession: (email: string, displayName?: string) => Promise<void>;
  logoutUser: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;

  // Real-time stream connection & WebSocket
  streamConnected: boolean;
  streamUsername: string;
  setStreamUsername: (v: string) => void;
  streamPlatform: StreamPlatform;
  setStreamPlatform: (p: StreamPlatform) => void;
  streamStatus: StreamLiveStatus;
  connectionMode: ConnectionMode;
  setConnectionMode: (m: ConnectionMode) => void;
  wsConnected: boolean;
  wsRoomId: string;
  wsPeerCount: number;
  streamTotalLikes: number;
  streamTotalShares: number;
  selectedViewerUsername: string | null;
  openViewerEvents: (username: string) => void;
  closeViewerEvents: () => void;
  connectStream: (overrideOpts?: { username?: string; platform?: StreamPlatform; silent?: boolean }) => Promise<void>;
  disconnectStream: () => void;
  dispatchStreamEvent: (evt: Omit<StreamEvent, 'id' | 'timestamp'>) => Promise<void>;
  publishObsSnapshot: (token: string, overlayType: string, config: Record<string, unknown>) => Promise<string>;
  getObsUrl: (type: string, id?: string) => string;
  copyToClipboard: (text: string, label?: string) => Promise<void>;

  // Data collections (synced with Firestore when authenticated + persisted gracefully)
  overlays: OverlayConfig[];
  setOverlays: (items: OverlayConfig[]) => void;
  saveOverlay: (item: OverlayConfig) => Promise<void>;

  goals: StreamGoal[];
  saveGoal: (item: StreamGoal) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  actions: StreamActionRule[];
  saveAction: (item: StreamActionRule) => Promise<void>;
  deleteAction: (id: string) => Promise<void>;

  botCommands: BotCommand[];
  saveBotCommand: (item: BotCommand) => Promise<void>;
  deleteBotCommand: (id: string) => Promise<void>;
  botLogs: Array<{ id: string; command: string; user: string; reply: string; timestamp: string }>;
  addBotLog: (command: string, user: string, reply: string) => void;

  socials: SocialLinkItem[];
  saveSocial: (item: SocialLinkItem) => Promise<void>;

  challenges: StreamChallenge[];
  saveChallenge: (item: StreamChallenge) => Promise<void>;
  deleteChallenge: (id: string) => Promise<void>;

  recordings: RecordingEntry[];
  saveRecording: (item: RecordingEntry) => Promise<void>;
  deleteRecording: (id: string) => Promise<void>;

  savedAlertIds: string[];
  toggleSavedAlert: (alertId: string) => Promise<void>;

  sceneWidgets: SceneWidget[];
  setSceneWidgets: (items: SceneWidget[]) => void;
  saveScene: () => Promise<string>;

  newYearConfig: NewYearConfig;
  saveNewYearConfig: (cfg: NewYearConfig) => Promise<void>;

  musicTracks: MusicTrack[];
  setMusicTracks: (items: MusicTrack[]) => void;
  musicQueue: MusicTrack[];
  setMusicQueue: React.Dispatch<React.SetStateAction<MusicTrack[]>>;
  musicTrackIndex: number;
  setMusicTrackIndex: React.Dispatch<React.SetStateAction<number>>;
  musicPlaying: boolean;
  setMusicPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  musicCurrentTime: number;
  setMusicCurrentTime: React.Dispatch<React.SetStateAction<number>>;
  musicDuration: number;
  setMusicDuration: React.Dispatch<React.SetStateAction<number>>;
  musicVolume: number;
  setMusicVolume: (vol: number) => void;
  musicSeekRequest: { seconds: number; nonce: number } | null;
  seekMusic: (seconds: number) => void;
  registerYouTubeDirectPlay: (fn: ((videoId: string) => void) | null) => void;
  playYouTubeVideoDirect: (videoId: string) => void;
  ytFallbackRef: React.MutableRefObject<YouTubeSearchItem[]>;
  requestSongFromYouTube: (
    query: string,
    mode?: 'auto' | 'play-now' | 'queue',
    requestedBy?: string
  ) => Promise<boolean>;
  addMusicTrack: (track: MusicTrack, mode?: 'auto' | 'play-now' | 'queue') => void;
  removeMusicTrack: (id: string) => void;
  playQueuedTrackNow: (trackId: string, removeCurrent?: boolean) => void;

  ttsQueue: TTSQueueItem[];
  setTtsQueue: React.Dispatch<React.SetStateAction<TTSQueueItem[]>>;

  events: StreamEvent[];
  clearEvents: () => void;
  pinEvent: (id: string) => void;
  hideEvent: (id: string) => void;

  payments: PaymentRecord[];
  changePlan: (planId: PlanId) => Promise<void>;

  // Admin editable catalogs
  plans: SubscriptionPlan[];
  savePlan: (plan: SubscriptionPlan) => Promise<void>;
  storeAlerts: AlertStoreItem[];
  saveStoreAlert: (alert: AlertStoreItem) => Promise<void>;

  // Toasts
  toasts: ToastItem[];
  notify: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Integration status
  integrations: {
    tiktokLiveOfficial: boolean;
    streamlabsOAuth: boolean;
    emailSmtp: boolean;
    kickPublicLookup: boolean;
  };
}

const AppContext = createContext<AppContextValue | null>(null);

const ADMIN_EMAIL = 'iabdalrahman361@gmail.com';
const STORAGE_PREF_KEY = 'tikoverlay_ui_prefs_v1';
const STORAGE_OTP_KEY = 'tikoverlay_otp_session_v1';
const STORAGE_STREAM_KEY = 'tikoverlay_active_stream_v1';

interface LocalPrefs {
  theme?: ThemeMode;
  locale?: Locale;
  username?: string;
  platform?: StreamPlatform;
  connectionMode?: ConnectionMode;
  section?: DashboardSection;
}

interface SavedStreamSession {
  active: boolean;
  username: string;
  platform: StreamPlatform;
  connectionMode: ConnectionMode;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function readLocalPrefs(): LocalPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_PREF_KEY);
    return raw ? (JSON.parse(raw) as LocalPrefs) : {};
  } catch {
    return {};
  }
}

function readSavedOtpProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_OTP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (!parsed.uid || !parsed.email || !parsed.uid.startsWith('otp-')) return null;
    // Never elevate privilege purely from client storage; admin requires verified Firebase Auth
    return { ...(parsed as UserProfile), role: 'user' };
  } catch {
    return null;
  }
}

function saveOtpProfile(profile: UserProfile | null) {
  try {
    if (profile && profile.uid.startsWith('otp-')) {
      localStorage.setItem(STORAGE_OTP_KEY, JSON.stringify({ ...profile, role: 'user' }));
    } else {
      localStorage.removeItem(STORAGE_OTP_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

function readSavedStreamSession(): SavedStreamSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_STREAM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedStreamSession>;
    if (!parsed.active || !parsed.username?.trim()) return null;
    return {
      active: true,
      username: parsed.username.trim().replace(/^@/, ''),
      platform: parsed.platform === 'tiktok' || parsed.platform === 'kick' || parsed.platform === 'auto' ? parsed.platform : 'auto',
      connectionMode: parsed.connectionMode === 'local' ? 'local' : 'cloud',
    };
  } catch {
    return null;
  }
}

function writeSavedStreamSession(session: SavedStreamSession | null) {
  try {
    if (session && session.active && session.username.trim()) {
      localStorage.setItem(STORAGE_STREAM_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_STREAM_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

function parseRouteFromLocation(): { route: PublicRoute; section?: DashboardSection } {
  if (typeof window === 'undefined') return { route: 'landing' };
  const p = window.location.pathname;
  if (p.startsWith('/obs/')) return { route: 'obs' };
  if (p === '/dashboard') return { route: 'dashboard' };
  if (p === '/admin') return { route: 'admin' };
  if (p === '/login') return { route: 'login' };
  if (p === '/register') return { route: 'register' };
  if (p === '/pricing') return { route: 'pricing' };
  if (p === '/features') return { route: 'features' };
  if (p === '/alert-store') return { route: 'alert-store' };
  if (p === '/guides') return { route: 'guides' };
  if (p === '/faq') return { route: 'faq' };
  if (p === '/privacy') return { route: 'privacy' };
  if (p === '/terms') return { route: 'terms' };
  if (p === '/refund') return { route: 'refund' };
  if (p === '/support') return { route: 'support' };
  if (p === '/download') return { route: 'download' };
  if (p === '/profile') return { route: 'profile' };
  return { route: 'landing' };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialPrefs = useMemo(() => readLocalPrefs(), []);
  const initialRoute = useMemo(() => parseRouteFromLocation().route, []);
  const initialOtpProfile = useMemo(() => readSavedOtpProfile(), []);

  const [route, setRouteState] = useState<PublicRoute>(initialRoute);
  const [section, setSection] = useState<DashboardSection>(initialPrefs.section || 'overlays');
  const [locale, setLocaleState] = useState<Locale>(initialPrefs.locale || 'ar');
  const [theme, setThemeState] = useState<ThemeMode>(initialPrefs.theme || 'dark');

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(initialOtpProfile);

  const initialStreamSession = useMemo(() => readSavedStreamSession(), []);

  const [streamConnected, setStreamConnected] = useState(false);
  const [streamUsername, setStreamUsername] = useState(
    initialStreamSession?.username || initialPrefs.username || 'tikoverlay_creator'
  );
  const [streamPlatform, setStreamPlatform] = useState<StreamPlatform>(
    initialStreamSession?.platform || initialPrefs.platform || 'auto'
  );
  const [streamStatus, setStreamStatus] = useState<StreamLiveStatus>({ status: 'idle' });
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(
    initialStreamSession?.connectionMode || initialPrefs.connectionMode || 'cloud'
  );
  const [wsConnected, setWsConnected] = useState(false);
  const [wsPeerCount, setWsPeerCount] = useState(1);
  const [streamTotalLikes, setStreamTotalLikes] = useState(0);
  const [streamTotalShares, setStreamTotalShares] = useState(0);
  const [selectedViewerUsername, setSelectedViewerUsername] = useState<string | null>(null);

  const openViewerEvents = useCallback((username: string) => {
    const clean = username.trim();
    if (clean) setSelectedViewerUsername(clean);
  }, []);
  const closeViewerEvents = useCallback(() => setSelectedViewerUsername(null), []);

  const [overlays, setOverlays] = useState<OverlayConfig[]>(DEFAULT_OVERLAYS);
  const [goals, setGoals] = useState<StreamGoal[]>(DEFAULT_GOALS);
  const [actions, setActions] = useState<StreamActionRule[]>(DEFAULT_ACTIONS);
  const [botCommands, setBotCommands] = useState<BotCommand[]>(DEFAULT_BOT_COMMANDS);
  const [botLogs, setBotLogs] = useState<Array<{ id: string; command: string; user: string; reply: string; timestamp: string }>>([]);
  const [socials, setSocials] = useState<SocialLinkItem[]>(DEFAULT_SOCIALS);
  const [challenges, setChallenges] = useState<StreamChallenge[]>(DEFAULT_CHALLENGES);
  const [recordings, setRecordings] = useState<RecordingEntry[]>(DEFAULT_RECORDINGS);
  const [savedAlertIds, setSavedAlertIds] = useState<string[]>(['alert-phoenix-gift', 'alert-crystal-heart']);
  const [sceneWidgets, setSceneWidgets] = useState<SceneWidget[]>(DEFAULT_SCENE_WIDGETS);
  const [newYearConfig, setNewYearConfig] = useState<NewYearConfig>(DEFAULT_NEW_YEAR_CONFIG);
  const [musicTracks, setMusicTracks] = useState<MusicTrack[]>(DEFAULT_MUSIC_TRACKS);
  const [musicQueue, setMusicQueue] = useState<MusicTrack[]>([]);
  const [musicTrackIndex, setMusicTrackIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicCurrentTime, setMusicCurrentTime] = useState(0);
  const [musicDuration, setMusicDuration] = useState(0);
  const [musicVolume, setMusicVolume] = useState(70);
  const [musicSeekRequest, setMusicSeekRequest] = useState<{ seconds: number; nonce: number } | null>(null);
  const [ttsQueue, setTtsQueue] = useState<TTSQueueItem[]>([]);
  const [events, setEvents] = useState<StreamEvent[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PLANS);
  const [storeAlerts, setStoreAlerts] = useState<AlertStoreItem[]>(DEFAULT_STORE_ALERTS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [integrations, setIntegrations] = useState({
    tiktokLiveOfficial: false,
    streamlabsOAuth: false,
    emailSmtp: false,
    kickPublicLookup: true,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const autoRestoreAttemptedRef = useRef(false);
  const ytDirectPlayRef = useRef<((videoId: string) => void) | null>(null);
  const ytFallbackRef = useRef<YouTubeSearchItem[]>([]);
  const handledMusicCmdIdsRef = useRef<Set<string>>(new Set());
  const musicStateRef = useRef({
    tracks: musicTracks,
    queue: musicQueue,
    playing: musicPlaying,
    trackIndex: musicTrackIndex,
  });
  musicStateRef.current = {
    tracks: musicTracks,
    queue: musicQueue,
    playing: musicPlaying,
    trackIndex: musicTrackIndex,
  };
  const onIncomingChatCmdRef = useRef<(evt: StreamEvent) => void>(() => {});

  const wsRoomId = useMemo(() => {
    const raw = (profile?.uid || streamUsername || 'tikoverlay-demo').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
    return raw || 'tikoverlay-demo';
  }, [profile?.uid, streamUsername]);

  const notify = useCallback((type: ToastItem['type'], message: string) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setRoute = useCallback((next: PublicRoute) => {
    setRouteState(next);
    if (typeof window !== 'undefined' && next !== 'obs') {
      const targetPath = next === 'landing' ? '/' : `/${next}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRouteState(parseRouteFromLocation().route);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Apply theme & RTL/LTR direction on <html> and persist UI prefs (including active dashboard section)
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.lang = locale;
    root.dir = locale === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(
        STORAGE_PREF_KEY,
        JSON.stringify({
          theme,
          locale,
          username: streamUsername,
          platform: streamPlatform,
          connectionMode,
          section,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [theme, locale, streamUsername, streamPlatform, connectionMode, section]);

  const setTheme = useCallback((t: ThemeMode) => setThemeState(t), []);
  const setLocale = useCallback((l: Locale) => setLocaleState(l), []);
  const toggleTheme = useCallback(() => setThemeState((p) => (p === 'dark' ? 'light' : 'dark')), []);
  const toggleLocale = useCallback(() => setLocaleState((p) => (p === 'ar' ? 'en' : 'ar')), []);

  // Startup Firestore connectivity check & server integration status
  useEffect(() => {
    testFirestoreConnection();
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((data) => {
        setIntegrations({
          tiktokLiveOfficial: Boolean(data?.tiktokLiveOfficial?.configured),
          streamlabsOAuth: Boolean(data?.streamlabsOAuth?.configured),
          emailSmtp: Boolean(data?.emailSmtp?.configured),
          kickPublicLookup: Boolean(data?.kickPublicLookup?.configured),
        });
      })
      .catch(() => {});
  }, []);

  // Load public plans & store alerts from Firestore if available
  useEffect(() => {
    (async () => {
      try {
        const planSnap = await getDocs(query(collection(db, 'plans'), limit(20)));
        if (!planSnap.empty) {
          const loaded = planSnap.docs.map((d) => d.data() as SubscriptionPlan);
          setPlans(loaded);
        }
      } catch {
        // Use built-in defaults when catalog has not yet been seeded
      }
      try {
        const alertSnap = await getDocs(query(collection(db, 'storeAlerts'), limit(50)));
        if (!alertSnap.empty) {
          const loaded = alertSnap.docs.map((d) => d.data() as AlertStoreItem);
          setStoreAlerts(loaded);
        }
      } catch {
        // Keep built-in defaults
      }
    })();
  }, []);

  // Persist helper for owner-scoped dashboard items
  const persistItem = useCallback(
    async (itemId: string, kind: string, title: string, enabled: boolean, payload: Record<string, unknown>) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !auth.currentUser?.emailVerified) return;
      const path = `users/${uid}/items/${itemId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'items', itemId), {
          ownerId: uid,
          title: title.slice(0, 160),
          kind: kind.slice(0, 64),
          enabled,
          payload,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    []
  );

  const removeItem = useCallback(async (itemId: string) => {
    const uid = auth.currentUser?.uid;
    if (!uid || !auth.currentUser?.emailVerified) return;
    const path = `users/${uid}/items/${itemId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'items', itemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }, []);

  // Load owner workspace records from Firestore
  const loadUserWorkspace = useCallback(async (uid: string) => {
    const path = `users/${uid}/items`;
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, 'items'), limit(200)));
      if (snap.empty) return;
      const ov: OverlayConfig[] = [];
      const gl: StreamGoal[] = [];
      const ac: StreamActionRule[] = [];
      const bc: BotCommand[] = [];
      const sc: SocialLinkItem[] = [];
      const ch: StreamChallenge[] = [];
      const rc: RecordingEntry[] = [];
      const py: PaymentRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as { kind?: string; payload?: Record<string, unknown> };
        const payload = d.payload || {};
        if (d.kind === 'overlay') ov.push(payload as unknown as OverlayConfig);
        else if (d.kind === 'goal') gl.push(payload as unknown as StreamGoal);
        else if (d.kind === 'action') ac.push(payload as unknown as StreamActionRule);
        else if (d.kind === 'botCommand') bc.push(payload as unknown as BotCommand);
        else if (d.kind === 'social') sc.push(payload as unknown as SocialLinkItem);
        else if (d.kind === 'challenge') ch.push(payload as unknown as StreamChallenge);
        else if (d.kind === 'recording') rc.push(payload as unknown as RecordingEntry);
        else if (d.kind === 'payment') py.push(payload as unknown as PaymentRecord);
        else if (d.kind === 'scene' && Array.isArray(payload.widgets)) {
          setSceneWidgets(payload.widgets as SceneWidget[]);
        } else if (d.kind === 'newyear') {
          setNewYearConfig(payload as unknown as NewYearConfig);
        } else if (d.kind === 'savedAlerts' && Array.isArray(payload.ids)) {
          setSavedAlertIds(payload.ids as string[]);
        }
      });
      if (ov.length) setOverlays(ov);
      if (gl.length) setGoals(gl);
      if (ac.length) setActions(ac);
      if (bc.length) setBotCommands(bc);
      if (sc.length) setSocials(sc.sort((a, b) => a.order - b.order));
      if (ch.length) setChallenges(ch);
      if (rc.length) setRecordings(rc);
      if (py.length) setPayments(py);
    } catch (err) {
      console.warn('Could not load saved workspace:', path, err);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        // Real Firebase Auth session supersedes any local OTP session
        saveOtpProfile(null);
        try {
          const userRef = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(userRef);
          const nowIso = new Date().toISOString();
          if (snap.exists()) {
            const loaded = snap.data() as UserProfile;
            setProfile({
              ...loaded,
              role: fbUser.email === ADMIN_EMAIL && fbUser.emailVerified ? 'admin' : loaded.role,
            });
            const hasSavedStream = Boolean(readSavedStreamSession()?.username || readLocalPrefs().username);
            if (!hasSavedStream && loaded.username) setStreamUsername(loaded.username);
          } else {
            const newProfile: UserProfile = {
              uid: fbUser.uid,
              displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Creator',
              username: (fbUser.email?.split('@')[0] || 'creator').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32),
              email: fbUser.email || '',
              photoURL: fbUser.photoURL || '',
              language: locale,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh',
              notificationsEnabled: true,
              planId: 'free',
              planStatus: 'active',
              planStartedAt: nowIso,
              role: 'user',
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            if (fbUser.emailVerified) {
              await setDoc(userRef, newProfile);
            }
            setProfile({
              ...newProfile,
              role: fbUser.email === ADMIN_EMAIL && fbUser.emailVerified ? 'admin' : 'user',
            });
          }
          await loadUserWorkspace(fbUser.uid);
        } catch (err) {
          console.warn('Profile sync warning:', err);
          setProfile({
            uid: fbUser.uid,
            displayName: fbUser.displayName || 'Creator',
            username: (fbUser.email?.split('@')[0] || 'creator').slice(0, 32),
            email: fbUser.email || '',
            photoURL: fbUser.photoURL || '',
            language: locale,
            timezone: 'Asia/Riyadh',
            notificationsEnabled: true,
            planId: 'free',
            planStatus: 'active',
            role: fbUser.email === ADMIN_EMAIL && fbUser.emailVerified ? 'admin' : 'user',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      } else {
        // Restore persisted OTP session if present so refreshing doesn't force login again
        const savedOtp = readSavedOtpProfile();
        setProfile(savedOtp);
        const hasSavedStream = Boolean(readSavedStreamSession()?.username || readLocalPrefs().username);
        if (!hasSavedStream && savedOtp?.username) setStreamUsername(savedOtp.username);
      }
      setAuthReady(true);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redirect already signed-in users away from login/register pages on reload
  useEffect(() => {
    if (authReady && profile && (route === 'login' || route === 'register')) {
      setRoute('dashboard');
    }
  }, [authReady, profile, route, setRoute]);

  const isAdmin = useMemo(() => {
    if (!profile) return false;
    return profile.role === 'admin' || (firebaseUser?.email === ADMIN_EMAIL && Boolean(firebaseUser?.emailVerified));
  }, [profile, firebaseUser]);

  // Real WebSocket connection to /ws
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;

    const connectWs = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = socket;

      socket.onopen = () => {
        if (cancelled) return;
        setWsConnected(true);
        socket.send(JSON.stringify({ type: 'join', roomId: wsRoomId }));
      };

      socket.onmessage = (msgEvt) => {
        try {
          const data = JSON.parse(String(msgEvt.data)) as Record<string, unknown>;
          if (data.type === 'init') {
            setWsPeerCount(Number(data.connectedClients || 1));
            if (typeof data.totalLikes === 'number') setStreamTotalLikes(data.totalLikes);
            if (typeof data.totalShares === 'number') setStreamTotalShares(data.totalShares);
            if (data.activeSession && typeof data.activeSession === 'object') {
              const s = data.activeSession as {
                connected?: boolean;
                platform?: StreamPlatform;
                username?: string;
                title?: string | null;
                viewers?: number;
              };
              if (s.connected && s.username) {
                setStreamConnected(true);
                setStreamUsername(s.username);
                if (s.platform === 'tiktok' || s.platform === 'kick') {
                  setStreamPlatform(s.platform);
                }
                setStreamStatus({
                  status: 'live',
                  platform: s.platform === 'kick' ? 'kick' : 'tiktok',
                  title: s.title || null,
                  viewers: typeof s.viewers === 'number' ? s.viewers : 0,
                  totalLikes: typeof data.totalLikes === 'number' ? data.totalLikes : undefined,
                  totalShares: typeof data.totalShares === 'number' ? data.totalShares : undefined,
                  lastUpdated: new Date().toISOString(),
                });
                writeSavedStreamSession({
                  active: true,
                  username: s.username,
                  platform: s.platform === 'kick' ? 'kick' : 'tiktok',
                  connectionMode: readSavedStreamSession()?.connectionMode || 'cloud',
                });
              }
            }
            if (Array.isArray(data.recentEvents)) {
              setEvents((prev) => {
                const seen = new Set(prev.map((e) => e.id));
                const incoming = (data.recentEvents as StreamEvent[]).filter((e) => e && e.id && !seen.has(e.id));
                return [...incoming, ...prev].slice(0, 150);
              });
            }
          } else if (data.type === 'stream:stats') {
            if (typeof data.totalLikes === 'number') setStreamTotalLikes(data.totalLikes);
            if (typeof data.totalShares === 'number') setStreamTotalShares(data.totalShares);
            setStreamStatus((prev) => ({
              ...prev,
              totalLikes: typeof data.totalLikes === 'number' ? data.totalLikes : prev.totalLikes,
              totalShares: typeof data.totalShares === 'number' ? data.totalShares : prev.totalShares,
              lastUpdated: new Date().toISOString(),
            }));
          } else if (data.type === 'presence') {
            setWsPeerCount(Number(data.connectedClients || 1));
          } else if (data.type === 'stream:event' && data.event) {
            const incomingEvt = data.event as StreamEvent;
            setEvents((prev) => {
              if (prev.some((e) => e.id === incomingEvt.id)) return prev;
              return [incomingEvt, ...prev].slice(0, 150);
            });
            // React to real incoming stream events (update goals + run !تشغيل / !play song commands)
            if (incomingEvt.type === 'like' || incomingEvt.type === 'follow' || incomingEvt.type === 'comment') {
              setGoals((prev) =>
                prev.map((g) => {
                  if (g.paused) return g;
                  if (incomingEvt.type === 'like' && g.type === 'likes') {
                    return { ...g, current: Math.min(g.target, g.current + (incomingEvt.amount || 100)) };
                  }
                  if (incomingEvt.type === 'follow' && g.type === 'followers') {
                    return { ...g, current: Math.min(g.target, g.current + 1) };
                  }
                  if (incomingEvt.type === 'comment' && g.type === 'comments') {
                    return { ...g, current: Math.min(g.target, g.current + 1) };
                  }
                  return g;
                })
              );
            }
            if (incomingEvt.type === 'comment') {
              onIncomingChatCmdRef.current(incomingEvt);
            }
          } else if (data.type === 'stream:viewers' && typeof data.viewers === 'number') {
            setStreamStatus((prev) => ({ ...prev, viewers: data.viewers as number, lastUpdated: new Date().toISOString() }));
          } else if (data.type === 'stream:status' && data.status === 'offline') {
            setStreamConnected(false);
            writeSavedStreamSession(null);
            setStreamStatus((prev) => ({ ...prev, status: 'offline', lastUpdated: new Date().toISOString() }));
          } else if (data.type === 'chat:clear') {
            setEvents([]);
            setStreamTotalLikes(0);
            setStreamTotalShares(0);
          } else if (data.type === 'chat:pin' && typeof data.eventId === 'string') {
            setEvents((prev) => prev.map((e) => (e.id === data.eventId ? { ...e, pinned: !e.pinned } : e)));
          } else if (data.type === 'chat:delete' && typeof data.eventId === 'string') {
            setEvents((prev) => prev.filter((e) => e.id !== data.eventId));
          }
        } catch {
          // ignore malformed frame
        }
      };

      socket.onclose = () => {
        setWsConnected(false);
        if (!cancelled) {
          reconnectTimerRef.current = window.setTimeout(connectWs, 3500);
        }
      };
    };

    connectWs();
    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [wsRoomId]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', locale === 'ar' ? 'تم تسجيل الدخول عبر Google بنجاح' : 'Signed in with Google');
      setRoute('dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in canceled';
      notify('error', locale === 'ar' ? `تعذر تسجيل الدخول: ${msg}` : `Sign-in failed: ${msg}`);
    }
  }, [locale, notify, setRoute]);

  const completeOtpSession = useCallback(
    async (email: string, displayName?: string) => {
      const nowIso = new Date().toISOString();
      const uid = `otp-${email.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24)}`;
      const existing = readSavedOtpProfile();
      const otpProfile: UserProfile = {
        uid,
        displayName:
          displayName ||
          (existing?.uid === uid ? existing.displayName : '') ||
          email.split('@')[0] ||
          'Creator',
        username:
          (existing?.uid === uid ? existing.username : '') ||
          (email.split('@')[0] || 'creator').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32),
        email,
        photoURL: existing?.uid === uid ? existing.photoURL : '',
        language: locale,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh',
        notificationsEnabled: true,
        planId: existing?.uid === uid ? existing.planId : 'free',
        planStatus: 'active',
        planStartedAt: existing?.uid === uid && existing.planStartedAt ? existing.planStartedAt : nowIso,
        role: 'user',
        createdAt: existing?.uid === uid && existing.createdAt ? existing.createdAt : nowIso,
        updatedAt: nowIso,
      };
      saveOtpProfile(otpProfile);
      setProfile(otpProfile);
      if (otpProfile.username) setStreamUsername(otpProfile.username);
      notify('success', locale === 'ar' ? 'تم التحقق من البريد وحفظ تسجيل الدخول' : 'Email verified and login saved');
      setRoute('dashboard');
    },
    [locale, notify, setRoute]
  );

  const logoutUser = useCallback(async () => {
    try {
      if (auth.currentUser) await signOut(auth);
    } catch {
      // ignore
    }
    saveOtpProfile(null);
    writeSavedStreamSession(null);
    setProfile(null);
    setStreamConnected(false);
    setStreamStatus({ status: 'idle' });
    setStreamTotalLikes(0);
    setStreamTotalShares(0);
    notify('info', locale === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Signed out successfully');
    setRoute('landing');
  }, [locale, notify, setRoute]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!profile) return;
      const updated: UserProfile = { ...profile, ...patch, updatedAt: new Date().toISOString() };
      setProfile(updated);
      if (updated.uid.startsWith('otp-')) {
        saveOtpProfile(updated);
      }
      if (patch.username) setStreamUsername(patch.username);
      if (auth.currentUser && auth.currentUser.emailVerified) {
        try {
          const allowedPatch: Record<string, unknown> = {
            displayName: updated.displayName,
            username: updated.username,
            photoURL: updated.photoURL,
            language: updated.language,
            timezone: updated.timezone,
            notificationsEnabled: updated.notificationsEnabled,
            planId: updated.planId,
            planStatus: updated.planStatus,
            updatedAt: updated.updatedAt,
          };
          if (updated.planStartedAt) allowedPatch.planStartedAt = updated.planStartedAt;
          if (updated.planExpiresAt) allowedPatch.planExpiresAt = updated.planExpiresAt;
          await setDoc(doc(db, 'users', auth.currentUser.uid), allowedPatch, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
        }
      }
      notify('success', locale === 'ar' ? 'تم حفظ بيانات الحساب' : 'Account details saved');
    },
    [locale, notify, profile]
  );

  const registerYouTubeDirectPlay = useCallback((fn: ((videoId: string) => void) | null) => {
    ytDirectPlayRef.current = fn;
  }, []);

  const playYouTubeVideoDirect = useCallback((videoId: string) => {
    ytDirectPlayRef.current?.(videoId);
  }, []);

  const seekMusic = useCallback((seconds: number) => {
    setMusicCurrentTime(seconds);
    setMusicSeekRequest({ seconds, nonce: Date.now() });
  }, []);

  const addMusicTrack = useCallback(
    (track: MusicTrack, mode: 'auto' | 'play-now' | 'queue' = 'auto') => {
      const snap = musicStateRef.current;
      const hasActive = snap.tracks.length > 0 && snap.playing;
      const shouldQueue = mode === 'queue' || (mode === 'auto' && hasActive);

      if (!shouldQueue) {
        const nextList = [...snap.tracks, track];
        setMusicTracks(nextList);
        setMusicTrackIndex(nextList.length - 1);
        setMusicCurrentTime(0);
        setMusicDuration(track.durationSec || 0);
        setMusicPlaying(true);
        if (track.sourceType === 'youtube' && track.youtubeId) {
          ytDirectPlayRef.current?.(track.youtubeId);
        }
        notify(
          'success',
          locale === 'ar'
            ? `بدأ تشغيل "${track.title}" وتمت إضافتها لقائمة التشغيل`
            : `Playing "${track.title}" & added to playlist`
        );
      } else {
        const pos = snap.queue.length + 1;
        setMusicQueue((prev) => [...prev, track]);
        notify(
          'success',
          locale === 'ar'
            ? `توجد أغنية تعمل الآن، تمت إضافة "${track.title}" إلى قائمة الانتظار (#${pos})`
            : `Added "${track.title}" to queue (#${pos})`
        );
      }
    },
    [locale, notify]
  );

  const removeMusicTrack = useCallback((id: string) => {
    const snap = musicStateRef.current;
    const idx = snap.tracks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const next = snap.tracks.filter((t) => t.id !== id);
    setMusicTracks(next);
    if (next.length === 0) {
      setMusicTrackIndex(0);
      setMusicPlaying(false);
      setMusicCurrentTime(0);
      setMusicDuration(0);
    } else if (idx < snap.trackIndex) {
      setMusicTrackIndex((i) => Math.max(0, i - 1));
    } else if (idx === snap.trackIndex) {
      setMusicTrackIndex(Math.min(snap.trackIndex, next.length - 1));
    }
  }, []);

  const playQueuedTrackNow = useCallback((trackId: string, removeCurrent = false) => {
    const snap = musicStateRef.current;
    const target = snap.queue.find((item) => item.id === trackId);
    if (!target) return;
    const nextQueue = snap.queue.filter((item) => item.id !== trackId);
    const baseTracks =
      removeCurrent && snap.tracks.length > 0
        ? snap.tracks.filter((_, i) => i !== Math.min(snap.trackIndex, snap.tracks.length - 1))
        : snap.tracks;
    const nextList = [...baseTracks, target];
    const nextIdx = nextList.length - 1;
    musicStateRef.current = {
      tracks: nextList,
      queue: nextQueue,
      playing: true,
      trackIndex: nextIdx,
    };
    setMusicQueue(nextQueue);
    setMusicTracks(nextList);
    setMusicTrackIndex(nextIdx);
    setMusicCurrentTime(0);
    setMusicDuration(target.durationSec || 0);
    setMusicPlaying(true);
    if (target.sourceType === 'youtube' && target.youtubeId) {
      ytDirectPlayRef.current?.(target.youtubeId);
    }
  }, []);

  const dispatchStreamEvent = useCallback(
    async (evt: Omit<StreamEvent, 'id' | 'timestamp'>) => {
      const fullEvent: StreamEvent = {
        ...evt,
        id: makeId('evt'),
        timestamp: new Date().toISOString(),
      };
      setEvents((prev) => [fullEvent, ...prev].slice(0, 150));

      // Update goals optimistically for real reactivity
      if (evt.type === 'like' || evt.type === 'follow' || evt.type === 'comment') {
        setGoals((prev) =>
          prev.map((g) => {
            if (g.paused) return g;
            if (evt.type === 'like' && g.type === 'likes') {
              return { ...g, current: Math.min(g.target, g.current + (evt.amount || 100)) };
            }
            if (evt.type === 'follow' && g.type === 'followers') {
              return { ...g, current: Math.min(g.target, g.current + 1) };
            }
            if (evt.type === 'comment' && g.type === 'comments') {
              return { ...g, current: Math.min(g.target, g.current + 1) };
            }
            return g;
          })
        );
      }

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'stream:event', event: fullEvent }));
      } else {
        fetch('/api/stream/dispatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId: wsRoomId, event: fullEvent }),
        }).catch(() => {});
      }

      if (fullEvent.type === 'comment') {
        onIncomingChatCmdRef.current(fullEvent);
      }
    },
    [wsRoomId]
  );

  const requestSongFromYouTube = useCallback(
    async (query: string, mode: 'auto' | 'play-now' | 'queue' = 'auto', requestedBy?: string): Promise<boolean> => {
      const clean = query.trim();
      if (!clean) {
        notify(
          'error',
          locale === 'ar'
            ? 'اكتب اسم الأغنية أو اسم الفنان لتشغيل أحدث أغنية له تلقائياً.'
            : 'Enter a song name or an artist name to auto-play their latest song.'
        );
        return false;
      }

      try {
        const resp = await fetch(`/api/youtube/search?${new URLSearchParams({ q: clean }).toString()}`);
        const data = (await resp.json()) as {
          ok?: boolean;
          error?: string;
          mode?: 'artist-latest' | 'song';
          topMatch?: YouTubeSearchItem;
          results?: YouTubeSearchItem[];
        };

        if (!resp.ok || !data.topMatch) {
          notify(
            'error',
            data.error ||
              (locale === 'ar' ? 'لم يتم العثور على نتائج مطابقة في YouTube.' : 'No matching YouTube videos found.')
          );
          return false;
        }

        const resultMode = data.mode || 'song';
        const candidates = data.results && data.results.length > 0 ? data.results : [data.topMatch];
        const closest = pickClosestYouTubeMatch(
          candidates,
          resultMode === 'song' ? clean : '',
          clean,
          resultMode
        );
        const snap = musicStateRef.current;
        const willPlayNow = mode === 'play-now' || (mode === 'auto' && !(snap.tracks.length > 0 && snap.playing));
        if (willPlayNow) {
          ytFallbackRef.current = candidates.filter((c) => c.videoId !== closest.videoId);
        }

        const track: MusicTrack = {
          id: `yt-${closest.videoId}-${Date.now().toString(36)}`,
          title: closest.title,
          artist: requestedBy ? `${closest.channelTitle} · @${requestedBy}` : closest.channelTitle,
          durationSec: closest.durationSec,
          bpm: 0,
          coverUrl: closest.thumbnail || ASSETS.musicCover,
          keyFreq: 0,
          sourceType: 'youtube',
          youtubeId: closest.videoId,
          publishedText: closest.publishedText,
        };

        addMusicTrack(track, mode);

        if (resultMode === 'artist-latest') {
          notify(
            'info',
            locale === 'ar'
              ? `تم اختيار أحدث أغنية متاحة للفنان: ${clean}`
              : `Selected latest release for artist: ${clean}`
          );
        }

        if (requestedBy) {
          const replyText = willPlayNow
            ? locale === 'ar'
              ? `تم تشغيل: ${closest.title} (طلب @${requestedBy})`
              : `Now playing: ${closest.title} (requested by @${requestedBy})`
            : locale === 'ar'
              ? `تمت إضافة "${closest.title}" لقائمة الانتظار (طلب @${requestedBy})`
              : `Queued: ${closest.title} (requested by @${requestedBy})`;
          setBotLogs((prev) => [
            { id: makeId('blog'), command: '!تشغيل', user: requestedBy, reply: replyText, timestamp: new Date().toISOString() },
            ...prev.slice(0, 49),
          ]);
          const botEvt: StreamEvent = {
            id: makeId('evt'),
            type: 'bot',
            username: 'TikBot',
            message: replyText,
            source: 'bot',
            timestamp: new Date().toISOString(),
          };
          setEvents((prev) => [botEvt, ...prev].slice(0, 150));
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'stream:event', event: botEvt }));
          }
        }
        return true;
      } catch {
        notify(
          'error',
          locale === 'ar' ? 'تعذر الاتصال بخدمة البحث في YouTube.' : 'Network error while searching YouTube.'
        );
        return false;
      }
    },
    [addMusicTrack, locale, notify]
  );

  // Wire !تشغيل <song> / !play <song> live chat command handler (deduped by event ID)
  onIncomingChatCmdRef.current = (evt: StreamEvent) => {
    if (handledMusicCmdIdsRef.current.has(evt.id)) return;
    const songQuery = parsePlayChatCommand(evt.message);
    if (!songQuery) return;
    handledMusicCmdIdsRef.current.add(evt.id);
    if (handledMusicCmdIdsRef.current.size > 300) {
      const first = handledMusicCmdIdsRef.current.values().next().value;
      if (first) handledMusicCmdIdsRef.current.delete(first);
    }
    requestSongFromYouTube(songQuery, 'auto', evt.username).catch(() => {});
  };

  const connectStream = useCallback(
    async (overrideOpts?: { username?: string; platform?: StreamPlatform; silent?: boolean }) => {
      const targetUser = (overrideOpts?.username ?? streamUsername).trim().replace(/^@/, '');
      const targetPlatform = overrideOpts?.platform ?? streamPlatform;
      const silent = Boolean(overrideOpts?.silent);
      if (!targetUser) {
        if (!silent) {
          notify('error', locale === 'ar' ? 'يرجى إدخال اسم مستخدم البث أولاً' : 'Please enter a stream username first');
        }
        return;
      }

      if (overrideOpts?.username) setStreamUsername(targetUser);
      if (overrideOpts?.platform) setStreamPlatform(targetPlatform);

      setStreamStatus({ status: 'checking' });
      try {
        // For TikTok or Auto mode, attempt real TikTok LIVE WebSocket ingestion so ALL live events stream in
        if (targetPlatform === 'tiktok' || targetPlatform === 'auto') {
          try {
            const ttResp = await fetch('/api/stream/tiktok/connect', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ roomId: wsRoomId, username: targetUser }),
            });
            const ttData = (await ttResp.json()) as {
              ok?: boolean;
              connected?: boolean;
              isLive?: boolean;
              status?: StreamLiveStatus['status'];
              title?: string | null;
              viewers?: number;
              totalLikes?: number;
              totalShares?: number;
              message?: string;
              lastUpdated?: string;
            };

            if (ttData.isLive && ttData.connected) {
              const initLikes = typeof ttData.totalLikes === 'number' ? ttData.totalLikes : 0;
              const initShares = typeof ttData.totalShares === 'number' ? ttData.totalShares : 0;
              setStreamTotalLikes(initLikes);
              setStreamTotalShares(initShares);
              const liveStatus: StreamLiveStatus = {
                status: 'live',
                platform: 'tiktok',
                title: ttData.title || null,
                viewers: typeof ttData.viewers === 'number' ? ttData.viewers : 0,
                totalLikes: initLikes,
                totalShares: initShares,
                lastUpdated: ttData.lastUpdated,
              };
              setStreamStatus(liveStatus);
              setStreamConnected(true);
              writeSavedStreamSession({
                active: true,
                username: targetUser,
                platform: 'tiktok',
                connectionMode,
              });
              if (!silent) {
                notify(
                  'success',
                  locale === 'ar'
                    ? `تم الاتصال ببث TikTok المباشر @${targetUser} وجارٍ استقبال جميع التعليقات والتكبيس الكلي والشير والدخول والفولو والجيفت.`
                    : `Connected to TikTok LIVE @${targetUser}. Streaming all comments, total likes, shares, joins, follows & gifts.`
                );
              }
              return;
            }

            if (targetPlatform === 'tiktok') {
              const fallbackStatus: StreamLiveStatus = {
                status: ttData.status || 'offline',
                platform: 'tiktok',
                viewers: 0,
                message: ttData.message,
                lastUpdated: ttData.lastUpdated,
              };
              setStreamConnected(false);
              setStreamStatus(fallbackStatus);
              writeSavedStreamSession(null);
              if (!silent) {
                if (fallbackStatus.status === 'offline') {
                  notify(
                    'info',
                    locale === 'ar'
                      ? `الحساب @${targetUser} غير فاتح بث مباشر على TikTok حالياً.`
                      : `@${targetUser} is currently offline on TikTok.`
                  );
                } else if (fallbackStatus.status === 'not_found') {
                  notify(
                    'error',
                    locale === 'ar'
                      ? `لم يتم العثور على الحساب @${targetUser} على TikTok.`
                      : `TikTok account @${targetUser} was not found.`
                  );
                } else {
                  notify(
                    'info',
                    locale === 'ar'
                      ? `تعذر الاتصال المباشر ببث TikTok لـ @${targetUser}: ${ttData.message || 'الخدمة غير متاحة حالياً'}`
                      : `Could not connect to TikTok LIVE @${targetUser}: ${ttData.message || 'Unavailable'}`
                  );
                }
              }
              return;
            }
          } catch {
            if (targetPlatform === 'tiktok') {
              setStreamConnected(false);
              setStreamStatus({ status: 'unavailable', message: 'Network error connecting to TikTok LIVE.' });
              if (!silent) {
                notify(
                  'error',
                  locale === 'ar' ? 'تعذر الاتصال بخدمة TikTok LIVE.' : 'Network error connecting to TikTok LIVE.'
                );
              }
              return;
            }
          }
        }

        const params = new URLSearchParams({
          username: targetUser,
          platform: targetPlatform === 'auto' ? 'kick' : targetPlatform,
        });
        const resp = await fetch(`/api/stream/check?${params.toString()}`);
        const data = (await resp.json()) as {
          connected?: boolean;
          isLive?: boolean;
          status?: StreamLiveStatus['status'];
          platform?: 'tiktok' | 'kick';
          title?: string | null;
          viewers?: number;
          message?: string;
          lastUpdated?: string;
          error?: string;
        };

        if (!resp.ok) {
          setStreamConnected(false);
          writeSavedStreamSession(null);
          setStreamStatus({
            status: 'unavailable',
            message: data.error || 'Invalid stream username.',
          });
          if (!silent) {
            notify(
              'error',
              data.error || (locale === 'ar' ? 'اسم المستخدم غير صالح.' : 'Invalid username format.')
            );
          }
          return;
        }

        const nextStatus: StreamLiveStatus = {
          status: data.status || (data.isLive ? 'live' : 'offline'),
          platform: data.platform,
          title: data.title || null,
          viewers: typeof data.viewers === 'number' ? data.viewers : 0,
          message: data.message,
          lastUpdated: data.lastUpdated,
        };
        setStreamStatus(nextStatus);

        if (data.isLive) {
          setStreamConnected(true);
          const platformLabel = data.platform === 'kick' ? 'Kick' : 'TikTok';
          writeSavedStreamSession({
            active: true,
            username: targetUser,
            platform: data.platform || targetPlatform,
            connectionMode,
          });
          if (!silent) {
            notify(
              'success',
              locale === 'ar'
                ? `تم التحقق! @${targetUser} فاتح بث مباشر على ${platformLabel} (${nextStatus.viewers || 0} مشاهد) وجارٍ استقبال الأحداث.`
                : `Verified live on ${platformLabel}! Connected to @${targetUser} (${nextStatus.viewers || 0} viewers).`
            );
            const liveEvt: StreamEvent = {
              id: makeId('evt'),
              type: 'special',
              username: targetUser,
              message:
                locale === 'ar'
                  ? `تم الاتصال بالبث المباشر على ${platformLabel}${data.title ? ` — ${data.title}` : ''}`
                  : `Connected to live stream on ${platformLabel}${data.title ? ` — ${data.title}` : ''}`,
              source: data.platform === 'kick' ? 'kick' : 'chat',
              timestamp: new Date().toISOString(),
            };
            setEvents((prev) => [liveEvt, ...prev].slice(0, 150));
          }
        } else {
          setStreamConnected(false);
          writeSavedStreamSession(null);
          if (!silent) {
            if (nextStatus.status === 'offline') {
              notify(
                'info',
                locale === 'ar'
                  ? `الحساب @${targetUser} غير فاتح بث مباشر حالياً.`
                  : `@${targetUser} is currently offline.`
              );
            } else if (nextStatus.status === 'not_found') {
              notify(
                'error',
                locale === 'ar'
                  ? `لم يتم العثور على الحساب @${targetUser}. تأكد من اسم المستخدم.`
                  : `Account @${targetUser} was not found.`
              );
            } else {
              notify(
                'info',
                locale === 'ar'
                  ? `تعذر التحقق التلقائي من حالة البث لـ @${targetUser} حالياً.`
                  : `Could not verify live status for @${targetUser} from this environment.`
              );
            }
          }
        }
      } catch {
        setStreamConnected(false);
        setStreamStatus({ status: 'unavailable', message: 'Network error while checking live status.' });
        if (!silent) {
          notify(
            'error',
            locale === 'ar' ? 'تعذر الاتصال بخدمة التحقق من البث.' : 'Network error checking stream status.'
          );
        }
      }
    },
    [connectionMode, locale, notify, streamPlatform, streamUsername, wsRoomId]
  );

  // Restore running live session automatically after page refresh
  useEffect(() => {
    if (!authReady || autoRestoreAttemptedRef.current) return;
    autoRestoreAttemptedRef.current = true;
    const saved = readSavedStreamSession();

    (async () => {
      try {
        const resp = await fetch(`/api/stream/session?${new URLSearchParams({ roomId: wsRoomId }).toString()}`);
        if (resp.ok) {
          const data = (await resp.json()) as {
            activeSession?: {
              connected?: boolean;
              platform?: StreamPlatform;
              username?: string;
              title?: string | null;
              viewers?: number;
            } | null;
            totalLikes?: number;
            totalShares?: number;
          };
          if (typeof data.totalLikes === 'number') setStreamTotalLikes(data.totalLikes);
          if (typeof data.totalShares === 'number') setStreamTotalShares(data.totalShares);
          if (data.activeSession?.connected && data.activeSession.username) {
            setStreamConnected(true);
            setStreamUsername(data.activeSession.username);
            setStreamPlatform(data.activeSession.platform === 'kick' ? 'kick' : 'tiktok');
            setStreamStatus({
              status: 'live',
              platform: data.activeSession.platform === 'kick' ? 'kick' : 'tiktok',
              title: data.activeSession.title || null,
              viewers: typeof data.activeSession.viewers === 'number' ? data.activeSession.viewers : 0,
              totalLikes: typeof data.totalLikes === 'number' ? data.totalLikes : undefined,
              totalShares: typeof data.totalShares === 'number' ? data.totalShares : undefined,
              lastUpdated: new Date().toISOString(),
            });
            writeSavedStreamSession({
              active: true,
              username: data.activeSession.username,
              platform: data.activeSession.platform === 'kick' ? 'kick' : 'tiktok',
              connectionMode: saved?.connectionMode || 'cloud',
            });
            return;
          }
        }
      } catch {
        // fall through to saved-session reconnect attempt
      }

      if (saved && saved.active && saved.username) {
        await connectStream({ username: saved.username, platform: saved.platform, silent: true });
      }
    })();
  }, [authReady, connectStream, wsRoomId]);

  const disconnectStream = useCallback(() => {
    setStreamConnected(false);
    setStreamStatus({ status: 'idle' });
    setStreamTotalLikes(0);
    setStreamTotalShares(0);
    writeSavedStreamSession(null);
    fetch('/api/stream/tiktok/disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: wsRoomId }),
    }).catch(() => {});
    notify('info', locale === 'ar' ? 'تم قطع الاتصال بغرفة البث' : 'Disconnected from stream room');
  }, [locale, notify, wsRoomId]);

  const getObsUrl = useCallback(
    (type: string, id?: string) => {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://tikoverlay.live';
      const token = `${wsRoomId}${id ? `-${id}` : ''}`;
      return `${origin}/obs/${type}/${encodeURIComponent(token)}`;
    },
    [wsRoomId]
  );

  const publishObsSnapshot = useCallback(
    async (token: string, overlayType: string, config: Record<string, unknown>): Promise<string> => {
      const safeToken = token.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) || 'default';
      try {
        await fetch(`/api/scene/${safeToken}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ overlayType, config }),
        });
      } catch {
        // ignore network hiccup
      }
      if (auth.currentUser && auth.currentUser.emailVerified) {
        try {
          await setDoc(doc(db, 'publicOverlays', safeToken), {
            ownerId: auth.currentUser.uid,
            overlayType,
            config,
            updatedAt: new Date().toISOString(),
          });
        } catch {
          // non-blocking
        }
      }
      return `${window.location.origin}/obs/${overlayType}/${safeToken}`;
    },
    []
  );

  const copyToClipboard = useCallback(
    async (text: string, label?: string) => {
      try {
        await navigator.clipboard.writeText(text);
        notify('success', label || (locale === 'ar' ? 'تم النسخ إلى الحافظة' : 'Copied to clipboard'));
      } catch {
        notify('info', text);
      }
    },
    [locale, notify]
  );

  // Entity CRUD actions
  const saveOverlay = useCallback(
    async (item: OverlayConfig) => {
      setOverlays((prev) => prev.map((o) => (o.id === item.id ? item : o)));
      await persistItem(item.id, 'overlay', item.name, item.enabled, item as unknown as Record<string, unknown>);
      await publishObsSnapshot(`${wsRoomId}-${item.id}`, 'overlay', item as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? `تم حفظ ${item.name} وتحديث رابط OBS` : `Saved ${item.name} & updated OBS link`);
    },
    [locale, notify, persistItem, publishObsSnapshot, wsRoomId]
  );

  const saveGoal = useCallback(
    async (item: StreamGoal) => {
      setGoals((prev) => {
        const exists = prev.some((g) => g.id === item.id);
        return exists ? prev.map((g) => (g.id === item.id ? item : g)) : [...prev, item];
      });
      await persistItem(item.id, 'goal', item.name, !item.paused, item as unknown as Record<string, unknown>);
      await publishObsSnapshot(`${wsRoomId}-${item.id}`, 'goal', item as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? 'تم حفظ الهدف بنجاح' : 'Goal saved successfully');
    },
    [locale, notify, persistItem, publishObsSnapshot, wsRoomId]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      setGoals((prev) => prev.filter((g) => g.id !== id));
      await removeItem(id);
      notify('info', locale === 'ar' ? 'تم حذف الهدف' : 'Goal deleted');
    },
    [locale, notify, removeItem]
  );

  const saveAction = useCallback(
    async (item: StreamActionRule) => {
      setActions((prev) => {
        const exists = prev.some((a) => a.id === item.id);
        return exists ? prev.map((a) => (a.id === item.id ? item : a)) : [...prev, item];
      });
      await persistItem(item.id, 'action', item.name, item.enabled, item as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? 'تم حفظ الإجراء التلقائي' : 'Action rule saved');
    },
    [locale, notify, persistItem]
  );

  const deleteAction = useCallback(
    async (id: string) => {
      setActions((prev) => prev.filter((a) => a.id !== id));
      await removeItem(id);
      notify('info', locale === 'ar' ? 'تم حذف الإجراء' : 'Action deleted');
    },
    [locale, notify, removeItem]
  );

  const saveBotCommand = useCallback(
    async (item: BotCommand) => {
      setBotCommands((prev) => {
        const exists = prev.some((c) => c.id === item.id);
        return exists ? prev.map((c) => (c.id === item.id ? item : c)) : [...prev, item];
      });
      await persistItem(item.id, 'botCommand', item.command, item.enabled, item as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? 'تم حفظ أمر البوت' : 'Bot command saved');
    },
    [locale, notify, persistItem]
  );

  const deleteBotCommand = useCallback(
    async (id: string) => {
      setBotCommands((prev) => prev.filter((c) => c.id !== id));
      await removeItem(id);
      notify('info', locale === 'ar' ? 'تم حذف أمر البوت' : 'Bot command deleted');
    },
    [locale, notify, removeItem]
  );

  const addBotLog = useCallback((command: string, user: string, reply: string) => {
    setBotLogs((prev) => [
      { id: makeId('blog'), command, user, reply, timestamp: new Date().toISOString() },
      ...prev.slice(0, 49),
    ]);
    setBotCommands((prev) => prev.map((c) => (c.command === command ? { ...c, usageCount: c.usageCount + 1 } : c)));
  }, []);

  const saveSocial = useCallback(
    async (item: SocialLinkItem) => {
      setSocials((prev) => {
        const exists = prev.some((s) => s.id === item.id);
        const list = exists ? prev.map((s) => (s.id === item.id ? item : s)) : [...prev, item];
        return list.sort((a, b) => a.order - b.order);
      });
      await persistItem(item.id, 'social', item.platform, item.enabled, item as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? 'تم حفظ حساب التواصل' : 'Social account saved');
    },
    [locale, notify, persistItem]
  );

  const saveChallenge = useCallback(
    async (item: StreamChallenge) => {
      setChallenges((prev) => {
        const exists = prev.some((c) => c.id === item.id);
        return exists ? prev.map((c) => (c.id === item.id ? item : c)) : [...prev, item];
      });
      await persistItem(item.id, 'challenge', item.name, item.status === 'active', item as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? 'تم حفظ التحدي' : 'Challenge saved');
    },
    [locale, notify, persistItem]
  );

  const deleteChallenge = useCallback(
    async (id: string) => {
      setChallenges((prev) => prev.filter((c) => c.id !== id));
      await removeItem(id);
      notify('info', locale === 'ar' ? 'تم حذف التحدي' : 'Challenge deleted');
    },
    [locale, notify, removeItem]
  );

  const saveRecording = useCallback(
    async (item: RecordingEntry) => {
      setRecordings((prev) => {
        const exists = prev.some((r) => r.id === item.id);
        return exists ? prev.map((r) => (r.id === item.id ? item : r)) : [item, ...prev];
      });
      await persistItem(item.id, 'recording', item.title, true, item as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? 'تم حفظ التسجيل' : 'Recording saved');
    },
    [locale, notify, persistItem]
  );

  const deleteRecording = useCallback(
    async (id: string) => {
      setRecordings((prev) => prev.filter((r) => r.id !== id));
      await removeItem(id);
      notify('info', locale === 'ar' ? 'تم حذف التسجيل' : 'Recording deleted');
    },
    [locale, notify, removeItem]
  );

  const toggleSavedAlert = useCallback(
    async (alertId: string) => {
      setSavedAlertIds((prev) => {
        const next = prev.includes(alertId) ? prev.filter((id) => id !== alertId) : [...prev, alertId];
        persistItem('saved-alerts-list', 'savedAlerts', 'Alert Library', true, { ids: next }).catch(() => {});
        return next;
      });
      notify('success', locale === 'ar' ? 'تم تحديث مكتبة التنبيهات' : 'Alert library updated');
    },
    [locale, notify, persistItem]
  );

  const saveScene = useCallback(async () => {
    await persistItem('main-scene', 'scene', 'Main Link Collection', true, { widgets: sceneWidgets });
    const url = await publishObsSnapshot(`${wsRoomId}-scene`, 'scene', { widgets: sceneWidgets });
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'overlay:config', overlayType: 'scene', config: { widgets: sceneWidgets } })
      );
    }
    notify('success', locale === 'ar' ? 'تم حفظ المشهد وتحديث رابط OBS الموحد' : 'Scene saved & unified OBS link updated');
    return url;
  }, [locale, notify, persistItem, publishObsSnapshot, sceneWidgets, wsRoomId]);

  const saveNewYearConfig = useCallback(
    async (cfg: NewYearConfig) => {
      setNewYearConfig(cfg);
      await persistItem('newyear-config', 'newyear', 'New Year Overlay', cfg.enabled, cfg as unknown as Record<string, unknown>);
      await publishObsSnapshot(`${wsRoomId}-newyear`, 'newyear', cfg as unknown as Record<string, unknown>);
      notify('success', locale === 'ar' ? 'تم حفظ إعدادات رأس السنة' : 'New Year settings saved');
    },
    [locale, notify, persistItem, publishObsSnapshot, wsRoomId]
  );

  const clearEvents = useCallback(() => {
    setEvents([]);
    setStreamTotalLikes(0);
    setStreamTotalShares(0);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat:clear' }));
    }
    notify('info', locale === 'ar' ? 'تم مسح سجل الأحداث' : 'Event log cleared');
  }, [locale, notify]);

  const pinEvent = useCallback((id: string) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, pinned: !e.pinned } : e)));
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat:pin', eventId: id }));
    }
  }, []);

  const hideEvent = useCallback((id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat:delete', eventId: id }));
    }
  }, []);

  const changePlan = useCallback(
    async (planId: PlanId) => {
      const targetPlan = plans.find((p) => p.id === planId);
      if (!targetPlan) return;
      const now = new Date();
      const expires = new Date(now);
      if (planId === 'monthly') expires.setMonth(expires.getMonth() + 1);
      else if (planId === 'quarterly') expires.setMonth(expires.getMonth() + 3);
      else if (planId === 'yearly') expires.setFullYear(expires.getFullYear() + 1);
      else expires.setFullYear(expires.getFullYear() + 10);

      const newPay: PaymentRecord = {
        id: makeId('pay'),
        planId,
        amountUsd: targetPlan.priceUsd,
        date: now.toISOString(),
        status: 'paid',
        reference: `TO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      };
      setPayments((prev) => [newPay, ...prev]);
      if (auth.currentUser?.emailVerified) {
        await persistItem(newPay.id, 'payment', planId, true, newPay as unknown as Record<string, unknown>);
      }
      if (profile) {
        await updateProfile({
          planId,
          planStatus: 'active',
          planStartedAt: now.toISOString(),
          planExpiresAt: expires.toISOString(),
        });
      } else {
        notify('info', locale === 'ar' ? 'سجّل الدخول لتثبيت الباقة على حسابك' : 'Sign in to bind this plan to your account');
      }
    },
    [locale, notify, persistItem, plans, profile, updateProfile]
  );

  const savePlan = useCallback(
    async (plan: SubscriptionPlan) => {
      setPlans((prev) => {
        const exists = prev.some((p) => p.id === plan.id);
        return exists ? prev.map((p) => (p.id === plan.id ? plan : p)) : [...prev, plan];
      });
      if (auth.currentUser && isAdmin) {
        try {
          await setDoc(doc(db, 'plans', plan.id), { ...plan, updatedAt: new Date().toISOString() });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `plans/${plan.id}`);
        }
      }
      notify('success', locale === 'ar' ? 'تم تحديث باقة الاشتراك' : 'Subscription plan updated');
    },
    [isAdmin, locale, notify]
  );

  const saveStoreAlert = useCallback(
    async (alert: AlertStoreItem) => {
      setStoreAlerts((prev) => {
        const exists = prev.some((a) => a.id === alert.id);
        return exists ? prev.map((a) => (a.id === alert.id ? alert : a)) : [alert, ...prev];
      });
      if (auth.currentUser && isAdmin) {
        try {
          await setDoc(doc(db, 'storeAlerts', alert.id), { ...alert, updatedAt: new Date().toISOString() });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `storeAlerts/${alert.id}`);
        }
      }
      notify('success', locale === 'ar' ? 'تم حفظ عنصر متجر التنبيهات' : 'Alert store item saved');
    },
    [isAdmin, locale, notify]
  );

  const value: AppContextValue = {
    route,
    setRoute,
    section,
    setSection,
    locale,
    setLocale,
    theme,
    setTheme,
    toggleTheme,
    toggleLocale,
    authReady,
    firebaseUser,
    profile,
    isAdmin,
    signInWithGoogle,
    completeOtpSession,
    logoutUser,
    updateProfile,
    streamConnected,
    streamUsername,
    setStreamUsername,
    streamPlatform,
    setStreamPlatform,
    streamStatus,
    connectionMode,
    setConnectionMode,
    wsConnected,
    wsRoomId,
    wsPeerCount,
    streamTotalLikes,
    streamTotalShares,
    selectedViewerUsername,
    openViewerEvents,
    closeViewerEvents,
    connectStream,
    disconnectStream,
    dispatchStreamEvent,
    publishObsSnapshot,
    getObsUrl,
    copyToClipboard,
    overlays,
    setOverlays,
    saveOverlay,
    goals,
    saveGoal,
    deleteGoal,
    actions,
    saveAction,
    deleteAction,
    botCommands,
    saveBotCommand,
    deleteBotCommand,
    botLogs,
    addBotLog,
    socials,
    saveSocial,
    challenges,
    saveChallenge,
    deleteChallenge,
    recordings,
    saveRecording,
    deleteRecording,
    savedAlertIds,
    toggleSavedAlert,
    sceneWidgets,
    setSceneWidgets,
    saveScene,
    newYearConfig,
    saveNewYearConfig,
    musicTracks,
    setMusicTracks,
    musicQueue,
    setMusicQueue,
    musicTrackIndex,
    setMusicTrackIndex,
    musicPlaying,
    setMusicPlaying,
    musicCurrentTime,
    setMusicCurrentTime,
    musicDuration,
    setMusicDuration,
    musicVolume,
    setMusicVolume,
    musicSeekRequest,
    seekMusic,
    registerYouTubeDirectPlay,
    playYouTubeVideoDirect,
    ytFallbackRef,
    requestSongFromYouTube,
    addMusicTrack,
    removeMusicTrack,
    playQueuedTrackNow,
    ttsQueue,
    setTtsQueue,
    events,
    clearEvents,
    pinEvent,
    hideEvent,
    payments,
    changePlan,
    plans,
    savePlan,
    storeAlerts,
    saveStoreAlert,
    toasts,
    notify,
    dismissToast,
    integrations,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
