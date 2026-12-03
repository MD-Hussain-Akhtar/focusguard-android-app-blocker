import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Fingerprint,
  HardDrive,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import {
  ANDROID_PROJECT_TREE_TEXT,
  downloadAndroidStudioZip
} from '../androidProject';

interface SecurityArchitectureViewProps {
  onOpenFile: (path: string) => void;
}

export const SecurityArchitectureView: React.FC<SecurityArchitectureViewProps> = ({
  onOpenFile
}) => {
  const layers = [
    {
      number: '01',
      title: 'Real-Time Accessibility Interception',
      filePath: 'app/src/main/java/com/focusguard/app/service/AppBlockerService.kt',
      icon: ShieldCheck,
      mechanism:
        'Listens primarily to TYPE_WINDOW_STATE_CHANGED with a 120ms notification timeout so the CPU wakes only on foreground window switches rather than polling UsageStatsManager in a loop.',
      enforcement:
        'Evaluates both the manual timer (lockEndTimestamp) and active recurring schedules (including overnight ranges like 10:30 PM – 6:30 AM), increments daily blocked attempts, and launches BlockerOverlayActivity with FLAG_ACTIVITY_NEW_TASK | FLAG_ACTIVITY_CLEAR_TOP.'
    },
    {
      number: '02',
      title: 'Anti-Uninstall Device Administrator Lock',
      filePath: 'app/src/main/java/com/focusguard/app/security/FocusDeviceAdminReceiver.kt',
      icon: ShieldAlert,
      mechanism:
        'Declares BIND_DEVICE_ADMIN and res/xml/device_admin_policies.xml so Android disables the standard Uninstall button across the launcher, Play Store, and App Info while active.',
      enforcement:
        'Deactivating Device Admin from inside FocusGuard requires passing BiometricPrompt first, and attempting to revoke it directly in Android Settings triggers the Settings Tamper Shield.'
    },
    {
      number: '03',
      title: 'Native Screen Lock Biometric & PIN Gating',
      filePath: 'app/src/main/java/com/focusguard/app/security/BiometricAuthHelper.kt',
      icon: Fingerprint,
      mechanism:
        'Uses androidx.biometric:biometric:1.1.0 configured with BIOMETRIC_STRONG | DEVICE_CREDENTIAL on Android 11+ and setDeviceCredentialAllowed(true) on Android 8–10.',
      enforcement:
        'Protects 5 high-risk actions: stopping an active focus timer (with 30-second Strict Lock cool-down), modifying blocked apps while locked, disabling active schedules, opening Security Settings, and opening protected Android Settings pages via SecurityChallengeActivity.'
    },
    {
      number: '04',
      title: 'Direct-Boot Persistence & Reboot Recovery',
      filePath: 'app/src/main/java/com/focusguard/app/receiver/BootReceiver.kt',
      icon: HardDrive,
      mechanism:
        'Stores lockEndTimestamp, blocked package sets, schedules, and daily counters in Device-Protected SharedPreferences mirrored to Jetpack DataStore so reads succeed immediately even before user unlock.',
      enforcement:
        'Handles BOOT_COMPLETED, LOCKED_BOOT_COMPLETED, and MY_PACKAGE_REPLACED to verify remaining lock duration and post an ongoing protection notification without ever resetting an active timer.'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h2 className="text-balance text-2xl font-bold tracking-tight text-white">
          Four-Layer Anti-Bypass Architecture
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Every protection mechanism in FocusGuard maps directly to Android system
          APIs with zero background polling loops or bypassable in-app PINs.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {layers.map((layer) => {
          const Icon = layer.icon;
          return (
            <div
              key={layer.number}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0F1524] p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#00F5D4]">
                    Layer {layer.number}
                  </span>
                  <Icon className="h-5 w-5 text-[#7B2CBF]" />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">
                  {layer.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {layer.mechanism}
                </p>
                <p className="mt-3 border-t border-slate-800/80 pt-3 text-xs leading-relaxed text-slate-400">
                  {layer.enforcement}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                <span className="truncate font-mono text-xs text-slate-400">
                  {layer.filePath.split('/').pop()}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenFile(layer.filePath)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#00F5D4] hover:underline whitespace-nowrap shrink-0"
                >
                  Inspect Kotlin
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ProjectSetupView: React.FC = () => {
  const [copiedTree, setCopiedTree] = useState(false);

  const handleCopyTree = async () => {
    try {
      await navigator.clipboard.writeText(ANDROID_PROJECT_TREE_TEXT);
      setCopiedTree(true);
      window.setTimeout(() => setCopiedTree(false), 1800);
    } catch {
      setCopiedTree(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Left: Folder Tree */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F1524] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Android Studio Project Structure
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Complete Kotlin + Jetpack Compose + Material3 + Biometric project
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyTree}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 text-xs font-medium text-slate-200 hover:border-[#00F5D4]/50 whitespace-nowrap shrink-0"
          >
            {copiedTree ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#00F5D4]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Tree
              </>
            )}
          </button>
        </div>

        <pre className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-[#0B0F19] p-4 font-mono text-xs leading-6 text-slate-300">
          {ANDROID_PROJECT_TREE_TEXT}
        </pre>
      </div>

      {/* Right: Build & Verification Steps */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0F1524] p-6">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Build &amp; Physical Device Deployment
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Gradle 8.7+ · Kotlin 2.0.21 · compileSdk 35 · minSdk 26 · JDK 17
          </p>

          <ol className="mt-5 space-y-4 text-sm text-slate-300">
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-[#00F5D4]">
                01.
              </span>
              <div>
                <p className="font-medium text-white">
                  Extract &amp; Open in Android Studio
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Download the ZIP archive, unzip <span className="font-mono text-slate-300">FocusGuard/</span>, and open it in Android Studio Ladybug (2024.2+) to trigger Gradle sync.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-[#00F5D4]">
                02.
              </span>
              <div>
                <p className="font-medium text-white">
                  Ensure Device Screen Lock Is Configured
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Because <span className="font-mono text-slate-300">BiometricAuthHelper</span> uses Android&apos;s native <span className="font-mono text-slate-300">DEVICE_CREDENTIAL</span>, test on a device or emulator with a Screen Lock PIN, Pattern, or Fingerprint enrolled.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-[#00F5D4]">
                03.
              </span>
              <div>
                <p className="font-medium text-white">
                  Android 13+ Restricted Settings Note
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  When sideloading debug APKs on Android 13–15, open <span className="font-mono text-slate-300">App Info → ⋮ → Allow restricted settings</span> once before toggling FocusGuard&apos;s Accessibility Service.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-[#00F5D4]">
                04.
              </span>
              <div>
                <p className="font-medium text-white">
                  Verify Boot Persistence via ADB
                </p>
                <p className="mt-0.5 font-mono text-[11px] leading-relaxed text-[#00F5D4]">
                  adb shell am broadcast -a android.intent.action.BOOT_COMPLETED -p com.focusguard.app
                </p>
              </div>
            </li>
          </ol>
        </div>

        <button
          type="button"
          onClick={() => void downloadAndroidStudioZip()}
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#00F5D4] text-sm font-bold text-[#041311] transition-opacity hover:opacity-90"
        >
          <Download className="h-4 w-4" />
          Download Complete Android Studio Project (.zip)
        </button>
      </div>
    </div>
  );
};
