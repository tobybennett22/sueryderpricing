package org.sueryder.pricer.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import org.sueryder.pricer.model.AIPricingResult
import org.sueryder.pricer.model.CapturedPhoto
import org.sueryder.pricer.model.ItemCondition
import org.sueryder.pricer.model.PricingSource
import org.sueryder.pricer.util.BarcodeUtils
import java.io.IOException
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.net.UnknownHostException

object PricingApi {

    private val FALLBACK_BASE_URLS = listOf(
        "https://sue-ryder-pricer-uk.firebaseapp.com",
        "https://sue-ryder-pricer-810133039182.europe-west2.run.app",
        "https://sue-ryder-pricer-uk.web.app"
    )

    internal fun candidateBaseUrls(primaryBaseUrl: String): List<String> {
        val primary = primaryBaseUrl.trim().trimEnd('/')
        return (listOfNotNull(primary.takeIf { it.isNotBlank() }) + FALLBACK_BASE_URLS).distinct()
    }

    suspend fun lookupIsbn(
        apiBaseUrl: String,
        isbn: String,
        condition: ItemCondition
    ): Result<AIPricingResult> = withContext(Dispatchers.IO) {
        val encIsbn = URLEncoder.encode(isbn.trim(), "UTF-8")
        val encCond = URLEncoder.encode(condition.apiValue, "UTF-8")
        val urls = candidateBaseUrls(apiBaseUrl)
        var lastNetworkError: Exception? = null

        for (base in urls) {
            try {
                val endpoint = URL("$base/api/isbn-lookup?isbn=$encIsbn&condition=$encCond")
                val conn = (endpoint.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 10_000
                    readTimeout = 20_000
                }
                val status = conn.responseCode
                val stream = if (status in 200..299) conn.inputStream else conn.errorStream
                val bodyText = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                conn.disconnect()

                if (status !in 200..299) {
                    val errMsg = try {
                        JSONObject(bodyText).optString("error")
                            .ifBlank { "ISBN lookup failed (HTTP $status)" }
                    } catch (_: Exception) {
                        "ISBN lookup failed (HTTP $status)"
                    }
                    return@withContext Result.failure(IllegalStateException(errMsg))
                }

                return@withContext Result.success(parsePricingJson(JSONObject(bodyText)))
            } catch (e: IOException) {
                lastNetworkError = e
            } catch (e: Exception) {
                return@withContext Result.failure(
                    IllegalStateException(e.message ?: "Unexpected error looking up ISBN.")
                )
            }
        }

        Result.failure(IllegalStateException(formatNetworkError(lastNetworkError)))
    }

    suspend fun priceItem(
        apiBaseUrl: String,
        photos: List<CapturedPhoto>,
        condition: ItemCondition,
        useSearchGrounding: Boolean,
        branchPricingRules: String = "",
        shopPin: String = ""
    ): Result<AIPricingResult> = withContext(Dispatchers.IO) {
        val imagesJson = JSONArray()
        photos.take(2).forEach { photo ->
            imagesJson.put(
                JSONObject().apply {
                    put("base64", photo.base64)
                    put("mimeType", photo.mimeType)
                }
            )
        }

        val payload = JSONObject().apply {
            put("images", imagesJson)
            put("condition", condition.apiValue)
            put("useSearchGrounding", useSearchGrounding)
            if (branchPricingRules.isNotBlank()) put("branchPricingRules", branchPricingRules)
            if (shopPin.isNotBlank()) put("shopPin", shopPin.trim())
        }.toString()

        val urls = candidateBaseUrls(apiBaseUrl)
        var lastNetworkError: Exception? = null

        for (base in urls) {
            try {
                val endpoint = URL("$base/api/price-item")
                val conn = (endpoint.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 12_000
                    readTimeout = 60_000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json")
                    if (shopPin.isNotBlank()) {
                        setRequestProperty("X-Shop-Pin", shopPin.trim())
                    }
                }

                OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
                    writer.write(payload)
                }

                val status = conn.responseCode
                val stream = if (status in 200..299) conn.inputStream else conn.errorStream
                val bodyText = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                conn.disconnect()

                if (status !in 200..299) {
                    val errMsg = try {
                        JSONObject(bodyText).optString("error")
                            .ifBlank { "Server returned HTTP $status" }
                    } catch (_: Exception) {
                        "Server returned HTTP $status"
                    }
                    return@withContext Result.failure(IllegalStateException(errMsg))
                }

                return@withContext Result.success(parsePricingJson(JSONObject(bodyText)))
            } catch (e: IOException) {
                lastNetworkError = e
            } catch (e: Exception) {
                return@withContext Result.failure(
                    IllegalStateException(
                        e.message ?: "Unexpected error while contacting Sue Ryder pricing service."
                    )
                )
            }
        }

        Result.failure(IllegalStateException(formatNetworkError(lastNetworkError)))
    }

    private fun formatNetworkError(err: Exception?): String {
        return if (err is UnknownHostException) {
            "Could not reach any Sue Ryder pricing server (.web.app, .firebaseapp.com, or .run.app). Check shop Wi-Fi login, switch to 4G/5G, or use Manual Mode (Free)."
        } else {
            "Network error contacting Sue Ryder pricing servers (${err?.message ?: "timeout"}). Try 4G/5G or use Manual Mode (Free)."
        }
    }

    private fun parsePricingJson(json: JSONObject): AIPricingResult {
        val rationaleList = mutableListOf<String>()
        val rationaleArray = json.optJSONArray("pricingRationale")
        if (rationaleArray != null) {
            for (i in 0 until rationaleArray.length()) {
                val item = rationaleArray.optString(i).trim()
                if (item.isNotBlank()) rationaleList.add(item)
            }
        }

        val sourcesList = mutableListOf<PricingSource>()
        val sourcesArray = json.optJSONArray("groundingSources")
        if (sourcesArray != null) {
            for (i in 0 until sourcesArray.length()) {
                val obj = sourcesArray.optJSONObject(i) ?: continue
                val uri = obj.optString("uri")
                val title = obj.optString("title").ifBlank { uri }
                if (uri.isNotBlank()) sourcesList.add(PricingSource(title, uri))
            }
        }

        return AIPricingResult(
            itemTitle = json.optString("itemTitle").ifBlank { "Donated Charity Item" },
            category = json.optString("category").ifBlank { "Bric-a-Brac" },
            brandDetected = json.optString("brandDetected").ifBlank { "Unbranded / High Street" },
            estimatedRRPGBP = json.optDouble("estimatedRRP_GBP", 15.0),
            suggestedCharityPriceGBP = BarcodeUtils.roundToCharityPricePoint(
                json.optDouble("suggestedCharityPrice_GBP", 4.0)
            ),
            eBaySoldGuideGBP = json.optString("eBaySoldGuide_GBP").ifBlank { "£5 – £10" },
            recommendOnlineListing = json.optBoolean("recommendOnlineListing", false),
            pricingRationale = rationaleList.ifEmpty {
                listOf("Priced using UK charity shop benchmarks for this category and condition.")
            },
            groundingSources = sourcesList
        )
    }
}
