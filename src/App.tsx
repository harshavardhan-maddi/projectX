import React, { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { AuthProvider } from './context/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { DiscoveryPage } from './pages/DiscoveryPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ProjectEditorPage } from './pages/ProjectEditorPage';
import {
  AboutPage,
  ContactPage,
  LoggedOutPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from './pages/StaticInfoPages';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { UserDashboardPage } from './pages/UserDashboardPage';

function getCurrentFullPath(): string {
  return `${window.location.pathname}${window.location.search}`;
}

const AppShell: React.FC = () => {
  const [fullPath, setFullPath] = useState<string>(getCurrentFullPath);

  useEffect(() => {
    const onPopState = () => setFullPath(getCurrentFullPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== getCurrentFullPath()) {
      window.history.pushState({}, '', nextPath);
      setFullPath(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const url = new URL(fullPath, 'http://localhost');
  const pathname = url.pathname;
  const searchParams = url.searchParams;

  const renderPage = () => {
    if (pathname === '/') {
      return <DiscoveryPage onNavigate={navigate} />;
    }
    if (pathname === '/explore') {
      return <DiscoveryPage onNavigate={navigate} focusExplore />;
    }
    if (pathname === '/auth') {
      const modeParam = searchParams.get('mode');
      const initialMode =
        modeParam === 'signup' || modeParam === 'forgot' ? modeParam : 'login';
      const redirectTo = searchParams.get('redirect');
      return (
        <AuthPage
          onNavigate={navigate}
          initialMode={initialMode}
          redirectTo={redirectTo}
        />
      );
    }
    if (pathname.startsWith('/projects/')) {
      const id = parseInt(pathname.replace('/projects/', ''), 10);
      if (Number.isFinite(id)) {
        return <ProjectDetailPage projectId={id} onNavigate={navigate} />;
      }
      return <NotFoundPage onNavigate={navigate} />;
    }
    if (pathname === '/publish') {
      const editId = searchParams.get('edit')
        ? parseInt(searchParams.get('edit')!, 10)
        : null;
      return <ProjectEditorPage editProjectId={editId} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/profile/')) {
      const id = parseInt(pathname.replace('/profile/', ''), 10);
      if (Number.isFinite(id)) {
        return <StudentProfilePage userId={id} onNavigate={navigate} />;
      }
      return <NotFoundPage onNavigate={navigate} />;
    }
    if (pathname === '/dashboard') {
      return (
        <UserDashboardPage
          onNavigate={navigate}
          initialTab={searchParams.get('tab')}
        />
      );
    }
    if (pathname === '/admin') {
      return <AdminDashboardPage onNavigate={navigate} />;
    }
    if (pathname === '/about') {
      return <AboutPage onNavigate={navigate} />;
    }
    if (pathname === '/contact') {
      return <ContactPage />;
    }
    if (pathname === '/privacy') {
      return <PrivacyPage />;
    }
    if (pathname === '/terms') {
      return <TermsPage />;
    }
    if (pathname === '/logged-out') {
      return <LoggedOutPage onNavigate={navigate} />;
    }
    return <NotFoundPage onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#F7F3EB] text-[#282522]">
      <Navbar currentPath={fullPath} onNavigate={navigate} />
      <OfflineIndicator />
      <main className="flex-1 w-full min-w-0">{renderPage()}</main>
      <Footer onNavigate={navigate} />
      <MobileBottomNav currentPath={fullPath} onNavigate={navigate} />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
