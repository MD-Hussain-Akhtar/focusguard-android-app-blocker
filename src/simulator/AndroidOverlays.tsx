import React, { useState } from 'react';
import {
  Fingerprint,
  Home,
  KeyRound,
  Lock,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  X
} from 'lucide-react';
import { BiometricChallenge, SimulatedApp, formatCountdown } from './types';

interface BlockerOverlayProps {
  app: SimulatedApp;
  remainingMs: number;
  onReturnHome: () => void;
}

export const BlockerOverlayView: React.FC<BlockerOverlayProps> = ({
  app,
  remainingMs,
  onReturnHome
}) => {
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-gradient-to-b from-[#0B0F19] via-[#13112B] to-[#0B0F19] px-6 text-center">
      <div
        className="flex h-16 w-16 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-lg"
        style={{ backgroundColor: app.accent }}
      >
        {app.monogram}
      </div>

      <p className="mt-4 text-xs font-semibold tracking-wide text-[#00F5D4]">
        {app.name} is Locked
      </p>

      <h3 className="mt-2 text-balance text-xl font-bold leading-snug text-[#F1F5F9]">
        Focus on your future. Reels &amp; Shorts can wait.
      </h3>

      <div className="glass-card-phone mt-6 w-full rounded-2xl border border-[#7B2CBF]/40 px-4 py-5">
        <p className="text-[11px] font-medium tracking-wider text-slate-400">
          UNLOCKS IN
        </p>
        <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
          {formatCountdown(remainingMs)}
        </p>
        <p className="mt-2 truncate font-mono text-[10px] text-slate-400">
          {app.packageName}
        </p>
      </div>

      <button
        type="button"
        onClick={onReturnHome}
        className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#00F5D4] px-4 text-sm font-bold text-[#041311] transition-transform active:scale-[0.98]"
      >
        <Home className="h-4 w-4" />
        Return to Home
      </button>
    </div>
  );
};

interface BiometricPromptSheetProps {
  challenge: BiometricChallenge;
  onClose: () => void;
}

export const BiometricPromptSheet: React.FC<BiometricPromptSheetProps> = ({
  challenge,
  onClose
}) => {
  const [mode, setMode] = useState<'biometric' | 'pin'>('biometric');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handlePinDigit = (digit: string) => {
    setError('');
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      if (next === '1234') {
        challenge.onSuccess();
        onClose();
      } else {
        setError('Incorrect device PIN. Demo PIN is 1234.');
        setPin('');
      }
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm">
      <div className="rounded-t-3xl border-t border-white/10 bg-[#141B2D] px-5 pb-6 pt-4 shadow-2xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-600" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#00F5D4]">
              Android BiometricPrompt · DEVICE_CREDENTIAL
            </p>
            <h4 className="mt-0.5 text-base font-bold text-white">
              {challenge.title}
            </h4>
          </div>
          <button
            type="button"
            onClick={() => {
              challenge.onCancel?.();
              onClose();
            }}
            aria-label="Cancel verification"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {challenge.subtitle}
        </p>

        {mode === 'biometric' ? (
          <div className="mt-5 flex flex-col items-center">
            <button
              type="button"
              onClick={() => {
                challenge.onSuccess();
                onClose();
              }}
              className="group flex h-20 w-20 items-center justify-center rounded-full border border-[#00F5D4]/40 bg-[#00F5D4]/10 text-[#00F5D4] transition-all hover:bg-[#00F5D4]/20 active:scale-95"
            >
              <Fingerprint className="h-10 w-10 transition-transform group-hover:scale-105" />
            </button>
            <p className="mt-2.5 text-xs font-medium text-slate-300">
              Tap sensor to verify fingerprint
            </p>
            <button
              type="button"
              onClick={() => setMode('pin')}
              className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[#00F5D4] hover:underline"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Use Device Screen PIN (Demo: 1234)
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-center gap-3 py-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`h-3 w-3 rounded-full border transition-colors ${
                    pin.length > idx
                      ? 'border-[#00F5D4] bg-[#00F5D4]'
                      : 'border-slate-500 bg-transparent'
                  }`}
                />
              ))}
            </div>
            {error ? (
              <p className="mt-1 text-center text-[11px] font-medium text-red-400">
                {error}
              </p>
            ) : (
              <p className="mt-1 text-center text-[11px] text-slate-400">
                Enter phone screen lock PIN (Demo: 1234)
              </p>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Bio', '0', 'Del'].map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      if (key === 'Bio') {
                        setMode('biometric');
                      } else if (key === 'Del') {
                        setPin((prev) => prev.slice(0, -1));
                      } else {
                        handlePinDigit(key);
                      }
                    }}
                    className="flex h-11 items-center justify-center rounded-xl bg-white/5 font-mono text-sm font-semibold text-white transition-colors hover:bg-white/10 active:bg-[#00F5D4]/20"
                  >
                    {key}
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface SystemSettingsSheetProps {
  title: string;
  actionConstant: string;
  description: string;
  onGrant: () => void;
  onCancel: () => void;
}

export const SystemSettingsSheet: React.FC<SystemSettingsSheetProps> = ({
  title,
  actionConstant,
  description,
  onGrant,
  onCancel
}) => {
  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#0E1320] px-5 py-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="font-mono text-[10px] text-slate-400">
            com.android.settings
          </p>
          <h4 className="text-sm font-semibold text-white">{title}</h4>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:bg-white/10 hover:text-white"
        >
          Back
        </button>
      </div>

      <div className="mt-5 flex-1">
        <div className="rounded-2xl border border-white/10 bg-[#151D30] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00F5D4]/15 text-[#00F5D4]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">FocusGuard</p>
              <p className="font-mono text-[10px] text-slate-400">
                com.focusguard.app
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            {description}
          </p>
          <p className="mt-3 rounded-lg bg-black/30 px-2.5 py-2 font-mono text-[10px] text-[#00F5D4]">
            {actionConstant}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={onGrant}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#00F5D4] text-sm font-bold text-[#041311] transition-transform active:scale-[0.98]"
        >
          <Lock className="h-4 w-4" />
          Allow &amp; Return to FocusGuard
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex h-10 w-full items-center justify-center rounded-xl text-xs font-medium text-slate-400 hover:text-white"
        >
          Deny
        </button>
      </div>
    </div>
  );
};

export const RebootSplashOverlay: React.FC<{ isLocked: boolean }> = ({
  isLocked
}) => (
  <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black px-6 text-center">
    <RotateCw className="h-9 w-9 animate-spin text-[#00F5D4]" />
    <p className="mt-4 text-sm font-semibold text-white">
      Restarting Android OS...
    </p>
    <p className="mt-1.5 font-mono text-[11px] text-slate-400">
      Dispatching ACTION_BOOT_COMPLETED → BootReceiver
    </p>
    {isLocked && (
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#00F5D4]/30 bg-[#00F5D4]/10 px-3 py-2 text-xs text-[#00F5D4]">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span>Restoring persisted lockEndTimestamp</span>
      </div>
    )}
  </div>
);
