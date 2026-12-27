import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { roundToCharityPricePoint } from "@/lib/barcode";
import type { AIPricingResult, ItemCondition, PricingSource } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ImageInput {
  base64: string;
  mimeType: string;
}

interface PriceItemRequestBody {
  images?: ImageInput[];
  condition?: ItemCondition;
  useSearchGrounding?: boolean;
  branchPricingRules?: string;
  shopPin?: string;
}

// Lightweight per-IP sliding window rate limiter (35 scans / 10 minutes)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 35;
const ipHits = new Map<string, number[]>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    itemTitle: {
      type: Type.STRING,
      description:
        "Concise, clear UK charity shop title (e.g. 'Marks & Spencer Pure Wool Jumper' or 'Royal Doulton Figurine').",
    },
    category: {
      type: Type.STRING,
      description:
        "One of: Womenswear, Menswear, Bric-a-Brac, Books, Media, Toys, Accessories, Footwear, Homeware, Collectibles.",
    },
    brandDetected: {
      type: Type.STRING,
      description:
        "Detected brand/maker name, or 'Unbranded / High Street' if none visible.",
    },
    estimatedRRP_GBP: {
      type: Type.NUMBER,
      description: "Realistic UK retail price in GBP (£).",
    },
    suggestedCharityPrice_GBP: {
      type: Type.NUMBER,
      description:
        "Recommended UK charity shop price in GBP (£), typically 20%-35% of RRP adjusted for condition, rounded to clean UK charity shop price points (£1.00, £1.50, £2.50, £3.00, £4.50, £5.00, £8.00, £10.00, etc.).",
    },
    eBaySoldGuide_GBP: {
      type: Type.STRING,
      description:
        "Estimated UK online resale range on eBay UK / Vinted (e.g. '£12 – £20').",
    },
    recommendOnlineListing: {
      type: Type.BOOLEAN,
      description:
        "True if the item is collectible, designer, or likely to sell for £25+ online and should be considered for Sue Ryder e-commerce/online auction instead of the shop floor.",
    },
    pricingRationale: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "1 to 2 short, practical bullet points explaining the UK charity pricing rationale.",
    },
  },
  required: [
    "itemTitle",
    "category",
    "brandDetected",
    "estimatedRRP_GBP",
    "suggestedCharityPrice_GBP",
    "eBaySoldGuide_GBP",
    "recommendOnlineListing",
    "pricingRationale",
  ],
};

function buildPrompt(
  condition: string,
  imageCount: number,
  branchPricingRules?: string
): string {
  const customRulesBlock = branchPricingRules?.trim()
    ? `\nBranch-specific pricing rules (follow these closely):\n- ${branchPricingRules.trim()}\n`
    : "";

  return `You are an expert UK charity retail pricer helping volunteers at a Sue Ryder charity shop price donated items quickly, accurately, and fairly for the UK high street.

Analyze the ${imageCount === 2 ? "two photos (main item + close-up of label/maker's mark)" : "photo"} of this donated item.
Reported physical condition: "${condition}".
${customRulesBlock}
Follow UK charity shop pricing benchmarks (Sue Ryder / Oxfam / British Heart Foundation):
1. Identify the exact item, material/style, and brand or maker's mark if visible (use "Unbranded / High Street" if none).
2. Estimate a realistic UK Retail Price (RRP) in GBP (£).
3. Recommend a fair UK charity shop floor price in GBP (£):
   - Typically 20% to 35% of UK RRP.
   - Adjust for condition:
     * New with Tags (NWT): upper end (~35%–45% of RRP).
     * Excellent / Like New: ~28%–35% of RRP.
     * Good (Standard): ~20%–28% of RRP.
     * Fair / Worn: bargain pricing (~10%–18% of RRP).
   - Round to clean UK charity price points (£1.00, £1.50, £2.00, £2.50, £3.00, £3.50, £4.00, £4.50, £5.00, £6.00, £8.00, £10.00, £12.00, £15.00, etc.).
   - Budget high-street brands (Primark, George, F&F, Shein) should stay affordable (£1.50–£4.50).
   - Mid-range UK brands (M&S, Next, Zara, Monsoon, FatFace, White Stuff) typically £5.00–£14.00 depending on garment.
   - Premium / designer / vintage collectibles (Barbour, Joules, Reiss, Royal Doulton, Wedgwood, Lego, vinyl) command higher prices; set recommendOnlineListing=true if UK eBay sold prices are likely £25 or more.
4. Provide a realistic UK eBay / online resale range in eBaySoldGuide_GBP (e.g. "£15 – £25").
5. Provide 1–2 concise, volunteer-friendly bullet points in pricingRationale.

Return ONLY valid JSON matching the required fields:
{
  "itemTitle": string,
  "category": "Womenswear" | "Menswear" | "Bric-a-Brac" | "Books" | "Media" | "Toys" | "Accessories" | "Footwear" | "Homeware" | "Collectibles",
  "brandDetected": string,
  "estimatedRRP_GBP": number,
  "suggestedCharityPrice_GBP": number,
  "eBaySoldGuide_GBP": string,
  "recommendOnlineListing": boolean,
  "pricingRationale": string[]
}`;
}

function extractJsonObject(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model did not return valid JSON.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

function normalizeResult(
  raw: Record<string, unknown>,
  groundingSources: PricingSource[]
): AIPricingResult {
  const rrp = Number(raw.estimatedRRP_GBP);
  const suggested = Number(raw.suggestedCharityPrice_GBP);
  const rationale = Array.isArray(raw.pricingRationale)
    ? raw.pricingRationale
        .map((r) => String(r).trim())
        .filter(Boolean)
        .slice(0, 3)
    : ["Priced using UK charity retail benchmarks for this category and condition."];

  return {
    itemTitle:
      typeof raw.itemTitle === "string" && raw.itemTitle.trim()
        ? raw.itemTitle.trim()
        : "Donated Charity Item",
    category:
      typeof raw.category === "string" && raw.category.trim()
        ? raw.category.trim()
        : "Bric-a-Brac",
    brandDetected:
      typeof raw.brandDetected === "string" && raw.brandDetected.trim()
        ? raw.brandDetected.trim()
        : "Unbranded / High Street",
    estimatedRRP_GBP: Number.isFinite(rrp) && rrp > 0 ? Math.round(rrp * 100) / 100 : 15,
    suggestedCharityPrice_GBP: roundToCharityPricePoint(
      Number.isFinite(suggested) && suggested > 0 ? suggested : 4.0
    ),
    eBaySoldGuide_GBP:
      typeof raw.eBaySoldGuide_GBP === "string" && raw.eBaySoldGuide_GBP.trim()
        ? raw.eBaySoldGuide_GBP.trim()
        : "£5 – £10",
    recommendOnlineListing: Boolean(raw.recommendOnlineListing),
    pricingRationale: rationale,
    groundingSources: groundingSources.length > 0 ? groundingSources : undefined,
  };
}

function extractGroundingSources(response: unknown): PricingSource[] {
  try {
    const resp = response as {
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: { uri?: string; title?: string };
          }>;
        };
      }>;
    };
    const chunks = resp?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const seen = new Set<string>();
    const sources: PricingSource[] = [];
    for (const chunk of chunks) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title;
      if (uri && !seen.has(uri)) {
        seen.add(uri);
        sources.push({ uri, title: title || uri });
      }
      if (sources.length >= 4) break;
    }
    return sources;
  } catch {
    return [];
  }
}

export async function POST(request: NextRequest) {
  try {
    // 1. Rate-limit protection per IP
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        {
          error:
            "Rate limit reached (35 AI scans per 10 mins). Use Manual Mode or try again shortly.",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured. Add it to .env.local (see README.md) or use Try Demo Scan to preview the workflow.",
          code: "MISSING_API_KEY",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as PriceItemRequestBody;

    // 2. Optional branch Shop PIN protection (enforced only when SHOP_ACCESS_PIN env var is set)
    const requiredPin = process.env.SHOP_ACCESS_PIN?.trim();
    if (requiredPin) {
      const providedPin = (
        request.headers.get("x-shop-pin") ||
        body.shopPin ||
        ""
      ).trim();
      if (providedPin !== requiredPin) {
        return NextResponse.json(
          {
            error:
              "Invalid or missing Shop Access PIN. Enter your branch PIN in Settings to use AI scans.",
            code: "INVALID_PIN",
          },
          { status: 401 }
        );
      }
    }

    const images = Array.isArray(body.images) ? body.images.slice(0, 2) : [];
    const condition = body.condition || "Good (Standard)";
    const useSearchGrounding = Boolean(body.useSearchGrounding);
    const branchPricingRules =
      typeof body.branchPricingRules === "string"
        ? body.branchPricingRules.slice(0, 400)
        : undefined;

    if (images.length === 0) {
      return NextResponse.json(
        { error: "Please attach at least one photo of the item." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const prompt = buildPrompt(condition, images.length, branchPricingRules);

    const contentParts = [
      ...images.map((img) => ({
        inlineData: {
          mimeType: img.mimeType || "image/jpeg",
          data: img.base64,
        },
      })),
      { text: prompt },
    ];

    let response;
    if (useSearchGrounding) {
      try {
        // Attempt Gemini with Google Search grounding + JSON schema
        response = await ai.models.generateContent({
          model: modelName,
          contents: [{ role: "user", parts: contentParts }],
          config: {
            tools: [{ googleSearch: {} }],
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
            temperature: 0.2,
          },
        });
      } catch {
        // Fallback: Google Search grounding with strict JSON prompt (if API rejects combined tool + schema)
        response = await ai.models.generateContent({
          model: modelName,
          contents: [{ role: "user", parts: contentParts }],
          config: {
            tools: [{ googleSearch: {} }],
            temperature: 0.2,
          },
        });
      }
    } else {
      response = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: "user", parts: contentParts }],
        config: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.2,
        },
      });
    }

    const text = response.text ?? "";
    const parsed = extractJsonObject(text);
    const sources = extractGroundingSources(response);
    const result = normalizeResult(parsed, sources);

    return NextResponse.json(result);
  } catch (err) {
    console.error("Error in /api/price-item:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Unexpected error while identifying the item.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
