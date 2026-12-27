package org.sueryder.pricer

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import org.sueryder.pricer.ui.screens.BarcodeScreen
import org.sueryder.pricer.ui.screens.CaptureScreen
import org.sueryder.pricer.ui.screens.HistoryScreen
import org.sueryder.pricer.ui.screens.ReviewScreen
import org.sueryder.pricer.ui.screens.SettingsDialog
import org.sueryder.pricer.ui.theme.SueRyderBlue
import org.sueryder.pricer.ui.theme.SueRyderMint
import org.sueryder.pricer.ui.theme.SueRyderPricerTheme
import org.sueryder.pricer.ui.theme.SueRyderTeal
import org.sueryder.pricer.ui.theme.WarmCream
import org.sueryder.pricer.util.BarcodeUtils
import org.sueryder.pricer.viewmodel.ActiveTab
import org.sueryder.pricer.viewmodel.PricerViewModel
import org.sueryder.pricer.viewmodel.WorkflowStage

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            SueRyderPricerTheme {
                SueRyderPricerApp()
            }
        }
    }
}

@Composable
fun SueRyderPricerApp(viewModel: PricerViewModel = viewModel()) {
    val state by viewModel.uiState.collectAsState()

    Scaffold(
        containerColor = WarmCream,
        topBar = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(SueRyderTeal)
                    .statusBarsPadding()
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier
                            .weight(1f)
                            .clickable { viewModel.setActiveTab(ActiveTab.PRICE) }
                    ) {
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = Color.White
                        ) {
                            Surface(
                                shape = RoundedCornerShape(7.dp),
                                color = SueRyderBlue,
                                modifier = Modifier.padding(4.dp)
                            ) {
                                Text(
                                    text = "Sue Ryder",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = Color.White,
                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 4.dp)
                                )
                            }
                        }
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(
                                text = "TagRight UK",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    text = "Pricer",
                                    fontSize = 11.sp,
                                    color = Color(0xFFCCFBF1),
                                    maxLines = 1
                                )
                                Surface(
                                    shape = RoundedCornerShape(8.dp),
                                    color = Color.White.copy(alpha = 0.2f),
                                    modifier = Modifier.clickable { viewModel.setActiveTab(ActiveTab.HISTORY) }
                                ) {
                                    Text(
                                        text = "${BarcodeUtils.formatGBP(state.todayTotalGBP)} (${state.todayItems.size})",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White,
                                        maxLines = 1,
                                        softWrap = false,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                    )
                                }
                            }
                        }
                    }

                    IconButton(
                        onClick = { viewModel.setSettingsOpen(true) },
                        modifier = Modifier.size(40.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Settings,
                            contentDescription = "Shop settings",
                            tint = Color.White
                        )
                    }
                }

                // Step Indicator when on Price tab
                if (state.activeTab == ActiveTab.PRICE) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 16.dp, end = 16.dp, bottom = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        val steps = listOf(
                            WorkflowStage.CAPTURE to "1. Snap",
                            WorkflowStage.REVIEW to "2. Review",
                            WorkflowStage.BARCODE to "3. Print Tag"
                        )
                        steps.forEach { (stage, label) ->
                            val isCurrent = state.stage == stage
                            val isDone = (state.stage == WorkflowStage.REVIEW && stage == WorkflowStage.CAPTURE) ||
                                (state.stage == WorkflowStage.BARCODE && stage != WorkflowStage.BARCODE)
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = when {
                                    isCurrent -> Color.White
                                    isDone -> Color.White.copy(alpha = 0.25f)
                                    else -> Color.White.copy(alpha = 0.10f)
                                },
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(
                                    text = label,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    textAlign = TextAlign.Center,
                                    color = if (isCurrent) SueRyderTeal else Color.White,
                                    maxLines = 1,
                                    softWrap = false,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.padding(vertical = 5.dp)
                                )
                            }
                        }
                    }
                }
            }
        },
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                NavigationBarItem(
                    selected = state.activeTab == ActiveTab.PRICE,
                    onClick = { viewModel.setActiveTab(ActiveTab.PRICE) },
                    icon = { Icon(Icons.Default.CameraAlt, contentDescription = "Price Item") },
                    label = { Text("Price Item", fontWeight = FontWeight.Bold) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = SueRyderTeal,
                        selectedTextColor = SueRyderTeal,
                        indicatorColor = SueRyderMint
                    )
                )
                NavigationBarItem(
                    selected = state.activeTab == ActiveTab.HISTORY,
                    onClick = { viewModel.setActiveTab(ActiveTab.HISTORY) },
                    icon = { Icon(Icons.Default.History, contentDescription = "Shift History") },
                    label = { Text("Shift History (${state.todayItems.size})", fontWeight = FontWeight.Bold) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = SueRyderTeal,
                        selectedTextColor = SueRyderTeal,
                        indicatorColor = SueRyderMint
                    )
                )
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp)
        ) {
            when (state.activeTab) {
                ActiveTab.PRICE -> {
                    when (state.stage) {
                        WorkflowStage.CAPTURE -> CaptureScreen(
                            mainPhoto = state.mainPhoto,
                            labelPhoto = state.labelPhoto,
                            condition = state.condition,
                            useSearchGrounding = state.settings.useSearchGrounding,
                            isAnalyzing = state.isAnalyzing,
                            errorMessage = state.errorMessage,
                            onPhotoSelected = { uri, isLabel ->
                                viewModel.addPhotoFromUri(uri, isLabel)
                            },
                            onRemovePhoto = { isLabel -> viewModel.removePhoto(isLabel) },
                            onConditionChange = { viewModel.setCondition(it) },
                            onToggleGrounding = { viewModel.toggleSearchGrounding(it) },
                            onAnalyze = { viewModel.analyzePhotos() },
                            onManualPrice = { viewModel.startManualPricing() },
                            onIsbnLookup = { viewModel.lookupIsbn(it) },
                            onRunDemo = { viewModel.runDemoPreset(it) }
                        )

                        WorkflowStage.REVIEW -> {
                            val ai = state.aiResult
                            if (ai != null) {
                                ReviewScreen(
                                    aiResult = ai,
                                    condition = state.condition,
                                    itemTitle = state.itemTitle,
                                    category = state.category,
                                    finalPrice = state.finalPrice,
                                    giftAid = state.giftAid,
                                    donorId = state.donorId,
                                    onItemTitleChange = { viewModel.updateItemTitle(it) },
                                    onCategoryChange = { viewModel.updateCategory(it) },
                                    onFinalPriceChange = { viewModel.updateFinalPrice(it) },
                                    onGiftAidChange = { viewModel.updateGiftAid(it) },
                                    onDonorIdChange = { viewModel.updateDonorId(it) },
                                    onBack = { viewModel.backToCapture() },
                                    onConfirm = { viewModel.confirmTag() }
                                )
                            }
                        }

                        WorkflowStage.BARCODE -> {
                            val rec = state.activeRecord
                            if (rec != null) {
                                BarcodeScreen(
                                    record = rec,
                                    settings = state.settings,
                                    onEditItem = { viewModel.editActiveRecord() },
                                    onPriceNextItem = { viewModel.startNextItem() }
                                )
                            }
                        }
                    }
                }

                ActiveTab.HISTORY -> HistoryScreen(
                    records = state.history,
                    todayTotalGBP = state.todayTotalGBP,
                    todayCount = state.todayItems.size,
                    onOpenRecord = { viewModel.openHistoryRecord(it) },
                    onDeleteRecord = { viewModel.deleteHistoryRecord(it) },
                    onClearAll = { viewModel.clearHistory() }
                )
            }
        }
    }

    if (state.settingsOpen) {
        SettingsDialog(
            settings = state.settings,
            onDismiss = { viewModel.setSettingsOpen(false) },
            onSave = { viewModel.updateSettings(it) }
        )
    }
}
