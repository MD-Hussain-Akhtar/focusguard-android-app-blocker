import { AndroidProjectFile } from './types';

export const CORE_KOTLIN_FILES: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/focusguard/app/data/Models.kt',
    name: 'Models.kt',
    language: 'kotlin',
    category: 'Data & Persistence',
    summary: 'Immutable domain models for schedules, installed apps, permissions, and active focus session state.',
    content: `package com.focusguard.app.data

import android.graphics.drawable.Drawable
import java.util.UUID

/**
 * Represents a recurring daily focus schedule (e.g., Study Time, Sleep Time).
 * Days use Calendar.MONDAY (2) through Calendar.SUNDAY (1) mapped to 1 = Mon .. 7 = Sun (ISO-8601).
 */
data class FocusSchedule(
    val id: String = UUID.randomUUID().toString(),
    val name: String,
    val startHour: Int,
    val startMinute: Int,
    val endHour: Int,
    val endMinute: Int,
    val daysOfWeek: Set<Int>, // 1 = Mon, 2 = Tue, ..., 7 = Sun
    val isEnabled: Boolean = true
) {
    fun formattedRange(): String = "\${formatClock(startHour, startMinute)} – \${formatClock(endHour, endMinute)}"

    companion object {
        fun formatClock(hour24: Int, minute: Int): String {
            val period = if (hour24 >= 12) "PM" else "AM"
            val hour12 = when {
                hour24 == 0 -> 12
                hour24 > 12 -> hour24 - 12
                else -> hour24
            }
            return String.format("%d:%02d %s", hour12, minute, period)
        }
    }
}

/**
 * Installed launchable application entry resolved via PackageManager.
 */
data class InstalledAppInfo(
    val packageName: String,
    val appName: String,
    val icon: Drawable?,
    val isCommonDistraction: Boolean = false
)

/**
 * Snapshot of the 4 system permissions required for tamper-proof enforcement.
 */
data class PermissionSnapshot(
    val usageAccessGranted: Boolean = false,
    val overlayGranted: Boolean = false,
    val accessibilityGranted: Boolean = false,
    val deviceAdminGranted: Boolean = false
) {
    val allGranted: Boolean
        get() = usageAccessGranted && overlayGranted && accessibilityGranted && deviceAdminGranted

    val grantedCount: Int
        get() = listOf(
            usageAccessGranted,
            overlayGranted,
            accessibilityGranted,
            deviceAdminGranted
        ).count { it }
}

/**
 * Combined reactive UI state emitted by PreferenceManager.
 */
data class FocusGuardState(
    val blockedPackages: Set<String> = emptySet(),
    val lockStartTimestamp: Long = 0L,
    val lockEndTimestamp: Long = 0L,
    val strictLockMode: Boolean = true,
    val blockedAttemptsToday: Int = 0,
    val schedules: List<FocusSchedule> = emptyList(),
    val settingsTamperGraceUntil: Long = 0L
) {
    fun isManualTimerActive(nowMillis: Long = System.currentTimeMillis()): Boolean =
        lockEndTimestamp > nowMillis
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/data/PreferenceManager.kt',
    name: 'PreferenceManager.kt',
    language: 'kotlin',
    category: 'Data & Persistence',
    summary: 'Dual-layer persistence backed by Device-Protected SharedPreferences (instant Boot/Service access) and Jetpack DataStore with StateFlow reactivity.',
    content: `package com.focusguard.app.data

import android.content.Context
import android.content.SharedPreferences
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

private val Context.focusDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "focusguard_datastore"
)

/**
 * Thread-safe persistence manager combining synchronous Device-Protected SharedPreferences
 * (critical for zero-latency reads inside AccessibilityService and Direct-Boot BootReceiver)
 * with Jetpack DataStore mirror persistence and Compose-ready StateFlow emissions.
 */
class PreferenceManager(context: Context) {

    private val appContext = context.applicationContext
    private val deviceProtectedContext = appContext.createDeviceProtectedStorageContext()
    private val prefs: SharedPreferences = deviceProtectedContext.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )
    private val ioScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val _state = MutableStateFlow(readSnapshotSync())
    val state: StateFlow<FocusGuardState> = _state.asStateFlow()

    init {
        if (!prefs.contains(KEY_INITIALIZED)) {
            seedDefaultConfiguration()
        }
        resetDailyCounterIfNeeded()
        _state.value = readSnapshotSync()
    }

    private fun seedDefaultConfiguration() {
        val defaultBlocked = setOf(
            "com.google.android.youtube",
            "com.instagram.android",
            "com.facebook.katana",
            "com.snapchat.android",
            "com.twitter.android",
            "com.zhiliaoapp.musically"
        )
        val defaultSchedules = listOf(
            FocusSchedule(
                id = "study-default",
                name = "Study Time",
                startHour = 9,
                startMinute = 0,
                endHour = 14,
                endMinute = 0,
                daysOfWeek = setOf(1, 2, 3, 4, 5),
                isEnabled = false
            ),
            FocusSchedule(
                id = "sleep-default",
                name = "Sleep Time",
                startHour = 22,
                startMinute = 30,
                endHour = 6,
                endMinute = 30,
                daysOfWeek = setOf(1, 2, 3, 4, 5, 6, 7),
                isEnabled = false
            )
        )
        prefs.edit()
            .putBoolean(KEY_INITIALIZED, true)
            .putStringSet(KEY_BLOCKED_PACKAGES, defaultBlocked)
            .putBoolean(KEY_STRICT_LOCK, true)
            .putString(KEY_SCHEDULES_JSON, serializeSchedules(defaultSchedules))
            .putString(KEY_COUNTER_DATE, LocalDate.now().toString())
            .putInt(KEY_BLOCKED_ATTEMPTS, 0)
            .apply()
        mirrorToDataStore(readSnapshotSync())
    }

    private fun readSnapshotSync(): FocusGuardState {
        resetDailyCounterIfNeeded()
        return FocusGuardState(
            blockedPackages = prefs.getStringSet(KEY_BLOCKED_PACKAGES, emptySet())?.toSet() ?: emptySet(),
            lockStartTimestamp = prefs.getLong(KEY_LOCK_START_TS, 0L),
            lockEndTimestamp = prefs.getLong(KEY_LOCK_END_TS, 0L),
            strictLockMode = prefs.getBoolean(KEY_STRICT_LOCK, true),
            blockedAttemptsToday = prefs.getInt(KEY_BLOCKED_ATTEMPTS, 0),
            schedules = deserializeSchedules(prefs.getString(KEY_SCHEDULES_JSON, "[]") ?: "[]"),
            settingsTamperGraceUntil = prefs.getLong(KEY_TAMPER_GRACE_UNTIL, 0L)
        )
    }

    private fun publishState() {
        val updated = readSnapshotSync()
        _state.value = updated
        mirrorToDataStore(updated)
    }

    private fun mirrorToDataStore(snapshot: FocusGuardState) {
        ioScope.launch {
            runCatching {
                appContext.focusDataStore.edit { ds ->
                    ds[DS_BLOCKED_PACKAGES] = snapshot.blockedPackages
                    ds[DS_LOCK_START_TS] = snapshot.lockStartTimestamp
                    ds[DS_LOCK_END_TS] = snapshot.lockEndTimestamp
                    ds[DS_STRICT_LOCK] = snapshot.strictLockMode
                    ds[DS_BLOCKED_ATTEMPTS] = snapshot.blockedAttemptsToday
                    ds[DS_SCHEDULES_JSON] = serializeSchedules(snapshot.schedules)
                }
            }
        }
    }

    private fun resetDailyCounterIfNeeded() {
        val today = LocalDate.now().toString()
        val storedDate = prefs.getString(KEY_COUNTER_DATE, null)
        if (storedDate != today) {
            prefs.edit()
                .putString(KEY_COUNTER_DATE, today)
                .putInt(KEY_BLOCKED_ATTEMPTS, 0)
                .apply()
        }
    }

    // --- Focus Timer Operations ---

    fun startFocusSession(durationMillis: Long) {
        val now = System.currentTimeMillis()
        val end = now + durationMillis.coerceAtLeast(60_000L)
        prefs.edit()
            .putLong(KEY_LOCK_START_TS, now)
            .putLong(KEY_LOCK_END_TS, end)
            .apply()
        publishState()
    }

    fun stopFocusSession() {
        prefs.edit()
            .putLong(KEY_LOCK_START_TS, 0L)
            .putLong(KEY_LOCK_END_TS, 0L)
            .apply()
        publishState()
    }

    fun setStrictLockMode(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_STRICT_LOCK, enabled).apply()
        publishState()
    }

    // --- Blocked App Management ---

    fun setPackageBlocked(packageName: String, blocked: Boolean) {
        val current = getBlockedPackages().toMutableSet()
        if (blocked) current.add(packageName) else current.remove(packageName)
        prefs.edit().putStringSet(KEY_BLOCKED_PACKAGES, current).apply()
        publishState()
    }

    fun getBlockedPackages(): Set<String> =
        prefs.getStringSet(KEY_BLOCKED_PACKAGES, emptySet())?.toSet() ?: emptySet()

    // --- Schedule Management ---

    fun upsertSchedule(schedule: FocusSchedule) {
        val existing = getSchedules().toMutableList()
        val idx = existing.indexOfFirst { it.id == schedule.id }
        if (idx >= 0) existing[idx] = schedule else existing.add(schedule)
        prefs.edit().putString(KEY_SCHEDULES_JSON, serializeSchedules(existing)).apply()
        publishState()
    }

    fun deleteSchedule(scheduleId: String) {
        val updated = getSchedules().filterNot { it.id == scheduleId }
        prefs.edit().putString(KEY_SCHEDULES_JSON, serializeSchedules(updated)).apply()
        publishState()
    }

    fun toggleSchedule(scheduleId: String, enabled: Boolean) {
        val updated = getSchedules().map {
            if (it.id == scheduleId) it.copy(isEnabled = enabled) else it
        }
        prefs.edit().putString(KEY_SCHEDULES_JSON, serializeSchedules(updated)).apply()
        publishState()
    }

    fun getSchedules(): List<FocusSchedule> =
        deserializeSchedules(prefs.getString(KEY_SCHEDULES_JSON, "[]") ?: "[]")

    // --- Attempt Counter & Tamper Grace ---

    fun incrementBlockedAttempts(): Int {
        resetDailyCounterIfNeeded()
        val next = prefs.getInt(KEY_BLOCKED_ATTEMPTS, 0) + 1
        prefs.edit().putInt(KEY_BLOCKED_ATTEMPTS, next).apply()
        publishState()
        return next
    }

    fun grantSettingsTamperGrace(durationMillis: Long = 15_000L) {
        prefs.edit()
            .putLong(KEY_TAMPER_GRACE_UNTIL, System.currentTimeMillis() + durationMillis)
            .apply()
        publishState()
    }

    fun isSettingsTamperGraceActive(nowMillis: Long = System.currentTimeMillis()): Boolean =
        prefs.getLong(KEY_TAMPER_GRACE_UNTIL, 0L) > nowMillis

    // --- Real-Time Lock Evaluation (Manual Timer + Recurring Schedules) ---

    fun isFocusActiveNow(nowMillis: Long = System.currentTimeMillis()): Boolean =
        getEffectiveLockEndTimestamp(nowMillis) > nowMillis

    /**
     * Returns the furthest active lock end timestamp across the manual timer
     * and any currently active recurring schedule (handling overnight ranges like 22:30 - 06:30).
     */
    fun getEffectiveLockEndTimestamp(nowMillis: Long = System.currentTimeMillis()): Long {
        var effectiveEnd = prefs.getLong(KEY_LOCK_END_TS, 0L)
        val nowDateTime = LocalDateTime.now()
        val todayDow = nowDateTime.dayOfWeek.value // 1=Mon..7=Sun
        val yesterdayDow = if (todayDow == 1) 7 else todayDow - 1
        val nowTime = nowDateTime.toLocalTime()
        val zone = ZoneId.systemDefault()

        for (schedule in getSchedules()) {
            if (!schedule.isEnabled || schedule.daysOfWeek.isEmpty()) continue
            val start = LocalTime.of(schedule.startHour, schedule.startMinute)
            val end = LocalTime.of(schedule.endHour, schedule.endMinute)

            val scheduleEndDateTime: LocalDateTime? = if (!end.isBefore(start)) {
                // Same-day schedule (e.g., 09:00 to 14:00)
                if (todayDow in schedule.daysOfWeek && !nowTime.isBefore(start) && nowTime.isBefore(end)) {
                    LocalDateTime.of(nowDateTime.toLocalDate(), end)
                } else null
            } else {
                // Overnight schedule (e.g., 22:30 to 06:30)
                when {
                    todayDow in schedule.daysOfWeek && !nowTime.isBefore(start) ->
                        LocalDateTime.of(nowDateTime.toLocalDate().plusDays(1), end)
                    yesterdayDow in schedule.daysOfWeek && nowTime.isBefore(end) ->
                        LocalDateTime.of(nowDateTime.toLocalDate(), end)
                    else -> null
                }
            }

            if (scheduleEndDateTime != null) {
                val endMillis = scheduleEndDateTime.atZone(zone).toInstant().toEpochMilli()
                if (endMillis > effectiveEnd) {
                    effectiveEnd = endMillis
                }
            }
        }
        return effectiveEnd
    }

    private fun serializeSchedules(schedules: List<FocusSchedule>): String {
        val array = JSONArray()
        schedules.forEach { s ->
            val daysArray = JSONArray()
            s.daysOfWeek.sorted().forEach { daysArray.put(it) }
            val obj = JSONObject().apply {
                put("id", s.id)
                put("name", s.name)
                put("startHour", s.startHour)
                put("startMinute", s.startMinute)
                put("endHour", s.endHour)
                put("endMinute", s.endMinute)
                put("daysOfWeek", daysArray)
                put("isEnabled", s.isEnabled)
            }
            array.put(obj)
        }
        return array.toString()
    }

    private fun deserializeSchedules(rawJson: String): List<FocusSchedule> {
        return runCatching {
            val array = JSONArray(rawJson)
            buildList {
                for (i in 0 until array.length()) {
                    val obj = array.getJSONObject(i)
                    val daysJson = obj.getJSONArray("daysOfWeek")
                    val days = mutableSetOf<Int>()
                    for (d in 0 until daysJson.length()) {
                        days.add(daysJson.getInt(d))
                    }
                    add(
                        FocusSchedule(
                            id = obj.getString("id"),
                            name = obj.getString("name"),
                            startHour = obj.getInt("startHour"),
                            startMinute = obj.getInt("startMinute"),
                            endHour = obj.getInt("endHour"),
                            endMinute = obj.getInt("endMinute"),
                            daysOfWeek = days,
                            isEnabled = obj.getBoolean("isEnabled")
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    companion object {
        private const val PREFS_NAME = "focusguard_secure_prefs"
        private const val KEY_INITIALIZED = "initialized"
        private const val KEY_BLOCKED_PACKAGES = "blocked_packages"
        private const val KEY_LOCK_START_TS = "lock_start_ts"
        private const val KEY_LOCK_END_TS = "lock_end_ts"
        private const val KEY_STRICT_LOCK = "strict_lock_mode"
        private const val KEY_BLOCKED_ATTEMPTS = "blocked_attempts_today"
        private const val KEY_COUNTER_DATE = "counter_date"
        private const val KEY_SCHEDULES_JSON = "schedules_json"
        private const val KEY_TAMPER_GRACE_UNTIL = "tamper_grace_until"

        private val DS_BLOCKED_PACKAGES = stringSetPreferencesKey("blocked_packages")
        private val DS_LOCK_START_TS = longPreferencesKey("lock_start_ts")
        private val DS_LOCK_END_TS = longPreferencesKey("lock_end_ts")
        private val DS_STRICT_LOCK = booleanPreferencesKey("strict_lock_mode")
        private val DS_BLOCKED_ATTEMPTS = intPreferencesKey("blocked_attempts_today")
        private val DS_SCHEDULES_JSON = stringPreferencesKey("schedules_json")

        val DAY_LABELS = listOf(
            DayOfWeek.MONDAY.value to "M",
            DayOfWeek.TUESDAY.value to "T",
            DayOfWeek.WEDNESDAY.value to "W",
            DayOfWeek.THURSDAY.value to "T",
            DayOfWeek.FRIDAY.value to "F",
            DayOfWeek.SATURDAY.value to "S",
            DayOfWeek.SUNDAY.value to "S"
        )
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/security/BiometricAuthHelper.kt',
    name: 'BiometricAuthHelper.kt',
    language: 'kotlin',
    category: 'Core Services & Security',
    summary: 'Native Android BiometricPrompt + DEVICE_CREDENTIAL helper requiring phone PIN, Pattern, Password, or Fingerprint before any security action.',
    content: `package com.focusguard.app.security

import android.app.KeyguardManager
import android.content.Context
import android.os.Build
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity

/**
 * Enforces native Android device screen lock verification (PIN, Pattern, Password, or Biometric).
 * Uses BiometricPrompt with BIOMETRIC_STRONG | DEVICE_CREDENTIAL on API 30+,
 * and gracefully validates device security readiness on API 26-29.
 */
object BiometricAuthHelper {

    fun isDeviceSecured(context: Context): Boolean {
        val keyguardManager = context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
        return keyguardManager.isDeviceSecure
    }

    fun authenticate(
        activity: FragmentActivity,
        title: String,
        subtitle: String,
        onSuccess: () -> Unit,
        onFailureOrCancel: (reason: String) -> Unit
    ) {
        val biometricManager = BiometricManager.from(activity)
        val authenticators = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            BIOMETRIC_STRONG or DEVICE_CREDENTIAL
        } else {
            DEVICE_CREDENTIAL
        }

        val canAuth = biometricManager.canAuthenticate(authenticators)
        if (canAuth != BiometricManager.BIOMETRIC_SUCCESS && !isDeviceSecured(activity)) {
            onFailureOrCancel("Please configure a Screen Lock PIN, Pattern, or Password in Android Settings.")
            return
        }

        val executor = ContextCompat.getMainExecutor(activity)
        val callback = object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                super.onAuthenticationSucceeded(result)
                onSuccess()
            }

            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                super.onAuthenticationError(errorCode, errString)
                onFailureOrCancel(errString.toString())
            }

            override fun onAuthenticationFailed() {
                super.onAuthenticationFailed()
                // BiometricPrompt remains visible for retry; no immediate abort needed.
            }
        }

        val prompt = BiometricPrompt(activity, executor, callback)
        val promptInfoBuilder = BiometricPrompt.PromptInfo.Builder()
            .setTitle(title)
            .setSubtitle(subtitle)
            .setConfirmationRequired(false)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            promptInfoBuilder.setAllowedAuthenticators(BIOMETRIC_STRONG or DEVICE_CREDENTIAL)
        } else {
            @Suppress("DEPRECATION")
            promptInfoBuilder.setDeviceCredentialAllowed(true)
        }

        prompt.authenticate(promptInfoBuilder.build())
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/security/FocusDeviceAdminReceiver.kt',
    name: 'FocusDeviceAdminReceiver.kt',
    language: 'kotlin',
    category: 'Core Services & Security',
    summary: 'DeviceAdminReceiver blocking standard Android app uninstallation while Uninstall Protection is enabled.',
    content: `package com.focusguard.app.security

import android.app.admin.DeviceAdminReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.Toast
import com.focusguard.app.data.PreferenceManager

/**
 * Prevents standard uninstallation of FocusGuard while Device Administrator mode is active.
 * Combined with AppBlockerService's Settings Tamper Protection, users must authenticate with
 * their phone's screen lock PIN/Pattern/Password/Biometric before disabling Device Admin.
 */
class FocusDeviceAdminReceiver : DeviceAdminReceiver() {

    override fun onEnabled(context: Context, intent: Intent) {
        super.onEnabled(context, intent)
        Toast.makeText(
            context,
            "FocusGuard Uninstall Protection enabled.",
            Toast.LENGTH_SHORT
        ).show()
    }

    override fun onDisableRequested(context: Context, intent: Intent): CharSequence {
        val prefs = PreferenceManager(context)
        return if (prefs.isFocusActiveNow()) {
            "A FocusGuard lock session is currently active. Disabling Uninstall Protection will break your focus commitment."
        } else {
            "Disabling Device Admin allows FocusGuard to be uninstalled."
        }
    }

    override fun onDisabled(context: Context, intent: Intent) {
        super.onDisabled(context, intent)
        Toast.makeText(
            context,
            "FocusGuard Uninstall Protection disabled.",
            Toast.LENGTH_SHORT
        ).show()
    }

    companion object {
        fun getComponentName(context: Context): ComponentName =
            ComponentName(context.applicationContext, FocusDeviceAdminReceiver::class.java)
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/service/AppBlockerService.kt',
    name: 'AppBlockerService.kt',
    language: 'kotlin',
    category: 'Core Services & Security',
    summary: 'Battery-efficient AccessibilityService intercepting blocked apps and Android Settings tamper attempts in real time.',
    content: `package com.focusguard.app.service

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.focusguard.app.data.PreferenceManager
import com.focusguard.app.ui.BlockerOverlayActivity
import com.focusguard.app.ui.SecurityChallengeActivity

/**
 * Real-time app interceptor and Settings tamper shield.
 * Listens primarily to TYPE_WINDOW_STATE_CHANGED to minimize wakeups and battery drain,
 * inspecting Android Settings node text ONLY when a focus session is actively locked.
 */
class AppBlockerService : AccessibilityService() {

    private lateinit var preferenceManager: PreferenceManager
    private var lastBlockedLaunchMillis: Long = 0L
    private var lastTamperChallengeMillis: Long = 0L

    override fun onServiceConnected() {
        super.onServiceConnected()
        preferenceManager = PreferenceManager(applicationContext)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val pkgName = event.packageName?.toString() ?: return

        // Never intercept FocusGuard itself or SystemUI status/notification shade
        if (pkgName == packageName || pkgName == "com.android.systemui") return

        if (!::preferenceManager.isInitialized) {
            preferenceManager = PreferenceManager(applicationContext)
        }

        val now = System.currentTimeMillis()
        val effectiveEndTs = preferenceManager.getEffectiveLockEndTimestamp(now)
        if (effectiveEndTs <= now) {
            return
        }

        // 1. Settings Tamper Protection (Device Admin Apps, Accessibility, App Info)
        if (pkgName in PROTECTED_SETTINGS_PACKAGES) {
            if (!preferenceManager.isSettingsTamperGraceActive(now)) {
                val className = event.className?.toString().orEmpty()
                if (isSensitiveSettingsScreen(className, rootInActiveWindow)) {
                    triggerSettingsSecurityChallenge(now)
                }
            }
            return
        }

        // 2. Real-Time Blocked App Interception on Window State Transition
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            val blockedPackages = preferenceManager.getBlockedPackages()
            if (pkgName in blockedPackages) {
                if (now - lastBlockedLaunchMillis >= BLOCK_DEBOUNCE_MS) {
                    lastBlockedLaunchMillis = now
                    preferenceManager.incrementBlockedAttempts()
                    launchBlockerOverlay(pkgName, effectiveEndTs)
                }
            }
        }
    }

    override fun onInterrupt() {
        // No transient streams to tear down.
    }

    private fun launchBlockerOverlay(blockedPackage: String, lockEndTimestamp: Long) {
        val intent = Intent(this, BlockerOverlayActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            putExtra(BlockerOverlayActivity.EXTRA_BLOCKED_PACKAGE, blockedPackage)
            putExtra(BlockerOverlayActivity.EXTRA_LOCK_END_TS, lockEndTimestamp)
        }
        startActivity(intent)
    }

    private fun triggerSettingsSecurityChallenge(now: Long) {
        if (now - lastTamperChallengeMillis < TAMPER_DEBOUNCE_MS) return
        lastTamperChallengeMillis = now

        val challengeIntent = Intent(this, SecurityChallengeActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP
            )
            putExtra(
                SecurityChallengeActivity.EXTRA_REASON,
                "Device screen lock verification required to access protected Android settings while FocusGuard is active."
            )
        }
        startActivity(challengeIntent)
    }

    /**
     * Inspects Settings Activity class names and a bounded shallow pass of active window text
     * to detect attempts to open Device Admin, Accessibility, or FocusGuard's App Info screen.
     */
    private fun isSensitiveSettingsScreen(
        className: String,
        rootNode: AccessibilityNodeInfo?
    ): Boolean {
        val lowerClass = className.lowercase()
        if (SENSITIVE_SETTINGS_CLASSES.any { lowerClass.contains(it) }) {
            return true
        }
        if (rootNode == null) return false
        return containsSensitiveKeyword(rootNode, depth = 0)
    }

    private fun containsSensitiveKeyword(node: AccessibilityNodeInfo?, depth: Int): Boolean {
        if (node == null || depth > MAX_NODE_DEPTH) return false
        val text = buildString {
            node.text?.let { append(it.toString().lowercase()).append(' ') }
            node.contentDescription?.let { append(it.toString().lowercase()) }
        }
        if (text.isNotBlank() && SENSITIVE_KEYWORDS.any { text.contains(it) }) {
            return true
        }
        for (i in 0 until node.childCount) {
            val child = node.getChild(i) ?: continue
            val matched = containsSensitiveKeyword(child, depth + 1)
            child.recycle()
            if (matched) return true
        }
        return false
    }

    companion object {
        private const val BLOCK_DEBOUNCE_MS = 450L
        private const val TAMPER_DEBOUNCE_MS = 1200L
        private const val MAX_NODE_DEPTH = 6

        private val PROTECTED_SETTINGS_PACKAGES = setOf(
            "com.android.settings",
            "com.samsung.android.settings",
            "com.miui.securitycenter",
            "com.coloros.safecenter",
            "com.google.android.packageinstaller",
            "com.android.packageinstaller"
        )

        private val SENSITIVE_SETTINGS_CLASSES = listOf(
            "deviceadminadd",
            "deviceadminsettings",
            "installedappdetails",
            "accessibilitysettings",
            "toggleaccessibilityservicepreferencefragment",
            "uninstall"
        )

        private val SENSITIVE_KEYWORDS = listOf(
            "focusguard",
            "device admin",
            "deactivate this device admin",
            "uninstall",
            "force stop",
            "use focusguard",
            "accessibility"
        )
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/receiver/BootReceiver.kt',
    name: 'BootReceiver.kt',
    language: 'kotlin',
    category: 'Core Services & Security',
    summary: 'Direct-boot BroadcastReceiver restoring active lock state and posting persistent lock status after device reboot.',
    content: `package com.focusguard.app.receiver

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.focusguard.app.MainActivity
import com.focusguard.app.data.PreferenceManager
import java.util.concurrent.TimeUnit

/**
 * Ensures active focus timers and schedules survive reboots without resetting.
 * Android automatically rebinds enabled AccessibilityServices on boot; this receiver
 * validates the persisted lockEndTimestamp and restores the persistent status notification.
 */
class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        if (
            action != Intent.ACTION_BOOT_COMPLETED &&
            action != Intent.ACTION_LOCKED_BOOT_COMPLETED &&
            action != Intent.ACTION_MY_PACKAGE_REPLACED
        ) {
            return
        }

        val prefs = PreferenceManager(context)
        val now = System.currentTimeMillis()
        val effectiveEnd = prefs.getEffectiveLockEndTimestamp(now)

        if (effectiveEnd > now) {
            val remainingMinutes = TimeUnit.MILLISECONDS.toMinutes(effectiveEnd - now).coerceAtLeast(1)
            postFocusActiveNotification(context, remainingMinutes)
        }
    }

    private fun postFocusActiveNotification(context: Context, remainingMinutes: Long) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "FocusGuard Active Protection",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Displays active focus lock status after reboot."
            }
            manager.createNotificationChannel(channel)
        }

        val openAppIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            1001,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val hours = remainingMinutes / 60
        val mins = remainingMinutes % 60
        val durationText = if (hours > 0) "\${hours}h \${mins}m" else "\${mins}m"

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_lock)
            .setContentTitle("FocusGuard Protection Resumed")
            .setContentText("Distracting apps remain locked for \$durationText.")
            .setOngoing(true)
            .setContentIntent(pendingIntent)
            .build()

        manager.notify(NOTIFICATION_ID, notification)
    }

    companion object {
        private const val CHANNEL_ID = "focusguard_active_lock"
        private const val NOTIFICATION_ID = 4096
    }
}
`
  }
];
