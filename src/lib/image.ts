/**
 * Resizes and compresses a captured/uploaded image file on the client so
 * mobile uploads to Gemini are fast and lightweight, and generates a tiny
 * thumbnail for localStorage shift history.
 */
export async function processImageFile(
  file: File,
  maxDimension = 800,
  quality = 0.72
): Promise<{
  dataUrl: string;
  base64: string;
  mimeType: string;
  thumbnailDataUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image file"));
      el.src = objectUrl;
    });

    const { width, height } = img;
    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const mimeType = "image/jpeg";
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const base64 = dataUrl.split(",")[1] || "";

    // Generate compact 160px thumbnail for Shift History localStorage
    const thumbScale = Math.min(1, 160 / Math.max(width, height));
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = Math.max(1, Math.round(width * thumbScale));
    thumbCanvas.height = Math.max(1, Math.round(height * thumbScale));
    const tCtx = thumbCanvas.getContext("2d");
    if (tCtx) {
      tCtx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
    }
    const thumbnailDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.65);

    return { dataUrl, base64, mimeType, thumbnailDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
