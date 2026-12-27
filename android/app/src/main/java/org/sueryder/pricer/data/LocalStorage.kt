package org.sueryder.pricer.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import org.sueryder.pricer.model.BarcodeSymbology
import org.sueryder.pricer.model.ItemCondition
import org.sueryder.pricer.model.PricedItemRecord
import org.sueryder.pricer.model.ShopSettings

class LocalStorage(context: Context) {

    private val prefs = context.getSharedPreferences("sueryder_pricer_v1", Context.MODE_PRIVATE)

    fun loadSettings(): ShopSettings {
        val defaults = ShopSettings()
        return ShopSettings(
            shopHeader = prefs.getString("shopHeader", defaults.shopHeader)
                ?: defaults.shopHeader,
            barcodePrefix = prefs.getString("barcodePrefix", defaults.barcodePrefix)
                ?: defaults.barcodePrefix,
            barcodeSymbology = if (prefs.getString("barcodeSymbology", "CODE128") == "EAN13") {
                BarcodeSymbology.EAN13
            } else {
                BarcodeSymbology.CODE128
            },
            useSearchGrounding = prefs.getBoolean("useSearchGrounding", false),
            apiBaseUrl = prefs.getString("apiBaseUrl", defaults.apiBaseUrl)
                ?: defaults.apiBaseUrl,
            shopPin = prefs.getString("shopPin", "") ?: "",
            branchPricingRules = prefs.getString("branchPricingRules", defaults.branchPricingRules)
                ?: defaults.branchPricingRules,
            showWeekCode = prefs.getBoolean("showWeekCode", true)
        )
    }

    fun saveSettings(settings: ShopSettings) {
        prefs.edit()
            .putString("shopHeader", settings.shopHeader)
            .putString("barcodePrefix", settings.barcodePrefix)
            .putString("barcodeSymbology", settings.barcodeSymbology.name)
            .putBoolean("useSearchGrounding", settings.useSearchGrounding)
            .putString("apiBaseUrl", settings.apiBaseUrl)
            .putString("shopPin", settings.shopPin)
            .putString("branchPricingRules", settings.branchPricingRules)
            .putBoolean("showWeekCode", settings.showWeekCode)
            .apply()
    }

    fun loadHistory(): List<PricedItemRecord> {
        val raw = prefs.getString("history_json", null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val list = mutableListOf<PricedItemRecord>()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val cond = ItemCondition.entries.firstOrNull {
                    it.name == obj.optString("condition")
                } ?: ItemCondition.GOOD
                val sym = if (obj.optString("barcodeSymbology") == "EAN13") {
                    BarcodeSymbology.EAN13
                } else {
                    BarcodeSymbology.CODE128
                }
                val rationale = mutableListOf<String>()
                val rArr = obj.optJSONArray("pricingRationale")
                if (rArr != null) {
                    for (j in 0 until rArr.length()) {
                        rationale.add(rArr.optString(j))
                    }
                }
                list.add(
                    PricedItemRecord(
                        id = obj.optString("id"),
                        createdAtMillis = obj.optLong("createdAtMillis", System.currentTimeMillis()),
                        condition = cond,
                        itemTitle = obj.optString("itemTitle"),
                        category = obj.optString("category"),
                        brandDetected = obj.optString("brandDetected"),
                        estimatedRRPGBP = obj.optDouble("estimatedRRPGBP", 15.0),
                        suggestedCharityPriceGBP = obj.optDouble("suggestedCharityPriceGBP", 4.0),
                        finalPriceGBP = obj.optDouble("finalPriceGBP", 4.0),
                        eBaySoldGuideGBP = obj.optString("eBaySoldGuideGBP", "£5 – £10"),
                        recommendOnlineListing = obj.optBoolean("recommendOnlineListing", false),
                        pricingRationale = rationale,
                        giftAid = obj.optBoolean("giftAid", false),
                        donorId = obj.optString("donorId", ""),
                        barcodeValue = obj.optString("barcodeValue"),
                        barcodeSymbology = sym,
                        isDemo = obj.optBoolean("isDemo", false)
                    )
                )
            }
            list
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveHistory(records: List<PricedItemRecord>) {
        val arr = JSONArray()
        records.take(150).forEach { r ->
            arr.put(
                JSONObject().apply {
                    put("id", r.id)
                    put("createdAtMillis", r.createdAtMillis)
                    put("condition", r.condition.name)
                    put("itemTitle", r.itemTitle)
                    put("category", r.category)
                    put("brandDetected", r.brandDetected)
                    put("estimatedRRPGBP", r.estimatedRRPGBP)
                    put("suggestedCharityPriceGBP", r.suggestedCharityPriceGBP)
                    put("finalPriceGBP", r.finalPriceGBP)
                    put("eBaySoldGuideGBP", r.eBaySoldGuideGBP)
                    put("recommendOnlineListing", r.recommendOnlineListing)
                    put("pricingRationale", JSONArray(r.pricingRationale))
                    put("giftAid", r.giftAid)
                    put("donorId", r.donorId)
                    put("barcodeValue", r.barcodeValue)
                    put("barcodeSymbology", r.barcodeSymbology.name)
                    put("isDemo", r.isDemo)
                }
            )
        }
        prefs.edit().putString("history_json", arr.toString()).apply()
    }
}
