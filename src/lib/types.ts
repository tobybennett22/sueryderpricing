export type ItemCondition =
  | "New with Tags (NWT)"
  | "Excellent / Like New"
  | "Good (Standard)"
  | "Fair / Worn";

export const ITEM_CONDITIONS: {
  value: ItemCondition;
  shortLabel: string;
  helper: string;
}[] = [
  {
    value: "New with Tags (NWT)",
    shortLabel: "New with Tags",
    helper: "Unworn, original tags attached",
  },
  {
    value: "Excellent / Like New",
    shortLabel: "Like New",
    helper: "Minimal wear, pristine",
  },
  {
    value: "Good (Standard)",
    shortLabel: "Good",
    helper: "Clean, normal gentle use",
  },
  {
    value: "Fair / Worn",
    shortLabel: "Fair / Worn",
    helper: "Visible wear, bargain rail",
  },
];

export const ITEM_CATEGORIES = [
  "Womenswear",
  "Menswear",
  "Bric-a-Brac",
  "Books",
  "Media",
  "Toys",
  "Accessories",
  "Footwear",
  "Homeware",
  "Collectibles",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface PricingSource {
  title: string;
  uri: string;
}

export interface AIPricingResult {
  itemTitle: string;
  category: string;
  brandDetected: string;
  estimatedRRP_GBP: number;
  suggestedCharityPrice_GBP: number;
  eBaySoldGuide_GBP: string;
  recommendOnlineListing?: boolean;
  pricingRationale: string[];
  groundingSources?: PricingSource[];
  isDemo?: boolean;
}

export type BarcodeSymbology = "CODE128" | "EAN13";
export type PrintLabelSize = "50x25" | "57x32" | "a4";

export interface ShopSettings {
  shopHeader: string;
  barcodePrefix: string;
  barcodeSymbology: BarcodeSymbology;
  /** Template for CODE128, e.g. "{PREFIX}-{CAT}-{PENCE}" */
  code128Format: string;
  defaultLabelSize: PrintLabelSize;
  useSearchGrounding: boolean;
  /** Optional branch access PIN sent to /api/price-item if server PIN is enabled */
  shopPin?: string;
  /** Custom branch pricing rules injected into the AI pricer prompt */
  branchPricingRules?: string;
  /** Print ISO week code (e.g. WK49) on tags for stock rotation */
  showWeekCode?: boolean;
}

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopHeader: "Sue Ryder • Bath Road",
  barcodePrefix: "SR",
  barcodeSymbology: "CODE128",
  code128Format: "{PREFIX}-{CAT}-{PENCE}",
  defaultLabelSize: "50x25",
  useSearchGrounding: false,
  shopPin: "",
  branchPricingRules:
    "Primark/George/F&F max £3.50; M&S & Next knitwear £6–£12; Barbour/Reiss/designer items flag for online.",
  showWeekCode: true,
};

export interface EbayListingDraft {
  title: string;
  category: string;
  conditionLabel: string;
  buyItNowGBP: number;
  startBidGBP: number;
  postageService: string;
  postageGBP: number;
  description: string;
  itemSpecifics: Record<string, string>;
}

export interface PricedItemRecord {
  id: string;
  createdAt: string; // ISO timestamp
  thumbnailDataUrl?: string;
  condition: ItemCondition;
  itemTitle: string;
  category: string;
  brandDetected: string;
  estimatedRRP_GBP: number;
  suggestedCharityPrice_GBP: number;
  finalPrice_GBP: number;
  eBaySoldGuide_GBP: string;
  recommendOnlineListing?: boolean;
  pricingRationale: string[];
  groundingSources?: PricingSource[];
  giftAid: boolean;
  donorId: string;
  barcodeValue: string;
  barcodeSymbology: BarcodeSymbology;
  isDemo?: boolean;
}
