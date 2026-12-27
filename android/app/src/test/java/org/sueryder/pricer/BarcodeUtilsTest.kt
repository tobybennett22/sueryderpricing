package org.sueryder.pricer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.sueryder.pricer.data.PricingApi
import org.sueryder.pricer.model.BarcodeSymbology
import org.sueryder.pricer.model.ShopSettings
import org.sueryder.pricer.util.BarcodeUtils

class BarcodeUtilsTest {

    @Test
    fun roundsToUkCharityPricePoints() {
        assertEquals(2.5, BarcodeUtils.roundToCharityPricePoint(2.4), 0.001)
        assertEquals(8.0, BarcodeUtils.roundToCharityPricePoint(7.8), 0.001)
        assertEquals(30.0, BarcodeUtils.roundToCharityPricePoint(31.2), 0.001)
    }

    @Test
    fun buildsCode128WithGiftAidDonor() {
        val settings = ShopSettings(barcodePrefix = "SR", barcodeSymbology = BarcodeSymbology.CODE128)
        val (value, sym) = BarcodeUtils.buildBarcodeValue(settings, "Menswear", 10.0, "ga402")
        assertEquals(BarcodeSymbology.CODE128, sym)
        assertEquals("SR-MEN-1000-GAGA402", value)
    }

    @Test
    fun buildsValidEan13CheckDigit() {
        val settings = ShopSettings(barcodeSymbology = BarcodeSymbology.EAN13)
        val (value, sym) = BarcodeUtils.buildBarcodeValue(settings, "Collectibles", 20.0, "123")
        assertEquals(BarcodeSymbology.EAN13, sym)
        assertEquals(13, value.length)
        assertTrue(value.all { it.isDigit() })
    }

    @Test
    fun buildsDeduplicatedFailoverUrls() {
        val urls = PricingApi.candidateBaseUrls("https://sue-ryder-pricer-uk.web.app/")
        assertEquals(3, urls.size)
        assertEquals("https://sue-ryder-pricer-uk.web.app", urls[0])
        assertEquals("https://sue-ryder-pricer-uk.firebaseapp.com", urls[1])
        assertEquals("https://sue-ryder-pricer-810133039182.europe-west2.run.app", urls[2])
    }
}
