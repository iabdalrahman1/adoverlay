import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import dotenv from 'dotenv';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Security headers (no X-Frame-Options because AI Studio preview runs inside an iframe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// In-memory state stores for real-time WebSocket hub, OTP challenges, and OBS scene cache
interface OtpEntry {
  codeHash: string;
  salt: string;
  expiresAt: number;
  cooldownUntil: number;
  attempts: number;
}

interface RoomClient {
  ws: WebSocket;
  roomId: string;
  clientId: string;
}

const otpStore = new Map<string, OtpEntry>();
const roomClients = new Map<string, Set<RoomClient>>();
const sceneCache = new Map<string, { overlayType: string; config: Record<string, unknown>; updatedAt: string }>();
const recentEventsCache = new Map<string, Array<Record<string, unknown>>>();

interface ActiveTikTokSession {
  connection: TikTokLiveConnection;
  username: string;
  connectedAt: string;
  title: string | null;
  viewers: number;
}

interface UserEventTotals {
  comments: number;
  likes: number;
  shares: number;
  gifts: number;
  giftAmount: number;
  follows: number;
  joins: number;
  other: number;
}

interface UserActivityRecord {
  username: string;
  avatar?: string;
  totals: UserEventTotals;
  events: Array<Record<string, unknown>>;
}

const activeTikTokRooms = new Map<string, ActiveTikTokSession>();
const roomTotals = new Map<string, { totalLikes: number; totalShares: number }>();
const roomUserActivity = new Map<string, Map<string, UserActivityRecord>>();
const roomSeenEventIds = new Map<string, Set<string>>();

function normalizeUserKey(username: string): string {
  return username.trim().toLowerCase();
}

function getRoomTotals(roomId: string): { totalLikes: number; totalShares: number } {
  let entry = roomTotals.get(roomId);
  if (!entry) {
    entry = { totalLikes: 0, totalShares: 0 };
    roomTotals.set(roomId, entry);
  }
  return entry;
}

function recordRoomUserEvent(roomId: string, event: Record<string, unknown>): boolean {
  const id = String(event.id || '');
  let seen = roomSeenEventIds.get(roomId);
  if (!seen) {
    seen = new Set();
    roomSeenEventIds.set(roomId, seen);
  }
  if (id && seen.has(id)) return false;
  if (id) {
    seen.add(id);
    if (seen.size > 5000) {
      const oldest = seen.values().next().value;
      if (oldest) seen.delete(oldest);
    }
  }

  const rawUsername = String(event.username || 'Viewer').trim() || 'Viewer';
  const userKey = normalizeUserKey(rawUsername);
  let usersMap = roomUserActivity.get(roomId);
  if (!usersMap) {
    usersMap = new Map();
    roomUserActivity.set(roomId, usersMap);
  }
  let rec = usersMap.get(userKey);
  if (!rec) {
    rec = {
      username: rawUsername,
      avatar: typeof event.avatar === 'string' && event.avatar ? event.avatar : undefined,
      totals: {
        comments: 0,
        likes: 0,
        shares: 0,
        gifts: 0,
        giftAmount: 0,
        follows: 0,
        joins: 0,
        other: 0,
      },
      events: [],
    };
    usersMap.set(userKey, rec);
    // Bound max tracked users per room to prevent unbounded memory growth
    if (usersMap.size > 1500) {
      const oldestUser = usersMap.keys().next().value;
      if (oldestUser) usersMap.delete(oldestUser);
    }
  } else {
    if (typeof event.avatar === 'string' && event.avatar) {
      rec.avatar = event.avatar;
    }
  }

  const type = String(event.type || 'special');
  const amount = typeof event.amount === 'number' && Number.isFinite(event.amount) && event.amount > 0 ? event.amount : 1;
  if (type === 'comment') rec.totals.comments += 1;
  else if (type === 'like') rec.totals.likes += amount;
  else if (type === 'share') rec.totals.shares += amount;
  else if (type === 'gift') {
    rec.totals.gifts += 1;
    rec.totals.giftAmount += typeof event.amount === 'number' && event.amount > 0 ? event.amount : 0;
  } else if (type === 'follow') rec.totals.follows += 1;
  else if (type === 'join') rec.totals.joins += 1;
  else rec.totals.other += 1;

  rec.events.unshift(event);
  if (rec.events.length > 300) rec.events.pop();
  return true;
}

function getActiveSessionSnapshot(roomId: string) {
  const s = activeTikTokRooms.get(roomId);
  if (!s) return null;
  return {
    connected: true,
    platform: 'tiktok' as const,
    username: s.username,
    title: s.title,
    viewers: s.viewers,
    connectedAt: s.connectedAt,
  };
}

function broadcastRoomTotals(roomId: string) {
  const t = getRoomTotals(roomId);
  broadcastToRoom(roomId, {
    type: 'stream:stats',
    roomId,
    totalLikes: t.totalLikes,
    totalShares: t.totalShares,
  });
}

function extractAvatarUrl(raw: unknown): string | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'string' && raw.startsWith('http')) return raw;
  if (Array.isArray(raw)) {
    const first = raw.find((x) => typeof x === 'string' && x.startsWith('http'));
    return first;
  }
  if (typeof raw === 'object') {
    const obj = raw as { urlList?: unknown[]; url?: unknown[] };
    const list = Array.isArray(obj.urlList) ? obj.urlList : Array.isArray(obj.url) ? obj.url : [];
    const first = list.find((x): x is string => typeof x === 'string' && x.startsWith('http'));
    return first;
  }
  return undefined;
}

function extractTikTokUser(raw: unknown): { username: string; avatar?: string } {
  const u = (raw && typeof raw === 'object' ? raw : {}) as {
    nickname?: string;
    uniqueId?: string;
    displayId?: string;
    profilePictureUrl?: string;
    avatarThumb?: unknown;
    avatarMedium?: unknown;
    avatarLarge?: unknown;
    profilePicture?: unknown;
  };
  const username =
    String(u.nickname || u.uniqueId || u.displayId || 'Viewer').trim().slice(0, 80) || 'Viewer';
  const avatar =
    extractAvatarUrl(u.profilePictureUrl) ||
    extractAvatarUrl(u.avatarThumb) ||
    extractAvatarUrl(u.avatarMedium) ||
    extractAvatarUrl(u.avatarLarge) ||
    extractAvatarUrl(u.profilePicture);
  return { username, avatar };
}

function extractTikTokMsgId(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as { msgId?: string | number; common?: { msgId?: string | number } };
  const val = d.common?.msgId ?? d.msgId;
  return val !== undefined && val !== null && String(val).length > 0 ? String(val) : null;
}

function pushAndBroadcastEvent(roomId: string, event: Record<string, unknown>): boolean {
  const id = String(event.id || crypto.randomUUID());
  const normalized = { ...event, id };
  const isNew = recordRoomUserEvent(roomId, normalized);
  const list = recentEventsCache.get(roomId) || [];
  if (!list.some((item) => item.id === id)) {
    list.unshift(normalized);
    if (list.length > 200) list.pop();
    recentEventsCache.set(roomId, list);
  }
  broadcastToRoom(roomId, { type: 'stream:event', roomId, event: normalized });
  return isNew;
}

function stopTikTokRoom(roomId: string) {
  const existing = activeTikTokRooms.get(roomId);
  if (!existing) return;
  activeTikTokRooms.delete(roomId);
  try {
    existing.connection.removeAllListeners();
    existing.connection.disconnect();
  } catch {
    // ignore disconnect cleanup errors
  }
}

function hashOtp(code: string, salt: string): string {
  return crypto.scryptSync(code, salt, 32).toString('hex');
}

function safeId(value: string): boolean {
  return /^[a-zA-Z0-9_\-]{1,128}$/.test(value);
}

function broadcastToRoom(roomId: string, message: Record<string, unknown>, exclude?: WebSocket) {
  const clients = roomClients.get(roomId);
  if (!clients) return;
  const payload = JSON.stringify(message);
  for (const client of clients) {
    if (client.ws !== exclude && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'TikOverlay', timestamp: new Date().toISOString() });
});

// Honest integration availability check (never fakes live external tokens)
app.get('/api/integrations/status', (_req, res) => {
  res.json({
    obsWebSocket: { configured: true, mode: 'live' },
    kickPublicLookup: { configured: true, mode: 'live' },
    tiktokLiveOfficial: {
      configured: Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET),
      mode: process.env.TIKTOK_CLIENT_KEY ? 'live' : 'unconfigured',
    },
    streamlabsOAuth: {
      configured: Boolean(process.env.STREAMLABS_CLIENT_ID && process.env.STREAMLABS_CLIENT_SECRET),
      mode: process.env.STREAMLABS_CLIENT_ID ? 'live' : 'unconfigured',
    },
    emailSmtp: {
      configured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      mode: process.env.SMTP_HOST ? 'live' : 'preview',
    },
  });
});

// Request 6-digit OTP verification code
const otpRequestSchema = z.object({
  email: z.string().email().max(160),
});

app.post('/api/otp/request', (req, res) => {
  const parsed = otpRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid email address.' });
  }
  const email = parsed.data.email.trim().toLowerCase();
  const now = Date.now();
  const existing = otpStore.get(email);
  if (existing && existing.cooldownUntil > now) {
    const remainingSec = Math.ceil((existing.cooldownUntil - now) / 1000);
    return res.status(429).json({
      error: `Please wait ${remainingSec} seconds before requesting another code.`,
      cooldownSec: remainingSec,
    });
  }

  const code = String(crypto.randomInt(100000, 999999));
  const salt = crypto.randomBytes(16).toString('hex');
  otpStore.set(email, {
    codeHash: hashOtp(code, salt),
    salt,
    expiresAt: now + 5 * 60 * 1000,
    cooldownUntil: now + 60 * 1000,
    attempts: 0,
  });

  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
  return res.json({
    ok: true,
    expiresInSec: 300,
    cooldownSec: 60,
    deliveryMode: smtpConfigured ? 'email' : 'preview',
    // Only expose previewCode when no external SMTP provider is configured
    ...(smtpConfigured ? {} : { previewCode: code }),
  });
});

// Verify 6-digit OTP code
const otpVerifySchema = z.object({
  email: z.string().email().max(160),
  code: z.string().regex(/^\d{6}$/),
});

app.post('/api/otp/verify', (req, res) => {
  const parsed = otpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Enter a valid email and 6-digit verification code.' });
  }
  const email = parsed.data.email.trim().toLowerCase();
  const entry = otpStore.get(email);
  if (!entry) {
    return res.status(404).json({ error: 'No active verification code found. Request a new code.' });
  }
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(email);
    return res.status(410).json({ error: 'Verification code expired. Request a new code.' });
  }
  if (entry.attempts >= 5) {
    otpStore.delete(email);
    return res.status(429).json({ error: 'Too many failed attempts. Request a new code.' });
  }

  const candidateHash = hashOtp(parsed.data.code, entry.salt);
  const valid =
    candidateHash.length === entry.codeHash.length &&
    crypto.timingSafeEqual(Buffer.from(candidateHash, 'hex'), Buffer.from(entry.codeHash, 'hex'));

  if (!valid) {
    entry.attempts += 1;
    return res.status(400).json({ error: 'Incorrect verification code. Please try again.' });
  }

  otpStore.delete(email);
  const sessionToken = crypto.randomBytes(24).toString('hex');
  return res.json({
    ok: true,
    verified: true,
    email,
    sessionToken,
  });
});

// Real public Kick channel lookup (strictly sanitized username, no fake fallback live counts)
app.get('/api/stream/kick/:username', async (req, res) => {
  const raw = String(req.params.username || '').trim().replace(/^@/, '');
  if (!/^[a-zA-Z0-9_\-]{2,40}$/.test(raw)) {
    return res.status(400).json({ error: 'Invalid Kick username format.' });
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(raw)}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TikOverlay-StatusCheck/1.0',
      },
    });
    clearTimeout(timer);

    if (!resp.ok) {
      return res.json({
        connected: false,
        status: resp.status === 404 ? 'not_found' : 'unavailable',
        username: raw,
        title: null,
        viewers: 0,
        isLive: false,
        lastUpdated: new Date().toISOString(),
        message:
          resp.status === 404
            ? 'Channel not found on Kick.'
            : `Kick API returned HTTP ${resp.status}. Live telemetry unavailable.`,
      });
    }

    const data = (await resp.json()) as {
      livestream?: { session_title?: string; viewer_count?: number; is_live?: boolean } | null;
      user?: { username?: string; profile_pic?: string | null };
    };
    const isLive = Boolean(data.livestream && data.livestream.is_live !== false);
    return res.json({
      connected: true,
      status: isLive ? 'live' : 'offline',
      username: data.user?.username || raw,
      title: data.livestream?.session_title || null,
      viewers: typeof data.livestream?.viewer_count === 'number' ? data.livestream.viewer_count : 0,
      isLive,
      lastUpdated: new Date().toISOString(),
    });
  } catch {
    return res.json({
      connected: false,
      status: 'unavailable',
      username: raw,
      title: null,
      viewers: 0,
      isLive: false,
      lastUpdated: new Date().toISOString(),
      message: 'Could not reach Kick public API from this environment.',
    });
  }
});

interface LiveCheckResult {
  connected: boolean;
  isLive: boolean;
  status: 'live' | 'offline' | 'not_found' | 'unavailable';
  platform: 'kick' | 'tiktok';
  username: string;
  title: string | null;
  viewers: number;
  lastUpdated: string;
  message?: string;
}

async function checkKickChannel(username: string): Promise<LiveCheckResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(username)}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    });
    clearTimeout(timer);
    if (resp.status === 404) {
      return {
        connected: false,
        isLive: false,
        status: 'not_found',
        platform: 'kick',
        username,
        title: null,
        viewers: 0,
        lastUpdated: new Date().toISOString(),
        message: 'Channel not found on Kick.',
      };
    }
    if (!resp.ok) {
      return {
        connected: false,
        isLive: false,
        status: 'unavailable',
        platform: 'kick',
        username,
        title: null,
        viewers: 0,
        lastUpdated: new Date().toISOString(),
        message: `Kick API returned HTTP ${resp.status}.`,
      };
    }
    const data = (await resp.json()) as {
      livestream?: { session_title?: string; viewer_count?: number; is_live?: boolean } | null;
      user?: { username?: string };
    };
    const isLive = Boolean(data.livestream && data.livestream.is_live !== false);
    return {
      connected: isLive,
      isLive,
      status: isLive ? 'live' : 'offline',
      platform: 'kick',
      username: data.user?.username || username,
      title: data.livestream?.session_title || null,
      viewers: typeof data.livestream?.viewer_count === 'number' ? data.livestream.viewer_count : 0,
      lastUpdated: new Date().toISOString(),
      message: isLive ? undefined : 'Channel is currently offline on Kick.',
    };
  } catch {
    clearTimeout(timer);
    return {
      connected: false,
      isLive: false,
      status: 'unavailable',
      platform: 'kick',
      username,
      title: null,
      viewers: 0,
      lastUpdated: new Date().toISOString(),
      message: 'Could not reach Kick from this environment.',
    };
  }
}

async function checkTikTokChannel(username: string): Promise<LiveCheckResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const resp = await fetch(`https://www.tiktok.com/@${encodeURIComponent(username)}/live`, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'ar,en-US;q=0.9,en;q=0.8',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    clearTimeout(timer);
    if (resp.status === 404) {
      return {
        connected: false,
        isLive: false,
        status: 'not_found',
        platform: 'tiktok',
        username,
        title: null,
        viewers: 0,
        lastUpdated: new Date().toISOString(),
        message: 'Account not found on TikTok.',
      };
    }
    if (!resp.ok) {
      return {
        connected: false,
        isLive: false,
        status: 'unavailable',
        platform: 'tiktok',
        username,
        title: null,
        viewers: 0,
        lastUpdated: new Date().toISOString(),
        message: `TikTok returned HTTP ${resp.status}.`,
      };
    }
    const html = await resp.text();
    // Parse real TikTok SIGI_STATE or __UNIVERSAL_DATA_FOR_REHYDRATION__ JSON if present
    const sigiMatch =
      html.match(/<script id="SIGI_STATE" type="application\/json">([\s\S]*?)<\/script>/) ||
      html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application\/json">([\s\S]*?)<\/script>/);

    if (sigiMatch?.[1]) {
      try {
        const parsed = JSON.parse(sigiMatch[1]) as Record<string, unknown>;
        const liveRoomObj =
          ((parsed as { LiveRoom?: { liveRoomUserInfo?: { liveRoom?: Record<string, unknown>; user?: Record<string, unknown> } } }).LiveRoom
            ?.liveRoomUserInfo?.liveRoom) ||
          ((parsed as { __DEFAULT_SCOPE__?: { 'webapp.live-detail'?: { liveRoomInfo?: Record<string, unknown> } } }).__DEFAULT_SCOPE__?.[
            'webapp.live-detail'
          ]?.liveRoomInfo);

        if (liveRoomObj) {
          // TikTok liveRoom.status === 2 means actively LIVE; 4 means ended/offline
          const roomStatus = Number(liveRoomObj.status);
          const isLive = roomStatus === 2;
          const title = typeof liveRoomObj.title === 'string' ? liveRoomObj.title : null;
          const stats = liveRoomObj.liveRoomStats as { userCount?: number } | undefined;
          const viewers =
            typeof stats?.userCount === 'number'
              ? stats.userCount
              : typeof liveRoomObj.userCount === 'number'
                ? liveRoomObj.userCount
                : 0;
          return {
            connected: isLive,
            isLive,
            status: isLive ? 'live' : 'offline',
            platform: 'tiktok',
            username,
            title,
            viewers,
            lastUpdated: new Date().toISOString(),
            message: isLive ? undefined : 'Account is currently offline on TikTok.',
          };
        }
      } catch {
        // fall through to status-marker inspection below
      }
    }

    // Fallback check against explicit JSON liveRoom status markers inside HTML
    const statusMatch = html.match(/"liveRoom"\s*:\s*\{[^}]*"status"\s*:\s*(\d+)/);
    if (statusMatch?.[1]) {
      const isLive = statusMatch[1] === '2';
      const titleMatch = html.match(/"liveRoom"\s*:\s*\{[^}]*"title"\s*:\s*"([^"]*)"/);
      const viewersMatch = html.match(/"userCount"\s*:\s*(\d+)/);
      return {
        connected: isLive,
        isLive,
        status: isLive ? 'live' : 'offline',
        platform: 'tiktok',
        username,
        title: titleMatch?.[1] || null,
        viewers: viewersMatch?.[1] ? Number(viewersMatch[1]) : 0,
        lastUpdated: new Date().toISOString(),
        message: isLive ? undefined : 'Account is currently offline on TikTok.',
      };
    }

    return {
      connected: false,
      isLive: false,
      status: 'unavailable',
      platform: 'tiktok',
      username,
      title: null,
      viewers: 0,
      lastUpdated: new Date().toISOString(),
      message: 'TikTok did not expose live room status to this environment.',
    };
  } catch {
    clearTimeout(timer);
    return {
      connected: false,
      isLive: false,
      status: 'unavailable',
      platform: 'tiktok',
      username,
      title: null,
      viewers: 0,
      lastUpdated: new Date().toISOString(),
      message: 'Could not reach TikTok live check from this environment.',
    };
  }
}

// Unified live-stream verification endpoint used by the Dashboard Connect bar
app.get('/api/stream/check', async (req, res) => {
  const raw = String(req.query.username || '').trim().replace(/^@/, '');
  const platform = String(req.query.platform || 'auto').toLowerCase();
  if (!/^[a-zA-Z0-9_.\-]{2,40}$/.test(raw)) {
    return res.status(400).json({ error: 'Invalid stream username format.' });
  }

  if (platform === 'kick') {
    const result = await checkKickChannel(raw);
    return res.json(result);
  }
  if (platform === 'tiktok') {
    const result = await checkTikTokChannel(raw);
    return res.json(result);
  }

  // auto: check both Kick and TikTok in parallel, preferring live > offline > not_found > unavailable
  const [kickRes, tiktokRes] = await Promise.all([checkKickChannel(raw), checkTikTokChannel(raw)]);
  if (tiktokRes.isLive) return res.json(tiktokRes);
  if (kickRes.isLive) return res.json(kickRes);
  if (tiktokRes.status === 'offline') return res.json(tiktokRes);
  if (kickRes.status === 'offline') return res.json(kickRes);
  if (kickRes.status === 'not_found' && tiktokRes.status === 'not_found') return res.json(tiktokRes);
  return res.json(tiktokRes.status === 'unavailable' ? kickRes.status === 'unavailable' ? tiktokRes : kickRes : tiktokRes);
});

const tiktokConnectSchema = z.object({
  roomId: z.string().min(1).max(128),
  username: z.string().min(2).max(40),
});

// Real TikTok LIVE room connector — streams comments, likes (tap), joins, follows, gifts & viewers over /ws
app.post('/api/stream/tiktok/connect', async (req, res) => {
  const parsed = tiktokConnectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ ok: false, status: 'unavailable', error: 'Invalid roomId or username.' });
  }
  const roomId = parsed.data.roomId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) || 'default';
  const username = parsed.data.username.trim().replace(/^@/, '');
  if (!/^[a-zA-Z0-9_.\-]{2,40}$/.test(username)) {
    return res.status(400).json({ ok: false, status: 'unavailable', error: 'Invalid TikTok username format.' });
  }

  // Stop previous session for this room before connecting to the new one
  stopTikTokRoom(roomId);

  const connection = new TikTokLiveConnection(username, {
    processInitialData: true,
    enableExtendedGiftInfo: true,
  });

  const makeEventId = (prefix: string) =>
    `tt-${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;

  connection.on(WebcastEvent.CHAT, (data: unknown) => {
    const d = data as { user?: unknown; comment?: string; content?: string };
    const { username: uName, avatar } = extractTikTokUser(d.user);
    const comment = String(d.comment ?? d.content ?? '').trim().slice(0, 400);
    if (!comment) return;
    const msgId = extractTikTokMsgId(data);
    pushAndBroadcastEvent(roomId, {
      id: msgId ? `tt-chat-${msgId}` : makeEventId('chat'),
      type: 'comment',
      username: uName,
      avatar,
      message: comment,
      source: 'chat',
      timestamp: new Date().toISOString(),
    });
  });

  connection.on(WebcastEvent.LIKE, (data: unknown) => {
    const d = data as {
      user?: unknown;
      likeCount?: number;
      like_count?: number;
      count?: number;
      totalLikeCount?: number;
      total_like_count?: number;
      total?: number;
    };
    const { username: uName, avatar } = extractTikTokUser(d.user);
    const count = Number(d.likeCount ?? d.like_count ?? d.count) > 0
      ? Number(d.likeCount ?? d.like_count ?? d.count)
      : 1;
    const reportedTotal = Number(d.totalLikeCount ?? d.total_like_count ?? d.total ?? 0);
    const totals = getRoomTotals(roomId);
    totals.totalLikes =
      reportedTotal > 0 ? Math.max(totals.totalLikes, reportedTotal) : totals.totalLikes + count;
    pushAndBroadcastEvent(roomId, {
      id: makeEventId('like'),
      type: 'like',
      username: uName,
      avatar,
      amount: count,
      message: `أرسل ${count.toLocaleString()} تكبيس · إجمالي البث ${totals.totalLikes.toLocaleString()}`,
      source: 'chat',
      timestamp: new Date().toISOString(),
    });
    broadcastRoomTotals(roomId);
  });

  connection.on(WebcastEvent.MEMBER, (data: unknown) => {
    const d = data as { user?: unknown };
    const { username: uName, avatar } = extractTikTokUser(d.user);
    const msgId = extractTikTokMsgId(data);
    pushAndBroadcastEvent(roomId, {
      id: msgId ? `tt-join-${msgId}` : makeEventId('join'),
      type: 'join',
      username: uName,
      avatar,
      message: 'انضم إلى البث',
      source: 'chat',
      timestamp: new Date().toISOString(),
    });
  });

  const emitFollowEvent = (data: unknown) => {
    const d = data as { user?: unknown };
    const { username: uName, avatar } = extractTikTokUser(d.user);
    const msgId = extractTikTokMsgId(data);
    pushAndBroadcastEvent(roomId, {
      id: msgId ? `tt-follow-${msgId}` : makeEventId('follow'),
      type: 'follow',
      username: uName,
      avatar,
      message: 'بدأ بمتابعة الحساب',
      source: 'chat',
      timestamp: new Date().toISOString(),
    });
  };

  const emitShareEvent = (data: unknown) => {
    const d = data as { user?: unknown };
    const { username: uName, avatar } = extractTikTokUser(d.user);
    const msgId = extractTikTokMsgId(data);
    const id = msgId ? `tt-share-${msgId}` : makeEventId('share');
    const list = recentEventsCache.get(roomId) || [];
    const isDuplicate = list.some((item) => item.id === id);
    if (!isDuplicate) {
      const totals = getRoomTotals(roomId);
      totals.totalShares += 1;
      pushAndBroadcastEvent(roomId, {
        id,
        type: 'share',
        username: uName,
        avatar,
        amount: 1,
        message: `شارك البث المباشر · إجمالي الشير ${totals.totalShares.toLocaleString()}`,
        source: 'chat',
        timestamp: new Date().toISOString(),
      });
      broadcastRoomTotals(roomId);
    }
  };

  connection.on(WebcastEvent.FOLLOW, emitFollowEvent);
  connection.on(WebcastEvent.SHARE, emitShareEvent);

  // Catch regional/localized WebcastSocialMessage follows & shares whose displayText.key misses "follow"/"share"
  connection.on(WebcastEvent.SOCIAL, (data: unknown) => {
    const d = data as {
      action?: string | number;
      displayType?: string;
      common?: { displayText?: { key?: string; defaultPattern?: string } };
    };
    const key = `${d.displayType || ''} ${d.common?.displayText?.key || ''} ${d.common?.displayText?.defaultPattern || ''}`.toLowerCase();
    const actionStr = String(d.action || '');
    if (key.includes('follow') || key.includes('متابع') || actionStr === '1') {
      emitFollowEvent(data);
    } else if (key.includes('share') || key.includes('مشارك') || actionStr === '3') {
      emitShareEvent(data);
    }
  });

  connection.on(WebcastEvent.GIFT, (data: unknown) => {
    const d = data as {
      user?: unknown;
      giftType?: number;
      repeatEnd?: boolean | number;
      repeatCount?: number;
      diamondCount?: number;
      giftName?: string;
      giftDetails?: { giftType?: number; giftName?: string; diamondCount?: number };
      extendedGiftInfo?: { name?: string; diamond_count?: number };
    };
    const gType = Number(d.giftDetails?.giftType ?? d.giftType ?? 0);
    const isRepeatEnd = Boolean(d.repeatEnd);
    // Skip ongoing streak ticks so we emit a single final gift count when streak ends
    if (gType === 1 && !isRepeatEnd) return;
    const { username: uName, avatar } = extractTikTokUser(d.user);
    const repeat = Number(d.repeatCount) > 0 ? Number(d.repeatCount) : 1;
    const unitDiamonds = Number(
      d.giftDetails?.diamondCount ?? d.diamondCount ?? d.extendedGiftInfo?.diamond_count ?? 0
    );
    const totalDiamonds = unitDiamonds * repeat;
    const giftName = String(
      d.giftDetails?.giftName || d.giftName || d.extendedGiftInfo?.name || 'Gift'
    ).trim();
    const msgId = extractTikTokMsgId(data);
    pushAndBroadcastEvent(roomId, {
      id: msgId ? `tt-gift-${msgId}` : makeEventId('gift'),
      type: 'gift',
      username: uName,
      avatar,
      amount: totalDiamonds > 0 ? totalDiamonds : repeat,
      message: totalDiamonds > 0 ? `${giftName} ×${repeat} (${totalDiamonds.toLocaleString()} 💎)` : `${giftName} ×${repeat}`,
      source: 'chat',
      timestamp: new Date().toISOString(),
    });
  });

  connection.on(WebcastEvent.ROOM_USER, (data: unknown) => {
    const d = data as { viewerCount?: number };
    if (typeof d.viewerCount === 'number' && Number.isFinite(d.viewerCount)) {
      const sess = activeTikTokRooms.get(roomId);
      if (sess) sess.viewers = d.viewerCount;
      broadcastToRoom(roomId, { type: 'stream:viewers', roomId, viewers: d.viewerCount });
    }
  });

  connection.on(WebcastEvent.STREAM_END, () => {
    stopTikTokRoom(roomId);
    broadcastToRoom(roomId, {
      type: 'stream:status',
      roomId,
      status: 'offline',
      platform: 'tiktok',
      username,
    });
  });

  connection.on(ControlEvent.DISCONNECTED, () => {
    if (activeTikTokRooms.get(roomId)?.connection === connection) {
      activeTikTokRooms.delete(roomId);
      broadcastToRoom(roomId, {
        type: 'stream:status',
        roomId,
        status: 'offline',
        platform: 'tiktok',
        username,
      });
    }
  });

  connection.on(ControlEvent.ERROR, () => {
    // Non-fatal socket errors are handled cleanly without crashing the server
  });

  try {
    const state = await Promise.race([
      connection.connect(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('TikTok LIVE connection timed out.')), 12000)
      ),
    ]);

    const rawInitState = state as { viewerCount?: number; roomInfo?: { title?: string } };
    activeTikTokRooms.set(roomId, {
      connection,
      username,
      connectedAt: new Date().toISOString(),
      title: rawInitState.roomInfo?.title || null,
      viewers: typeof rawInitState.viewerCount === 'number' ? rawInitState.viewerCount : 0,
    });

    const roomState = state as {
      roomId?: string;
      viewerCount?: number;
      roomInfo?: {
        title?: string;
        like_count?: number;
        likeCount?: number;
        share_count?: number;
        shareCount?: number;
        stats?: {
          likeCount?: number;
          like_count?: number;
          shareCount?: number;
          share_count?: number;
          total_user?: number;
        };
      };
    };
    const initialLikes = Number(
      roomState.roomInfo?.stats?.likeCount ??
        roomState.roomInfo?.stats?.like_count ??
        roomState.roomInfo?.likeCount ??
        roomState.roomInfo?.like_count ??
        0
    );
    const initialShares = Number(
      roomState.roomInfo?.stats?.shareCount ??
        roomState.roomInfo?.stats?.share_count ??
        roomState.roomInfo?.shareCount ??
        roomState.roomInfo?.share_count ??
        0
    );
    roomTotals.set(roomId, {
      totalLikes: Number.isFinite(initialLikes) && initialLikes > 0 ? initialLikes : 0,
      totalShares: Number.isFinite(initialShares) && initialShares > 0 ? initialShares : 0,
    });
    broadcastRoomTotals(roomId);
    const totals = getRoomTotals(roomId);
    return res.json({
      ok: true,
      connected: true,
      isLive: true,
      status: 'live',
      platform: 'tiktok',
      username,
      roomId: roomState.roomId || roomId,
      title: roomState.roomInfo?.title || null,
      viewers: typeof roomState.viewerCount === 'number' ? roomState.viewerCount : 0,
      totalLikes: totals.totalLikes,
      totalShares: totals.totalShares,
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    try {
      connection.removeAllListeners();
      connection.disconnect();
    } catch {
      // ignore
    }
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isOffline = /offline|not.*live|LIVE has ended|isn't online/i.test(rawMsg);
    const isNotFound = /not found|user.*exist|404/i.test(rawMsg);
    return res.json({
      ok: false,
      connected: false,
      isLive: false,
      status: isOffline ? 'offline' : isNotFound ? 'not_found' : 'unavailable',
      platform: 'tiktok',
      username,
      title: null,
      viewers: 0,
      lastUpdated: new Date().toISOString(),
      message: rawMsg.slice(0, 180),
    });
  }
});

app.post('/api/stream/tiktok/disconnect', (req, res) => {
  const roomId = String(req.body?.roomId || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  if (roomId) stopTikTokRoom(roomId);
  return res.json({ ok: true });
});

// Active live session lookup so page refreshes restore the running connection seamlessly
app.get('/api/stream/session', (req, res) => {
  const roomId = String(req.query.roomId || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  if (!roomId || !safeId(roomId)) {
    return res.status(400).json({ ok: false, error: 'Invalid roomId.' });
  }
  const totals = getRoomTotals(roomId);
  return res.json({
    ok: true,
    roomId,
    activeSession: getActiveSessionSnapshot(roomId),
    totalLikes: totals.totalLikes,
    totalShares: totals.totalShares,
  });
});

// Per-user full event history & authoritative totals for a room
app.get('/api/stream/user-events', (req, res) => {
  const roomId = String(req.query.roomId || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  const rawUsername = String(req.query.username || '').trim().slice(0, 80);
  if (!roomId || !safeId(roomId) || !rawUsername) {
    return res.status(400).json({ ok: false, error: 'Invalid roomId or username.' });
  }
  const usersMap = roomUserActivity.get(roomId);
  const rec = usersMap?.get(normalizeUserKey(rawUsername));
  if (!rec) {
    return res.json({
      ok: true,
      username: rawUsername,
      avatar: null,
      totals: {
        comments: 0,
        likes: 0,
        shares: 0,
        gifts: 0,
        giftAmount: 0,
        follows: 0,
        joins: 0,
        other: 0,
      },
      events: [],
    });
  }
  return res.json({
    ok: true,
    username: rec.username,
    avatar: rec.avatar || null,
    totals: rec.totals,
    events: rec.events,
  });
});


// Helper: parse "MM:SS" or "HH:MM:SS" into seconds
function parseDurationLabel(label: string): number {
  const parts = label.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

interface YouTubeSearchItem {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  durationSec: number;
  publishedText: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractYouTubeSearchFromHtml(html: string): {
  videos: YouTubeSearchItem[];
  channelNames: string[];
} {
  const match = html.match(
    /(?:var\s+ytInitialData|window\["ytInitialData"\])\s*=\s*(\{[\s\S]*?\});\s*<\/script>/
  );
  if (!match?.[1]) return { videos: [], channelNames: [] };
  try {
    const data = JSON.parse(match[1]) as Record<string, unknown>;
    const contents = (
      data as {
        contents?: {
          twoColumnSearchResultsRenderer?: {
            primaryContents?: {
              sectionListRenderer?: {
                contents?: Array<{
                  itemSectionRenderer?: {
                    contents?: Array<{
                      videoRenderer?: {
                        videoId?: string;
                        title?: { runs?: Array<{ text?: string }> };
                        ownerText?: { runs?: Array<{ text?: string }> };
                        longBylineText?: { runs?: Array<{ text?: string }> };
                        lengthText?: { simpleText?: string };
                        publishedTimeText?: { simpleText?: string };
                      };
                      channelRenderer?: {
                        title?: { simpleText?: string };
                      };
                    }>;
                  };
                }>;
              };
            };
          };
        };
      }
    )?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents;

    if (!Array.isArray(contents)) return { videos: [], channelNames: [] };
    const withDuration: YouTubeSearchItem[] = [];
    const withoutDuration: YouTubeSearchItem[] = [];
    const channelNames: string[] = [];
    const seen = new Set<string>();

    for (const section of contents) {
      const items = section?.itemSectionRenderer?.contents;
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        const chTitle = item?.channelRenderer?.title?.simpleText?.trim();
        if (chTitle && !channelNames.includes(chTitle)) {
          channelNames.push(chTitle);
        }

        const v = item?.videoRenderer;
        if (!v?.videoId || !/^[a-zA-Z0-9_\-]{11}$/.test(v.videoId)) continue;
        if (seen.has(v.videoId)) continue;
        const title = v.title?.runs?.map((r) => r.text || '').join('').trim() || '';
        if (!title) continue;
        const channelTitle =
          v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || 'YouTube';
        const lengthLabel = v.lengthText?.simpleText || '';
        const publishedText = v.publishedTimeText?.simpleText || '';
        seen.add(v.videoId);
        const entry: YouTubeSearchItem = {
          videoId: v.videoId,
          title,
          channelTitle,
          thumbnail: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
          durationSec: lengthLabel ? parseDurationLabel(lengthLabel) : 0,
          publishedText,
        };
        if (lengthLabel) {
          if (withDuration.length < 6) withDuration.push(entry);
        } else {
          withoutDuration.push(entry);
        }
      }
    }
    return {
      videos: withDuration.length > 0 ? withDuration : withoutDuration.slice(0, 6),
      channelNames,
    };
  } catch {
    return { videos: [], channelNames: [] };
  }
}

async function fetchYouTubeHtmlSearch(
  searchQuery: string,
  sortByLatest: boolean,
  signal: AbortSignal
): Promise<{ videos: YouTubeSearchItem[]; channelNames: string[] } | null> {
  const ytUrl = new URL('https://www.youtube.com/results');
  ytUrl.searchParams.set('search_query', searchQuery);
  if (sortByLatest) {
    ytUrl.searchParams.set('sp', 'CAI=');
  }
  const htmlResp = await fetch(ytUrl.toString(), {
    signal,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'ar,en-US;q=0.9,en;q=0.8',
    },
  });
  if (!htmlResp.ok) return null;
  const html = await htmlResp.text();
  return extractYouTubeSearchFromHtml(html);
}

function isArtistOnlyQuery(
  rawQuery: string,
  videos: YouTubeSearchItem[],
  channelNames: string[]
): boolean {
  const normQ = normalizeSearchText(rawQuery);
  const words = normQ.split(' ').filter(Boolean);
  if (!normQ || normQ.length < 3 || words.length > 4) return false;

  const exactChannelMatch = channelNames.some((ch) => {
    const nCh = normalizeSearchText(ch);
    return nCh === normQ || nCh.replace(/\s*(official|music|tv|vevo|channel)\s*/g, '').trim() === normQ;
  });
  if (exactChannelMatch) return true;

  // Also detect when multiple top results belong to a channel matching the entire query
  const matchingVideoChannels = videos.filter((v) => {
    const nCh = normalizeSearchText(v.channelTitle);
    return nCh === normQ || (nCh.includes(normQ) && nCh.length <= normQ.length + 12);
  }).length;
  return matchingVideoChannels >= 2;
}

// Search YouTube by unified query (song name, artist+song, or artist-only for latest release)
app.get('/api/youtube/search', async (req, res) => {
  const unifiedQ = String(req.query.q || '').trim().slice(0, 140);
  const song = String(req.query.song || '').trim().slice(0, 120);
  const artist = String(req.query.artist || '').trim().slice(0, 100);
  const rawQuery = unifiedQ || [song, artist].filter(Boolean).join(' ').trim();

  if (!rawQuery) {
    return res.status(400).json({ error: 'Please provide a song name or an artist name.' });
  }

  let latestByArtistOnly = !unifiedQ && !song && Boolean(artist);
  const hasArabic = /[\u0600-\u06FF]/.test(rawQuery);
  const buildLatestQuery = (name: string) =>
    hasArabic ? `${name} اغنية جديدة` : `${name} official audio`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (apiKey) {
      let queryToUse = latestByArtistOnly ? buildLatestQuery(artist) : rawQuery;

      // For unified single-box input, check if the query closely matches a YouTube artist channel
      if (unifiedQ && !latestByArtistOnly && unifiedQ.split(/\s+/).length <= 4) {
        const chUrl = new URL('https://www.googleapis.com/youtube/v3/search');
        chUrl.searchParams.set('part', 'snippet');
        chUrl.searchParams.set('type', 'channel');
        chUrl.searchParams.set('maxResults', '3');
        chUrl.searchParams.set('q', unifiedQ);
        chUrl.searchParams.set('key', apiKey);
        const chResp = await fetch(chUrl.toString(), { signal: controller.signal });
        if (chResp.ok) {
          const chJson = (await chResp.json()) as {
            items?: Array<{ snippet?: { title?: string } }>;
          };
          const normQ = normalizeSearchText(unifiedQ);
          const matchedChannel = (chJson.items || []).some((i) => {
            const nCh = normalizeSearchText(decodeHtmlEntities(i.snippet?.title || ''));
            return nCh === normQ || nCh.replace(/\s*(official|music|tv|vevo|channel)\s*/g, '').trim() === normQ;
          });
          if (matchedChannel) {
            latestByArtistOnly = true;
            queryToUse = buildLatestQuery(unifiedQ);
          }
        }
      }

      const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      apiUrl.searchParams.set('part', 'snippet');
      apiUrl.searchParams.set('type', 'video');
      apiUrl.searchParams.set('videoCategoryId', '10'); // Music
      apiUrl.searchParams.set('maxResults', '6');
      apiUrl.searchParams.set('order', latestByArtistOnly ? 'date' : 'relevance');
      apiUrl.searchParams.set('q', queryToUse);
      apiUrl.searchParams.set('key', apiKey);

      const apiResp = await fetch(apiUrl.toString(), { signal: controller.signal });
      if (apiResp.ok) {
        clearTimeout(timer);
        const json = (await apiResp.json()) as {
          items?: Array<{
            id?: { videoId?: string };
            snippet?: {
              title?: string;
              channelTitle?: string;
              publishedAt?: string;
              thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
            };
          }>;
        };
        const items: YouTubeSearchItem[] = (json.items || [])
          .filter((i) => i.id?.videoId && /^[a-zA-Z0-9_\-]{11}$/.test(i.id.videoId))
          .map((i) => ({
            videoId: i.id!.videoId!,
            title: decodeHtmlEntities(i.snippet?.title || queryToUse),
            channelTitle: decodeHtmlEntities(i.snippet?.channelTitle || artist || 'YouTube'),
            thumbnail:
              i.snippet?.thumbnails?.high?.url ||
              i.snippet?.thumbnails?.medium?.url ||
              `https://i.ytimg.com/vi/${i.id!.videoId!}/hqdefault.jpg`,
            durationSec: 0,
            publishedText: i.snippet?.publishedAt ? i.snippet.publishedAt.slice(0, 10) : '',
          }));
        if (items.length > 0) {
          return res.json({
            ok: true,
            mode: latestByArtistOnly ? 'artist-latest' : 'song',
            query: queryToUse,
            topMatch: items[0],
            results: items,
          });
        }
      }
    }

    // Fallback: public YouTube search HTML parsing
    const initialQuery = latestByArtistOnly ? buildLatestQuery(artist) : rawQuery;
    const initial = await fetchYouTubeHtmlSearch(initialQuery, latestByArtistOnly, controller.signal);

    if (!initial) {
      clearTimeout(timer);
      return res.status(502).json({
        error: 'Could not reach YouTube search right now. Try again shortly.',
      });
    }

    let finalVideos = initial.videos;
    let finalQuery = initialQuery;

    // Smart artist-only detection for single search box
    if (unifiedQ && !latestByArtistOnly && isArtistOnlyQuery(unifiedQ, initial.videos, initial.channelNames)) {
      latestByArtistOnly = true;
      finalQuery = buildLatestQuery(unifiedQ);
      const latestSearch = await fetchYouTubeHtmlSearch(finalQuery, true, controller.signal);
      if (latestSearch && latestSearch.videos.length > 0) {
        finalVideos = latestSearch.videos;
      }
    }

    clearTimeout(timer);

    if (finalVideos.length === 0) {
      return res.status(404).json({
        error: 'No matching YouTube videos found for this query.',
      });
    }

    return res.json({
      ok: true,
      mode: latestByArtistOnly ? 'artist-latest' : 'song',
      query: finalQuery,
      topMatch: finalVideos[0],
      results: finalVideos,
    });
  } catch {
    clearTimeout(timer);
    return res.status(504).json({
      error: 'YouTube search timed out or is unavailable in this environment.',
    });
  }
});


// Save & retrieve public OBS scene/overlay configuration snapshot
const sceneSnapshotSchema = z.object({
  overlayType: z.string().min(1).max(64),
  config: z.record(z.string(), z.unknown()),
});

app.get('/api/scene/:token', (req, res) => {
  const token = String(req.params.token || '');
  if (!safeId(token)) {
    return res.status(400).json({ error: 'Invalid overlay token.' });
  }
  const cached = sceneCache.get(token);
  if (!cached) {
    return res.status(404).json({ error: 'Overlay snapshot not found.' });
  }
  return res.json({ ok: true, token, ...cached });
});

app.post('/api/scene/:token', (req, res) => {
  const token = String(req.params.token || '');
  if (!safeId(token)) {
    return res.status(400).json({ error: 'Invalid overlay token.' });
  }
  const parsed = sceneSnapshotSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid overlay configuration payload.' });
  }
  const record = {
    overlayType: parsed.data.overlayType,
    config: parsed.data.config,
    updatedAt: new Date().toISOString(),
  };
  sceneCache.set(token, record);
  broadcastToRoom(token, {
    type: 'overlay:config',
    token,
    ...record,
  });
  return res.json({ ok: true, token, ...record });
});

// Dispatch a live event to a WebSocket room (used by Actions tester, Chat input, Overlay tester)
const dispatchSchema = z.object({
  roomId: z.string().min(1).max(128),
  event: z.object({
    id: z.string().min(1).max(128),
    type: z.enum(['comment', 'like', 'join', 'gift', 'follow', 'share', 'special', 'goal', 'newyear', 'bot', 'tts']),
    username: z.string().min(1).max(80),
    message: z.string().max(400).default(''),
    amount: z.number().min(0).max(1000000).optional(),
    avatar: z.string().max(500).optional(),
    source: z.enum(['test', 'chat', 'kick', 'streamlabs', 'bot']).default('test'),
    timestamp: z.string().max(64).optional(),
  }),
});

app.post('/api/stream/dispatch', (req, res) => {
  const parsed = dispatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid event payload.' });
  }
  const { roomId } = parsed.data;
  if (!safeId(roomId)) {
    return res.status(400).json({ error: 'Invalid room ID.' });
  }
  const event = {
    ...parsed.data.event,
    timestamp: parsed.data.event.timestamp || new Date().toISOString(),
  };
  const isNew = recordRoomUserEvent(roomId, event);
  const list = recentEventsCache.get(roomId) || [];
  if (!list.some((item) => item.id === event.id)) {
    list.unshift(event);
    if (list.length > 200) list.pop();
    recentEventsCache.set(roomId, list);
  }
  if (isNew) {
    const totals = getRoomTotals(roomId);
    if (event.type === 'like') {
      totals.totalLikes += event.amount || 1;
      broadcastRoomTotals(roomId);
    } else if (event.type === 'share') {
      totals.totalShares += event.amount || 1;
      broadcastRoomTotals(roomId);
    }
  }
  broadcastToRoom(roomId, {
    type: 'stream:event',
    roomId,
    event,
  });
  return res.json({ ok: true, event });
});

// Create HTTP + WebSocket Server on same port (3000)
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  let activeClient: RoomClient | null = null;

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw)) as Record<string, unknown>;
      const type = String(msg.type || '');

      if (type === 'join') {
        const roomId = String(msg.roomId || 'default').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) || 'default';
        const clientId = String(msg.clientId || crypto.randomUUID()).slice(0, 64);
        if (activeClient) {
          roomClients.get(activeClient.roomId)?.delete(activeClient);
        }
        activeClient = { ws, roomId, clientId };
        if (!roomClients.has(roomId)) {
          roomClients.set(roomId, new Set());
        }
        roomClients.get(roomId)!.add(activeClient);

        const initTotals = getRoomTotals(roomId);
        ws.send(
          JSON.stringify({
            type: 'init',
            roomId,
            connectedClients: roomClients.get(roomId)!.size,
            recentEvents: (recentEventsCache.get(roomId) || []).slice(0, 100),
            totalLikes: initTotals.totalLikes,
            totalShares: initTotals.totalShares,
            activeSession: getActiveSessionSnapshot(roomId),
            scene: sceneCache.get(roomId) || null,
          })
        );
        broadcastToRoom(
          roomId,
          {
            type: 'presence',
            roomId,
            connectedClients: roomClients.get(roomId)!.size,
          },
          ws
        );
        return;
      }

      if (!activeClient) return;
      const roomId = activeClient.roomId;

      if (type === 'stream:event' && msg.event && typeof msg.event === 'object') {
        const evt = msg.event as Record<string, unknown>;
        const eventId = String(evt.id || crypto.randomUUID());
        const normalized = {
          id: eventId,
          type: String(evt.type || 'special'),
          username: String(evt.username || 'Viewer').slice(0, 80),
          message: String(evt.message || '').slice(0, 400),
          amount: typeof evt.amount === 'number' ? evt.amount : undefined,
          avatar: typeof evt.avatar === 'string' ? evt.avatar.slice(0, 500) : undefined,
          source: String(evt.source || 'test'),
          timestamp: String(evt.timestamp || new Date().toISOString()),
        };
        const isNew = pushAndBroadcastEvent(roomId, normalized);
        if (isNew) {
          const totals = getRoomTotals(roomId);
          if (normalized.type === 'like') {
            totals.totalLikes += normalized.amount || 1;
            broadcastRoomTotals(roomId);
          } else if (normalized.type === 'share') {
            totals.totalShares += normalized.amount || 1;
            broadcastRoomTotals(roomId);
          }
        }
        return;
      }

      if (type === 'overlay:config' && msg.config && typeof msg.config === 'object') {
        const record = {
          overlayType: String(msg.overlayType || 'scene').slice(0, 64),
          config: msg.config as Record<string, unknown>,
          updatedAt: new Date().toISOString(),
        };
        sceneCache.set(roomId, record);
        broadcastToRoom(roomId, { type: 'overlay:config', token: roomId, ...record }, ws);
        return;
      }

      if (type === 'chat:clear') {
        recentEventsCache.set(roomId, []);
        roomTotals.set(roomId, { totalLikes: 0, totalShares: 0 });
        roomUserActivity.delete(roomId);
        roomSeenEventIds.delete(roomId);
        broadcastToRoom(roomId, { type: 'chat:clear', roomId }, ws);
        broadcastRoomTotals(roomId);
        return;
      }

      if (type === 'chat:pin' || type === 'chat:delete' || type === 'newyear:trigger' || type === 'tts:enqueue') {
        broadcastToRoom(roomId, { ...msg, roomId }, ws);
      }
    } catch {
      // Ignore malformed frames cleanly
    }
  });

  ws.on('close', () => {
    if (activeClient) {
      const set = roomClients.get(activeClient.roomId);
      if (set) {
        set.delete(activeClient);
        broadcastToRoom(activeClient.roomId, {
          type: 'presence',
          roomId: activeClient.roomId,
          connectedClients: set.size,
        });
        if (set.size === 0) {
          roomClients.delete(activeClient.roomId);
        }
      }
    }
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = process.env.TIKOVERLAY_DIST_DIR
    ? path.resolve(process.env.TIKOVERLAY_DIST_DIR)
    : path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const host = process.env.TIKOVERLAY_HOST || '0.0.0.0';
  server.listen(PORT, host, () => {
    console.log(`TikOverlay server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TikOverlay server:', err);
  process.exit(1);
});
