import { AndroidProjectFile } from './types';

export const UI_SCREENS_KOTLIN_FILES: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/focusguard/app/ui/theme/Theme.kt',
    name: 'Theme.kt',
    language: 'kotlin',
    category: 'Jetpack Compose UI',
    summary: 'Dark Mode (#0B0F19) Material3 color palette with neon cyan (#00F5D4), electric purple (#7B2CBF), and reusable GlassCard composable.',
    content: `package com.focusguard.app.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

val FocusBgDark = Color(0xFF0B0F19)
val FocusSurfaceGlass = Color(0xCC131B2E)
val FocusSurfaceElevated = Color(0xFF18223A)
val FocusBorderSubtle = Color(0x26FFFFFF)
val NeonCyan = Color(0xFF00F5D4)
val ElectricPurple = Color(0xFF7B2CBF)
val TextPrimary = Color(0xFFF1F5F9)
val TextSecondary = Color(0xFF94A3B8)
val StatusGranted = Color(0xFF10B981)
val StatusRequired = Color(0xFFEF4444)

private val FocusDarkColorScheme = darkColorScheme(
    primary = NeonCyan,
    onPrimary = Color(0xFF041311),
    secondary = ElectricPurple,
    onSecondary = Color.White,
    background = FocusBgDark,
    onBackground = TextPrimary,
    surface = FocusSurfaceElevated,
    onSurface = TextPrimary,
    surfaceVariant = FocusSurfaceGlass,
    onSurfaceVariant = TextSecondary,
    error = StatusRequired,
    onError = Color.White
)

private val FocusTypography = Typography(
    headlineLarge = TextStyle(
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.5).sp,
        color = TextPrimary
    ),
    headlineSmall = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
        color = TextPrimary
    ),
    titleMedium = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        color = TextPrimary
    ),
    bodyMedium = TextStyle(
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        color = TextSecondary
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        color = TextSecondary
    )
)

@Composable
fun FocusGuardTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = FocusDarkColorScheme,
        typography = FocusTypography,
        content = content
    )
}

@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 20.dp,
    borderColor: Color = FocusBorderSubtle,
    contentPadding: Dp = 18.dp,
    content: @Composable ColumnScope.() -> Unit
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(cornerRadius),
        color = FocusSurfaceGlass,
        border = BorderStroke(1.dp, borderColor),
        tonalElevation = 0.dp
    ) {
        Column(modifier = Modifier.padding(contentPadding), content = content)
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/ui/screens/PermissionOnboardingScreen.kt',
    name: 'PermissionOnboardingScreen.kt',
    language: 'kotlin',
    category: 'Jetpack Compose UI',
    summary: 'Screen 1: 4-step Permission Onboarding Checklist with live Granted/Required indicators and direct Android system settings intents.',
    content: `package com.focusguard.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccessibilityNew
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Layers
import androidx.compose.material.icons.rounded.QueryStats
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.focusguard.app.data.PermissionSnapshot
import com.focusguard.app.ui.theme.ElectricPurple
import com.focusguard.app.ui.theme.FocusBgDark
import com.focusguard.app.ui.theme.GlassCard
import com.focusguard.app.ui.theme.NeonCyan
import com.focusguard.app.ui.theme.StatusGranted
import com.focusguard.app.ui.theme.StatusRequired
import com.focusguard.app.ui.theme.TextPrimary
import com.focusguard.app.ui.theme.TextSecondary

@Composable
fun PermissionOnboardingScreen(
    permissions: PermissionSnapshot,
    onRequestUsageAccess: () -> Unit,
    onRequestOverlay: () -> Unit,
    onRequestAccessibility: () -> Unit,
    onRequestDeviceAdmin: () -> Unit
) {
    val scrollState = rememberScrollState()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(FocusBgDark)
            .verticalScroll(scrollState)
            .padding(horizontal = 20.dp, vertical = 28.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(NeonCyan.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.Shield,
                    contentDescription = null,
                    tint = NeonCyan,
                    modifier = Modifier.size(24.dp)
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column {
                Text(
                    text = "FocusGuard Setup",
                    style = MaterialTheme.typography.headlineSmall
                )
                Text(
                    text = "\${permissions.grantedCount} of 4 required system protections active",
                    style = MaterialTheme.typography.bodyMedium
                )
            }
        }

        LinearProgressIndicator(
            progress = { permissions.grantedCount / 4f },
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(3.dp)),
            color = NeonCyan,
            trackColor = Color.White.copy(alpha = 0.08f)
        )

        Spacer(modifier = Modifier.height(4.dp))

        PermissionChecklistCard(
            index = "01",
            title = "Usage Access",
            description = "Verifies foreground app usage statistics for reliable session enforcement.",
            icon = Icons.Rounded.QueryStats,
            granted = permissions.usageAccessGranted,
            buttonLabel = "Open Usage Settings",
            onClick = onRequestUsageAccess
        )

        PermissionChecklistCard(
            index = "02",
            title = "Display Over Other Apps",
            description = "Allows FocusGuard to render the full-screen focus lock over blocked apps.",
            icon = Icons.Rounded.Layers,
            granted = permissions.overlayGranted,
            buttonLabel = "Allow Overlay",
            onClick = onRequestOverlay
        )

        PermissionChecklistCard(
            index = "03",
            title = "Accessibility Service",
            description = "Detects blocked apps and Android Settings tamper attempts with minimal battery usage.",
            icon = Icons.Rounded.AccessibilityNew,
            granted = permissions.accessibilityGranted,
            buttonLabel = "Enable Service",
            onClick = onRequestAccessibility
        )

        PermissionChecklistCard(
            index = "04",
            title = "Uninstall Protection",
            description = "Activates Device Administrator lock so FocusGuard cannot be removed without your phone PIN or biometric.",
            icon = Icons.Rounded.AdminPanelSettings,
            granted = permissions.deviceAdminGranted,
            buttonLabel = "Activate Device Admin",
            onClick = onRequestDeviceAdmin
        )
    }
}

@Composable
private fun PermissionChecklistCard(
    index: String,
    title: String,
    description: String,
    icon: ImageVector,
    granted: Boolean,
    buttonLabel: String,
    onClick: () -> Unit
) {
    GlassCard(
        modifier = Modifier.fillMaxWidth(),
        borderColor = if (granted) StatusGranted.copy(alpha = 0.35f) else Color.White.copy(alpha = 0.12f)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = if (granted) NeonCyan else ElectricPurple,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "\$index. \$title",
                    style = MaterialTheme.typography.titleMedium
                )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = if (granted) Icons.Rounded.CheckCircle else Icons.Rounded.ErrorOutline,
                    contentDescription = null,
                    tint = if (granted) StatusGranted else StatusRequired,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = if (granted) "Granted" else "Required",
                    color = if (granted) StatusGranted else StatusRequired,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = description,
            style = MaterialTheme.typography.bodyMedium,
            color = TextSecondary
        )

        if (!granted) {
            Spacer(modifier = Modifier.height(14.dp))
            Button(
                onClick = onClick,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = NeonCyan,
                    contentColor = Color(0xFF041311)
                )
            ) {
                Text(text = buttonLabel, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/ui/screens/HomeDashboardScreen.kt',
    name: 'HomeDashboardScreen.kt',
    language: 'kotlin',
    category: 'Jetpack Compose UI',
    summary: 'Screen 2: Animated circular countdown ring, quick presets, Custom Time Picker, Strict Lock 30-second cool-down + Biometric unlock, and Security Settings.',
    content: `package com.focusguard.app.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.focusguard.app.data.FocusGuardState
import com.focusguard.app.ui.theme.ElectricPurple
import com.focusguard.app.ui.theme.FocusBgDark
import com.focusguard.app.ui.theme.FocusSurfaceElevated
import com.focusguard.app.ui.theme.GlassCard
import com.focusguard.app.ui.theme.NeonCyan
import com.focusguard.app.ui.theme.StatusRequired
import com.focusguard.app.ui.theme.TextPrimary
import com.focusguard.app.ui.theme.TextSecondary
import kotlinx.coroutines.delay

@Composable
fun HomeDashboardScreen(
    state: FocusGuardState,
    effectiveLockEndTs: Long,
    onStartTimer: (durationMillis: Long) -> Unit,
    onRequestStopTimer: () -> Unit,
    onToggleStrictLock: (Boolean) -> Unit,
    onOpenSecuritySettings: () -> Unit
) {
    var nowMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }
    var showCustomPicker by remember { mutableStateOf(false) }
    var cooldownSeconds by remember { mutableIntStateOf(0) }
    var awaitingCooldownUnlock by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        while (true) {
            nowMillis = System.currentTimeMillis()
            delay(1000L)
        }
    }

    LaunchedEffect(awaitingCooldownUnlock, cooldownSeconds) {
        if (awaitingCooldownUnlock && cooldownSeconds > 0) {
            delay(1000L)
            cooldownSeconds -= 1
        } else if (awaitingCooldownUnlock && cooldownSeconds == 0) {
            awaitingCooldownUnlock = false
            onRequestStopTimer()
        }
    }

    val remainingMillis = (effectiveLockEndTs - nowMillis).coerceAtLeast(0L)
    val isLocked = remainingMillis > 0L
    val totalDuration = (state.lockEndTimestamp - state.lockStartTimestamp).coerceAtLeast(1L)
    val rawProgress = if (isLocked) {
        (remainingMillis.toFloat() / totalDuration.toFloat()).coerceIn(0.02f, 1f)
    } else 0f

    val animatedProgress by animateFloatAsState(
        targetValue = rawProgress,
        animationSpec = tween(durationMillis = 600),
        label = "ringProgress"
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(FocusBgDark)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Top Header
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(text = "FocusGuard", style = MaterialTheme.typography.headlineSmall)
                Text(
                    text = if (isLocked) "Active lock protecting \${state.blockedPackages.size} apps"
                    else "Ready to lock \${state.blockedPackages.size} selected apps",
                    style = MaterialTheme.typography.bodyMedium
                )
            }
            IconButton(onClick = onOpenSecuritySettings) {
                Icon(
                    imageVector = Icons.Rounded.Security,
                    contentDescription = "Security Settings",
                    tint = NeonCyan
                )
            }
        }

        // Animated Circular Progress Ring Card
        GlassCard(
            modifier = Modifier.fillMaxWidth(),
            borderColor = if (isLocked) NeonCyan.copy(alpha = 0.38f) else Color.White.copy(alpha = 0.12f)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp),
                contentAlignment = Alignment.Center
            ) {
                Canvas(modifier = Modifier.size(216.dp)) {
                    val strokeWidth = 14.dp.toPx()
                    val diameter = size.minDimension - strokeWidth
                    val topLeft = Offset(strokeWidth / 2f, strokeWidth / 2f)

                    drawArc(
                        color = Color.White.copy(alpha = 0.08f),
                        startAngle = -90f,
                        sweepAngle = 360f,
                        useCenter = false,
                        topLeft = topLeft,
                        size = Size(diameter, diameter),
                        style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
                    )

                    if (animatedProgress > 0f) {
                        drawArc(
                            brush = Brush.sweepGradient(listOf(NeonCyan, ElectricPurple, NeonCyan)),
                            startAngle = -90f,
                            sweepAngle = 360f * animatedProgress,
                            useCenter = false,
                            topLeft = topLeft,
                            size = Size(diameter, diameter),
                            style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
                        )
                    }
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = if (isLocked) Icons.Rounded.Lock else Icons.Rounded.LockOpen,
                        contentDescription = null,
                        tint = if (isLocked) NeonCyan else TextSecondary,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = formatCountdown(remainingMillis),
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 32.sp,
                        color = TextPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (isLocked) "Focus Session Active" else "Not Locked",
                        fontSize = 13.sp,
                        color = if (isLocked) NeonCyan else TextSecondary,
                        fontWeight = FontWeight.Medium
                    )
                }
            }

            if (isLocked) {
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedButton(
                    onClick = {
                        if (state.strictLockMode && !awaitingCooldownUnlock) {
                            cooldownSeconds = 30
                            awaitingCooldownUnlock = true
                        } else if (!state.strictLockMode) {
                            onRequestStopTimer()
                        }
                    },
                    enabled = !awaitingCooldownUnlock,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(46.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text(
                        text = if (awaitingCooldownUnlock) {
                            "Strict Cool-down: \${cooldownSeconds}s remaining..."
                        } else if (state.strictLockMode) {
                            "Request Early Unlock (30s + PIN)"
                        } else {
                            "Stop Focus Session (PIN Required)"
                        },
                        color = if (awaitingCooldownUnlock) NeonCyan else StatusRequired,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        // Quick-Start Duration Presets
        if (!isLocked) {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Text(text = "Quick Focus Session", style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(12.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    PresetButton(
                        label = "30 Mins",
                        modifier = Modifier.weight(1f),
                        onClick = { onStartTimer(30L * 60_000L) }
                    )
                    PresetButton(
                        label = "1 Hour",
                        modifier = Modifier.weight(1f),
                        onClick = { onStartTimer(60L * 60_000L) }
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    PresetButton(
                        label = "2 Hours",
                        modifier = Modifier.weight(1f),
                        onClick = { onStartTimer(120L * 60_000L) }
                    )
                    PresetButton(
                        label = "4 Hours",
                        modifier = Modifier.weight(1f),
                        onClick = { onStartTimer(240L * 60_000L) }
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                Button(
                    onClick = { showCustomPicker = true },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(46.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = ElectricPurple,
                        contentColor = Color.White
                    )
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Timer,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(text = "Custom Time Picker", fontWeight = FontWeight.SemiBold)
                }
            }
        }

        // Strict Lock Mode Toggle
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(text = "Strict Lock Mode", style = MaterialTheme.typography.titleMedium)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Requires device screen PIN/biometric plus a mandatory 30-second cool-down to cancel early.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
                Spacer(modifier = Modifier.width(12.dp))
                Switch(
                    checked = state.strictLockMode,
                    onCheckedChange = onToggleStrictLock,
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = Color(0xFF041311),
                        checkedTrackColor = NeonCyan
                    )
                )
            }
        }

        // Daily Blocked Attempts Summary Card
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(text = "Distractions Blocked Today", style = MaterialTheme.typography.bodyMedium)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "\${state.blockedAttemptsToday}",
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 30.sp,
                        color = NeonCyan
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(text = "Active Schedules", style = MaterialTheme.typography.bodyMedium)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "\${state.schedules.count { it.isEnabled }} / \${state.schedules.size}",
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 18.sp,
                        color = TextPrimary
                    )
                }
            }
        }
    }

    if (showCustomPicker) {
        CustomDurationPickerDialog(
            onDismiss = { showCustomPicker = false },
            onConfirm = { hours, minutes ->
                showCustomPicker = false
                val totalMs = ((hours * 60L) + minutes) * 60_000L
                if (totalMs >= 60_000L) {
                    onStartTimer(totalMs)
                }
            }
        )
    }
}

@Composable
private fun PresetButton(
    label: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Button(
        onClick = onClick,
        modifier = modifier.height(46.dp),
        shape = RoundedCornerShape(12.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = FocusSurfaceElevated,
            contentColor = TextPrimary
        )
    ) {
        Text(text = label, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun CustomDurationPickerDialog(
    onDismiss: () -> Unit,
    onConfirm: (hours: Int, minutes: Int) -> Unit
) {
    var hours by remember { mutableIntStateOf(1) }
    var minutes by remember { mutableIntStateOf(30) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = FocusSurfaceElevated,
        title = { Text("Custom Focus Duration", color = TextPrimary) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(
                    text = String.format("%dh %02dm", hours, minutes),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Bold,
                    color = NeonCyan
                )
                Text("Hours: \$hours", color = TextSecondary, fontSize = 13.sp)
                Slider(
                    value = hours.toFloat(),
                    onValueChange = { hours = it.toInt() },
                    valueRange = 0f..12f,
                    steps = 11,
                    colors = SliderDefaults.colors(thumbColor = NeonCyan, activeTrackColor = NeonCyan)
                )
                Text("Minutes: \$minutes", color = TextSecondary, fontSize = 13.sp)
                Slider(
                    value = minutes.toFloat(),
                    onValueChange = { minutes = (it.toInt() / 5) * 5 },
                    valueRange = 0f..55f,
                    steps = 10,
                    colors = SliderDefaults.colors(thumbColor = ElectricPurple, activeTrackColor = ElectricPurple)
                )
            }
        },
        confirmButton = {
            Button(
                onClick = { onConfirm(hours, minutes) },
                enabled = hours > 0 || minutes > 0,
                colors = ButtonDefaults.buttonColors(containerColor = NeonCyan, contentColor = Color(0xFF041311))
            ) {
                Text("Start Lock", fontWeight = FontWeight.SemiBold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel", color = TextSecondary)
            }
        }
    )
}

fun formatCountdown(millis: Long): String {
    val totalSec = (millis / 1000L).coerceAtLeast(0L)
    val h = totalSec / 3600L
    val m = (totalSec % 3600L) / 60L
    val s = totalSec % 60L
    return String.format("%02d:%02d:%02d", h, m, s)
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/ui/screens/AppSelectionScreen.kt',
    name: 'AppSelectionScreen.kt',
    language: 'kotlin',
    category: 'Jetpack Compose UI',
    summary: 'Screen 3: Loads real launchable apps via PackageManager with icons, search bar, quick-filter chips, and PIN-protected toggles during active sessions.',
    content: `package com.focusguard.app.ui.screens

import android.content.Intent
import android.content.pm.PackageManager
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.drawable.toBitmap
import com.focusguard.app.data.InstalledAppInfo
import com.focusguard.app.ui.theme.FocusBgDark
import com.focusguard.app.ui.theme.FocusSurfaceElevated
import com.focusguard.app.ui.theme.GlassCard
import com.focusguard.app.ui.theme.NeonCyan
import com.focusguard.app.ui.theme.TextPrimary
import com.focusguard.app.ui.theme.TextSecondary
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private val QUICK_DISTRACTION_FILTERS = listOf(
    "All" to "",
    "YouTube" to "youtube",
    "Instagram" to "instagram",
    "Facebook" to "facebook",
    "Snapchat" to "snapchat",
    "X / Twitter" to "twitter"
)

private val COMMON_DISTRACTION_PACKAGES = setOf(
    "com.google.android.youtube",
    "com.instagram.android",
    "com.facebook.katana",
    "com.snapchat.android",
    "com.twitter.android",
    "com.zhiliaoapp.musically",
    "com.reddit.frontpage"
)

@Composable
fun AppSelectionScreen(
    blockedPackages: Set<String>,
    isFocusActive: Boolean,
    onTogglePackage: (packageName: String, shouldBlock: Boolean) -> Unit
) {
    val context = LocalContext.current
    var installedApps by remember { mutableStateOf<List<InstalledAppInfo>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var searchQuery by remember { mutableStateOf("") }
    var activeFilterKey by remember { mutableStateOf("All") }

    LaunchedEffect(Unit) {
        installedApps = withContext(Dispatchers.IO) {
            val pm = context.packageManager
            val launcherIntent = Intent(Intent.ACTION_MAIN, null).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
            }
            val resolveInfos = pm.queryIntentActivities(launcherIntent, PackageManager.MATCH_ALL)
            resolveInfos
                .mapNotNull { info ->
                    val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
                    if (pkg == context.packageName) return@mapNotNull null
                    InstalledAppInfo(
                        packageName = pkg,
                        appName = info.loadLabel(pm).toString(),
                        icon = runCatching { info.loadIcon(pm) }.getOrNull(),
                        isCommonDistraction = pkg in COMMON_DISTRACTION_PACKAGES
                    )
                }
                .distinctBy { it.packageName }
                .sortedWith(
                    compareByDescending<InstalledAppInfo> { it.packageName in blockedPackages }
                        .thenByDescending { it.isCommonDistraction }
                        .thenBy { it.appName.lowercase() }
                )
        }
        isLoading = false
    }

    val filteredApps = remember(installedApps, searchQuery, activeFilterKey) {
        val chipKeyword = QUICK_DISTRACTION_FILTERS.firstOrNull { it.first == activeFilterKey }?.second.orEmpty()
        installedApps.filter { app ->
            val matchesSearch = searchQuery.isBlank() ||
                app.appName.contains(searchQuery, ignoreCase = true) ||
                app.packageName.contains(searchQuery, ignoreCase = true)
            val matchesChip = chipKeyword.isBlank() ||
                app.appName.contains(chipKeyword, ignoreCase = true) ||
                app.packageName.contains(chipKeyword, ignoreCase = true)
            matchesSearch && matchesChip
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(FocusBgDark)
            .padding(horizontal = 20.dp, vertical = 20.dp)
    ) {
        Text(text = "Blocked Apps", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = if (isFocusActive) "\${blockedPackages.size} selected · Phone PIN required to modify while locked"
            else "\${blockedPackages.size} apps selected for blocking",
            style = MaterialTheme.typography.bodyMedium
        )

        Spacer(modifier = Modifier.height(14.dp))

        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Search installed apps or packages", color = TextSecondary) },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = TextSecondary) },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedContainerColor = FocusSurfaceElevated,
                unfocusedContainerColor = FocusSurfaceElevated,
                focusedBorderColor = NeonCyan,
                unfocusedBorderColor = Color.White.copy(alpha = 0.12f),
                focusedTextColor = TextPrimary,
                unfocusedTextColor = TextPrimary
            )
        )

        Spacer(modifier = Modifier.height(10.dp))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            QUICK_DISTRACTION_FILTERS.forEach { (label, _) ->
                val selected = activeFilterKey == label
                FilterChip(
                    selected = selected,
                    onClick = { activeFilterKey = label },
                    label = { Text(label) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = NeonCyan,
                        selectedLabelColor = Color(0xFF041311),
                        containerColor = FocusSurfaceElevated,
                        labelColor = TextSecondary
                    )
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (isLoading) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = NeonCyan)
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(filteredApps, key = { it.packageName }) { app ->
                    val isBlocked = app.packageName in blockedPackages
                    AppRowCard(
                        app = app,
                        isBlocked = isBlocked,
                        onCheckedChange = { checked -> onTogglePackage(app.packageName, checked) }
                    )
                }
            }
        }
    }
}

@Composable
private fun AppRowCard(
    app: InstalledAppInfo,
    isBlocked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    val iconBitmap = remember(app.packageName) {
        runCatching { app.icon?.toBitmap(width = 96, height = 96)?.asImageBitmap() }.getOrNull()
    }

    GlassCard(
        modifier = Modifier.fillMaxWidth(),
        cornerRadius = 16.dp,
        contentPadding = 14.dp,
        borderColor = if (isBlocked) NeonCyan.copy(alpha = 0.35f) else Color.White.copy(alpha = 0.08f)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (iconBitmap != null) {
                Image(
                    bitmap = iconBitmap,
                    contentDescription = app.appName,
                    modifier = Modifier
                        .size(42.dp)
                        .clip(RoundedCornerShape(10.dp))
                )
            } else {
                Box(
                    modifier = Modifier
                        .size(42.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(FocusSurfaceElevated)
                )
            }

            Spacer(modifier = Modifier.width(12.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = app.appName,
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = app.packageName,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp,
                    color = TextSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Spacer(modifier = Modifier.width(8.dp))

            Switch(
                checked = isBlocked,
                onCheckedChange = onCheckedChange,
                colors = SwitchDefaults.colors(
                    checkedThumbColor = Color(0xFF041311),
                    checkedTrackColor = NeonCyan
                )
            )
        }
    }
}
`
  },
  {
    path: 'app/src/main/java/com/focusguard/app/ui/screens/ScheduleManagerScreen.kt',
    name: 'ScheduleManagerScreen.kt',
    language: 'kotlin',
    category: 'Jetpack Compose UI',
    summary: 'Screen 4: Recurring focus schedule manager with Mon-Sun day toggles, start/end time selection, and add/delete dialogs.',
    content: `package com.focusguard.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.focusguard.app.data.FocusSchedule
import com.focusguard.app.data.PreferenceManager
import com.focusguard.app.ui.theme.ElectricPurple
import com.focusguard.app.ui.theme.FocusBgDark
import com.focusguard.app.ui.theme.FocusSurfaceElevated
import com.focusguard.app.ui.theme.GlassCard
import com.focusguard.app.ui.theme.NeonCyan
import com.focusguard.app.ui.theme.StatusRequired
import com.focusguard.app.ui.theme.TextPrimary
import com.focusguard.app.ui.theme.TextSecondary

@Composable
fun ScheduleManagerScreen(
    schedules: List<FocusSchedule>,
    onToggleSchedule: (scheduleId: String, enabled: Boolean) -> Unit,
    onAddSchedule: (FocusSchedule) -> Unit,
    onDeleteSchedule: (scheduleId: String) -> Unit
) {
    var showCreateDialog by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = FocusBgDark,
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showCreateDialog = true },
                containerColor = NeonCyan,
                contentColor = Color(0xFF041311),
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Add Schedule")
            }
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 20.dp, vertical = 20.dp)
        ) {
            Text(text = "Daily Schedules", style = MaterialTheme.typography.headlineSmall)
            Text(
                text = "Automatically lock selected apps on recurring study, work, or sleep windows.",
                style = MaterialTheme.typography.bodyMedium
            )

            Spacer(modifier = Modifier.height(16.dp))

            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(schedules, key = { it.id }) { schedule ->
                    ScheduleCard(
                        schedule = schedule,
                        onToggle = { enabled -> onToggleSchedule(schedule.id, enabled) },
                        onDelete = { onDeleteSchedule(schedule.id) }
                    )
                }
            }
        }
    }

    if (showCreateDialog) {
        CreateScheduleDialog(
            onDismiss = { showCreateDialog = false },
            onSave = { newSchedule ->
                showCreateDialog = false
                onAddSchedule(newSchedule)
            }
        )
    }
}

@Composable
private fun ScheduleCard(
    schedule: FocusSchedule,
    onToggle: (Boolean) -> Unit,
    onDelete: () -> Unit
) {
    GlassCard(
        modifier = Modifier.fillMaxWidth(),
        borderColor = if (schedule.isEnabled) NeonCyan.copy(alpha = 0.35f) else Color.White.copy(alpha = 0.1f)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(text = schedule.name, style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = schedule.formattedRange(),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 14.sp,
                    color = if (schedule.isEnabled) NeonCyan else TextSecondary
                )
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onDelete) {
                    Icon(
                        imageVector = Icons.Rounded.DeleteOutline,
                        contentDescription = "Delete schedule",
                        tint = StatusRequired.copy(alpha = 0.85f)
                    )
                }
                Switch(
                    checked = schedule.isEnabled,
                    onCheckedChange = onToggle,
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = Color(0xFF041311),
                        checkedTrackColor = NeonCyan
                    )
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            PreferenceManager.DAY_LABELS.forEach { (dayNum, label) ->
                val active = dayNum in schedule.daysOfWeek
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .clip(CircleShape)
                        .background(
                            if (active) ElectricPurple.copy(alpha = 0.85f)
                            else Color.White.copy(alpha = 0.06f)
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = label,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (active) Color.White else TextSecondary
                    )
                }
            }
        }
    }
}

@Composable
private fun CreateScheduleDialog(
    onDismiss: () -> Unit,
    onSave: (FocusSchedule) -> Unit
) {
    var name by remember { mutableStateOf("Deep Work") }
    var startHour by remember { mutableIntStateOf(9) }
    var startMinute by remember { mutableIntStateOf(0) }
    var endHour by remember { mutableIntStateOf(12) }
    var endMinute by remember { mutableIntStateOf(0) }
    var selectedDays by remember { mutableStateOf(setOf(1, 2, 3, 4, 5)) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = FocusSurfaceElevated,
        title = { Text("New Recurring Schedule", color = TextPrimary) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Schedule Name") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = NeonCyan,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary
                    )
                )

                TimeStepperRow(
                    label = "Start Time",
                    hour = startHour,
                    minute = startMinute,
                    onChange = { h, m -> startHour = h; startMinute = m }
                )

                TimeStepperRow(
                    label = "End Time",
                    hour = endHour,
                    minute = endMinute,
                    onChange = { h, m -> endHour = h; endMinute = m }
                )

                Text("Repeat Days", color = TextSecondary, fontSize = 12.sp)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    PreferenceManager.DAY_LABELS.forEach { (dayNum, label) ->
                        val active = dayNum in selectedDays
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(if (active) NeonCyan else Color.White.copy(alpha = 0.08f))
                                .clickable {
                                    selectedDays = if (active) selectedDays - dayNum else selectedDays + dayNum
                                },
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = label,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (active) Color(0xFF041311) else TextSecondary
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(
                        FocusSchedule(
                            name = name.trim().ifEmpty { "Focus Block" },
                            startHour = startHour,
                            startMinute = startMinute,
                            endHour = endHour,
                            endMinute = endMinute,
                            daysOfWeek = selectedDays,
                            isEnabled = true
                        )
                    )
                },
                enabled = selectedDays.isNotEmpty(),
                colors = ButtonDefaults.buttonColors(containerColor = NeonCyan, contentColor = Color(0xFF041311))
            ) {
                Text("Save", fontWeight = FontWeight.SemiBold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel", color = TextSecondary)
            }
        }
    )
}

@Composable
private fun TimeStepperRow(
    label: String,
    hour: Int,
    minute: Int,
    onChange: (Int, Int) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(text = label, color = TextSecondary, fontSize = 13.sp)
        Row(verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = {
                val totalMins = (hour * 60 + minute - 30 + 1440) % 1440
                onChange(totalMins / 60, totalMins % 60)
            }) { Text("-30m", color = NeonCyan) }
            Text(
                text = FocusSchedule.formatClock(hour, minute),
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.SemiBold,
                color = TextPrimary
            )
            TextButton(onClick = {
                val totalMins = (hour * 60 + minute + 30) % 1440
                onChange(totalMins / 60, totalMins % 60)
            }) { Text("+30m", color = NeonCyan) }
        }
    }
}
`
  }
];
