"use client";

import { BarcodeSvg } from "./BarcodeSvg";
import { formatGBP, getIsoWeekCode } from "@/lib/barcode";
import type { BarcodeSymbology, PrintLabelSize } from "@/lib/types";

interface PriceTagCardProps {
  shopHeader: string;
  category: string;
  itemTitle: string;
  priceGBP: number;
  barcodeValue: string;
  symbology: BarcodeSymbology;
  giftAid: boolean;
  donorId: string;
  showWeekCode?: boolean;
  labelSize?: PrintLabelSize;
  printable?: boolean;
}

export function PriceTagCard({
  shopHeader,
  category,
  itemTitle,
  priceGBP,
  barcodeValue,
  symbology,
  giftAid,
  donorId,
  showWeekCode = true,
  labelSize = "50x25",
  printable = false,
}: PriceTagCardProps) {
  const weekCode = getIsoWeekCode();
  return (
    <div
      data-print-label={printable ? "true" : undefined}
      data-label-size={labelSize}
      className={`bg-white border-2 border-[#0F4C5C] rounded-xl overflow-hidden shadow-sm text-[#102A43] ${
        printable ? "print-label-card" : ""
      }`}
    >
      {/* Header band */}
      <div className="bg-[#0F4C5C] text-white px-3.5 py-2 flex items-center justify-between gap-2 print-header">
        <div className="flex items-center gap-2 min-w-0">
          <div className="bg-white rounded px-1.5 py-0.5 shrink-0 flex items-center">
            <img
              src="/sue-ryder-logo.svg"
              alt="Sue Ryder"
              className="h-4 w-auto block"
            />
          </div>
          <span className="text-xs font-bold tracking-wider uppercase truncate">
            {shopHeader || "Charity Retail Price Tag"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {showWeekCode && (
            <span className="text-[11px] font-mono font-bold uppercase bg-white/15 px-1.5 py-0.5 rounded">
              {weekCode}
            </span>
          )}
          <span className="text-[11px] font-bold uppercase tracking-wide bg-white/20 px-2 py-0.5 rounded">
            {category}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="px-4 pt-3 pb-3.5 print-body">
        <p className="text-sm font-bold text-[#102A43] leading-snug line-clamp-2 print-title">
          {itemTitle}
        </p>

        <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
          <div className="text-4xl font-extrabold tracking-tight text-[#0B3948] leading-none print-price">
            {formatGBP(priceGBP)}
          </div>

          {giftAid && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E6F4F1] border border-[#0F4C5C]/40 text-[#0F4C5C] text-xs font-bold print-giftaid">
              <span>GIFT AID</span>
              {donorId.trim() && (
                <span className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-[#0F4C5C]/25">
                  {donorId.trim().toUpperCase()}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Scannable Barcode */}
        <div className="mt-3 pt-2 border-t border-slate-200 flex flex-col items-center print-barcode-wrap">
          <BarcodeSvg
            value={barcodeValue}
            symbology={symbology}
            height={54}
            width={1.9}
            fontSize={13}
          />
        </div>
      </div>
    </div>
  );
}
