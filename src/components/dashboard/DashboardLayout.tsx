import { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bot,
  CreditCard,
  Flag,
  Globe,
  Layers,
  LayoutGrid,
  Loader2,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Music,
  Radio,
  Settings,
  Share2,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Target,
  Trophy,
  Tv,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { SECTION_LABELS, tr } from '../../i18n/translations';
import { BrandLogo } from '../common/BrandLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { GlobalAudioEngine } from './GlobalAudioEngine';
import { ViewerEventsModal } from './ViewerEventsModal';
import type { DashboardSection, StreamPlatform } from '../../types/tikoverlay';
import { RecordingsSection } from './sections/RecordingsSection';
import { NewYearSection } from './sections/NewYearSection';
import { KickRoomSection } from './sections/KickRoomSection';
import { AlertStoreSection } from './sections/AlertStoreSection';
import { OverlaysSection } from './sections/OverlaysSection';
import { RecentEventsSection } from './sections/RecentEventsSection';
import { StatisticsSection } from './sections/StatisticsSection';
import { TopSection } from './sections/TopSection';
import { GoalsSection } from './sections/GoalsSection';
import { ActionsSection } from './sections/ActionsSection';
import { StreamlabsSection } from './sections/StreamlabsSection';
import { TTSSection } from './sections/TTSSection';
import { ChatSection } from './sections/ChatSection';
import { BotChatSection } from './sections/BotChatSection';
import { MusicPlayerSection } from './sections/MusicPlayerSection';
import { LeaderboardSection } from './sections/LeaderboardSection';
import { SocialMediaSection } from './sections/SocialMediaSection';
import { ChallengesSection } from './sections/ChallengesSection';
import { LinkCollectionSection } from './sections/LinkCollectionSection';
import { AccountSubscriptionSection } from './sections/AccountSubscriptionSection';
import { SettingsSection } from './sections/SettingsSection';

const SIDEBAR_ITEMS: Array<{ id: DashboardSection; icon: typeof Layers }> = [
  { id: 'recordings', icon: Video },
  { id: 'newyear', icon: Sparkles },
  { id: 'kick', icon: Tv },
  { id: 'alert-store', icon: ShoppingBag },
  { id: 'overlays', icon: Layers },
  { id: 'recent-events', icon: Activity },
  { id: 'statistics', icon: BarChart3 },
  { id: 'top', icon: Award },
  { id: 'goals', icon: Target },
  { id: 'actions', icon: Zap },
  { id: 'streamlabs', icon: Radio },
  { id: 'tts', icon: Mic },
  { id: 'chat', icon: MessageSquare },
  { id: 'bot-chat', icon: Bot },
  { id: 'music', icon: Music },
  { id: 'leaderboard', icon: Trophy },
  { id: 'social', icon: Share2 },
  { id: 'challenges', icon: Flag },
  { id: 'link-collection', icon: LayoutGrid },
  { id: 'account', icon: CreditCard },
  { id: 'settings', icon: Settings },
];

export function DashboardLayout() {
  const {
    locale,
    theme,
    toggleLocale,
    toggleTheme,
    section,
    setSection,
    setRoute,
    streamConnected,
    streamUsername,
    setStreamUsername,
    streamPlatform,
    setStreamPlatform,
    streamStatus,
    connectionMode,
    setConnectionMode,
    wsConnected,
    streamTotalLikes,
    streamTotalShares,
    connectStream,
    disconnectStream,
    isAdmin,
  } = useApp();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const renderSection = () => {
    switch (section) {
      case 'recordings': return <RecordingsSection />;
      case 'newyear': return <NewYearSection />;
      case 'kick': return <KickRoomSection />;
      case 'alert-store': return <AlertStoreSection />;
      case 'overlays': return <OverlaysSection />;
      case 'recent-events': return <RecentEventsSection />;
      case 'statistics': return <StatisticsSection />;
      case 'top': return <TopSection />;
      case 'goals': return <GoalsSection />;
      case 'actions': return <ActionsSection />;
      case 'streamlabs': return <StreamlabsSection />;
      case 'tts': return <TTSSection />;
      case 'chat': return <ChatSection />;
      case 'bot-chat': return <BotChatSection />;
      case 'music': return <MusicPlayerSection />;
      case 'leaderboard': return <LeaderboardSection />;
      case 'social': return <SocialMediaSection />;
      case 'challenges': return <ChallengesSection />;
      case 'link-collection': return <LinkCollectionSection />;
      case 'account': return <AccountSubscriptionSection />;
      case 'settings': return <SettingsSection />;
      default: return <OverlaysSection />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button type="button" onClick={() => setRoute('landing')} className="cursor-pointer">
          <BrandLogo />
        </button>
        <button type="button" onClick={() => setDrawerOpen(false)} className="lg:hidden p-1.5 rounded-lg text-slate-500">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setDrawerOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-brand-gradient text-white font-semibold shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{SECTION_LABELS[item.id][locale]}</span>
            </button>
          );
        })}

        {isAdmin && (
          <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setRoute('admin')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 cursor-pointer"
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>{tr(locale, 'لوحة الإدارة Admin', 'Admin Console')}</span>
            </button>
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#08090D]">
      <GlobalAudioEngine />
      <ViewerEventsModal />
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D0F16] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] bg-white dark:bg-[#0D0F16] h-full shadow-2xl border-e border-slate-800">
            {sidebarContent}
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Connection Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 glass-surface px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <span className="inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  streamStatus.status === 'checking'
                    ? 'bg-amber-400 animate-pulse'
                    : streamConnected
                      ? 'bg-emerald-500 animate-pulse'
                      : streamStatus.status === 'offline'
                        ? 'bg-amber-500'
                        : streamStatus.status === 'not_found'
                          ? 'bg-rose-500'
                          : wsConnected
                            ? 'bg-blue-500'
                            : 'bg-slate-400'
                }`}
              />
              <span
                className={
                  streamConnected
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : streamStatus.status === 'offline'
                      ? 'text-amber-600 dark:text-amber-400'
                      : streamStatus.status === 'not_found'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-300'
                }
              >
                {streamStatus.status === 'checking'
                  ? tr(locale, 'جارٍ التحقق...', 'Checking...')
                  : streamConnected
                    ? `${tr(locale, 'مباشر', 'LIVE')}${streamStatus.platform ? ` · ${streamStatus.platform === 'kick' ? 'Kick' : 'TikTok'}` : ''}${typeof streamStatus.viewers === 'number' && streamStatus.viewers > 0 ? ` · ${streamStatus.viewers.toLocaleString()}` : ''}`
                    : streamStatus.status === 'offline'
                      ? tr(locale, 'غير مباشر', 'Offline')
                      : streamStatus.status === 'not_found'
                        ? tr(locale, 'غير موجود', 'Not Found')
                        : streamStatus.status === 'unavailable'
                          ? tr(locale, 'تعذر التحقق', 'Unverified')
                          : tr(locale, 'غير متصل', 'Disconnected')}
              </span>
            </span>

            {(streamConnected || streamTotalLikes > 0 || streamTotalShares > 0) && (
              <div className="inline-flex items-center gap-2.5 text-[11px] font-mono-num font-semibold text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#131622] border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <span title={tr(locale, 'إجمالي تكبيس البث', 'Total Stream Likes')}>
                  {tr(locale, 'تكبيس:', 'Likes:')} <strong className="text-rose-500">{streamTotalLikes.toLocaleString()}</strong>
                </span>
                <span className="text-slate-400">·</span>
                <span title={tr(locale, 'إجمالي الشير', 'Total Shares')}>
                  {tr(locale, 'شير:', 'Shares:')} <strong className="text-cyan-500">{streamTotalShares.toLocaleString()}</strong>
                </span>
              </div>
            )}

            <input
              type="text"
              value={streamUsername}
              onChange={(e) => setStreamUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !streamConnected && streamStatus.status !== 'checking') {
                  connectStream();
                }
              }}
              dir="ltr"
              placeholder={tr(locale, 'اسم مستخدم البث...', 'Stream username...')}
              className="w-36 sm:w-48 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-3 py-1.5 text-xs text-slate-900 dark:text-white"
            />

            <select
              value={streamPlatform}
              onChange={(e) => setStreamPlatform(e.target.value as StreamPlatform)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
              aria-label="Stream platform"
            >
              <option value="auto">{tr(locale, 'تلقائي', 'Auto')}</option>
              <option value="tiktok">TikTok</option>
              <option value="kick">Kick</option>
            </select>

            <select
              value={connectionMode}
              onChange={(e) => setConnectionMode(e.target.value as 'cloud' | 'local')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D0F16] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="cloud">{tr(locale, 'سحابي', 'Cloud')}</option>
              <option value="local">{tr(locale, 'محلي', 'Local')}</option>
            </select>

            {streamConnected ? (
              <button
                type="button"
                onClick={disconnectStream}
                className="px-3.5 py-1.5 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/10 whitespace-nowrap cursor-pointer"
              >
                {tr(locale, 'قطع الاتصال', 'Disconnect')}
              </button>
            ) : (
              <button
                type="button"
                disabled={streamStatus.status === 'checking'}
                onClick={() => connectStream()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {streamStatus.status === 'checking' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {streamStatus.status === 'checking'
                  ? tr(locale, 'جارٍ التحقق...', 'Checking...')
                  : tr(locale, 'اتصال', 'Connect')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {locale === 'ar' ? 'EN' : 'AR'}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderSection()}
        </main>
      </div>
    </div>
  );
}
