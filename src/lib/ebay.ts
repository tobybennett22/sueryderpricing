import { formatGBP } from "./barcode";
import type { EbayListingDraft, ItemCondition, PricedItemRecord } from "./types";

function mapEbayCondition(condition: ItemCondition): {
  label: string;
  sellerHubCode: string;
} {
  switch (condition) {
    case "New with Tags (NWT)":
      return { label: "New with tags", sellerHubCode: "1000" };
    case "Excellent / Like New":
      return { label: "Pre-owned - Excellent", sellerHubCode: "3000" };
    case "Fair / Worn":
      return { label: "Pre-owned - Good / Fair", sellerHubCode: "3000" };
    default:
      return { label: "Pre-owned - Good", sellerHubCode: "3000" };
  }
}

function parseOnlinePriceHint(eBayGuide: string, fallbackShopPrice: number): number {
  const nums = Array.from(eBayGuide.matchAll(/\d+(?:\.\d+)?/g)).map((m) =>
    Number(m[0])
  );
  if (nums.length >= 2) {
    return Math.max(fallbackShopPrice, Math.round(((nums[0] + nums[1]) / 2) * 2) / 2);
  }
  if (nums.length === 1) {
    return Math.max(fallbackShopPrice, nums[0]);
  }
  return Math.max(12, Math.round(fallbackShopPrice * 1.4));
}

/**
 * Generates an SEO-ready eBay UK listing draft for Sue Ryder charity retail (zero extra AI cost).
 */
export function buildEbayListingDraft(params: {
  itemTitle: string;
  brandDetected: string;
  category: string;
  condition: ItemCondition;
  finalPriceGBP: number;
  eBaySoldGuideGBP: string;
  shopHeader?: string;
  barcodeValue?: string;
}): EbayListingDraft {
  const {
    itemTitle,
    brandDetected,
    category,
    condition,
    finalPriceGBP,
    eBaySoldGuideGBP,
    shopHeader,
    barcodeValue,
  } = params;

  const cond = mapEbayCondition(condition);
  const cleanBrand =
    brandDetected &&
    !brandDetected.toLowerCase().includes("unbranded") &&
    !brandDetected.toLowerCase().includes("manual")
      ? brandDetected.trim()
      : "";

  const condTag =
    condition === "New with Tags (NWT)"
      ? "NWT"
      : condition === "Excellent / Like New"
      ? "VGC"
      : "Pre-Owned";

  const rawTitle = cleanBrand && !itemTitle.toLowerCase().includes(cleanBrand.toLowerCase())
    ? `${cleanBrand} ${itemTitle} ${condTag}`
    : `${itemTitle} ${condTag}`;
  const title = rawTitle.replace(/\s+/g, " ").trim().slice(0, 80);

  const buyItNowGBP = parseOnlinePriceHint(eBaySoldGuideGBP, finalPriceGBP);
  const startBidGBP = Math.max(4.99, Math.floor(buyItNowGBP * 0.65) + 0.99);
  const postageGBP = category === "Books" || category === "Media" ? 3.29 : 3.95;

  const branchLine = shopHeader?.trim() || "Sue Ryder Charity Retail";
  const skuLine = barcodeValue ? `\nStock Ref: ${barcodeValue}` : "";

  const description = `${title}

Condition: ${cond.label} (${condition})
Category: ${category}${cleanBrand ? `\nBrand / Maker: ${cleanBrand}` : ""}${skuLine}

Please see all photos carefully as they form part of the description.

---
About Sue Ryder
100% of profits from this sale support Sue Ryder's expert palliative care and bereavement support across the UK. Thank you for supporting ${branchLine}!

Postage & Dispatch
Dispatched promptly via Royal Mail Tracked 48 (${formatGBP(postageGBP)}) with eco-friendly recycled packaging wherever possible.`;

  return {
    title,
    category,
    conditionLabel: cond.label,
    buyItNowGBP,
    startBidGBP,
    postageService: "Royal Mail Tracked 48",
    postageGBP,
    description,
    itemSpecifics: {
      Brand: cleanBrand || "Unbranded",
      Department: category,
      Condition: cond.label,
      "Charity Partner": "Sue Ryder",
    },
  };
}

function csvEscape(value: string | number): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an eBay UK Seller Hub Reports / Draft Bulk Upload CSV for a list of shift items.
 */
export function buildEbaySellerHubCsv(
  records: PricedItemRecord[],
  shopHeader?: string
): string {
  const headers = [
    "*Action(SiteID=UK|Country=GB|Currency=GBP|Version=1193)",
    "CustomLabel",
    "*Title",
    "*ConditionID",
    "*Format",
    "*StartPrice",
    "BuyItNowPrice",
    "*Quantity",
    "*Duration",
    "*Location",
    "ShippingService-1:Option",
    "ShippingService-1:Cost",
    "*Description",
  ];

  const rows = records.map((rec) => {
    const draft = buildEbayListingDraft({
      itemTitle: rec.itemTitle,
      brandDetected: rec.brandDetected,
      category: rec.category,
      condition: rec.condition,
      finalPriceGBP: rec.finalPrice_GBP,
      eBaySoldGuideGBP: rec.eBaySoldGuide_GBP,
      shopHeader,
      barcodeValue: rec.barcodeValue,
    });
    const cond = mapEbayCondition(rec.condition);
    return [
      "Draft",
      rec.barcodeValue,
      draft.title,
      cond.sellerHubCode,
      "FixedPrice",
      draft.buyItNowGBP.toFixed(2),
      "",
      "1",
      "GTC",
      "United Kingdom",
      "UK_RoyalMailTracked48",
      draft.postageGBP.toFixed(2),
      draft.description,
    ]
      .map(csvEscape)
      .join(",");
  });

  return [headers.map(csvEscape).join(","), ...rows].join("\r\n");
}
