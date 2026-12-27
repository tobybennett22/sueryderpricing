package org.sueryder.pricer.util

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.MultiFormatWriter
import org.sueryder.pricer.model.BarcodeSymbology
import org.sueryder.pricer.model.PricedItemRecord
import org.sueryder.pricer.model.ShopSettings
import java.util.Calendar
import java.util.Locale
import kotlin.math.max
import kotlin.math.round

object BarcodeUtils {

    fun getIsoWeekCode(): String {
        val cal = Calendar.getInstance().apply {
            firstDayOfWeek = Calendar.MONDAY
            minimalDaysInFirstWeek = 4
        }
        val week = cal.get(Calendar.WEEK_OF_YEAR)
        return "WK${week.toString().padStart(2, '0')}"
    }

    fun buildEbayListingText(record: PricedItemRecord, shopHeader: String): String {
        val cleanBrand = record.brandDetected
            .takeIf { !it.contains("unbranded", true) && !it.contains("manual", true) }
            .orEmpty()
        val condTag = when (record.condition.shortLabel) {
            "New with Tags" -> "NWT"
            "Like New" -> "VGC"
            else -> "Pre-Owned"
        }
        val rawTitle = if (cleanBrand.isNotBlank() && !record.itemTitle.contains(cleanBrand, true)) {
            "$cleanBrand ${record.itemTitle} $condTag"
        } else {
            "${record.itemTitle} $condTag"
        }
        val seoTitle = rawTitle.replace(Regex("\\s+"), " ").trim().take(80)
        val postage = if (record.category == "Books" || record.category == "Media") "£3.29" else "£3.95"
        val branch = shopHeader.ifBlank { "Sue Ryder Charity Retail" }

        return """
            TITLE (80 chars max):
            $seoTitle

            GUIDE PRICE: ${record.eBaySoldGuideGBP} (Shop Price: ${formatGBP(record.finalPriceGBP)})
            POSTAGE: Royal Mail Tracked 48 ($postage)
            STOCK REF: ${record.barcodeValue} (${getIsoWeekCode()})

            DESCRIPTION:
            $seoTitle

            Condition: ${record.condition.apiValue}
            Department: ${record.category}
            ${if (cleanBrand.isNotBlank()) "Brand / Maker: $cleanBrand\n" else ""}
            Please see all photos carefully as they form part of the description.

            About Sue Ryder:
            100% of profits from this sale support Sue Ryder's expert palliative care and bereavement support across the UK. Thank you for supporting $branch!
        """.trimIndent()
    }

    private val CATEGORY_CODES = mapOf(
        "Womenswear" to "WMN",
        "Menswear" to "MEN",
        "Bric-a-Brac" to "BRC",
        "Books" to "BOK",
        "Media" to "MED",
        "Toys" to "TOY",
        "Accessories" to "ACC",
        "Footwear" to "FTW",
        "Homeware" to "HOM",
        "Collectibles" to "COL"
    )

    private val CATEGORY_NUMERIC = mapOf(
        "Womenswear" to "01",
        "Menswear" to "02",
        "Bric-a-Brac" to "03",
        "Books" to "04",
        "Media" to "05",
        "Toys" to "06",
        "Accessories" to "07",
        "Footwear" to "08",
        "Homeware" to "09",
        "Collectibles" to "10"
    )

    fun formatGBP(amount: Double): String {
        val safe = if (amount.isFinite() && amount >= 0.0) amount else 0.0
        return String.format(Locale.UK, "£%.2f", safe)
    }

    fun roundToCharityPricePoint(price: Double): Double {
        if (!price.isFinite() || price <= 0.0) return 1.0
        val clamped = max(0.5, price)
        return when {
            clamped <= 5.0 -> round(clamped * 2.0) / 2.0
            clamped <= 25.0 -> round(clamped)
            else -> round(clamped / 5.0) * 5.0
        }
    }

    fun buildBarcodeValue(
        settings: ShopSettings,
        category: String,
        priceGBP: Double,
        donorId: String
    ): Pair<String, BarcodeSymbology> {
        val pence = max(50, round(priceGBP * 100.0).toInt())
        val penceStr = pence.toString().padStart(4, '0')
        val cleanPrefix = settings.barcodePrefix
            .uppercase(Locale.UK)
            .replace(Regex("[^A-Z0-9]"), "")
            .ifBlank { "SR" }
        val catCode = CATEGORY_CODES[category] ?: "GEN"
        val cleanDonor = donorId.trim().uppercase(Locale.UK).replace(Regex("[^A-Z0-9]"), "")

        return if (settings.barcodeSymbology == BarcodeSymbology.EAN13) {
            val catNum = CATEGORY_NUMERIC[category] ?: "99"
            val priceFive = pence.toString().padStart(5, '0').takeLast(5)
            val donorDigits = cleanDonor.filter { it.isDigit() }.padStart(3, '0').takeLast(3)
            // 20 (in-store UK charity prefix) + 2 cat + 3 donor + 5 pence = 12 digits
            val base12 = "20$catNum$donorDigits$priceFive"
            val checkDigit = calculateEan13CheckDigit(base12)
            "$base12$checkDigit" to BarcodeSymbology.EAN13
        } else {
            val base = "$cleanPrefix-$catCode-$penceStr"
            val finalCode = if (cleanDonor.isNotBlank()) "$base-GA$cleanDonor" else base
            finalCode to BarcodeSymbology.CODE128
        }
    }

    internal fun calculateEan13CheckDigit(first12Digits: String): Int {
        var sum = 0
        for (i in 0 until 12) {
            val digit = first12Digits[i] - '0'
            sum += if (i % 2 == 0) digit else digit * 3
        }
        return (10 - (sum % 10)) % 10
    }

    fun generateBarcodeBitmap(
        value: String,
        symbology: BarcodeSymbology,
        widthPx: Int = 720,
        heightPx: Int = 180
    ): Bitmap? {
        return try {
            val format = if (symbology == BarcodeSymbology.EAN13 && value.length == 13 && value.all { it.isDigit() }) {
                BarcodeFormat.EAN_13
            } else {
                BarcodeFormat.CODE_128
            }
            val hints = mapOf(EncodeHintType.MARGIN to 4)
            val bitMatrix = MultiFormatWriter().encode(value, format, widthPx, heightPx, hints)
            val bitmap = Bitmap.createBitmap(widthPx, heightPx, Bitmap.Config.ARGB_8888)
            val pixels = IntArray(widthPx * heightPx)
            for (y in 0 until heightPx) {
                val offset = y * widthPx
                for (x in 0 until widthPx) {
                    pixels[offset + x] = if (bitMatrix[x, y]) Color.BLACK else Color.WHITE
                }
            }
            bitmap.setPixels(pixels, 0, widthPx, 0, 0, widthPx, heightPx)
            bitmap
        } catch (_: Exception) {
            null
        }
    }

    /**
     * Renders a crisp high-resolution printable Sue Ryder price tag PNG bitmap
     * suitable for Android PrintHelper or sharing to a thermal label printer app.
     */
    fun renderPriceTagBitmap(
        record: PricedItemRecord,
        shopHeader: String,
        showWeekCode: Boolean = true
    ): Bitmap {
        val width = 900
        val height = 560
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        // White background
        canvas.drawColor(Color.WHITE)

        // Border
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F4C5C")
            style = Paint.Style.STROKE
            strokeWidth = 8f
        }
        canvas.drawRoundRect(RectF(8f, 8f, width - 8f, height - 8f), 28f, 28f, borderPaint)

        // Header bar
        val headerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F4C5C")
            style = Paint.Style.FILL
        }
        canvas.drawRoundRect(RectF(8f, 8f, width - 8f, 92f), 24f, 24f, headerPaint)
        canvas.drawRect(RectF(8f, 68f, width - 8f, 92f), headerPaint)

        // Sue Ryder Blue pill in header
        val srPillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0095F6")
        }
        canvas.drawRoundRect(RectF(28f, 22f, 210f, 76f), 14f, 14f, srPillPaint)
        val srTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = 28f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText("Sue Ryder", 46f, 59f, srTextPaint)

        // Shop header text
        val headerTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = 26f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(
            shopHeader.ifBlank { "Charity Retail" }.uppercase(Locale.UK).take(26),
            228f,
            59f,
            headerTextPaint
        )

        // Category + optional stock rotation week badge right
        val catPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = 24f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.RIGHT
        }
        val rightHeader = if (showWeekCode) {
            "${getIsoWeekCode()} • ${record.category.uppercase(Locale.UK)}"
        } else {
            record.category.uppercase(Locale.UK)
        }
        canvas.drawText(rightHeader, width - 32f, 59f, catPaint)

        // Item title
        val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#102A43")
            textSize = 34f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(record.itemTitle.take(44), 36f, 152f, titlePaint)

        // Large Price
        val pricePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0B3948")
            textSize = 96f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(formatGBP(record.finalPriceGBP), 36f, 260f, pricePaint)

        // Gift Aid badge if enabled
        if (record.giftAid) {
            val gaBgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#E6F4F1")
            }
            val gaRect = RectF(width - 340f, 186f, width - 36f, 260f)
            canvas.drawRoundRect(gaRect, 14f, 14f, gaBgPaint)
            val gaTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#0F4C5C")
                textSize = 26f
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
            }
            val label = if (record.donorId.isNotBlank()) {
                "GIFT AID • ${record.donorId.trim().uppercase(Locale.UK)}"
            } else {
                "GIFT AID"
            }
            canvas.drawText(label, gaRect.centerX(), 232f, gaTextPaint)
        }

        // Divider line
        val dividerPaint = Paint().apply {
            color = Color.parseColor("#CBD5E1")
            strokeWidth = 2f
        }
        canvas.drawLine(36f, 294f, width - 36f, 294f, dividerPaint)

        // Barcode bitmap
        val barcodeBitmap = generateBarcodeBitmap(
            value = record.barcodeValue,
            symbology = record.barcodeSymbology,
            widthPx = 760,
            heightPx = 170
        )
        if (barcodeBitmap != null) {
            canvas.drawBitmap(barcodeBitmap, (width - barcodeBitmap.width) / 2f, 314f, null)
        }

        // Human-readable barcode value below bars
        val codeTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#102A43")
            textSize = 28f
            typeface = Typeface.MONOSPACE
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText(record.barcodeValue, width / 2f, 524f, codeTextPaint)

        return bitmap
    }
}
