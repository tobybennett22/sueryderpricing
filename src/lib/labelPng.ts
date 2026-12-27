import JsBarcode from "jsbarcode";
import type { BarcodeSymbology, PrintLabelSize } from "./types";
import { formatGBP, getIsoWeekCode } from "./barcode";

interface RenderLabelPngOptions {
  shopHeader: string;
  category: string;
  itemTitle: string;
  priceGBP: number;
  barcodeValue: string;
  symbology: BarcodeSymbology;
  giftAid: boolean;
  donorId: string;
  showWeekCode?: boolean;
  labelSize: PrintLabelSize;
}

/**
 * Renders a crisp, high-resolution printable price tag label PNG onto an
 * offscreen HTML5 Canvas and triggers a browser file download.
 */
export function downloadLabelPng(opts: RenderLabelPngOptions): void {
  const dims =
    opts.labelSize === "57x32"
      ? { width: 912, height: 512 }
      : opts.labelSize === "a4"
      ? { width: 960, height: 540 }
      : { width: 800, height: 420 }; // 50x25 aspect (slightly taller for crisp text)

  const canvas = document.createElement("canvas");
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Clean white tag background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer border
  ctx.strokeStyle = "#0F4C5C";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Header band
  const headerH = 62;
  ctx.fillStyle = "#0F4C5C";
  ctx.fillRect(10, 10, canvas.width - 20, headerH);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 24px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(opts.shopHeader.toUpperCase(), 28, 10 + headerH / 2);

  // Category + optional stock rotation week pill on right of header
  ctx.font = "700 20px system-ui, -apple-system, Segoe UI, sans-serif";
  const catText =
    opts.showWeekCode !== false
      ? `${getIsoWeekCode()} • ${opts.category.toUpperCase()}`
      : opts.category.toUpperCase();
  const catW = ctx.measureText(catText).width + 26;
  const catX = canvas.width - 24 - catW;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(catX, 22, catW, 38);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(catText, catX + 13, 42);

  // Item title (truncated cleanly if long)
  ctx.fillStyle = "#102A43";
  ctx.font = "700 28px system-ui, -apple-system, Segoe UI, sans-serif";
  const maxTitleW = canvas.width - 56;
  let title = opts.itemTitle.trim();
  while (ctx.measureText(title).width > maxTitleW && title.length > 10) {
    title = title.slice(0, -2) + "…";
  }
  ctx.fillText(title, 28, 106);

  // Price & Gift Aid row
  ctx.fillStyle = "#0B3948";
  ctx.font = "800 72px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(formatGBP(opts.priceGBP), 28, 180);

  if (opts.giftAid) {
    const gaText = opts.donorId.trim()
      ? `GIFT AID • ${opts.donorId.trim().toUpperCase()}`
      : "GIFT AID";
    ctx.font = "700 22px system-ui, -apple-system, Segoe UI, sans-serif";
    const badgeW = Math.min(360, ctx.measureText(gaText).width + 32);
    const badgeX = canvas.width - 28 - badgeW;
    ctx.fillStyle = "#E6F4F1";
    ctx.fillRect(badgeX, 152, badgeW, 46);
    ctx.strokeStyle = "#0F4C5C";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(badgeX, 152, badgeW, 46);
    ctx.fillStyle = "#0F4C5C";
    ctx.fillText(gaText, badgeX + 16, 176, badgeW - 32);
  }

  // Render barcode onto a dedicated offscreen canvas via JsBarcode
  const bcCanvas = document.createElement("canvas");
  try {
    JsBarcode(bcCanvas, opts.barcodeValue, {
      format: opts.symbology === "EAN13" ? "EAN13" : "CODE128",
      lineColor: "#000000",
      background: "#FFFFFF",
      width: 3,
      height: dims.height >= 500 ? 150 : 115,
      displayValue: true,
      fontSize: 24,
      fontOptions: "bold",
      margin: 8,
    });
  } catch {
    // Fallback to CODE128 if EAN13 format check ever fails
    JsBarcode(bcCanvas, opts.barcodeValue, {
      format: "CODE128",
      lineColor: "#000000",
      background: "#FFFFFF",
      width: 3,
      height: 115,
      displayValue: true,
      fontSize: 24,
      fontOptions: "bold",
      margin: 8,
    });
  }

  // Draw barcode centered at bottom
  const maxBcW = canvas.width - 64;
  const maxBcH = canvas.height - 240;
  const bcScale = Math.min(1, maxBcW / bcCanvas.width, maxBcH / bcCanvas.height);
  const drawW = bcCanvas.width * bcScale;
  const drawH = bcCanvas.height * bcScale;
  const drawX = (canvas.width - drawW) / 2;
  const drawY = canvas.height - drawH - 22;
  ctx.drawImage(bcCanvas, drawX, drawY, drawW, drawH);

  const link = document.createElement("a");
  const safeCode = opts.barcodeValue.replace(/[^A-Za-z0-9_-]/g, "");
  link.download = `price-tag-${safeCode || "label"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
