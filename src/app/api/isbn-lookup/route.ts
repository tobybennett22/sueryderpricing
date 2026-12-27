import { NextRequest, NextResponse } from "next/server";
import { roundToCharityPricePoint } from "@/lib/barcode";
import type { AIPricingResult, ItemCondition } from "@/lib/types";

/**
 * 100% Free, Zero-AI ISBN / Book Barcode Lookup using Open Library + Google Books fallback.
 */
export async function GET(request: NextRequest) {
  try {
    const rawIsbn = request.nextUrl.searchParams.get("isbn") || "";
    const condition = (request.nextUrl.searchParams.get("condition") ||
      "Good (Standard)") as ItemCondition;
    const isbn = rawIsbn.replace(/[^0-9Xx]/g, "").toUpperCase();

    if (isbn.length !== 10 && isbn.length !== 13) {
      return NextResponse.json(
        { error: "Please enter or scan a valid 10- or 13-digit ISBN barcode." },
        { status: 400 }
      );
    }

    let title = "";
    let author = "";
    let publisher = "";
    let pages = 0;

    // 1. Try Open Library API (free, no key needed)
    try {
      const olRes = await fetch(
        `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
        { next: { revalidate: 86400 } }
      );
      if (olRes.ok) {
        const olData = (await olRes.json()) as Record<
          string,
          {
            title?: string;
            authors?: Array<{ name?: string }>;
            publishers?: Array<{ name?: string }>;
            number_of_pages?: number;
          }
        >;
        const book = olData[`ISBN:${isbn}`];
        if (book?.title) {
          title = book.title;
          author = book.authors?.[0]?.name || "";
          publisher = book.publishers?.[0]?.name || "";
          pages = book.number_of_pages || 0;
        }
      }
    } catch {
      // Fall through to Google Books
    }

    // 2. Fallback to Google Books public API (free, no key required for basic lookup)
    if (!title) {
      try {
        const gbRes = await fetch(
          `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`
        );
        if (gbRes.ok) {
          const gbData = (await gbRes.json()) as {
            items?: Array<{
              volumeInfo?: {
                title?: string;
                authors?: string[];
                publisher?: string;
                pageCount?: number;
              };
            }>;
          };
          const info = gbData.items?.[0]?.volumeInfo;
          if (info?.title) {
            title = info.title;
            author = info.authors?.[0] || "";
            publisher = info.publisher || "";
            pages = info.pageCount || 0;
          }
        }
      } catch {
        // Ignore fallback error
      }
    }

    if (!title) {
      return NextResponse.json(
        {
          error: `ISBN ${isbn} was not found in Open Library or Google Books. Try Manual Mode or AI Scan.`,
        },
        { status: 404 }
      );
    }

    // Standard UK charity shop book pricing matrix (zero AI cost)
    const baseBookPrice = pages >= 450 ? 3.5 : pages >= 250 ? 2.5 : 2.0;
    const condMultiplier =
      condition === "New with Tags (NWT)"
        ? 1.4
        : condition === "Excellent / Like New"
        ? 1.2
        : condition === "Fair / Worn"
        ? 0.65
        : 1.0;
    const suggested = roundToCharityPricePoint(baseBookPrice * condMultiplier);
    const fullTitle = author ? `${title} — ${author}` : title;

    const result: AIPricingResult = {
      itemTitle: fullTitle.slice(0, 80),
      category: "Books",
      brandDetected: publisher || author || `ISBN ${isbn}`,
      estimatedRRP_GBP: pages >= 450 ? 14.99 : 9.99,
      suggestedCharityPrice_GBP: suggested,
      eBaySoldGuide_GBP: "£3 – £6 (Free ISBN Lookup)",
      recommendOnlineListing: false,
      pricingRationale: [
        `Matched ISBN ${isbn} via free book database (zero AI cost).`,
        "Priced to standard UK charity shop book tiers adjusted for condition.",
      ],
    };

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to look up ISBN barcode.",
      },
      { status: 500 }
    );
  }
}
