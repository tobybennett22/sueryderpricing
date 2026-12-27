package org.sueryder.pricer.ui.screens

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Public
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import org.sueryder.pricer.model.CapturedPhoto
import org.sueryder.pricer.model.DEMO_PRESETS
import org.sueryder.pricer.model.ItemCondition
import org.sueryder.pricer.ui.theme.DeepSlate
import org.sueryder.pricer.ui.theme.MutedSlate
import org.sueryder.pricer.ui.theme.SueRyderMint
import org.sueryder.pricer.ui.theme.SueRyderTeal
import org.sueryder.pricer.ui.theme.SueRyderTealDark
import org.sueryder.pricer.ui.theme.WarmCream
import org.sueryder.pricer.ui.theme.WarmSand
import java.io.File

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CaptureScreen(
    mainPhoto: CapturedPhoto?,
    labelPhoto: CapturedPhoto?,
    condition: ItemCondition,
    useSearchGrounding: Boolean,
    isAnalyzing: Boolean,
    errorMessage: String?,
    onPhotoSelected: (Uri, Boolean) -> Unit,
    onRemovePhoto: (Boolean) -> Unit,
    onConditionChange: (ItemCondition) -> Unit,
    onToggleGrounding: (Boolean) -> Unit,
    onAnalyze: () -> Unit,
    onManualPrice: () -> Unit,
    onIsbnLookup: (String) -> Unit,
    onRunDemo: (Int) -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    var pendingGalleryIsLabel by remember { mutableStateOf(false) }
    var isbnInput by remember { mutableStateOf("") }

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.CAMERA
            ) == PackageManager.PERMISSION_GRANTED
        )
    }

    val imageCapture = remember {
        ImageCapture.Builder()
            .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
            .build()
    }

    var cameraBindError by remember { mutableStateOf<String?>(null) }

    val cameraPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPermission = granted
    }

    val pickMediaLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            onPhotoSelected(uri, pendingGalleryIsLabel)
        }
    }

    fun launchGallery(isLabel: Boolean) {
        pendingGalleryIsLabel = isLabel
        pickMediaLauncher.launch(
            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
        )
    }

    fun snapFromCameraX(isLabel: Boolean) {
        val dir = File(context.cacheDir, "camera").apply { mkdirs() }
        val photoFile = File(dir, "cx_${System.currentTimeMillis()}.jpg")
        val outputOptions = ImageCapture.OutputFileOptions.Builder(photoFile).build()
        imageCapture.takePicture(
            outputOptions,
            ContextCompat.getMainExecutor(context),
            object : ImageCapture.OnImageSavedCallback {
                override fun onImageSaved(outputFileResults: ImageCapture.OutputFileResults) {
                    onPhotoSelected(Uri.fromFile(photoFile), isLabel)
                }

                override fun onError(exception: ImageCaptureException) {
                    cameraBindError = exception.message ?: "Failed to capture frame."
                }
            }
        )
    }

    val nextIsLabel = mainPhoto != null

    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Live CameraX Viewfinder Hero Card
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
            elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (mainPhoto == null || labelPhoto == null) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (hasCameraPermission && cameraBindError == null) {
                                "LIVE CAMERA VIEW"
                            } else {
                                "CAMERA CAPTURE"
                            },
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = DeepSlate
                        )
                        Text(
                            text = if (mainPhoto == null) "Step 1: Main Item" else "Optional: Brand Label",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = SueRyderTeal
                        )
                    }

                    if (hasCameraPermission && cameraBindError == null) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .aspectRatio(4f / 3f)
                                .clip(RoundedCornerShape(16.dp))
                                .background(Color(0xFF0F172A))
                                .border(2.dp, SueRyderTeal.copy(alpha = 0.35f), RoundedCornerShape(16.dp))
                        ) {
                            CameraXPreviewBox(
                                context = context,
                                lifecycleOwner = lifecycleOwner,
                                imageCapture = imageCapture,
                                onError = { err -> cameraBindError = err }
                            )
                            Surface(
                                color = Color(0xB30F172A),
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier
                                    .align(Alignment.BottomStart)
                                    .padding(10.dp)
                            ) {
                                Text(
                                    text = if (mainPhoto == null) {
                                        "Point at item & tap Snap"
                                    } else {
                                        "Hold brand / care label up to camera"
                                    },
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    color = Color.White,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = { snapFromCameraX(isLabel = nextIsLabel) },
                                enabled = !isAnalyzing,
                                shape = RoundedCornerShape(14.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = SueRyderTeal),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(52.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CameraAlt,
                                    contentDescription = null,
                                    modifier = Modifier.size(20.dp)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (mainPhoto == null) "Snap Item" else "Snap Label",
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 15.sp
                                )
                            }

                            OutlinedButton(
                                onClick = { launchGallery(isLabel = nextIsLabel) },
                                enabled = !isAnalyzing,
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.5.dp, Color(0xFFCBD5E1)),
                                colors = ButtonDefaults.outlinedButtonColors(
                                    containerColor = WarmCream,
                                    contentColor = DeepSlate
                                ),
                                modifier = Modifier.height(52.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Image,
                                    contentDescription = "Gallery",
                                    tint = SueRyderTeal,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Gallery", fontWeight = FontWeight.Bold)
                            }
                        }
                    } else {
                        Button(
                            onClick = {
                                cameraBindError = null
                                cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                            },
                            enabled = !isAnalyzing,
                            shape = RoundedCornerShape(16.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = SueRyderTeal),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(110.dp)
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CameraAlt,
                                    contentDescription = null,
                                    modifier = Modifier.size(28.dp)
                                )
                                Text(
                                    text = "Enable Live Camera View",
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.ExtraBold
                                )
                                Text(
                                    text = cameraBindError ?: "Tap to grant camera access",
                                    fontSize = 11.sp,
                                    color = Color(0xFFCCFBF1),
                                    textAlign = TextAlign.Center
                                )
                            }
                        }

                        OutlinedButton(
                            onClick = { launchGallery(isLabel = nextIsLabel) },
                            enabled = !isAnalyzing,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.5.dp, Color(0xFFCBD5E1)),
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = WarmCream,
                                contentColor = DeepSlate
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(46.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Image,
                                contentDescription = null,
                                tint = SueRyderTeal,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Pick Photo from Gallery", fontWeight = FontWeight.Bold)
                        }
                    }
                }

                // Captured Photo Previews
                if (mainPhoto != null) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        PhotoSlotCard(
                            photo = mainPhoto,
                            badge = "1. Main Item",
                            enabled = !isAnalyzing,
                            onRemove = { onRemovePhoto(false) },
                            modifier = Modifier.weight(1f)
                        )
                        if (labelPhoto != null) {
                            PhotoSlotCard(
                                photo = labelPhoto,
                                badge = "2. Label / Mark",
                                enabled = !isAnalyzing,
                                onRemove = { onRemovePhoto(true) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
            }
        }

        // Condition Selector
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
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "ITEM CONDITION",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = DeepSlate
                    )
                    Text(
                        text = "Adjusts UK price guide",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = SueRyderTeal
                    )
                }

                ItemCondition.entries.chunked(2).forEach { rowItems ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        rowItems.forEach { item ->
                            val selected = item == condition
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = if (selected) SueRyderMint else Color.White,
                                border = BorderStroke(
                                    width = if (selected) 2.dp else 1.dp,
                                    color = if (selected) SueRyderTeal else Color(0xFFE2E8F0)
                                ),
                                modifier = Modifier
                                    .weight(1f)
                                    .clickable(enabled = !isAnalyzing) {
                                        onConditionChange(item)
                                    }
                            ) {
                                Column(
                                    modifier = Modifier.padding(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = item.shortLabel,
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (selected) SueRyderTealDark else DeepSlate
                                        )
                                        if (selected) {
                                            Icon(
                                                imageVector = Icons.Default.CheckCircle,
                                                contentDescription = null,
                                                tint = SueRyderTeal,
                                                modifier = Modifier.size(16.dp)
                                            )
                                        }
                                    }
                                    Text(
                                        text = item.helper,
                                        fontSize = 11.sp,
                                        color = MutedSlate,
                                        lineHeight = 14.sp
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Optional Search Grounding Switch
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE2E8F0))
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(SueRyderMint),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.Public,
                        contentDescription = null,
                        tint = SueRyderTeal
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Live UK Market Search",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = DeepSlate
                    )
                    Text(
                        text = "Optional Google Search check — keep OFF for everyday items to save AI cost",
                        fontSize = 11.sp,
                        color = MutedSlate,
                        lineHeight = 15.sp
                    )
                }
                Switch(
                    checked = useSearchGrounding,
                    onCheckedChange = onToggleGrounding,
                    enabled = !isAnalyzing,
                    colors = SwitchDefaults.colors(
                        checkedTrackColor = SueRyderTeal,
                        checkedThumbColor = Color.White
                    )
                )
            }
        }

        // Error Banner
        if (!errorMessage.isNullOrBlank()) {
            Card(
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = Color(0xFFFEF2F2)),
                border = BorderStroke(1.dp, Color(0xFFFECACA))
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Icon(
                        imageVector = Icons.Default.ErrorOutline,
                        contentDescription = null,
                        tint = Color(0xFFDC2626),
                        modifier = Modifier.size(20.dp)
                    )
                    Column {
                        Text(
                            text = "Could not complete request",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF7F1D1D)
                        )
                        Text(
                            text = errorMessage,
                            fontSize = 12.sp,
                            color = Color(0xFF991B1B)
                        )
                    }
                }
            }
        }

        // Primary AI Scan CTA
        if (mainPhoto != null) {
            Button(
                onClick = onAnalyze,
                enabled = !isAnalyzing,
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = SueRyderTeal),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(56.dp)
            ) {
                if (isAnalyzing) {
                    CircularProgressIndicator(
                        color = Color.White,
                        strokeWidth = 2.5.dp,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(
                        text = "Checking UK charity price guide...",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp
                    )
                } else {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = null,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Identify & Get UK Price",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 16.sp
                    )
                }
            }
        }

        // Zero-AI Manual Pricing CTA
        OutlinedButton(
            onClick = onManualPrice,
            enabled = !isAnalyzing,
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.5.dp, SueRyderTeal.copy(alpha = 0.35f)),
            colors = ButtonDefaults.outlinedButtonColors(
                containerColor = Color.White,
                contentColor = SueRyderTeal
            ),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
        ) {
            Icon(
                imageVector = Icons.Default.LocalOffer,
                contentDescription = null,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "Price Manually & Print Tag (No AI • Free)",
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp
            )
        }

        // Free Book / ISBN Barcode Lookup Card (Zero AI Cost)
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE2E8F0))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.MenuBook,
                        contentDescription = null,
                        tint = SueRyderTeal,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = "Book / ISBN Lookup (Free • No AI)",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = DeepSlate
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedTextField(
                        value = isbnInput,
                        onValueChange = { isbnInput = it },
                        placeholder = { Text("9780141036144", fontSize = 13.sp) },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    Button(
                        onClick = { onIsbnLookup(isbnInput) },
                        enabled = !isAnalyzing && isbnInput.trim().length >= 10,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = SueRyderTeal),
                        modifier = Modifier.height(52.dp)
                    ) {
                        Text("Lookup", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Volunteer Training / Demo Bar
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = WarmSand),
            border = BorderStroke(1.dp, Color(0xFFE2DACB))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "Volunteer Training / Quick Demo",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = DeepSlate
                    )
                    Text(
                        text = "No camera needed",
                        fontSize = 11.sp,
                        color = MutedSlate
                    )
                }
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DEMO_PRESETS.forEachIndexed { idx, preset ->
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = Color.White,
                            border = BorderStroke(1.dp, Color(0xFFCBD5E1)),
                            modifier = Modifier.clickable(enabled = !isAnalyzing) {
                                onRunDemo(idx)
                            }
                        ) {
                            Text(
                                text = "Try: ${preset.label}",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = SueRyderTeal,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CameraXPreviewBox(
    context: Context,
    lifecycleOwner: androidx.lifecycle.LifecycleOwner,
    imageCapture: ImageCapture,
    onError: (String) -> Unit
) {
    val previewView = remember {
        PreviewView(context).apply {
            scaleType = PreviewView.ScaleType.FILL_CENTER
        }
    }

    DisposableEffect(lifecycleOwner) {
        val providerFuture = ProcessCameraProvider.getInstance(context)
        val executor = ContextCompat.getMainExecutor(context)
        var provider: ProcessCameraProvider? = null

        providerFuture.addListener({
            try {
                provider = providerFuture.get()
                val preview = Preview.Builder().build().also {
                    it.surfaceProvider = previewView.surfaceProvider
                }
                provider?.unbindAll()
                val selector = if (provider?.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA) == true) {
                    CameraSelector.DEFAULT_BACK_CAMERA
                } else {
                    CameraSelector.DEFAULT_FRONT_CAMERA
                }
                provider?.bindToLifecycle(lifecycleOwner, selector, preview, imageCapture)
            } catch (e: Exception) {
                onError(e.message ?: "Live camera unavailable on this device.")
            }
        }, executor)

        onDispose {
            provider?.unbindAll()
        }
    }

    AndroidView(
        factory = { previewView },
        modifier = Modifier.fillMaxSize()
    )
}

@Composable
private fun PhotoSlotCard(
    photo: CapturedPhoto,
    badge: String,
    enabled: Boolean,
    onRemove: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .aspectRatio(4f / 3f)
            .clip(RoundedCornerShape(14.dp))
            .border(2.dp, SueRyderTeal, RoundedCornerShape(14.dp))
    ) {
        Image(
            bitmap = photo.bitmap.asImageBitmap(),
            contentDescription = photo.label,
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Surface(
            color = SueRyderTeal.copy(alpha = 0.9f),
            shape = RoundedCornerShape(6.dp),
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(6.dp)
        ) {
            Text(
                text = badge,
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White,
                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
            )
        }
        IconButton(
            onClick = onRemove,
            enabled = enabled,
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(4.dp)
                .size(30.dp)
                .clip(CircleShape)
                .background(Color(0xB30F172A))
        ) {
            Icon(
                imageVector = Icons.Default.Delete,
                contentDescription = "Remove photo",
                tint = Color.White,
                modifier = Modifier.size(16.dp)
            )
        }
    }
}
