package org.sueryder.pricer.model

import android.graphics.Bitmap

enum class ItemCondition(
    val apiValue: String,
    val shortLabel: String,
    val helper: String
) {
    NWT("New with Tags (NWT)", "New with Tags", "Unworn, original tags attached"),
    LIKE_NEW("Excellent / Like New", "Like New", "Minimal wear, pristine"),
    GOOD("Good (Standard)", "Good", "Clean, normal gentle use"),
    FAIR("Fair / Worn", "Fair / Worn", "Visible wear, bargain rail")
}

val ITEM_CATEGORIES = listOf(
    "Womenswear",
    "Menswear",
    "Bric-a-Brac",
    "Books",
    "Media",
    "Toys",
    "Accessories",
    "Footwear",
    "Homeware",
    "Collectibles"
)

enum class BarcodeSymbology {
    CODE128,
    EAN13
}

data class PricingSource(
    val title: String,
    val uri: String
)

data class AIPricingResult(
    val itemTitle: String,
    val category: String,
    val brandDetected: String,
    val estimatedRRPGBP: Double,
    val suggestedCharityPriceGBP: Double,
    val eBaySoldGuideGBP: String,
    val recommendOnlineListing: Boolean = false,
    val pricingRationale: List<String> = emptyList(),
    val groundingSources: List<PricingSource> = emptyList(),
    val isDemo: Boolean = false
)

data class ShopSettings(
    val shopHeader: String = "Sue Ryder • Bath Road",
    val barcodePrefix: String = "SR",
    val barcodeSymbology: BarcodeSymbology = BarcodeSymbology.CODE128,
    val useSearchGrounding: Boolean = false,
    val apiBaseUrl: String = "https://sue-ryder-pricer-uk.web.app",
    val shopPin: String = "",
    val branchPricingRules: String = "Primark/George/F&F max £3.50; M&S & Next knitwear £6–£12; Barbour/Reiss/designer items flag for online.",
    val showWeekCode: Boolean = true
)

data class PricedItemRecord(
    val id: String,
    val createdAtMillis: Long,
    val condition: ItemCondition,
    val itemTitle: String,
    val category: String,
    val brandDetected: String,
    val estimatedRRPGBP: Double,
    val suggestedCharityPriceGBP: Double,
    val finalPriceGBP: Double,
    val eBaySoldGuideGBP: String,
    val recommendOnlineListing: Boolean,
    val pricingRationale: List<String>,
    val giftAid: Boolean,
    val donorId: String,
    val barcodeValue: String,
    val barcodeSymbology: BarcodeSymbology,
    val isDemo: Boolean = false
)

data class CapturedPhoto(
    val id: String,
    val bitmap: Bitmap,
    val base64: String,
    val mimeType: String = "image/jpeg",
    val label: String
)

data class DemoPreset(
    val label: String,
    val result: AIPricingResult
)

val DEMO_PRESETS = listOf(
    DemoPreset(
        label = "M&S Wool Jumper",
        result = AIPricingResult(
            itemTitle = "Marks & Spencer Pure Wool Crew Neck Jumper",
            category = "Menswear",
            brandDetected = "Marks & Spencer",
            estimatedRRPGBP = 45.0,
            suggestedCharityPriceGBP = 10.0,
            eBaySoldGuideGBP = "£12 – £18",
            recommendOnlineListing = false,
            pricingRationale = listOf(
                "Mid-range UK high street pure wool knitwear typically sells well at £8–£12.",
                "Condition adjusted to clean charity shop price point."
            ),
            isDemo = true
        )
    ),
    DemoPreset(
        label = "Barbour Wax Jacket",
        result = AIPricingResult(
            itemTitle = "Barbour Bedale Waxed Cotton Jacket",
            category = "Menswear",
            brandDetected = "Barbour",
            estimatedRRPGBP = 259.0,
            suggestedCharityPriceGBP = 55.0,
            eBaySoldGuideGBP = "£65 – £110",
            recommendOnlineListing = true,
            pricingRationale = listOf(
                "Heritage UK outerwear commands strong online demand on eBay UK & Vinted.",
                "Recommended for Sue Ryder online/eBay listing to maximise charity return."
            ),
            isDemo = true
        )
    ),
    DemoPreset(
        label = "Royal Doulton Figurine",
        result = AIPricingResult(
            itemTitle = "Royal Doulton Bone China Figurine HN2334",
            category = "Collectibles",
            brandDetected = "Royal Doulton",
            estimatedRRPGBP = 95.0,
            suggestedCharityPriceGBP = 20.0,
            eBaySoldGuideGBP = "£25 – £40",
            recommendOnlineListing = true,
            pricingRationale = listOf(
                "Collectible British ceramics regularly achieve £25+ online if free of chips.",
                "Inspect base mark & consider Sue Ryder e-commerce listing."
            ),
            isDemo = true
        )
    )
)
