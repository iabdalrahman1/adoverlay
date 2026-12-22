/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { ToastContainer } from './components/common/ToastContainer';
import { OfflineIndicator } from './components/common/PWAInstallButton';
import { LandingPage } from './components/pages/LandingPage';
import { AuthPage, ProfilePage } from './components/pages/AuthPages';
import {
  DownloadWindowsPage,
  FaqStandalonePage,
  FeaturesStandalonePage,
  GuidesPage,
  LegalPage,
  PricingPage,
  PublicAlertStorePage,
  SupportPage,
} from './components/pages/PublicPages';
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ObsOverlayView } from './components/obs/ObsOverlayView';

function AppRouter() {
  const { route } = useApp();

  if (route === 'obs') return <ObsOverlayView />;
  if (route === 'dashboard') return <DashboardLayout />;
  if (route === 'admin') return <AdminDashboard />;

  const renderPublicContent = () => {
    switch (route) {
      case 'login': return <AuthPage mode="login" />;
      case 'register': return <AuthPage mode="register" />;
      case 'profile': return <ProfilePage />;
      case 'features': return <FeaturesStandalonePage />;
      case 'pricing': return <PricingPage />;
      case 'alert-store': return <PublicAlertStorePage />;
      case 'guides': return <GuidesPage />;
      case 'faq': return <FaqStandalonePage />;
      case 'privacy': return <LegalPage type="privacy" />;
      case 'terms': return <LegalPage type="terms" />;
      case 'refund': return <LegalPage type="refund" />;
      case 'support': return <SupportPage />;
      case 'download': return <DownloadWindowsPage />;
      default: return <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#08090D] dark:text-slate-100">
      <Navbar />
      <main className="flex-1">{renderPublicContent()}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
        <ToastContainer />
        <OfflineIndicator />
      </AppProvider>
    </ErrorBoundary>
  );
}
