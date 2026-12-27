package org.sueryder.pricer.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.sueryder.pricer.model.BarcodeSymbology
import org.sueryder.pricer.model.ShopSettings
import org.sueryder.pricer.ui.theme.SueRyderTeal

@Composable
fun SettingsDialog(
    settings: ShopSettings,
    onDismiss: () -> Unit,
    onSave: (ShopSettings) -> Unit
) {
    var shopHeader by remember(settings) { mutableStateOf(settings.shopHeader) }
    var barcodePrefix by remember(settings) { mutableStateOf(settings.barcodePrefix) }
    var symbology by remember(settings) { mutableStateOf(settings.barcodeSymbology) }
    var apiBaseUrl by remember(settings) { mutableStateOf(settings.apiBaseUrl) }
    var showWeekCode by remember(settings) { mutableStateOf(settings.showWeekCode) }
    var branchPricingRules by remember(settings) { mutableStateOf(settings.branchPricingRules) }
    var shopPin by remember(settings) { mutableStateOf(settings.shopPin) }

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(20.dp),
        title = {
            Text(
                text = "Shop & Barcode Settings",
                fontWeight = FontWeight.ExtraBold,
                fontSize = 18.sp
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                OutlinedTextField(
                    value = shopHeader,
                    onValueChange = { shopHeader = it },
                    label = { Text("Shop Header on Tag") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = barcodePrefix,
                    onValueChange = { barcodePrefix = it.uppercase().take(6) },
                    label = { Text("Barcode Prefix (e.g. SR)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Barcode Symbology", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = symbology == BarcodeSymbology.CODE128,
                            onClick = { symbology = BarcodeSymbology.CODE128 },
                            label = { Text("Code 128") }
                        )
                        FilterChip(
                            selected = symbology == BarcodeSymbology.EAN13,
                            onClick = { symbology = BarcodeSymbology.EAN13 },
                            label = { Text("EAN-13") }
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Print Stock Rotation Week (WK)",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Switch(checked = showWeekCode, onCheckedChange = { showWeekCode = it })
                }
                OutlinedTextField(
                    value = branchPricingRules,
                    onValueChange = { branchPricingRules = it },
                    label = { Text("Branch Pricing Rules (AI)") },
                    maxLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = shopPin,
                    onValueChange = { shopPin = it },
                    label = { Text("Shop Access PIN (Optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = apiBaseUrl,
                    onValueChange = { apiBaseUrl = it },
                    label = { Text("Pricing API URL") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(
                        settings.copy(
                            shopHeader = shopHeader.trim().ifBlank { "Sue Ryder • Bath Road" },
                            barcodePrefix = barcodePrefix.trim().ifBlank { "SR" },
                            barcodeSymbology = symbology,
                            showWeekCode = showWeekCode,
                            branchPricingRules = branchPricingRules.trim(),
                            shopPin = shopPin.trim(),
                            apiBaseUrl = apiBaseUrl.trim().ifBlank {
                                "https://sue-ryder-pricer-uk.web.app"
                            }
                        )
                    )
                    onDismiss()
                },
                colors = ButtonDefaults.buttonColors(containerColor = SueRyderTeal)
            ) {
                Text("Save", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        }
    )
}
