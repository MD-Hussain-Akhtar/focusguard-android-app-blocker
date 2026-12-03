import JSZip from 'jszip';
import { CONFIG_AND_RESOURCE_FILES } from './configFiles';
import { CORE_KOTLIN_FILES } from './coreKotlinFiles';
import { UI_SCREENS_KOTLIN_FILES } from './uiScreensKotlinFiles';
import { UI_ACTIVITIES_KOTLIN_FILES } from './uiActivitiesKotlinFiles';
import { AndroidProjectFile } from './types';

export * from './types';

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  ...CONFIG_AND_RESOURCE_FILES,
  ...CORE_KOTLIN_FILES,
  ...UI_SCREENS_KOTLIN_FILES,
  ...UI_ACTIVITIES_KOTLIN_FILES
];

export const ANDROID_PROJECT_TREE_TEXT = `FocusGuard/
├── settings.gradle.kts
├── build.gradle.kts
├── gradle.properties
└── app/
    ├── build.gradle.kts
    ├── proguard-rules.pro
    └── src/main/
        ├── AndroidManifest.xml
        ├── res/
        │   ├── values/
        │   │   ├── strings.xml
        │   │   └── themes.xml
        │   └── xml/
        │       ├── accessibility_service_config.xml
        │       └── device_admin_policies.xml
        └── java/com/focusguard/app/
            ├── MainActivity.kt
            ├── data/
            │   ├── Models.kt
            │   └── PreferenceManager.kt
            ├── receiver/
            │   └── BootReceiver.kt
            ├── security/
            │   ├── BiometricAuthHelper.kt
            │   └── FocusDeviceAdminReceiver.kt
            ├── service/
            │   └── AppBlockerService.kt
            └── ui/
                ├── BlockerOverlayActivity.kt
                ├── SecurityChallengeActivity.kt
                ├── screens/
                │   ├── AppSelectionScreen.kt
                │   ├── HomeDashboardScreen.kt
                │   ├── PermissionOnboardingScreen.kt
                │   └── ScheduleManagerScreen.kt
                └── theme/
                    └── Theme.kt`;

export async function downloadAndroidStudioZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('FocusGuard');
  if (!root) return;

  for (const file of ANDROID_PROJECT_FILES) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'FocusGuard-AndroidStudio-Project.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
