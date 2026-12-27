package org.sueryder.pricer.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object ImageUtils {

    data class ProcessedPhoto(
        val bitmap: Bitmap,
        val base64: String,
        val mimeType: String = "image/jpeg"
    )

    /**
     * Loads and downscales an image URI to max 800px / 72% JPEG quality
     * to keep mobile uploads fast and Gemini token costs ultra-low.
     */
    fun processImageUri(
        context: Context,
        uri: Uri,
        maxDimension: Int = 800,
        quality: Int = 72
    ): ProcessedPhoto? {
        return try {
            val rawBitmap = context.contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream)
            } ?: return null

            val scale = min(
                1f,
                maxDimension.toFloat() / max(rawBitmap.width, rawBitmap.height).toFloat()
            )
            val targetW = max(1, (rawBitmap.width * scale).roundToInt())
            val targetH = max(1, (rawBitmap.height * scale).roundToInt())
            val scaled = if (scale < 1f) {
                Bitmap.createScaledBitmap(rawBitmap, targetW, targetH, true)
            } else {
                rawBitmap
            }

            val baos = ByteArrayOutputStream()
            scaled.compress(Bitmap.CompressFormat.JPEG, quality, baos)
            val bytes = baos.toByteArray()
            val base64 = Base64.encodeToString(bytes, Base64.NO_WRAP)

            ProcessedPhoto(
                bitmap = scaled,
                base64 = base64,
                mimeType = "image/jpeg"
            )
        } catch (_: Exception) {
            null
        }
    }
}
