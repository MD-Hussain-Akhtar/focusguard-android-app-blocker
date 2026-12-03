import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Share,
  Smartphone,
  WifiOff,
  X
} from 'lucide-react';
import { downloadAndroidStudioZip } from '../androidProject';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'primary'
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  const buttonClasses =
    variant === 'primary'
      ? 'flex h-10 items-center gap-2 rounded-lg bg-[#00F5D4] px-4 text-xs font-bold text-[#041311] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0'
      : 'flex h-10 items-center gap-2 rounded-lg border border-[#00F5D4]/40 bg-[#00F5D4]/10 px-4 text-xs font-semibold text-[#00F5D4] transition-colors hover:bg-[#00F5D4]/20 whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Smartphone className="h-3.5 w-3.5" />
        Install App
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0F1524] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Install FocusGuard
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Add FocusGuard directly to your phone or desktop home screen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install dialog"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {isInstallable ? (
                <div className="rounded-xl border border-[#00F5D4]/30 bg-[#0B0F19] p-4">
                  <p className="text-xs font-semibold text-[#00F5D4]">
                    Ready to Install
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Your browser supports direct one-tap app installation with
                    offline caching and standalone full-screen mode.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await install();
                      setShowGuideModal(false);
                    }}
                    className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#00F5D4] text-xs font-bold text-[#041311]"
                  >
                    <Smartphone className="h-4 w-4" />
                    Install Now
                  </button>
                </div>
              ) : isIOS ? (
                <div className="rounded-xl border border-slate-800 bg-[#0B0F19] p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Share className="h-4 w-4 text-[#00F5D4]" />
                    Install on iPhone / iPad (Safari)
                  </p>
                  <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                    <li>
                      1. Tap the <strong className="text-white">Share</strong>{' '}
                      icon in the Safari toolbar.
                    </li>
                    <li>
                      2. Scroll down and tap{' '}
                      <strong className="text-white">
                        Add to Home Screen
                      </strong>
                      .
                    </li>
                    <li>
                      3. Tap <strong className="text-white">Add</strong> to
                      launch FocusGuard full-screen.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-[#0B0F19] p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold text-white">
                    <CheckCircle2 className="h-4 w-4 text-[#00F5D4]" />
                    Install on Android Chrome / Desktop
                  </p>
                  <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                    <li>
                      1. Open this app URL directly in Chrome or Edge (outside
                      an embedded preview frame).
                    </li>
                    <li>
                      2. Tap the browser menu{' '}
                      <strong className="text-white">(⋮)</strong> or address-bar
                      install icon and choose{' '}
                      <strong className="text-white">Install app</strong> /{' '}
                      <strong className="text-white">Add to Home screen</strong>
                      .
                    </li>
                  </ol>
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-[#0B0F19] p-4">
                <p className="text-xs font-semibold text-white">
                  Native Android APK (System App Blocker)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  For real system-level blocking (AccessibilityService, Device
                  Admin anti-uninstall, and BiometricPrompt PIN lock), export
                  the Android Studio Kotlin project and build the APK.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void downloadAndroidStudioZip();
                    setShowGuideModal(false);
                  }}
                  className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 text-xs font-semibold text-white transition-colors hover:border-[#00F5D4]/50"
                >
                  <Download className="h-3.5 w-3.5 text-[#00F5D4]" />
                  Download Android Studio Project (.zip)
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 h-10 w-full rounded-lg bg-white/5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-[#151D30] px-3.5 py-2 text-xs font-medium text-amber-300 shadow-xl"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline Mode — Cached FocusGuard data active</span>
    </div>
  );
};
