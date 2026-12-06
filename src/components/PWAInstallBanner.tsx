import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#4A9FC4] bg-[#87CEEB]/20 text-[#5C4033] text-xs font-semibold hover:bg-[#87CEEB]/35 transition-colors whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 text-[#4A9FC4]" />
        Install Simply Campus App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-[#5C4033] text-xs font-semibold hover:bg-[#E9DDC9]/40 transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#4A9FC4]" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-xl bg-[#FFFFFF] border border-[#E9DDC9] p-6 shadow-xl">
              <h3 className="font-display text-lg font-bold text-[#5C4033]">
                Install Simply Campus
              </h3>
              <p className="mt-2 text-sm text-[#282522] leading-relaxed">
                1. Tap the <strong>Share</strong> button in your Safari toolbar.
                <br />
                2. Scroll down and select <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] px-4 py-2 text-xs font-medium shadow-lg border border-[#87CEEB]"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#87CEEB]" />
      <span>Offline Mode — Showing cached platform views</span>
    </div>
  );
};
