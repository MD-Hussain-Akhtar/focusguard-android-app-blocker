import { AndroidProjectFile } from './types';

export const UI_ACTIVITIES_KOTLIN_FILES: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/focusguard/app/ui/BlockerOverlayActivity.kt',
    name: 'BlockerOverlayActivity.kt',
    language: 'kotlin',
    category: 'Jetpack Compose UI',
    summary: 'Full-screen Compose blocker overlay displaying motivational message, live HH:MM:SS countdown, real blocked app icon/name, and Return to Home button.',
    content: `package com.focusguard.app.ui

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.drawable.toBitmap
import com.focusguard.app.data.PreferenceManager
import com.focusguard.app.ui.screens.formatCountdown
import com.focusguard.app.ui.theme.ElectricPurple
import com.focusguard.app.ui.theme.FocusBgDark
import com.focusguard.app.ui.theme.FocusGuardTheme
import com.focusguard.app.ui.theme.GlassCard
import com.focusguard.app.ui.theme.NeonCyan
import com.focusguard.app.ui.theme.TextPrimary
import com.focusguard.app.ui.theme.TextSecondary
import kotlinx.coroutines.delay

/**
 * Launched with FLAG_ACTIVITY_NEW_TASK | FLAG_ACTIVITY_CLEAR_TOP whenever AppBlockerService
 * intercepts a blocked foreground package during an active focus lock.
 */
class BlockerOverlayActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Intercept hardware/gesture Back press and route directly to the Home launcher
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                navigateToHomeLauncher()
            }
        })

        renderFromIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        renderFromIntent(intent)
    }

    private fun renderFromIntent(currentIntent: Intent) {
        val prefs = PreferenceManager(this)
        val blockedPkg = currentIntent.getStringExtra(EXTRA_BLOCKED_PACKAGE).orEmpty()
        val endTimestamp = currentIntent.getLongExtra(
            EXTRA_LOCK_END_TS,
            prefs.getEffectiveLockEndTimestamp()
        )

        val appLabel = runCatching {
            val appInfo = packageManager.getApplicationInfo(blockedPkg, 0)
            packageManager.getApplicationLabel(appInfo).toString()
        }.getOrDefault(blockedPkg.ifBlank { "Blocked App" })

        val appIconBitmap: ImageBitmap? = runCatching {
            packageManager.getApplicationIcon(blockedPkg).toBitmap(128, 128).asImageBitmap()
        }.getOrNull()

        setContent {
            FocusGuardTheme {
                BlockerOverlayContent(
                    appName = appLabel,
                    packageName = blockedPkg,
                    appIcon = appIconBitmap,
                    lockEndTimestamp = endTimestamp,
                    onReturnHome = { navigateToHomeLauncher() },
                    onLockExpired = { finish() }
                )
            }
        }
    }

    private fun navigateToHomeLauncher() {
        val homeIntent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        startActivity(homeIntent)
        finish()
    }

    companion object {
        const val EXTRA_BLOCKED_PACKAGE = "extra_blocked_package"
        const val EXTRA_LOCK_END_TS = "extra_lock_end_ts"
    }
}

@Composable
private fun BlockerOverlayContent(
    appName: String,
    packageName: String,
    appIcon: ImageBitmap?,
    lockEndTimestamp: Long,
    onReturnHome: () -> Unit,
    onLockExpired: () -> Unit
) {
    var remainingMillis by remember(lockEndTimestamp) {
        mutableLongStateOf((lockEndTimestamp - System.currentTimeMillis()).coerceAtLeast(0L))
    }

    LaunchedEffect(lockEndTimestamp) {
        while (remainingMillis > 0L) {
            delay(1000L)
            remainingMillis = (lockEndTimestamp - System.currentTimeMillis()).coerceAtLeast(0L)
        }
        onLockExpired()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(FocusBgDark, Color(0xFF13112B), FocusBgDark)
                )
            )
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(72.dp)
                    .clip(CircleShape)
                    .background(NeonCyan.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center
            ) {
                if (appIcon != null) {
                    Image(
                        bitmap = appIcon,
                        contentDescription = appName,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(12.dp))
                    )
                } else {
                    Icon(
                        imageVector = Icons.Rounded.Shield,
                        contentDescription = null,
                        tint = NeonCyan,
                        modifier = Modifier.size(36.dp)
                    )
                }
            }

            Text(
                text = "\$appName is Locked",
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold,
                color = NeonCyan
            )

            Text(
                text = "Focus on your future.\nReels & Shorts can wait.",
                fontSize = 26.sp,
                lineHeight = 33.sp,
                fontWeight = FontWeight.Bold,
                color = TextPrimary,
                textAlign = TextAlign.Center
            )

            GlassCard(
                modifier = Modifier.fillMaxWidth(),
                borderColor = ElectricPurple.copy(alpha = 0.45f)
            ) {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "UNLOCKS IN",
                        fontSize = 12.sp,
                        letterSpacing = 1.5.sp,
                        color = TextSecondary
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = formatCountdown(remainingMillis),
                        fontFamily = FontFamily.Monospace,
                        fontSize = 40.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                    if (packageName.isNotBlank()) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = packageName,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.sp,
                            color = TextSecondary
                        )
                    }
                }
            }

            Button(
                onClick = onReturnHome,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = NeonCyan,
                    contentColor = Color(0xFF041311)
                )
            ) {
                Icon(
                    imageVector = Icons.Rounded.Home,
                    contentDescription = null,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = "Return to Home",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/ui/SecurityChallengeActivity.kt',
    name: 'SecurityChallengeActivity.kt',
    language: 'kotlin',
    category: 'Core Services & Security',
    summary: 'Translucent FragmentActivity launched by AppBlockerService to enforce device PIN/Biometric verification whenever Settings tamper protection fires.',
    content: `package com.focusguard.app.ui

import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.fragment.app.FragmentActivity
import com.focusguard.app.data.PreferenceManager
import com.focusguard.app.security.BiometricAuthHelper

/**
 * Intercepts attempts to disable Device Admin, turn off Accessibility Service,
 * or force-stop FocusGuard inside Android Settings while a focus lock is active.
 * Passing BiometricPrompt grants a brief 15-second grace window; cancelling returns to Home.
 */
class SecurityChallengeActivity : FragmentActivity() {

    private var promptLaunched = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (!promptLaunched) {
            promptLaunched = true
            launchDeviceCredentialChallenge()
        }
    }

    private fun launchDeviceCredentialChallenge() {
        val reason = intent.getStringExtra(EXTRA_REASON)
            ?: "Verify your device screen lock PIN, pattern, password, or biometric to access protected settings."

        BiometricAuthHelper.authenticate(
            activity = this,
            title = "FocusGuard Tamper Protection",
            subtitle = reason,
            onSuccess = {
                PreferenceManager(this).grantSettingsTamperGrace(durationMillis = 15_000L)
                finish()
            },
            onFailureOrCancel = { message ->
                Toast.makeText(
                    this,
                    "Access blocked: \$message",
                    Toast.LENGTH_SHORT
                ).show()
                val homeIntent = Intent(Intent.ACTION_MAIN).apply {
                    addCategory(Intent.CATEGORY_HOME)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                }
                startActivity(homeIntent)
                finish()
            }
        )
    }

    companion object {
        const val EXTRA_REASON = "extra_tamper_reason"
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/MainActivity.kt',
    name: 'MainActivity.kt',
    language: 'kotlin',
    category: 'Jetpack Compose UI',
    summary: 'Main FragmentActivity hosting Compose navigation, real-time permission checks, BiometricPrompt security gating, and Security Settings dialog.',
    content: `package com.focusguard.app

import android.accessibilityservice.AccessibilityServiceInfo
import android.app.AppOpsManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import android.widget.Toast
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.focusguard.app.data.PermissionSnapshot
import com.focusguard.app.data.PreferenceManager
import com.focusguard.app.security.BiometricAuthHelper
import com.focusguard.app.security.FocusDeviceAdminReceiver
import com.focusguard.app.service.AppBlockerService
import com.focusguard.app.ui.screens.AppSelectionScreen
import com.focusguard.app.ui.screens.HomeDashboardScreen
import com.focusguard.app.ui.screens.PermissionOnboardingScreen
import com.focusguard.app.ui.screens.ScheduleManagerScreen
import com.focusguard.app.ui.theme.FocusBgDark
import com.focusguard.app.ui.theme.FocusGuardTheme
import com.focusguard.app.ui.theme.FocusSurfaceElevated
import com.focusguard.app.ui.theme.NeonCyan
import com.focusguard.app.ui.theme.StatusRequired
import com.focusguard.app.ui.theme.TextPrimary
import com.focusguard.app.ui.theme.TextSecondary

class MainActivity : FragmentActivity() {

    private lateinit var preferenceManager: PreferenceManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        preferenceManager = PreferenceManager(applicationContext)

        setContent {
            FocusGuardTheme {
                FocusGuardRoot(
                    activity = this,
                    preferenceManager = preferenceManager
                )
            }
        }
    }

    fun checkPermissionsSnapshot(): PermissionSnapshot = PermissionSnapshot(
        usageAccessGranted = hasUsageStatsPermission(),
        overlayGranted = Settings.canDrawOverlays(this),
        accessibilityGranted = isAccessibilityServiceEnabled(),
        deviceAdminGranted = isDeviceAdminActive()
    )

    private fun hasUsageStatsPermission(): Boolean {
        val appOps = getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    private fun isAccessibilityServiceEnabled(): Boolean {
        val am = getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager
        val enabledServices = am.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
        return enabledServices.any {
            it.resolveInfo.serviceInfo.packageName == packageName &&
                it.resolveInfo.serviceInfo.name == AppBlockerService::class.java.name
        }
    }

    private fun isDeviceAdminActive(): Boolean {
        val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        return dpm.isAdminActive(FocusDeviceAdminReceiver.getComponentName(this))
    }

    fun openUsageAccessSettings() {
        startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
    }

    fun openOverlayPermissionSettings() {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:\$packageName")
        )
        startActivity(intent)
    }

    fun openAccessibilitySettings() {
        startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
    }

    fun requestDeviceAdminActivation() {
        val component: ComponentName = FocusDeviceAdminReceiver.getComponentName(this)
        val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
            putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, component)
            putExtra(
                DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                getString(R.string.device_admin_description)
            )
        }
        startActivity(intent)
    }

    fun deactivateDeviceAdmin() {
        val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        val component = FocusDeviceAdminReceiver.getComponentName(this)
        if (dpm.isAdminActive(component)) {
            dpm.removeActiveAdmin(component)
            Toast.makeText(this, "Uninstall Protection disabled.", Toast.LENGTH_SHORT).show()
        }
    }
}

@Composable
private fun FocusGuardRoot(
    activity: MainActivity,
    preferenceManager: PreferenceManager
) {
    val state by preferenceManager.state.collectAsState()
    var permissions by remember { mutableStateOf(activity.checkPermissionsSnapshot()) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var showSecurityDialog by remember { mutableStateOf(false) }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                permissions = activity.checkPermissionsSnapshot()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    fun requireDeviceCredential(
        title: String,
        subtitle: String,
        onAuthorized: () -> Unit
    ) {
        BiometricAuthHelper.authenticate(
            activity = activity,
            title = title,
            subtitle = subtitle,
            onSuccess = onAuthorized,
            onFailureOrCancel = { reason ->
                Toast.makeText(activity, "Verification required: \$reason", Toast.LENGTH_SHORT).show()
            }
        )
    }

    if (!permissions.allGranted) {
        PermissionOnboardingScreen(
            permissions = permissions,
            onRequestUsageAccess = { activity.openUsageAccessSettings() },
            onRequestOverlay = { activity.openOverlayPermissionSettings() },
            onRequestAccessibility = { activity.openAccessibilitySettings() },
            onRequestDeviceAdmin = { activity.requestDeviceAdminActivation() }
        )
        return
    }

    val effectiveLockEndTs = preferenceManager.getEffectiveLockEndTimestamp()
    val isFocusActive = effectiveLockEndTs > System.currentTimeMillis()

    Scaffold(
        containerColor = FocusBgDark,
        bottomBar = {
            NavigationBar(containerColor = FocusSurfaceElevated) {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Rounded.Shield, contentDescription = "Dashboard") },
                    label = { Text("Focus") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = NeonCyan,
                        selectedTextColor = NeonCyan,
                        unselectedIconColor = TextSecondary,
                        unselectedTextColor = TextSecondary,
                        indicatorColor = NeonCyan.copy(alpha = 0.14f)
                    )
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Rounded.Apps, contentDescription = "Apps") },
                    label = { Text("Apps") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = NeonCyan,
                        selectedTextColor = NeonCyan,
                        unselectedIconColor = TextSecondary,
                        unselectedTextColor = TextSecondary,
                        indicatorColor = NeonCyan.copy(alpha = 0.14f)
                    )
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Rounded.CalendarMonth, contentDescription = "Schedules") },
                    label = { Text("Schedules") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = NeonCyan,
                        selectedTextColor = NeonCyan,
                        unselectedIconColor = TextSecondary,
                        unselectedTextColor = TextSecondary,
                        indicatorColor = NeonCyan.copy(alpha = 0.14f)
                    )
                )
            }
        }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            when (selectedTab) {
                0 -> HomeDashboardScreen(
                    state = state,
                    effectiveLockEndTs = effectiveLockEndTs,
                    onStartTimer = { durationMs -> preferenceManager.startFocusSession(durationMs) },
                    onRequestStopTimer = {
                        requireDeviceCredential(
                            title = "Unlock Focus Session",
                            subtitle = "Enter your phone screen lock PIN, pattern, password, or biometric to end focus early."
                        ) {
                            preferenceManager.stopFocusSession()
                        }
                    },
                    onToggleStrictLock = { enabled ->
                        if (isFocusActive && !enabled) {
                            requireDeviceCredential(
                                title = "Disable Strict Lock Mode",
                                subtitle = "Phone screen credential verification is required while a session is active."
                            ) {
                                preferenceManager.setStrictLockMode(false)
                            }
                        } else {
                            preferenceManager.setStrictLockMode(enabled)
                        }
                    },
                    onOpenSecuritySettings = {
                        requireDeviceCredential(
                            title = "Open Security Settings",
                            subtitle = "Authenticate with your device screen lock to manage Uninstall Protection."
                        ) {
                            showSecurityDialog = true
                        }
                    }
                )

                1 -> AppSelectionScreen(
                    blockedPackages = state.blockedPackages,
                    isFocusActive = isFocusActive,
                    onTogglePackage = { pkg, shouldBlock ->
                        if (isFocusActive) {
                            requireDeviceCredential(
                                title = "Edit Blocked Apps",
                                subtitle = "Verify your screen lock to modify blocked apps during an active session."
                            ) {
                                preferenceManager.setPackageBlocked(pkg, shouldBlock)
                            }
                        } else {
                            preferenceManager.setPackageBlocked(pkg, shouldBlock)
                        }
                    }
                )

                2 -> ScheduleManagerScreen(
                    schedules = state.schedules,
                    onToggleSchedule = { id, enabled ->
                        if (isFocusActive && !enabled) {
                            requireDeviceCredential(
                                title = "Disable Active Schedule",
                                subtitle = "Verify your screen lock before turning off an active schedule."
                            ) {
                                preferenceManager.toggleSchedule(id, false)
                            }
                        } else {
                            preferenceManager.toggleSchedule(id, enabled)
                        }
                    },
                    onAddSchedule = { schedule -> preferenceManager.upsertSchedule(schedule) },
                    onDeleteSchedule = { id ->
                        if (isFocusActive) {
                            requireDeviceCredential(
                                title = "Delete Schedule",
                                subtitle = "Verify your screen lock to delete a schedule while locked."
                            ) {
                                preferenceManager.deleteSchedule(id)
                            }
                        } else {
                            preferenceManager.deleteSchedule(id)
                        }
                    }
                )
            }
        }
    }

    if (showSecurityDialog) {
        AlertDialog(
            onDismissRequest = { showSecurityDialog = false },
            containerColor = FocusSurfaceElevated,
            title = { Text("Anti-Uninstall Security", color = TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(
                        text = "Device Administrator protection is active and prevents FocusGuard from being uninstalled without authentication.",
                        color = TextSecondary
                    )
                    Button(
                        onClick = {
                            requireDeviceCredential(
                                title = "Disable Uninstall Protection",
                                subtitle = "Confirm your phone screen lock PIN or biometric to deactivate Device Administrator."
                            ) {
                                activity.deactivateDeviceAdmin()
                                permissions = activity.checkPermissionsSnapshot()
                                showSecurityDialog = false
                            }
                        },
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(containerColor = StatusRequired)
                    ) {
                        Text("Disable Device Admin Protection", fontWeight = FontWeight.SemiBold)
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showSecurityDialog = false }) {
                    Text("Close", color = NeonCyan)
                }
            }
        )
    }
}
`
  }
];
