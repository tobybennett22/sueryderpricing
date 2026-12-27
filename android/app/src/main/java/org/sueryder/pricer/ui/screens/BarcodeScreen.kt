package org.sueryder.pricer.ui.screens

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddCircleOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.FileProvider
import androidx.print.PrintHelper
import org.sueryder.pricer.model.PricedItemRecord
import org.sueryder.pricer.model.ShopSettings
import org.sueryder.pricer.ui.theme.DeepSlate
import org.sueryder.pricer.ui.theme.SueRyderBlue
import org.sueryder.pricer.ui.theme.SueRyderMint
import org.sueryder.pricer.ui.theme.SueRyderTeal
import org.sueryder.pricer.ui.theme.SueRyderTealDark
import org.sueryder.pricer.util.BarcodeUtils
import java.io.File
import java.io.FileOutputStream

@Composable
fun BarcodeScreen(
    record: PricedItemRecord,
    settings: ShopSettings,
    onEditItem: () -> Unit,
    onPriceNextItem: () -> Unit
) {
    val context = LocalContext.current
    val barcodeBitmap = remember(record.barcodeValue, record.barcodeSymbology) {
        BarcodeUtils.generateBarcodeBitmap(
            value = record.barcodeValue,
            symbology = record.barcodeSymbology
        )
    }

    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // High-Contrast Sue Ryder Price Tag Card
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(2.dp, SueRyderTeal),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header Band with Sue Ryder Badge
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(SueRyderTeal)
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = SueRyderBlue
                        ) {
                            Text(
                                text = "Sue Ryder",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.White,
                                modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
                            )
                        }
                        Text(
                            text = settings.shopHeader.uppercase(),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (settings.showWeekCode) {
                            Surface(
                                shape = RoundedCornerShape(6.dp),
                                color = Color.White.copy(alpha = 0.16f)
                            ) {
                                Text(
                                    text = BarcodeUtils.getIsoWeekCode(),
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White,
                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp)
                                )
                            }
                        }
                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = Color.White.copy(alpha = 0.2f)
                        ) {
                            Text(
                                text = record.category.uppercase(),
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                    }
                }

                // Tag Body
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = record.itemTitle,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = DeepSlate,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = BarcodeUtils.formatGBP(record.finalPriceGBP),
                            fontSize = 42.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = SueRyderTealDark
                        )

                        if (record.giftAid) {
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = SueRyderMint,
                                border = BorderStroke(1.dp, SueRyderTeal.copy(alpha = 0.4f))
                            ) {
                                Text(
                                    text = if (record.donorId.isNotBlank()) {
                                        "GIFT AID • ${record.donorId}"
                                    } else {
                                        "GIFT AID"
                                    },
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = SueRyderTeal,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                )
                            }
                        }
                    }

                    HorizontalDivider(color = Color(0xFFE2E8F0))

                    // Scannable ZXing Barcode
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        if (barcodeBitmap != null) {
                            Image(
                                bitmap = barcodeBitmap.asImageBitmap(),
                                contentDescription = "Scannable barcode ${record.barcodeValue}",
                                contentScale = ContentScale.FillWidth,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(76.dp)
                            )
                        } else {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(64.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text("Barcode preview unavailable", fontSize = 12.sp)
                            }
                        }

                        Text(
                            text = record.barcodeValue,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = DeepSlate
                        )
                    }
                }
            }
        }

        // Print & Share Row
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Button(
                onClick = { printPriceTag(context, record, settings.shopHeader, settings.showWeekCode) },
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = SueRyderTeal),
                modifier = Modifier
                    .weight(1f)
                    .height(54.dp)
            ) {
                Icon(Icons.Default.Print, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text("Print Tag", fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
            }

            OutlinedButton(
                onClick = { sharePriceTagPng(context, record, settings.shopHeader, settings.showWeekCode) },
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.5.dp, SueRyderTeal),
                modifier = Modifier
                    .weight(1f)
                    .height(54.dp)
            ) {
                Icon(
                    Icons.Default.Share,
                    contentDescription = null,
                    tint = SueRyderTeal,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    "Share PNG",
                    color = SueRyderTeal,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp
                )
            }
        }

        // Share eBay UK Listing Draft (Free, Zero Extra AI Cost)
        OutlinedButton(
            onClick = { shareEbayDraft(context, record, settings.shopHeader) },
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.5.dp, SueRyderTeal.copy(alpha = 0.45f)),
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
        ) {
            Icon(
                Icons.Default.ShoppingBag,
                contentDescription = null,
                tint = SueRyderTeal,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "Share eBay UK Listing Draft (Free)",
                color = SueRyderTeal,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp
            )
        }

        // Edit & Next Item Actions
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedButton(
                onClick = onEditItem,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.heightIn(min = 50.dp)
            ) {
                Icon(Icons.Default.Edit, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Edit")
            }

            Button(
                onClick = onPriceNextItem,
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = SueRyderTealDark),
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = 50.dp)
            ) {
                Icon(
                    Icons.Default.AddCircleOutline,
                    contentDescription = null,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text("Price Next Item", fontWeight = FontWeight.Bold, fontSize = 15.sp)
            }
        }
    }
}

private fun printPriceTag(
    context: Context,
    record: PricedItemRecord,
    shopHeader: String,
    showWeekCode: Boolean
) {
    val bitmap = BarcodeUtils.renderPriceTagBitmap(record, shopHeader, showWeekCode)
    val printHelper = PrintHelper(context).apply {
        scaleMode = PrintHelper.SCALE_MODE_FIT
    }
    printHelper.printBitmap("SueRyderTag_${record.barcodeValue}", bitmap)
}

private fun sharePriceTagPng(
    context: Context,
    record: PricedItemRecord,
    shopHeader: String,
    showWeekCode: Boolean
) {
    val bitmap = BarcodeUtils.renderPriceTagBitmap(record, shopHeader, showWeekCode)
    val dir = File(context.cacheDir, "tags").apply { mkdirs() }
    val file = File(dir, "sueryder_tag_${record.barcodeValue}.png")
    FileOutputStream(file).use { out ->
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
    }
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "image/png"
        putExtra(Intent.EXTRA_STREAM, uri)
        putExtra(Intent.EXTRA_SUBJECT, "Sue Ryder Tag: ${record.itemTitle}")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    context.startActivity(Intent.createChooser(intent, "Share Sue Ryder Price Tag"))
}

private fun shareEbayDraft(
    context: Context,
    record: PricedItemRecord,
    shopHeader: String
) {
    val draftText = BarcodeUtils.buildEbayListingText(record, shopHeader)
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, "eBay UK Draft: ${record.itemTitle}")
        putExtra(Intent.EXTRA_TEXT, draftText)
    }
    context.startActivity(Intent.createChooser(intent, "Share eBay UK Listing Draft"))
}
