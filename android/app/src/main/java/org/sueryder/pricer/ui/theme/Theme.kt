package org.sueryder.pricer.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val SueRyderTeal = Color(0xFF0F4C5C)
val SueRyderTealDark = Color(0xFF0B3948)
val SueRyderBlue = Color(0xFF0095F6)
val SueRyderMint = Color(0xFFE6F4F1)
val WarmCream = Color(0xFFF7F5F0)
val WarmSand = Color(0xFFF0ECE3)
val DeepSlate = Color(0xFF102A43)
val MutedSlate = Color(0xFF475569)
val AmberSurface = Color(0xFFFFFBEB)
val AmberBorder = Color(0xFFF59E0B)
val AmberText = Color(0xFF92400E)

private val LightColors = lightColorScheme(
    primary = SueRyderTeal,
    onPrimary = Color.White,
    primaryContainer = SueRyderMint,
    onPrimaryContainer = SueRyderTealDark,
    secondary = SueRyderBlue,
    onSecondary = Color.White,
    background = WarmCream,
    onBackground = DeepSlate,
    surface = Color.White,
    onSurface = DeepSlate,
    surfaceVariant = WarmSand,
    onSurfaceVariant = MutedSlate
)

@Composable
fun SueRyderPricerTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColors,
        content = content
    )
}
