import React, { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  LayoutGrid,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  LockOpen,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wifi,
  Battery
} from 'lucide-react';
import {
  BiometricChallenge,
  DAY_ITEMS,
  INSTALLED_SIM_APPS,
  SimPermissions,
  SimSchedule,
  SimulatedApp,
  formatClock12,
  formatCountdown
} from './types';
import {
  BiometricPromptSheet,
  BlockerOverlayView,
  RebootSplashOverlay,
  SystemSettingsSheet
} from './AndroidOverlays';

interface FocusGuardPhoneProps {
  permissions: SimPermissions;
  onUpdatePermissions: (updater: (prev: SimPermissions) => SimPermissions) => void;
  blockedPackages: string[];
  onToggleBlockedPackage: (pkg: string) => void;
  lockStartTs: number;
  lockEndTs: number;
  nowMs: number;
  onStartTimer: (durationMs: number) => void;
  onStopTimer: () => void;
  strictLockMode: boolean;
  onSetStrictLockMode: (enabled: boolean) => void;
  blockedAttemptsToday: number;
  schedules: SimSchedule[];
  onToggleSchedule: (id: string) => void;
  onAddSchedule: (schedule: SimSchedule) => void;
  onDeleteSchedule: (id: string) => void;
  activeOverlayApp: SimulatedApp | null;
  onDismissOverlayApp: () => void;
  biometricChallenge: BiometricChallenge | null;
  onRequestBiometric: (challenge: BiometricChallenge) => void;
  onCloseBiometric: () => void;
  isRebooting: boolean;
  toastMessage: string | null;
}

type PermissionModalKey = keyof SimPermissions;

const PERMISSION_META: Record<
  PermissionModalKey,
  { title: string; action: string; desc: string }
> = {
  usageAccess: {
    title: 'Usage Access',
    action: 'Settings.ACTION_USAGE_ACCESS_SETTINGS',
    desc: 'Verifies foreground app usage statistics to keep lock enforcement accurate across Android versions.'
  },
  overlay: {
    title: 'Display Over Other Apps',
    action: 'Settings.ACTION_MANAGE_OVERLAY_PERMISSION',
    desc: 'Allows FocusGuard to launch the full-screen blocker overlay immediately when a blocked app opens.'
  },
  accessibility: {
    title: 'Accessibility Service',
    action: 'Settings.ACTION_ACCESSIBILITY_SETTINGS',
    desc: 'Monitors TYPE_WINDOW_STATE_CHANGED events to intercept blocked apps and Android Settings tamper attempts.'
  },
  deviceAdmin: {
    title: 'Uninstall Protection',
    action: 'DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN',
    desc: 'Activates FocusDeviceAdminReceiver so FocusGuard cannot be uninstalled without your device screen PIN or biometric.'
  }
};

export const FocusGuardPhone: React.FC<FocusGuardPhoneProps> = ({
  permissions,
  onUpdatePermissions,
  blockedPackages,
  onToggleBlockedPackage,
  lockStartTs,
  lockEndTs,
  nowMs,
  onStartTimer,
  onStopTimer,
  strictLockMode,
  onSetStrictLockMode,
  blockedAttemptsToday,
  schedules,
  onToggleSchedule,
  onAddSchedule,
  onDeleteSchedule,
  activeOverlayApp,
  onDismissOverlayApp,
  biometricChallenge,
  onRequestBiometric,
  onCloseBiometric,
  isRebooting,
  toastMessage
}) => {
  const [activeTab, setActiveTab] = useState<'home' | 'apps' | 'schedules'>('home');
  const [pendingPermModal, setPendingPermModal] = useState<PermissionModalKey | null>(null);
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customHours, setCustomHours] = useState(1);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [awaitingCooldown, setAwaitingCooldown] = useState(false);

  // App Selection state
  const [appSearch, setAppSearch] = useState('');
  const [appQuickFilter, setAppQuickFilter] = useState('All');

  // New Schedule state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newSchedName, setNewSchedName] = useState('Deep Work');
  const [newStartHour, setNewStartHour] = useState(14);
  const [newStartMin, setNewStartMin] = useState(0);
  const [newEndHour, setNewEndHour] = useState(17);
  const [newEndMin, setNewEndMin] = useState(0);
  const [newDays, setNewDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const allPermissionsGranted =
    permissions.usageAccess &&
    permissions.overlay &&
    permissions.accessibility &&
    permissions.deviceAdmin;

  const grantedCount = [
    permissions.usageAccess,
    permissions.overlay,
    permissions.accessibility,
    permissions.deviceAdmin
  ].filter(Boolean).length;

  const remainingMs = Math.max(0, lockEndTs - nowMs);
  const isLocked = remainingMs > 0;
  const totalDuration = Math.max(1, lockEndTs - lockStartTs);
  const progressRatio = isLocked ? Math.min(1, Math.max(0.02, remainingMs / totalDuration)) : 0;

  // Strict lock 30-second cool-down timer
  useEffect(() => {
    if (!awaitingCooldown) return;
    if (!isLocked) {
      setAwaitingCooldown(false);
      setCooldownSec(0);
      return;
    }
    if (cooldownSec <= 0) {
      setAwaitingCooldown(false);
      onRequestBiometric({
        title: 'Unlock Focus Session',
        subtitle: 'Cool-down complete. Enter phone PIN or fingerprint to end lock early.',
        onSuccess: onStopTimer
      });
      return;
    }
    const timer = window.setTimeout(() => setCooldownSec((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [awaitingCooldown, cooldownSec, isLocked, onRequestBiometric, onStopTimer]);

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return INSTALLED_SIM_APPS.filter((app) => {
      const matchesQuery =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q);
      const matchesQuick =
        appQuickFilter === 'All' ||
        app.name.toLowerCase().includes(appQuickFilter.toLowerCase()) ||
        app.packageName.toLowerCase().includes(appQuickFilter.toLowerCase());
      return matchesQuery && matchesQuick;
    });
  }, [appSearch, appQuickFilter]);

  const clockDisplay = useMemo(() => {
    const d = new Date(nowMs);
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  }, [nowMs]);

  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - progressRatio);

  return (
    <div className="relative mx-auto w-full max-w-[378px] rounded-[42px] border-[6px] border-[#1E293B] bg-[#0B0F19] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
      {/* Android Hardware Camera Punch & Status Bar */}
      <div className="relative flex items-center justify-between px-6 pb-2 pt-3 text-[11px] font-medium text-slate-300">
        <span className="font-mono tabular-nums">{clockDisplay}</span>
        <div className="h-3.5 w-3.5 rounded-full bg-black ring-2 ring-slate-800" />
        <div className="flex items-center gap-1.5 text-slate-300">
          <Wifi className="h-3.5 w-3.5" />
          <Battery className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Interactive Android Viewport */}
      <div className="relative h-[680px] overflow-hidden rounded-b-[36px] bg-[#0B0F19]">
        {/* Screen 1: Permission Onboarding Checklist */}
        {!allPermissionsGranted ? (
          <div className="flex h-full flex-col overflow-y-auto px-4 pb-6 pt-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00F5D4]/15 text-[#00F5D4]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">FocusGuard Setup</h2>
                <p className="text-xs text-slate-400">
                  {grantedCount} of 4 required system protections active
                </p>
              </div>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#00F5D4] transition-all duration-300"
                style={{ width: `${(grantedCount / 4) * 100}%` }}
              />
            </div>

            <div className="mt-4 space-y-3">
              {(
                [
                  {
                    key: 'usageAccess' as const,
                    index: '01',
                    icon: Clock,
                    btn: 'Open Usage Settings'
                  },
                  {
                    key: 'overlay' as const,
                    index: '02',
                    icon: Layers,
                    btn: 'Allow Overlay'
                  },
                  {
                    key: 'accessibility' as const,
                    index: '03',
                    icon: Accessibility,
                    btn: 'Enable Service'
                  },
                  {
                    key: 'deviceAdmin' as const,
                    index: '04',
                    icon: UserCheck,
                    btn: 'Activate Device Admin'
                  }
                ]
              ).map((item) => {
                const granted = permissions[item.key];
                const meta = PERMISSION_META[item.key];
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    className={`glass-card-phone rounded-2xl p-3.5 transition-colors ${
                      granted ? 'border-emerald-500/35' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`h-4 w-4 ${
                            granted ? 'text-[#00F5D4]' : 'text-[#7B2CBF]'
                          }`}
                        />
                        <span className="text-xs font-semibold text-white">
                          {item.index}. {meta.title}
                        </span>
                      </div>
                      <span
                        className={`flex items-center gap-1 text-[11px] font-semibold ${
                          granted ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {granted ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        )}
                        {granted ? 'Granted' : 'Required'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                      {meta.desc}
                    </p>
                    {!granted && (
                      <button
                        type="button"
                        onClick={() => setPendingPermModal(item.key)}
                        className="mt-2.5 h-10 w-full rounded-xl bg-[#00F5D4] text-xs font-bold text-[#041311] transition-transform active:scale-[0.98]"
                      >
                        {item.btn}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Main 3-Tab Authenticated App Shell */
          <div className="flex h-full flex-col">
            <div className="flex-1 overflow-y-auto px-4 pb-20 pt-3">
              {/* SCREEN 2: HOME DASHBOARD */}
              {activeTab === 'home' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-white">FocusGuard</h2>
                      <p className="text-[11px] text-slate-400">
                        {isLocked
                          ? `Blocking ${blockedPackages.length} distracting apps`
                          : `Ready to lock ${blockedPackages.length} selected apps`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onRequestBiometric({
                          title: 'Open Security Settings',
                          subtitle:
                            'Verify your phone screen lock PIN or biometric to manage Uninstall Protection.',
                          onSuccess: () => setShowSecurityModal(true)
                        })
                      }
                      aria-label="Security Settings"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#00F5D4] hover:bg-white/10"
                    >
                      <ShieldCheck className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Animated Circular Progress Ring */}
                  <div
                    className={`glass-card-phone rounded-2xl p-4 text-center ${
                      isLocked ? 'border-[#00F5D4]/35' : 'border-white/10'
                    }`}
                  >
                    <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
                      <svg
                        className="h-full w-full -rotate-90"
                        viewBox="0 0 180 180"
                      >
                        <defs>
                          <linearGradient
                            id="focusRingGrad"
                            x1="0%"
                            y1="0%"
                            x2="100%"
                            y2="100%"
                          >
                            <stop offset="0%" stopColor="#00F5D4" />
                            <stop offset="100%" stopColor="#7B2CBF" />
                          </linearGradient>
                        </defs>
                        <circle
                          cx="90"
                          cy="90"
                          r={ringRadius}
                          fill="none"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="12"
                        />
                        <circle
                          cx="90"
                          cy="90"
                          r={ringRadius}
                          fill="none"
                          stroke="url(#focusRingGrad)"
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-[stroke-dashoffset] duration-500 ease-out"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        {isLocked ? (
                          <Lock className="h-4 w-4 text-[#00F5D4]" />
                        ) : (
                          <LockOpen className="h-4 w-4 text-slate-400" />
                        )}
                        <span className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                          {formatCountdown(remainingMs)}
                        </span>
                        <span
                          className={`mt-0.5 text-[11px] font-medium ${
                            isLocked ? 'text-[#00F5D4]' : 'text-slate-400'
                          }`}
                        >
                          {isLocked ? 'Focus Locked' : 'Unlocked'}
                        </span>
                      </div>
                    </div>

                    {isLocked && (
                      <button
                        type="button"
                        disabled={awaitingCooldown}
                        onClick={() => {
                          if (strictLockMode) {
                            setCooldownSec(30);
                            setAwaitingCooldown(true);
                          } else {
                            onRequestBiometric({
                              title: 'Stop Focus Session',
                              subtitle:
                                'Enter phone screen PIN or fingerprint to cancel lock early.',
                              onSuccess: onStopTimer
                            });
                          }
                        }}
                        className={`mt-2 h-11 w-full rounded-xl border text-xs font-semibold transition-colors ${
                          awaitingCooldown
                            ? 'border-[#00F5D4]/40 bg-[#00F5D4]/10 text-[#00F5D4]'
                            : 'border-red-500/35 bg-red-500/10 text-red-400 hover:bg-red-500/15'
                        }`}
                      >
                        {awaitingCooldown
                          ? `Strict Cool-down: ${cooldownSec}s remaining...`
                          : strictLockMode
                          ? 'Request Early Unlock (30s + PIN)'
                          : 'Stop Focus Session (PIN Required)'}
                      </button>
                    )}
                  </div>

                  {/* Quick-Start Presets */}
                  {!isLocked && (
                    <div className="glass-card-phone rounded-2xl p-3.5">
                      <p className="text-xs font-semibold text-white">
                        Quick Focus Session
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {[
                          { label: '30 Mins', ms: 30 * 60_000 },
                          { label: '1 Hour', ms: 60 * 60_000 },
                          { label: '2 Hours', ms: 120 * 60_000 },
                          { label: '4 Hours', ms: 240 * 60_000 }
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => onStartTimer(preset.ms)}
                            className="h-10 rounded-xl bg-[#1A243C] text-xs font-semibold text-white transition-colors hover:bg-[#233152] active:scale-[0.98]"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCustomPicker(true)}
                        className="mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#7B2CBF] text-xs font-semibold text-white transition-colors hover:bg-[#8E3AD8]"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Custom Time Picker
                      </button>
                    </div>
                  )}

                  {/* Strict Lock Mode */}
                  <div className="glass-card-phone flex items-center justify-between gap-3 rounded-2xl p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Strict Lock Mode
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                        Requires 30s cool-down + phone PIN to unlock early.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={strictLockMode}
                      onClick={() => {
                        if (isLocked && strictLockMode) {
                          onRequestBiometric({
                            title: 'Disable Strict Lock Mode',
                            subtitle:
                              'Device screen lock verification is required while a focus timer is running.',
                            onSuccess: () => onSetStrictLockMode(false)
                          });
                        } else {
                          onSetStrictLockMode(!strictLockMode);
                        }
                      }}
                      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                        strictLockMode ? 'bg-[#00F5D4]' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full transition-transform ${
                          strictLockMode
                            ? 'translate-x-6 bg-[#041311]'
                            : 'translate-x-1 bg-slate-300'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Blocked Attempts Summary */}
                  <div className="glass-card-phone flex items-center justify-between rounded-2xl p-3.5">
                    <div>
                      <p className="text-[11px] text-slate-400">
                        Distractions Blocked Today
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-bold text-[#00F5D4] tabular-nums">
                        {blockedAttemptsToday}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">
                        Active Schedules
                      </p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                        {schedules.filter((s) => s.isEnabled).length} /{' '}
                        {schedules.length}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* SCREEN 3: APP SELECTION */}
              {activeTab === 'apps' && (
                <div className="space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-white">Blocked Apps</h2>
                    <p className="text-[11px] text-slate-400">
                      {blockedPackages.length} apps selected
                      {isLocked ? ' · PIN required to edit while locked' : ''}
                    </p>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={appSearch}
                      onChange={(e) => setAppSearch(e.target.value)}
                      placeholder="Search apps or package name"
                      className="h-10 w-full rounded-xl border border-white/10 bg-[#151E33] pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-[#00F5D4]"
                    />
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {['All', 'YouTube', 'Instagram', 'Facebook', 'Snapchat', 'Twitter'].map(
                      (chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setAppQuickFilter(chip)}
                          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            appQuickFilter === chip
                              ? 'bg-[#00F5D4] text-[#041311]'
                              : 'bg-[#151E33] text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {chip === 'Twitter' ? 'X / Twitter' : chip}
                        </button>
                      )
                    )}
                  </div>

                  <div className="space-y-2">
                    {filteredApps.map((app) => {
                      const checked = blockedPackages.includes(app.packageName);
                      return (
                        <div
                          key={app.packageName}
                          className={`glass-card-phone flex items-center gap-3 rounded-2xl p-3 ${
                            checked ? 'border-[#00F5D4]/30' : 'border-white/5'
                          }`}
                        >
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                            style={{ backgroundColor: app.accent }}
                          >
                            {app.monogram}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-white">
                              {app.name}
                            </p>
                            <p className="truncate font-mono text-[10px] text-slate-400">
                              {app.packageName}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={checked}
                            onClick={() => {
                              if (isLocked) {
                                onRequestBiometric({
                                  title: 'Edit Blocked Apps',
                                  subtitle: `Verify phone PIN or biometric to modify ${app.name} during an active focus lock.`,
                                  onSuccess: () => onToggleBlockedPackage(app.packageName)
                                });
                              } else {
                                onToggleBlockedPackage(app.packageName);
                              }
                            }}
                            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                              checked ? 'bg-[#00F5D4]' : 'bg-slate-700'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${
                                checked
                                  ? 'translate-x-5 bg-[#041311]'
                                  : 'translate-x-0.5 bg-slate-300'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SCREEN 4: DAILY SCHEDULE MANAGER */}
              {activeTab === 'schedules' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        Daily Schedules
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Recurring focus windows (Mon–Sun)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowScheduleModal(true)}
                      className="flex h-9 items-center gap-1 rounded-xl bg-[#00F5D4] px-3 text-xs font-bold text-[#041311]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {schedules.map((sched) => (
                      <div
                        key={sched.id}
                        className={`glass-card-phone rounded-2xl p-3.5 ${
                          sched.isEnabled ? 'border-[#00F5D4]/30' : 'border-white/5'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-white">
                              {sched.name}
                            </p>
                            <p
                              className={`mt-0.5 font-mono text-xs ${
                                sched.isEnabled ? 'text-[#00F5D4]' : 'text-slate-400'
                              }`}
                            >
                              {formatClock12(sched.startHour, sched.startMinute)} –{' '}
                              {formatClock12(sched.endHour, sched.endMinute)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={`Delete ${sched.name}`}
                              onClick={() => {
                                if (isLocked) {
                                  onRequestBiometric({
                                    title: 'Delete Schedule',
                                    subtitle:
                                      'Verify screen lock PIN to delete a schedule while locked.',
                                    onSuccess: () => onDeleteSchedule(sched.id)
                                  });
                                } else {
                                  onDeleteSchedule(sched.id);
                                }
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-red-400/80 hover:bg-red-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={sched.isEnabled}
                              onClick={() => {
                                if (isLocked && sched.isEnabled) {
                                  onRequestBiometric({
                                    title: 'Disable Schedule',
                                    subtitle:
                                      'Authenticate with your phone PIN to disable an active schedule.',
                                    onSuccess: () => onToggleSchedule(sched.id)
                                  });
                                } else {
                                  onToggleSchedule(sched.id);
                                }
                              }}
                              className={`relative h-6 w-11 rounded-full transition-colors ${
                                sched.isEnabled ? 'bg-[#00F5D4]' : 'bg-slate-700'
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${
                                  sched.isEnabled
                                    ? 'translate-x-5 bg-[#041311]'
                                    : 'translate-x-0.5 bg-slate-300'
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex justify-between">
                          {DAY_ITEMS.map((d) => {
                            const active = sched.daysOfWeek.includes(d.day);
                            return (
                              <span
                                key={d.day}
                                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ${
                                  active
                                    ? 'bg-[#7B2CBF] text-white'
                                    : 'bg-white/5 text-slate-500'
                                }`}
                              >
                                {d.short}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Navigation Bar */}
            <nav className="absolute bottom-0 left-0 right-0 grid h-16 grid-cols-3 border-t border-white/10 bg-[#12192B]/95 backdrop-blur-md">
              {[
                { id: 'home' as const, label: 'Focus', icon: Shield },
                { id: 'apps' as const, label: 'Apps', icon: LayoutGrid },
                { id: 'schedules' as const, label: 'Schedules', icon: CalendarClock }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                      active ? 'text-[#00F5D4]' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-[10px] font-semibold">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Custom Time Picker Modal */}
        {showCustomPicker && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm">
            <div className="w-full rounded-2xl border border-white/10 bg-[#151D30] p-5">
              <h4 className="text-sm font-bold text-white">Custom Focus Duration</h4>
              <p className="mt-2 font-mono text-2xl font-bold text-[#00F5D4] tabular-nums">
                {customHours}h {String(customMinutes).padStart(2, '0')}m
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Hours</span>
                    <span className="font-mono">{customHours}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    value={customHours}
                    onChange={(e) => setCustomHours(Number(e.target.value))}
                    className="mt-1 w-full accent-[#00F5D4]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Minutes</span>
                    <span className="font-mono">{customMinutes}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={55}
                    step={5}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(Number(e.target.value))}
                    className="mt-1 w-full accent-[#7B2CBF]"
                  />
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomPicker(false)}
                  className="h-10 flex-1 rounded-xl bg-white/5 text-xs font-semibold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={customHours === 0 && customMinutes === 0}
                  onClick={() => {
                    const ms = (customHours * 60 + customMinutes) * 60_000;
                    if (ms > 0) onStartTimer(ms);
                    setShowCustomPicker(false);
                  }}
                  className="h-10 flex-1 rounded-xl bg-[#00F5D4] text-xs font-bold text-[#041311] disabled:opacity-40"
                >
                  Start Lock
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Security Settings Modal (Protected by BiometricPrompt) */}
        {showSecurityModal && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm">
            <div className="w-full rounded-2xl border border-white/10 bg-[#151D30] p-5">
              <h4 className="text-sm font-bold text-white">Anti-Uninstall Security</h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                FocusDeviceAdminReceiver is active. Standard uninstallation is
                blocked until you verify your device screen lock PIN or biometric.
              </p>
              <button
                type="button"
                onClick={() => {
                  onRequestBiometric({
                    title: 'Disable Uninstall Protection',
                    subtitle:
                      'Confirm phone screen PIN or fingerprint to remove Device Administrator lock.',
                    onSuccess: () => {
                      onUpdatePermissions((prev) => ({
                        ...prev,
                        deviceAdmin: false
                      }));
                      setShowSecurityModal(false);
                    }
                  });
                }}
                className="mt-4 h-10 w-full rounded-xl bg-red-500/90 text-xs font-semibold text-white hover:bg-red-500"
              >
                Disable Device Admin Protection
              </button>
              <button
                type="button"
                onClick={() => setShowSecurityModal(false)}
                className="mt-2 h-9 w-full rounded-xl text-xs font-medium text-[#00F5D4]"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Create Schedule Modal */}
        {showScheduleModal && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
            <div className="w-full rounded-2xl border border-white/10 bg-[#151D30] p-4">
              <h4 className="text-sm font-bold text-white">New Recurring Schedule</h4>
              <input
                type="text"
                value={newSchedName}
                onChange={(e) => setNewSchedName(e.target.value)}
                placeholder="Schedule Name"
                className="mt-3 h-10 w-full rounded-xl border border-white/10 bg-[#0E1525] px-3 text-xs text-white outline-none focus:border-[#00F5D4]"
              />

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#0E1525] p-2.5">
                  <p className="text-[10px] text-slate-400">Start</p>
                  <div className="mt-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setNewStartHour((h) => (h + 23) % 24)}
                      className="px-1.5 text-xs text-[#00F5D4]"
                    >
                      -
                    </button>
                    <span className="font-mono text-xs text-white">
                      {formatClock12(newStartHour, newStartMin)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewStartHour((h) => (h + 1) % 24)}
                      className="px-1.5 text-xs text-[#00F5D4]"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="rounded-xl bg-[#0E1525] p-2.5">
                  <p className="text-[10px] text-slate-400">End</p>
                  <div className="mt-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setNewEndHour((h) => (h + 23) % 24)}
                      className="px-1.5 text-xs text-[#00F5D4]"
                    >
                      -
                    </button>
                    <span className="font-mono text-xs text-white">
                      {formatClock12(newEndHour, newEndMin)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewEndHour((h) => (h + 1) % 24)}
                      className="px-1.5 text-xs text-[#00F5D4]"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex justify-between">
                {DAY_ITEMS.map((d) => {
                  const selected = newDays.includes(d.day);
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() =>
                        setNewDays((prev) =>
                          prev.includes(d.day)
                            ? prev.filter((x) => x !== d.day)
                            : [...prev, d.day]
                        )
                      }
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                        selected
                          ? 'bg-[#00F5D4] text-[#041311]'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="h-10 flex-1 rounded-xl bg-white/5 text-xs font-semibold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={newDays.length === 0}
                  onClick={() => {
                    onAddSchedule({
                      id: `sched-${Date.now()}`,
                      name: newSchedName.trim() || 'Focus Block',
                      startHour: newStartHour,
                      startMinute: newStartMin,
                      endHour: newEndHour,
                      endMinute: newEndMin,
                      daysOfWeek: [...newDays].sort(),
                      isEnabled: true
                    });
                    setShowScheduleModal(false);
                  }}
                  className="h-10 flex-1 rounded-xl bg-[#00F5D4] text-xs font-bold text-[#041311] disabled:opacity-40"
                >
                  Save Schedule
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Simulated Android System Permission Settings */}
        {pendingPermModal && (
          <SystemSettingsSheet
            title={PERMISSION_META[pendingPermModal].title}
            actionConstant={PERMISSION_META[pendingPermModal].action}
            description={PERMISSION_META[pendingPermModal].desc}
            onGrant={() => {
              const target = pendingPermModal;
              onUpdatePermissions((prev) => ({ ...prev, [target]: true }));
              setPendingPermModal(null);
            }}
            onCancel={() => setPendingPermModal(null)}
          />
        )}

        {/* Full-Screen BlockerOverlayActivity */}
        {activeOverlayApp && (
          <BlockerOverlayView
            app={activeOverlayApp}
            remainingMs={remainingMs}
            onReturnHome={onDismissOverlayApp}
          />
        )}

        {/* Native BiometricPrompt + DEVICE_CREDENTIAL Sheet */}
        {biometricChallenge && (
          <BiometricPromptSheet
            challenge={biometricChallenge}
            onClose={onCloseBiometric}
          />
        )}

        {/* Simulated Reboot Overlay */}
        {isRebooting && <RebootSplashOverlay isLocked={isLocked} />}

        {/* Native Android Toast */}
        {toastMessage && (
          <div className="pointer-events-none absolute bottom-20 left-4 right-4 z-50 rounded-xl border border-white/10 bg-[#18223A]/95 px-3.5 py-2.5 text-center text-[11px] font-medium text-slate-100 shadow-lg">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};
