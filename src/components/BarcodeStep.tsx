"use client";

import { useState } from "react";
import {
  Printer,
  Download,
  Camera,
  Pencil,
  CheckCircle2,
  SlidersHorizontal,
  ShoppingBag,
  Copy,
  Check,
  FileSpreadsheet,
} from "lucide-react";
import { PriceTagCard } from "./PriceTagCard";
import { downloadLabelPng } from "@/lib/labelPng";
import { formatGBP } from "@/lib/barcode";
import { buildEbayListingDraft, buildEbaySellerHubCsv } from "@/lib/ebay";
import type {
  PricedItemRecord,
  PrintLabelSize,
  ShopSettings,
} from "@/lib/types";

interface BarcodeStepProps {
  record: PricedItemRecord;
  settings: ShopSettings;
  labelSize: PrintLabelSize;
  onLabelSizeChange: (size: PrintLabelSize) => void;
  onEditItem: () => void;
  onOpenSettings: () => void;
  onNextItem: () => void;
}

export function BarcodeStep({
  record,
  settings,
  labelSize,
  onLabelSizeChange,
  onEditItem,
  onOpenSettings,
  onNextItem,
}: BarcodeStepProps) {
  const [showEbay, setShowEbay] = useState(Boolean(record.recommendOnlineListing));
  const [copiedField, setCopiedField] = useState<"title" | "desc" | null>(null);

  const ebayDraft = buildEbayListingDraft({
    itemTitle: record.itemTitle,
    brandDetected: record.brandDetected,
    category: record.category,
    condition: record.condition,
    finalPriceGBP: record.finalPrice_GBP,
    eBaySoldGuideGBP: record.eBaySoldGuide_GBP,
    shopHeader: settings.shopHeader,
    barcodeValue: record.barcodeValue,
  });

  const copyText = async (text: string, field: "title" | "desc") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadEbayCsv = () => {
    const csv = buildEbaySellerHubCsv([record], settings.shopHeader);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sueryder-ebay-${record.barcodeValue}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    // Apply label size attribute on body so @media print CSS targets exact thermal dimensions
    document.body.setAttribute("data-print-size", labelSize);
    window.print();
  };

  const handleDownloadPng = () => {
    downloadLabelPng({
      shopHeader: settings.shopHeader,
      category: record.category,
      itemTitle: record.itemTitle,
      priceGBP: record.finalPrice_GBP,
      barcodeValue: record.barcodeValue,
      symbology: record.barcodeSymbology,
      giftAid: record.giftAid,
      donorId: record.donorId,
      showWeekCode: settings.showWeekCode,
      labelSize,
    });
  };

  return (
    <div className="space-y-4">
      {/* Saved confirmation banner */}
      <div className="no-print rounded-xl bg-[#E6F4F1] border border-[#0F4C5C]/25 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[#0B3948]">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
          <CheckCircle2 className="w-5 h-5 text-[#0F4C5C] shrink-0" />
          <span>Tag ready &amp; saved to Shift History</span>
        </div>
        <button
          type="button"
          onClick={onEditItem}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C5C] underline shrink-0"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit
        </button>
      </div>

      {/* The Printable Price Tag Card */}
      <div className="print-stage">
        <PriceTagCard
          shopHeader={settings.shopHeader}
          category={record.category}
          itemTitle={record.itemTitle}
          priceGBP={record.finalPrice_GBP}
          barcodeValue={record.barcodeValue}
          symbology={record.barcodeSymbology}
          giftAid={record.giftAid}
          donorId={record.donorId}
          showWeekCode={settings.showWeekCode}
          labelSize={labelSize}
          printable
        />
      </div>

      {/* Print Format Picker */}
      <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#102A43] uppercase tracking-wide">
            Label Print Size
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C5C]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Format ({record.barcodeSymbology})
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "50x25", label: "50×25mm", sub: "Thermal Roll" },
              { id: "57x32", label: "57×32mm", sub: "Wide Thermal" },
              { id: "a4", label: "A4 Sheet", sub: "Standard Paper" },
            ] as { id: PrintLabelSize; label: string; sub: string }[]
          ).map((opt) => {
            const active = labelSize === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onLabelSizeChange(opt.id)}
                className={`p-2.5 rounded-xl border-2 text-center transition ${
                  active
                    ? "border-[#0F4C5C] bg-[#E6F4F1] text-[#0B3948]"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                <div className="text-sm font-extrabold">{opt.label}</div>
                <div className="text-[11px] opacity-80">{opt.sub}</div>
              </button>
            );
          })}
        </div>

        {/* Primary Print & PNG Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handlePrint}
            className="h-14 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3948] active:scale-[0.99] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm"
          >
            <Printer className="w-5 h-5" />
            Print Tag
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="h-14 rounded-xl bg-white border-2 border-[#0F4C5C] hover:bg-[#E6F4F1] active:scale-[0.99] text-[#0F4C5C] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" />
            Save PNG
          </button>
        </div>
      </section>

      {/* eBay UK Listing Generator */}
      <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#0F4C5C]" />
            <span className="text-xs font-bold text-[#102A43] uppercase tracking-wide">
              eBay UK Listing Draft (Free)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowEbay((v) => !v)}
            className="text-xs font-bold text-[#0F4C5C] underline"
          >
            {showEbay ? "Hide Draft" : "Generate Draft"}
          </button>
        </div>

        {showEbay && (
          <div className="space-y-3 pt-1">
            <div className="rounded-xl bg-[#F7F5F0] border border-slate-200 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase text-slate-500">
                  SEO Title ({ebayDraft.title.length}/80 chars)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(ebayDraft.title, "title")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C5C]"
                >
                  {copiedField === "title" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedField === "title" ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="text-sm font-bold text-[#102A43]">
                {ebayDraft.title}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Buy It Now
                </div>
                <div className="text-sm font-extrabold text-[#0F4C5C]">
                  {formatGBP(ebayDraft.buyItNowGBP)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Start Bid
                </div>
                <div className="text-sm font-extrabold text-[#102A43]">
                  {formatGBP(ebayDraft.startBidGBP)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Tracked 48
                </div>
                <div className="text-sm font-extrabold text-[#102A43]">
                  {formatGBP(ebayDraft.postageGBP)}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#F7F5F0] border border-slate-200 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase text-slate-500">
                  Sue Ryder Description
                </span>
                <button
                  type="button"
                  onClick={() => copyText(ebayDraft.description, "desc")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C5C]"
                >
                  {copiedField === "desc" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedField === "desc" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-40 overflow-y-auto">
                {ebayDraft.description}
              </pre>
            </div>

            <button
              type="button"
              onClick={handleDownloadEbayCsv}
              className="w-full h-11 rounded-xl border-2 border-[#0F4C5C]/30 bg-[#E6F4F1] hover:bg-[#d7ede8] text-[#0B3948] font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download eBay Seller Hub CSV
            </button>
          </div>
        )}
      </section>

      {/* Price Next Item */}
      <button
        type="button"
        onClick={onNextItem}
        className="no-print w-full min-h-[56px] rounded-2xl bg-[#102A43] hover:bg-slate-900 active:scale-[0.99] text-white font-extrabold text-base flex items-center justify-center gap-2.5 shadow-sm"
      >
        <Camera className="w-5 h-5" />
        Snap Next Donated Item
      </button>
    </div>
  );
}
