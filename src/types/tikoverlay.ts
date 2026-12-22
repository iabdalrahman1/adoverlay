export type Locale = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light';
export type ConnectionMode = 'cloud' | 'local';
export type StreamPlatform = 'auto' | 'tiktok' | 'kick';
export type PlanId = 'free' | 'monthly' | 'quarterly' | 'yearly';

export interface StreamLiveStatus {
  status: 'idle' | 'checking' | 'live' | 'offline' | 'not_found' | 'unavailable';
  platform?: 'tiktok' | 'kick';
  title?: string | null;
  viewers?: number;
  totalLikes?: number;
  totalShares?: number;
  message?: string;
  lastUpdated?: string;
}

export type PublicRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'profile'
  | 'features'
  | 'pricing'
  | 'alert-store'
  | 'guides'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'support'
  | 'download'
  | 'dashboard'
  | 'admin'
  | 'obs';

export type DashboardSection =
  | 'recordings'
  | 'newyear'
  | 'kick'
  | 'alert-store'
  | 'overlays'
  | 'recent-events'
  | 'statistics'
  | 'top'
  | 'goals'
  | 'actions'
  | 'streamlabs'
  | 'tts'
  | 'chat'
  | 'bot-chat'
  | 'music'
  | 'leaderboard'
  | 'social'
  | 'challenges'
  | 'link-collection'
  | 'account'
  | 'settings';

export type StreamEventType =
  | 'comment'
  | 'like'
  | 'join'
  | 'gift'
  | 'follow'
  | 'share'
  | 'special'
  | 'goal'
  | 'newyear'
  | 'bot'
  | 'tts';

export interface StreamEvent {
  id: string;
  type: StreamEventType;
  username: string;
  message: string;
  amount?: number;
  avatar?: string;
  source: 'test' | 'chat' | 'kick' | 'streamlabs' | 'bot';
  timestamp: string;
  pinned?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  email: string;
  photoURL: string;
  language: Locale;
  timezone: string;
  notificationsEnabled: boolean;
  planId: PlanId;
  planStatus: 'active' | 'canceled' | 'expired';
  planStartedAt?: string;
  planExpiresAt?: string;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export type OverlayType =
  | 'like'
  | 'welcome'
  | 'follow'
  | 'alert'
  | 'top-supporters'
  | 'social'
  | 'fireworks'
  | 'hearts'
  | 'activity';

export interface OverlayConfig {
  id: string;
  type: OverlayType;
  name: string;
  enabled: boolean;
  design: 'glass' | 'minimal' | 'neon' | 'card';
  primaryColor: string;
  secondaryColor: string;
  fontSize: number;
  fontFamily: string;
  position: 'top-left' | 'top-center' | 'top-right' | 'center' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  width: number;
  height: number;
  imageSize: number;
  durationSec: number;
  animationSpeed: number;
  opacity: number;
  soundEffect: 'chime' | 'pop' | 'fanfare' | 'sparkle' | 'none';
}

export interface StreamGoal {
  id: string;
  name: string;
  type: 'likes' | 'followers' | 'comments' | 'viewers' | 'custom';
  current: number;
  target: number;
  mainText: string;
  completeMessage: string;
  barColor: string;
  bgColor: string;
  style: 'sleek' | 'glow' | 'segmented';
  width: number;
  position: string;
  startDate: string;
  endDate: string;
  paused: boolean;
}

export interface StreamActionRule {
  id: string;
  name: string;
  triggerType: 'likes-reached' | 'comment-match' | 'user-enter' | 'viewer-join' | 'welcome' | 'emoji' | 'custom';
  keywords: string;
  threshold?: number;
  actionType: 'text' | 'sound' | 'video' | 'image' | 'gif' | 'visual-effect';
  displayText: string;
  soundUrl: string;
  videoUrl: string;
  durationSec: number;
  volume: number;
  countryFilter: string;
  userFilter: string;
  whitelist: string;
  blacklist: string;
  maxRuns: number;
  cooldownSec: number;
  enabled: boolean;
  runsCount: number;
}

export interface BotCommand {
  id: string;
  name: string;
  command: string;
  reply: string;
  keywords: string;
  permission: 'everyone' | 'followers' | 'moderators' | 'owner';
  cooldownSec: number;
  usageCount: number;
  enabled: boolean;
}

export interface SocialLinkItem {
  id: string;
  platform: 'tiktok' | 'instagram' | 'youtube' | 'twitch' | 'kick' | 'x' | 'discord';
  handle: string;
  url: string;
  color: string;
  order: number;
  enabled: boolean;
}

export interface StreamChallenge {
  id: string;
  name: string;
  description: string;
  target: number;
  current: number;
  remainingMinutes: number;
  status: 'active' | 'completed' | 'paused';
  successMessage: string;
  effect: 'confetti' | 'fireworks' | 'flash' | 'sound';
}

export interface RecordingEntry {
  id: string;
  title: string;
  date: string;
  duration: string;
  status: 'ready' | 'processing' | 'archived';
  fileSize: string;
  notes?: string;
}

export interface AlertStoreItem {
  id: string;
  titleAr: string;
  titleEn: string;
  category:
    | 'followers'
    | 'subscriptions'
    | 'support'
    | 'welcome'
    | 'gifts'
    | 'sfx'
    | 'video'
    | 'gif';
  priceUsd: number;
  previewUrl: string;
  descriptionAr: string;
  descriptionEn: string;
  soundType: 'chime' | 'pop' | 'fanfare' | 'sparkle';
}

export interface SceneWidget {
  id: string;
  type: 'alert' | 'goal' | 'likes' | 'chat' | 'social' | 'leaderboard' | 'music' | 'countdown';
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  visible: boolean;
  opacity: number;
  accentColor: string;
  title: string;
}

export interface SubscriptionPlan {
  id: PlanId;
  nameAr: string;
  nameEn: string;
  priceUsd: number;
  interval: PlanId;
  active: boolean;
  featuresAr: string[];
  featuresEn: string[];
}

export interface SupportTicket {
  id: string;
  ownerId: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'answered' | 'closed';
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  bpm: number;
  coverUrl: string;
  keyFreq: number;
  audioUrl?: string;
  sourceType?: 'file' | 'url' | 'youtube';
  youtubeId?: string;
  publishedText?: string;
}

export interface TTSQueueItem {
  id: string;
  username: string;
  text: string;
  language: string;
  timestamp: string;
  status: 'queued' | 'speaking' | 'done';
}

export interface PaymentRecord {
  id: string;
  planId: PlanId;
  amountUsd: number;
  date: string;
  status: 'paid' | 'pending' | 'refunded';
  reference: string;
}

export interface NewYearConfig {
  enabled: boolean;
  theme: 'midnight' | 'aurora' | 'royal-gold' | 'violet-spark';
  primaryColor: string;
  secondaryColor: string;
  fireworks: boolean;
  countdownEnabled: boolean;
  targetDate: string;
  celebrationEffect: 'burst' | 'rain' | 'ring';
  durationSec: number;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
