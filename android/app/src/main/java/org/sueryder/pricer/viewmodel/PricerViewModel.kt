package org.sueryder.pricer.viewmodel

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.sueryder.pricer.data.LocalStorage
import org.sueryder.pricer.data.PricingApi
import org.sueryder.pricer.model.AIPricingResult
import org.sueryder.pricer.model.CapturedPhoto
import org.sueryder.pricer.model.DEMO_PRESETS
import org.sueryder.pricer.model.ItemCondition
import org.sueryder.pricer.model.PricedItemRecord
import org.sueryder.pricer.model.ShopSettings
import org.sueryder.pricer.util.BarcodeUtils
import org.sueryder.pricer.util.ImageUtils
import java.util.Calendar
import java.util.UUID
import kotlin.math.max
import kotlin.math.round

enum class ActiveTab { PRICE, HISTORY }
enum class WorkflowStage { CAPTURE, REVIEW, BARCODE }

data class PricerUiState(
    val activeTab: ActiveTab = ActiveTab.PRICE,
    val stage: WorkflowStage = WorkflowStage.CAPTURE,
    val settings: ShopSettings = ShopSettings(),
    val history: List<PricedItemRecord> = emptyList(),
    val settingsOpen: Boolean = false,

    // Capture state
    val mainPhoto: CapturedPhoto? = null,
    val labelPhoto: CapturedPhoto? = null,
    val condition: ItemCondition = ItemCondition.GOOD,
    val isAnalyzing: Boolean = false,
    val errorMessage: String? = null,

    // Review state
    val aiResult: AIPricingResult? = null,
    val editingRecordId: String? = null,
    val itemTitle: String = "",
    val category: String = "Womenswear",
    val finalPrice: Double = 5.0,
    val giftAid: Boolean = false,
    val donorId: String = "",

    // Active barcode record
    val activeRecord: PricedItemRecord? = null
) {
    val todayItems: List<PricedItemRecord>
        get() {
            val today = Calendar.getInstance()
            return history.filter { record ->
                val cal = Calendar.getInstance().apply { timeInMillis = record.createdAtMillis }
                cal.get(Calendar.YEAR) == today.get(Calendar.YEAR) &&
                    cal.get(Calendar.DAY_OF_YEAR) == today.get(Calendar.DAY_OF_YEAR)
            }
        }

    val todayTotalGBP: Double
        get() = todayItems.sumOf { it.finalPriceGBP }
}

class PricerViewModel(application: Application) : AndroidViewModel(application) {

    private val storage = LocalStorage(application)

    private val _uiState = MutableStateFlow(
        PricerUiState(
            settings = storage.loadSettings(),
            history = storage.loadHistory()
        )
    )
    val uiState: StateFlow<PricerUiState> = _uiState.asStateFlow()

    fun setActiveTab(tab: ActiveTab) {
        _uiState.update { it.copy(activeTab = tab) }
    }

    fun setSettingsOpen(open: Boolean) {
        _uiState.update { it.copy(settingsOpen = open) }
    }

    fun updateSettings(next: ShopSettings) {
        storage.saveSettings(next)
        _uiState.update { current ->
            val updatedActive = current.activeRecord?.let { rec ->
                val (value, sym) = BarcodeUtils.buildBarcodeValue(
                    settings = next,
                    category = rec.category,
                    priceGBP = rec.finalPriceGBP,
                    donorId = if (rec.giftAid) rec.donorId else ""
                )
                rec.copy(barcodeValue = value, barcodeSymbology = sym)
            }
            val updatedHistory = if (updatedActive != null) {
                current.history.map { if (it.id == updatedActive.id) updatedActive else it }
                    .also { storage.saveHistory(it) }
            } else {
                current.history
            }
            current.copy(
                settings = next,
                activeRecord = updatedActive,
                history = updatedHistory
            )
        }
    }

    fun addPhotoFromUri(uri: Uri, isLabelSlot: Boolean) {
        viewModelScope.launch {
            val processed = withContext(Dispatchers.IO) {
                ImageUtils.processImageUri(getApplication(), uri)
            }
            if (processed == null) {
                _uiState.update {
                    it.copy(errorMessage = "Could not read that photo. Please try again.")
                }
                return@launch
            }
            val photo = CapturedPhoto(
                id = UUID.randomUUID().toString(),
                bitmap = processed.bitmap,
                base64 = processed.base64,
                mimeType = processed.mimeType,
                label = if (isLabelSlot) "Brand / Label Close-up" else "Main Item"
            )
            _uiState.update {
                if (isLabelSlot) {
                    it.copy(labelPhoto = photo, errorMessage = null)
                } else {
                    it.copy(mainPhoto = photo, errorMessage = null)
                }
            }
        }
    }

    fun removePhoto(isLabelSlot: Boolean) {
        _uiState.update {
            if (isLabelSlot) it.copy(labelPhoto = null) else it.copy(mainPhoto = null)
        }
    }

    fun setCondition(condition: ItemCondition) {
        _uiState.update { it.copy(condition = condition) }
    }

    fun toggleSearchGrounding(enabled: Boolean) {
        val next = _uiState.value.settings.copy(useSearchGrounding = enabled)
        updateSettings(next)
    }

    fun analyzePhotos() {
        val state = _uiState.value
        val photos = listOfNotNull(state.mainPhoto, state.labelPhoto)
        if (photos.isEmpty()) return

        _uiState.update { it.copy(isAnalyzing = true, errorMessage = null) }

        viewModelScope.launch {
            val result = PricingApi.priceItem(
                apiBaseUrl = state.settings.apiBaseUrl,
                photos = photos,
                condition = state.condition,
                useSearchGrounding = state.settings.useSearchGrounding,
                branchPricingRules = state.settings.branchPricingRules,
                shopPin = state.settings.shopPin
            )
            result.onSuccess { ai ->
                applyPricingResult(ai)
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isAnalyzing = false,
                        errorMessage = err.message ?: "Could not complete AI scan."
                    )
                }
            }
        }
    }

    fun lookupIsbn(isbn: String) {
        val clean = isbn.trim()
        if (clean.isBlank()) return
        val state = _uiState.value
        _uiState.update { it.copy(isAnalyzing = true, errorMessage = null) }

        viewModelScope.launch {
            val result = PricingApi.lookupIsbn(
                apiBaseUrl = state.settings.apiBaseUrl,
                isbn = clean,
                condition = state.condition
            )
            result.onSuccess { ai ->
                applyPricingResult(ai)
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isAnalyzing = false,
                        errorMessage = err.message ?: "Could not look up ISBN."
                    )
                }
            }
        }
    }

    fun runDemoPreset(index: Int) {
        val preset = DEMO_PRESETS.getOrElse(index) { DEMO_PRESETS.first() }
        applyPricingResult(preset.result)
    }

    fun startManualPricing() {
        val manual = AIPricingResult(
            itemTitle = "Donated Shop Item",
            category = "Womenswear",
            brandDetected = "Manual Entry",
            estimatedRRPGBP = 15.0,
            suggestedCharityPriceGBP = 4.0,
            eBaySoldGuideGBP = "Manual",
            recommendOnlineListing = false,
            pricingRationale = listOf(
                "Manual pricing mode — zero AI API calls used.",
                "Edit the title, category, and price below, then generate your barcode tag."
            )
        )
        applyPricingResult(manual)
    }

    private fun applyPricingResult(ai: AIPricingResult) {
        _uiState.update {
            it.copy(
                isAnalyzing = false,
                errorMessage = null,
                aiResult = ai,
                editingRecordId = null,
                itemTitle = ai.itemTitle,
                category = ai.category,
                finalPrice = ai.suggestedCharityPriceGBP,
                stage = WorkflowStage.REVIEW
            )
        }
    }

    fun updateItemTitle(title: String) = _uiState.update { it.copy(itemTitle = title) }
    fun updateCategory(cat: String) = _uiState.update { it.copy(category = cat) }
    fun updateFinalPrice(price: Double) = _uiState.update {
        it.copy(finalPrice = max(0.5, round(price * 100.0) / 100.0))
    }
    fun updateGiftAid(enabled: Boolean) = _uiState.update { it.copy(giftAid = enabled) }
    fun updateDonorId(id: String) = _uiState.update { it.copy(donorId = id) }

    fun backToCapture() = _uiState.update { it.copy(stage = WorkflowStage.CAPTURE) }
    fun editActiveRecord() = _uiState.update { it.copy(stage = WorkflowStage.REVIEW) }

    fun confirmTag() {
        val state = _uiState.value
        val ai = state.aiResult ?: return
        val cleanPrice = max(0.5, round(state.finalPrice * 100.0) / 100.0)
        val (barcodeValue, symbology) = BarcodeUtils.buildBarcodeValue(
            settings = state.settings,
            category = state.category,
            priceGBP = cleanPrice,
            donorId = if (state.giftAid) state.donorId else ""
        )

        val recordId = state.editingRecordId ?: UUID.randomUUID().toString()
        val record = PricedItemRecord(
            id = recordId,
            createdAtMillis = System.currentTimeMillis(),
            condition = state.condition,
            itemTitle = state.itemTitle.trim().ifBlank { ai.itemTitle },
            category = state.category,
            brandDetected = ai.brandDetected,
            estimatedRRPGBP = ai.estimatedRRPGBP,
            suggestedCharityPriceGBP = ai.suggestedCharityPriceGBP,
            finalPriceGBP = cleanPrice,
            eBaySoldGuideGBP = ai.eBaySoldGuideGBP,
            recommendOnlineListing = ai.recommendOnlineListing,
            pricingRationale = ai.pricingRationale,
            giftAid = state.giftAid,
            donorId = if (state.giftAid) state.donorId.trim().uppercase() else "",
            barcodeValue = barcodeValue,
            barcodeSymbology = symbology,
            isDemo = ai.isDemo
        )

        val updatedHistory = listOf(record) + state.history.filterNot { it.id == record.id }
        storage.saveHistory(updatedHistory)

        _uiState.update {
            it.copy(
                activeRecord = record,
                editingRecordId = record.id,
                history = updatedHistory,
                stage = WorkflowStage.BARCODE
            )
        }
    }

    fun startNextItem() {
        _uiState.update {
            it.copy(
                mainPhoto = null,
                labelPhoto = null,
                aiResult = null,
                activeRecord = null,
                editingRecordId = null,
                errorMessage = null,
                stage = WorkflowStage.CAPTURE,
                activeTab = ActiveTab.PRICE
            )
        }
    }

    fun openHistoryRecord(record: PricedItemRecord) {
        _uiState.update {
            it.copy(
                activeRecord = record,
                editingRecordId = record.id,
                itemTitle = record.itemTitle,
                category = record.category,
                finalPrice = record.finalPriceGBP,
                giftAid = record.giftAid,
                donorId = record.donorId,
                condition = record.condition,
                aiResult = AIPricingResult(
                    itemTitle = record.itemTitle,
                    category = record.category,
                    brandDetected = record.brandDetected,
                    estimatedRRPGBP = record.estimatedRRPGBP,
                    suggestedCharityPriceGBP = record.suggestedCharityPriceGBP,
                    eBaySoldGuideGBP = record.eBaySoldGuideGBP,
                    recommendOnlineListing = record.recommendOnlineListing,
                    pricingRationale = record.pricingRationale,
                    isDemo = record.isDemo
                ),
                activeTab = ActiveTab.PRICE,
                stage = WorkflowStage.BARCODE
            )
        }
    }

    fun deleteHistoryRecord(id: String) {
        val next = _uiState.value.history.filterNot { it.id == id }
        storage.saveHistory(next)
        _uiState.update { it.copy(history = next) }
    }

    fun clearHistory() {
        storage.saveHistory(emptyList())
        _uiState.update { it.copy(history = emptyList()) }
    }
}
