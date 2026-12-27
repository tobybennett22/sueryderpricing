import type { AIPricingResult, ItemCondition } from "./types";
import { roundToCharityPricePoint } from "./barcode";

export interface DemoItemPreset {
  label: string;
  result: AIPricingResult;
}

export const DEMO_PRESETS: DemoItemPreset[] = [
  {
    label: "M&S Pure Wool Jumper",
    result: {
      itemTitle: "Marks & Spencer Pure Merino Wool Jumper",
      category: "Menswear",
      brandDetected: "Marks & Spencer",
      estimatedRRP_GBP: 45,
      suggestedCharityPrice_GBP: 10.0,
      eBaySoldGuide_GBP: "£12 – £18",
      recommendOnlineListing: false,
      pricingRationale: [
        "Trusted UK high-street brand in pure merino wool; strong shop-floor demand.",
        "Priced around 22% of UK RRP at a clean £10.00 knitwear point.",
      ],
      isDemo: true,
    },
  },
  {
    label: "Royal Doulton Figurine",
    result: {
      itemTitle: "Royal Doulton 'Autumn Breezes' Porcelain Figurine (HN1934)",
      category: "Collectibles",
      brandDetected: "Royal Doulton",
      estimatedRRP_GBP: 145,
      suggestedCharityPrice_GBP: 28.0,
      eBaySoldGuide_GBP: "£35 – £55",
      recommendOnlineListing: true,
      pricingRationale: [
        "Collectible British bone china figurine with steady online collector demand.",
        "High online resale potential—consider routing to Sue Ryder e-commerce / eBay.",
      ],
      isDemo: true,
    },
  },
  {
    label: "Next Floral Midi Dress",
    result: {
      itemTitle: "Next Navy Floral Viscose Midi Dress",
      category: "Womenswear",
      brandDetected: "Next",
      estimatedRRP_GBP: 38,
      suggestedCharityPrice_GBP: 7.5,
      eBaySoldGuide_GBP: "£8 – £14",
      recommendOnlineListing: false,
      pricingRationale: [
        "Popular UK mid-range high-street brand with fast shop-floor turnover.",
        "Standard charity dress pricing (~20% of RRP) for quick sale.",
      ],
      isDemo: true,
    },
  },
];

export function getDemoPricingResult(
  condition: ItemCondition,
  index = 0
): AIPricingResult {
  const base = DEMO_PRESETS[index % DEMO_PRESETS.length].result;
  const multiplier =
    condition === "New with Tags (NWT)"
      ? 1.35
      : condition === "Excellent / Like New"
      ? 1.15
      : condition === "Fair / Worn"
      ? 0.65
      : 1.0;

  return {
    ...base,
    suggestedCharityPrice_GBP: roundToCharityPricePoint(
      base.suggestedCharityPrice_GBP * multiplier
    ),
  };
}
