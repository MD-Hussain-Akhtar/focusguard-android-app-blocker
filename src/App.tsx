import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  downloadAndroidStudioZip
} from './androidProject';
import { CodeExplorer } from './components/CodeExplorer';
import {
  ProjectSetupView,
  SecurityArchitectureView
} from './components/SecurityAndSetupViews';
import {
  OfflineIndicator,
  PWAInstallButton
} from './components/PWAInstallButton';
import { FocusGuardPhone } from './simulator/FocusGuardPhone';
import {
  BiometricChallenge,
  DEFAULT_BLOCKED_PACKAGES,
  DEFAULT_SCHEDULES,
  INSTALLED_SIM_APPS,
  SimPermissions,
  SimSchedule,
  SimulatedApp,
  formatCountdown
} from './simulator/types';

type ActiveView = 'preview' | 'source' | 'security' | 'setup';

interface PersistedSimState {
  permissions: SimPermissions;
  blockedPackages: string[];
  lockStartTs: number;
  lockEndTs: number;
  strictLockMode: boolean;
  blockedAttemptsToday: number;
  schedules: SimSchedule[];
}

const STORAGE_KEY = 'focusguard_sim_state_v1';

function loadInitialState(): PersistedSimState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedSimState>;
      return {
        permissions: parsed.permissions ?? {
          usageAccess: true,
          overlay: true,
          accessibility: true,
          deviceAdmin: true
        },
        blockedPackages: parsed.blockedPackages ?? DEFAULT_BLOCKED_PACKAGES,
        lockStartTs: parsed.lockStartTs ?? 0,
        lockEndTs: parsed.lockEndTs ?? 0,
        strictLockMode: parsed.strictLockMode ?? true,
        blockedAttemptsToday: parsed.blockedAttemptsToday ?? 3,
        schedules: parsed.schedules ?? DEFAULT_SCHEDULES
      };
    }
  } catch {
    // Fallback to defaults if storage is unavailable
  }
  return {
    permissions: {
      usageAccess: true,
      overlay: true,
      accessibility: true,
      deviceAdmin: true
    },
    blockedPackages: DEFAULT_BLOCKED_PACKAGES,
    lockStartTs: 0,
    lockEndTs: 0,
    strictLockMode: true,
    blockedAttemptsToday: 3,
    schedules: DEFAULT_SCHEDULES
  };
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('preview');
  const [selectedCodePath, setSelectedCodePath] = useState<string>(
    'app/src/main/java/com/focusguard/app/service/AppBlockerService.kt'
  );

  const [simState, setSimState] = useState<PersistedSimState>(loadInitialState);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [activeOverlayApp, setActiveOverlayApp] = useState<SimulatedApp | null>(null);
  const [biometricChallenge, setBiometricChallenge] =
    useState<BiometricChallenge | null>(null);
  const [isRebooting, setIsRebooting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live 1-second clock tick
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Persist simulator state to localStorage (mirrors PreferenceManager)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(simState));
    } catch {
      // Ignore storage quota errors
    }
  }, [simState]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const allPermissionsGranted =
    simState.permissions.usageAccess &&
    simState.permissions.overlay &&
    simState.permissions.accessibility &&
    simState.permissions.deviceAdmin;

  const remainingMs = Math.max(0, simState.lockEndTs - nowMs);
  const isLocked = remainingMs > 0;

  const handleOpenCodeFile = useCallback((path: string) => {
    setSelectedCodePath(path);
    setActiveView('source');
  }, []);

  const handleStartTimer = useCallback(
    (durationMs: number) => {
      const now = Date.now();
      setSimState((prev) => ({
        ...prev,
        lockStartTs: now,
        lockEndTs: now + durationMs
      }));
      showToast('Focus lock active. Distracting apps are now intercepted.');
    },
    [showToast]
  );

  const handleStopTimer = useCallback(() => {
    setSimState((prev) => ({
      ...prev,
      lockStartTs: 0,
      lockEndTs: 0
    }));
    setActiveOverlayApp(null);
    showToast('Focus session ended after device credential verification.');
  }, [showToast]);

  const handleSimulateLaunchApp = (app: SimulatedApp) => {
    if (!allPermissionsGranted) {
      showToast('Complete the 4-step permission checklist first.');
      return;
    }
    if (!isLocked) {
      showToast(`${app.name} opened normally (no active focus lock).`);
      return;
    }
    if (simState.blockedPackages.includes(app.packageName)) {
      setSimState((prev) => ({
        ...prev,
        blockedAttemptsToday: prev.blockedAttemptsToday + 1
      }));
      setActiveOverlayApp(app);
    } else {
      showToast(`${app.name} is allowed (not in blocked list).`);
    }
  };

  const handleSimulateSettingsTamper = (targetScreen: string) => {
    if (!allPermissionsGranted) {
      showToast('Enable Accessibility Service & Device Admin first.');
      return;
    }
    if (!isLocked) {
      showToast(`Opened ${targetScreen} (focus session not active).`);
      return;
    }
    setBiometricChallenge({
      title: 'FocusGuard Tamper Protection',
      subtitle: `AppBlockerService intercepted ${targetScreen}. Verify your phone screen lock PIN or fingerprint to proceed.`,
      onSuccess: () => {
        showToast(`Verified. 15s grace window granted for ${targetScreen}.`);
      },
      onCancel: () => {
        showToast('Tamper blocked. Returned to Android Home Launcher.');
      }
    });
  };

  const handleSimulateReboot = () => {
    setIsRebooting(true);
    setActiveOverlayApp(null);
    setBiometricChallenge(null);
    window.setTimeout(() => {
      setIsRebooting(false);
      if (simState.lockEndTs > Date.now()) {
        showToast('BootReceiver restored active focus lock without resetting timer.');
      } else {
        showToast('BootReceiver completed check. No active focus lock.');
      }
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F1F5F9]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0B0F19]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('preview')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            FocusGuard
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
            {(
              [
                { id: 'preview', label: 'Interactive Preview' },
                { id: 'source', label: 'Android Source' },
                { id: 'security', label: 'Security Flow' },
                { id: 'setup', label: 'Project Setup' }
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`border-b-2 pb-0.5 transition-colors whitespace-nowrap shrink-0 ${
                  activeView === item.id
                    ? 'border-[#00F5D4] text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <PWAInstallButton variant="primary" />
          </div>
        </div>

        {/* Mobile Tab Strip (visible < md) */}
        <div className="flex items-center gap-5 overflow-x-auto border-t border-slate-800/70 px-6 py-2.5 text-xs font-medium md:hidden">
          {(
            [
              { id: 'preview', label: 'Preview' },
              { id: 'source', label: 'Source' },
              { id: 'security', label: 'Security' },
              { id: 'setup', label: 'Setup' }
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`whitespace-nowrap shrink-0 ${
                activeView === item.id ? 'text-[#00F5D4]' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1400px] px-6 py-8">
        {activeView === 'preview' && (
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[410px_1fr]">
            {/* Focal Anchor: Interactive Android Device Simulator */}
            <div className="flex flex-col items-center">
              <FocusGuardPhone
                permissions={simState.permissions}
                onUpdatePermissions={(updater) =>
                  setSimState((prev) => ({
                    ...prev,
                    permissions: updater(prev.permissions)
                  }))
                }
                blockedPackages={simState.blockedPackages}
                onToggleBlockedPackage={(pkg) =>
                  setSimState((prev) => ({
                    ...prev,
                    blockedPackages: prev.blockedPackages.includes(pkg)
                      ? prev.blockedPackages.filter((p) => p !== pkg)
                      : [...prev.blockedPackages, pkg]
                  }))
                }
                lockStartTs={simState.lockStartTs}
                lockEndTs={simState.lockEndTs}
                nowMs={nowMs}
                onStartTimer={handleStartTimer}
                onStopTimer={handleStopTimer}
                strictLockMode={simState.strictLockMode}
                onSetStrictLockMode={(enabled) =>
                  setSimState((prev) => ({ ...prev, strictLockMode: enabled }))
                }
                blockedAttemptsToday={simState.blockedAttemptsToday}
                schedules={simState.schedules}
                onToggleSchedule={(id) =>
                  setSimState((prev) => ({
                    ...prev,
                    schedules: prev.schedules.map((s) =>
                      s.id === id ? { ...s, isEnabled: !s.isEnabled } : s
                    )
                  }))
                }
                onAddSchedule={(schedule) =>
                  setSimState((prev) => ({
                    ...prev,
                    schedules: [...prev.schedules, schedule]
                  }))
                }
                onDeleteSchedule={(id) =>
                  setSimState((prev) => ({
                    ...prev,
                    schedules: prev.schedules.filter((s) => s.id !== id)
                  }))
                }
                activeOverlayApp={activeOverlayApp}
                onDismissOverlayApp={() => setActiveOverlayApp(null)}
                biometricChallenge={biometricChallenge}
                onRequestBiometric={(challenge) => setBiometricChallenge(challenge)}
                onCloseBiometric={() => setBiometricChallenge(null)}
                isRebooting={isRebooting}
                toastMessage={toastMessage}
              />
            </div>

            {/* Right Panel: Android Interception & Anti-Tamper Test Bench */}
            <div className="space-y-6">
              <div className="max-w-2xl">
                <h1 className="text-balance text-3xl font-bold tracking-tight text-white">
                  FocusGuard Android Suite
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Interactive Jetpack Compose device preview paired with the full{' '}
                  {ANDROID_PROJECT_FILES.length}-file Kotlin, AccessibilityService,
                  DevicePolicyManager, BiometricPrompt, and BootReceiver Android Studio
                  project.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                  <span>Kotlin 2.0</span>
                  <span aria-hidden="true">·</span>
                  <span>Jetpack Compose Material3</span>
                  <span aria-hidden="true">·</span>
                  <span>minSdk 26 / targetSdk 35</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[#00F5D4] tabular-nums">
                    {isLocked
                      ? `Locked (${formatCountdown(remainingMs)})`
                      : 'Unlocked'}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void downloadAndroidStudioZip()}
                    className="flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 text-xs font-semibold text-white transition-colors hover:border-[#00F5D4]/50 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5 text-[#00F5D4]" />
                    Download Android Studio (.zip)
                  </button>
                </div>
              </div>

              {/* 1. Test Real-Time App Interception */}
              <section className="rounded-2xl border border-slate-800 bg-[#0F1524] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      Test Real-Time App Interception
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Start a timer on the phone, then launch a blocked app below to
                      trigger{' '}
                      <span className="font-mono text-slate-300">
                        BlockerOverlayActivity
                      </span>
                      .
                    </p>
                  </div>
                  {!isLocked && allPermissionsGranted && (
                    <button
                      type="button"
                      onClick={() => handleStartTimer(30 * 60_000)}
                      className="h-9 rounded-lg bg-[#7B2CBF] px-3.5 text-xs font-semibold text-white hover:bg-[#8E3AD8] whitespace-nowrap shrink-0"
                    >
                      Quick-Start 30m Lock
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {INSTALLED_SIM_APPS.slice(0, 6).map((app) => {
                    const isBlocked = simState.blockedPackages.includes(
                      app.packageName
                    );
                    return (
                      <button
                        key={app.packageName}
                        type="button"
                        onClick={() => handleSimulateLaunchApp(app)}
                        className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0B0F19] px-3.5 py-3 text-left transition-colors hover:border-[#00F5D4]/45"
                      >
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                          style={{ backgroundColor: app.accent }}
                        >
                          {app.monogram}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">
                            {app.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {isBlocked ? 'Blocked' : 'Allowed'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Test Settings Tamper Shield & Boot Recovery */}
              <section className="rounded-2xl border border-slate-800 bg-[#0F1524] p-6">
                <h2 className="text-base font-semibold text-white">
                  Test Anti-Uninstall &amp; Tamper Protections
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Verify how{' '}
                  <span className="font-mono text-slate-300">
                    AppBlockerService
                  </span>{' '}
                  intercepts Android Settings while locked (demo PIN:{' '}
                  <span className="font-mono text-[#00F5D4]">1234</span>) and how{' '}
                  <span className="font-mono text-slate-300">BootReceiver</span>{' '}
                  survives reboots.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSimulateSettingsTamper('Settings → Device Admin Apps')
                    }
                    className="flex h-11 items-center justify-between rounded-xl border border-slate-800 bg-[#0B0F19] px-4 text-xs font-medium text-slate-200 transition-colors hover:border-[#00F5D4]/45"
                  >
                    <span>Attempt Disable Device Admin</span>
                    <ShieldAlert className="h-4 w-4 text-red-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleSimulateSettingsTamper('Settings → Accessibility')
                    }
                    className="flex h-11 items-center justify-between rounded-xl border border-slate-800 bg-[#0B0F19] px-4 text-xs font-medium text-slate-200 transition-colors hover:border-[#00F5D4]/45"
                  >
                    <span>Attempt Disable Accessibility</span>
                    <ShieldAlert className="h-4 w-4 text-red-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleSimulateSettingsTamper(
                        'Settings → FocusGuard App Info'
                      )
                    }
                    className="flex h-11 items-center justify-between rounded-xl border border-slate-800 bg-[#0B0F19] px-4 text-xs font-medium text-slate-200 transition-colors hover:border-[#00F5D4]/45"
                  >
                    <span>Attempt Force Stop / Uninstall</span>
                    <ShieldAlert className="h-4 w-4 text-red-400" />
                  </button>

                  <button
                    type="button"
                    onClick={handleSimulateReboot}
                    className="flex h-11 items-center justify-between rounded-xl border border-slate-800 bg-[#0B0F19] px-4 text-xs font-medium text-slate-200 transition-colors hover:border-[#00F5D4]/45"
                  >
                    <span>Simulate Phone Reboot</span>
                    <RotateCw className="h-4 w-4 text-[#00F5D4]" />
                  </button>
                </div>

                {/* Onboarding State Controls */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    {allPermissionsGranted ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Smartphone className="h-4 w-4 text-[#7B2CBF]" />
                    )}
                    <span>
                      {allPermissionsGranted
                        ? 'All 4 Android permissions granted'
                        : 'Onboarding permission checklist active'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSimState((prev) => ({
                          ...prev,
                          permissions: {
                            usageAccess: false,
                            overlay: false,
                            accessibility: false,
                            deviceAdmin: false
                          }
                        }))
                      }
                      className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Preview Onboarding
                    </button>
                    {!allPermissionsGranted && (
                      <button
                        type="button"
                        onClick={() =>
                          setSimState((prev) => ({
                            ...prev,
                            permissions: {
                              usageAccess: true,
                              overlay: true,
                              accessibility: true,
                              deviceAdmin: true
                            }
                          }))
                        }
                        className="flex h-9 items-center gap-1.5 rounded-lg bg-[#00F5D4]/15 px-3 text-xs font-semibold text-[#00F5D4] hover:bg-[#00F5D4]/25 whitespace-nowrap shrink-0"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Grant All 4
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* 3. Direct Jump to Core Kotlin Deliverables */}
              <section className="rounded-2xl border border-slate-800 bg-[#0F1524] p-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-semibold text-white">
                    Key Android Source Deliverables
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveView('source')}
                    className="flex items-center gap-1 text-xs font-semibold text-[#00F5D4] hover:underline whitespace-nowrap shrink-0"
                  >
                    Browse All {ANDROID_PROJECT_FILES.length} Files
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-4 divide-y divide-slate-800/80">
                  {[
                    {
                      label: 'AppBlockerService.kt',
                      desc: 'Real-time AccessibilityService + Settings Tamper Protection',
                      path: 'app/src/main/java/com/focusguard/app/service/AppBlockerService.kt'
                    },
                    {
                      label: 'BlockerOverlayActivity.kt',
                      desc: 'Full-screen Compose lock overlay with live countdown & Home intent',
                      path: 'app/src/main/java/com/focusguard/app/ui/BlockerOverlayActivity.kt'
                    },
                    {
                      label: 'BiometricAuthHelper.kt',
                      desc: 'Native BiometricPrompt + DEVICE_CREDENTIAL screen lock check',
                      path: 'app/src/main/java/com/focusguard/app/security/BiometricAuthHelper.kt'
                    },
                    {
                      label: 'FocusDeviceAdminReceiver.kt',
                      desc: 'DeviceAdminReceiver anti-uninstall lock + XML policy',
                      path: 'app/src/main/java/com/focusguard/app/security/FocusDeviceAdminReceiver.kt'
                    },
                    {
                      label: 'AndroidManifest.xml & app/build.gradle.kts',
                      desc: 'Permissions, services, receivers, Compose BOM & Biometric 1.1.0',
                      path: 'app/src/main/AndroidManifest.xml'
                    }
                  ].map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => handleOpenCodeFile(item.path)}
                      className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:text-[#00F5D4]"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-white">
                          {item.label}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          {item.desc}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#00F5D4] whitespace-nowrap shrink-0">
                        View Code
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {activeView === 'source' && (
          <CodeExplorer
            selectedPath={selectedCodePath}
            onSelectPath={setSelectedCodePath}
          />
        )}

        {activeView === 'security' && (
          <SecurityArchitectureView onOpenFile={handleOpenCodeFile} />
        )}

        {activeView === 'setup' && <ProjectSetupView />}
      </main>
      <OfflineIndicator />
    </div>
  );
}
