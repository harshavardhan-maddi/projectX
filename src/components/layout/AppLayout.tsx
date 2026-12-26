import React, { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { PushPrompt } from '../notifications/PushPrompt';

interface AppLayoutProps {
  children: ReactNode;
  hideFooter?: boolean;
}

// Full-screen pages that render their own chrome (photo background + brand mark)
const FULL_BLEED_ROUTES = ['/login', '/signup'];

export const AppLayout: React.FC<AppLayoutProps> = ({ children, hideFooter = false }) => {
  const { pathname } = useLocation();

  if (FULL_BLEED_ROUTES.includes(pathname)) {
    return <main className="min-h-screen text-[#171717]">{children}</main>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 text-[#171717]">
      <Navbar />
      <main className="flex-1 pb-16 md:pb-0">
        {children}
      </main>
      {/* The chat fills the screen, so no footer under it */}
      {!hideFooter && !pathname.startsWith('/chat') && <Footer />}
      <MobileBottomNav />
      <PushPrompt />
    </div>
  );
};
