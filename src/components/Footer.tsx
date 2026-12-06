import React from 'react';
import { SimplyCampusLogo } from './Logo';
import { PWAInstallButton } from './PWAInstallBanner';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const linkClass =
    'text-sm text-[#8B6B4F] hover:text-[#5C4033] transition-colors whitespace-nowrap';

  return (
    <footer className="bg-[#FFFFFF] border-t border-[#E9DDC9] mt-16 pb-20 md:pb-0">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#E9DDC9]">
          <div className="md:col-span-5 space-y-3">
            <SimplyCampusLogo />
            <p className="text-sm text-[#8B6B4F] max-w-sm leading-relaxed">
              Discover Innovations. Explore Ideas. Connect with Creators. A centralised discovery
              platform celebrating student engineering, hardware, IoT, and software builds across
              campuses.
            </p>
            <div className="pt-1">
              <PWAInstallButton />
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
              Platform
            </h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="/explore"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/explore');
                  }}
                  className={linkClass}
                >
                  Explore Innovations
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/about');
                  }}
                  className={linkClass}
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/contact');
                  }}
                  className={linkClass}
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
              Legal &amp; Governance
            </h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/privacy');
                  }}
                  className={linkClass}
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/terms');
                  }}
                  className={linkClass}
                >
                  Terms and Conditions
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8B6B4F]">
          <p>© {new Date().getFullYear()} Simply Campus. All rights reserved.</p>
          <p className="text-[#5C4033] font-medium">
            Built by{' '}
            <a
              href="https://sakith-harvan-technologies.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[#4A9FC4] underline-offset-4 hover:text-[#4A9FC4] transition-colors"
            >
              Sakith Harvan Technologies
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};
