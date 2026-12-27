package org.sueryder.pricer.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.QrCode2
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.sueryder.pricer.model.AIPricingResult
import org.sueryder.pricer.model.ITEM_CATEGORIES
import org.sueryder.pricer.model.ItemCondition
import org.sueryder.pricer.ui.theme.AmberBorder
import org.sueryder.pricer.ui.theme.AmberSurface
import org.sueryder.pricer.ui.theme.AmberText
import org.sueryder.pricer.ui.theme.DeepSlate
import org.sueryder.pricer.ui.theme.MutedSlate
import org.sueryder.pricer.ui.theme.SueRyderMint
import org.sueryder.pricer.ui.theme.SueRyderTeal
import org.sueryder.pricer.ui.theme.SueRyderTealDark
import org.sueryder.pricer.util.BarcodeUtils

private val QUICK_PRICES = listOf(1.0, 2.0, 3.0, 4.5, 5.0, 8.0, 10.0, 15.0, 20.0)

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ReviewScreen(
    aiResult: AIPricingResult,
    condition: ItemCondition,
    itemTitle: String,
    category: String,
    finalPrice: Double,
    giftAid: Boolean,
    donorId: String,
    onItemTitleChange: (String) -> Unit,
    onCategoryChange: (String) -> Unit,
    onFinalPriceChange: (Double) -> Unit,
    onGiftAidChange: (Boolean) -> Unit,
    onDonorIdChange: (String) -> Unit,
    onBack: () -> Unit,
    onConfirm: () -> Unit
) {
    var categoryExpanded by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // High-Value Online / eBay Alert Banner
        if (aiResult.recommendOnlineListing) {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = AmberSurface),
                border = BorderStroke(1.5.dp, AmberBorder)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Icon(
                        imageVector = Icons.Default.TrendingUp,
                        contentDescription = null,
                        tint = AmberText,
                        modifier = Modifier.size(22.dp)
                    )
                    Column {
                        Text(
                            text = "High-Value Item — Consider Sue Ryder Online / eBay",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = AmberText
                        )
                        Text(
                            text = "Estimated UK online resale: ${aiResult.eBaySoldGuideGBP}. Route to e-commerce if appropriate.",
                            fontSize = 12.sp,
                            color = AmberText
                        )
                    }
                }
            }
        }

        // UK Retail & Rationale Summary Card
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE2E8F0))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = aiResult.brandDetected,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = SueRyderTeal
                    )
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = SueRyderMint
                    ) {
                        Text(
                            text = condition.shortLabel,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = SueRyderTealDark,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    MetricBox(
                        label = "Est. UK RRP",
                        value = BarcodeUtils.formatGBP(aiResult.estimatedRRPGBP),
                        modifier = Modifier.weight(1f)
                    )
                    MetricBox(
                        label = "eBay UK Guide",
                        value = aiResult.eBaySoldGuideGBP,
                        modifier = Modifier.weight(1f)
                    )
                }

                aiResult.pricingRationale.forEach { bullet ->
                    Text(
                        text = "• $bullet",
                        fontSize = 12.sp,
                        color = MutedSlate
                    )
                }
            }
        }

        // Item Title & Category Form
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE2E8F0))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                OutlinedTextField(
                    value = itemTitle,
                    onValueChange = onItemTitleChange,
                    label = { Text("Item Title (printed on tag)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                ExposedDropdownMenuBox(
                    expanded = categoryExpanded,
                    onExpandedChange = { categoryExpanded = it }
                ) {
                    OutlinedTextField(
                        value = category,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Department / Category") },
                        trailingIcon = {
                            ExposedDropdownMenuDefaults.TrailingIcon(expanded = categoryExpanded)
                        },
                        modifier = Modifier
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                            .fillMaxWidth()
                    )
                    ExposedDropdownMenu(
                        expanded = categoryExpanded,
                        onDismissRequest = { categoryExpanded = false }
                    ) {
                        ITEM_CATEGORIES.forEach { cat ->
                            DropdownMenuItem(
                                text = { Text(cat) },
                                onClick = {
                                    onCategoryChange(cat)
                                    categoryExpanded = false
                                }
                            )
                        }
                    }
                }
            }
        }

        // Volunteer Price Override Card
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.5.dp, SueRyderTeal.copy(alpha = 0.35f))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = "FINAL SHOP FLOOR PRICE",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = SueRyderTeal
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(20.dp)
                ) {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = SueRyderMint
                    ) {
                        IconButton(onClick = { onFinalPriceChange(finalPrice - 0.5) }) {
                            Icon(
                                imageVector = Icons.Default.Remove,
                                contentDescription = "Decrease 50p",
                                tint = SueRyderTealDark
                            )
                        }
                    }

                    Text(
                        text = BarcodeUtils.formatGBP(finalPrice),
                        fontSize = 40.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = SueRyderTealDark
                    )

                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = SueRyderMint
                    ) {
                        IconButton(onClick = { onFinalPriceChange(finalPrice + 0.5) }) {
                            Icon(
                                imageVector = Icons.Default.Add,
                                contentDescription = "Increase 50p",
                                tint = SueRyderTealDark
                            )
                        }
                    }
                }

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    QUICK_PRICES.forEach { preset ->
                        val isCurrent = kotlin.math.abs(finalPrice - preset) < 0.01
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = if (isCurrent) SueRyderTeal else Color(0xFFF1F5F9),
                            modifier = Modifier.clickable { onFinalPriceChange(preset) }
                        ) {
                            Text(
                                text = BarcodeUtils.formatGBP(preset),
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isCurrent) Color.White else DeepSlate,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            )
                        }
                    }
                }
            }
        }

        // Gift Aid Card
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE2E8F0))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "UK Gift Aid Donation (+25%)",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = DeepSlate
                        )
                        Text(
                            text = "Prints Gift Aid badge & encodes donor ID",
                            fontSize = 11.sp,
                            color = MutedSlate
                        )
                    }
                    Switch(
                        checked = giftAid,
                        onCheckedChange = onGiftAidChange,
                        colors = SwitchDefaults.colors(
                            checkedTrackColor = SueRyderTeal,
                            checkedThumbColor = Color.White
                        )
                    )
                }

                if (giftAid) {
                    OutlinedTextField(
                        value = donorId,
                        onValueChange = onDonorIdChange,
                        label = { Text("Donor ID (e.g. GA4021)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        // Action Buttons
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedButton(
                onClick = onBack,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.heightIn(min = 54.dp)
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = "Back"
                )
            }
            Button(
                onClick = onConfirm,
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = SueRyderTeal),
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = 54.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.QrCode2,
                    contentDescription = null,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Generate Barcode Tag",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold
                )
            }
        }
    }
}

@Composable
private fun MetricBox(
    label: String,
    value: String,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = Color(0xFFF8FAFC),
        border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Text(text = label, fontSize = 11.sp, color = MutedSlate)
            Text(
                text = value,
                fontSize = 15.sp,
                fontWeight = FontWeight.ExtraBold,
                color = DeepSlate
            )
        }
    }
}
