"use client";

import {
  Minus,
  Plus,
  HeartHandshake,
  AlertTriangle,
  Barcode,
  ArrowLeft,
  ExternalLink,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  ITEM_CATEGORIES,
  type AIPricingResult,
  type ItemCondition,
} from "@/lib/types";
import { formatGBP } from "@/lib/barcode";

interface ReviewStepProps {
  aiResult: AIPricingResult;
  condition: ItemCondition;
  thumbnailDataUrl?: string;
  itemTitle: string;
  category: string;
  finalPrice: number;
  giftAid: boolean;
  donorId: string;
  onItemTitleChange: (title: string) => void;
  onCategoryChange: (category: string) => void;
  onFinalPriceChange: (price: number) => void;
  onGiftAidChange: (enabled: boolean) => void;
  onDonorIdChange: (donorId: string) => void;
  onBack: () => void;
  onConfirm: () => void;
}

export function ReviewStep({
  aiResult,
  condition,
  thumbnailDataUrl,
  itemTitle,
  category,
  finalPrice,
  giftAid,
  donorId,
  onItemTitleChange,
  onCategoryChange,
  onFinalPriceChange,
  onGiftAidChange,
  onDonorIdChange,
  onBack,
  onConfirm,
}: ReviewStepProps) {
  const stepPrice = (delta: number) => {
    const next = Math.max(0.5, Math.round((finalPrice + delta) * 100) / 100);
    onFinalPriceChange(next);
  };

  const handleDirectInput = (val: string) => {
    const parsed = parseFloat(val);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onFinalPriceChange(Math.round(parsed * 100) / 100);
    } else if (val === "") {
      onFinalPriceChange(0);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top back bar */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F4C5C] hover:underline py-1"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Photos
      </button>

      {/* High-value e-Commerce alert banner */}
      {aiResult.recommendOnlineListing && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-4 flex items-start gap-3 text-amber-950 shadow-sm">
          <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-extrabold">
              High Resale Value — Consider e-Commerce / Online Listing
            </div>
            <p className="text-xs text-amber-900 mt-0.5 leading-snug">
              UK eBay sold guide is{" "}
              <span className="font-bold">{aiResult.eBaySoldGuide_GBP}</span>.
              Check with the shop manager before placing on the standard shop
              floor.
            </p>
          </div>
        </div>
      )}

      {/* AI Identification & UK Pricing Summary Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="flex items-start gap-3">
          {thumbnailDataUrl ? (
            <img
              src={thumbnailDataUrl}
              alt={itemTitle}
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-[#E6F4F1] text-[#0F4C5C] flex items-center justify-center shrink-0">
              <Sparkles className="w-7 h-7" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-[#E6F4F1] text-[#0F4C5C]">
                {aiResult.brandDetected}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                {condition}
              </span>
              {aiResult.isDemo && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                  Demo Sample
                </span>
              )}
            </div>

            <label className="block mt-2">
              <span className="sr-only">Item Title</span>
              <input
                type="text"
                value={itemTitle}
                onChange={(e) => onItemTitleChange(e.target.value)}
                className="w-full text-base font-extrabold text-[#102A43] bg-[#F7F5F0] border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
              />
            </label>
          </div>
        </div>

        {/* Category selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1">
              Shop Department
            </label>
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#F7F5F0] border border-slate-300 font-bold text-sm text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            >
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              {!ITEM_CATEGORIES.includes(
                category as (typeof ITEM_CATEGORIES)[number]
              ) && <option value={category}>{category}</option>}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#F7F5F0] border border-slate-200 p-2.5">
              <div className="text-[11px] font-semibold text-slate-600">
                Est. UK RRP
              </div>
              <div className="text-base font-extrabold text-[#102A43] mt-0.5">
                {formatGBP(aiResult.estimatedRRP_GBP)}
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F5F0] border border-slate-200 p-2.5">
              <div className="text-[11px] font-semibold text-slate-600">
                eBay UK Guide
              </div>
              <div className="text-sm font-extrabold text-[#0F4C5C] mt-0.5 leading-tight">
                {aiResult.eBaySoldGuide_GBP}
              </div>
            </div>
          </div>
        </div>

        {/* AI Pricing Rationale */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <div className="text-xs font-bold text-[#102A43] mb-1.5">
            AI Pricing Rationale
          </div>
          <ul className="space-y-1 text-xs sm:text-sm text-slate-700 list-disc pl-4">
            {aiResult.pricingRationale.map((bullet, i) => (
              <li key={i} className="leading-snug">
                {bullet}
              </li>
            ))}
          </ul>

          {aiResult.groundingSources && aiResult.groundingSources.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-slate-200 flex flex-wrap gap-1.5">
              {aiResult.groundingSources.map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F4C5C] bg-white border border-slate-200 px-2 py-0.5 rounded-md hover:bg-[#E6F4F1]"
                >
                  <span className="truncate max-w-[140px]">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Final Shop Price Stepper Card */}
      <section className="bg-white rounded-2xl border-2 border-[#0F4C5C] shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-[#102A43] uppercase tracking-wide">
              Final Shop Price (£)
            </h2>
            <p className="text-xs text-slate-600">
              AI suggested{" "}
              <span className="font-bold text-[#0F4C5C]">
                {formatGBP(aiResult.suggestedCharityPrice_GBP)}
              </span>
            </p>
          </div>
          {finalPrice !== aiResult.suggestedCharityPrice_GBP && (
            <button
              type="button"
              onClick={() =>
                onFinalPriceChange(aiResult.suggestedCharityPrice_GBP)
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C5C] bg-[#E6F4F1] px-2.5 py-1.5 rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>

        {/* Big accessible -£0.50 / input / +£0.50 controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => stepPrice(-0.5)}
            aria-label="Decrease price by 50p"
            className="h-14 px-4 rounded-xl bg-[#F7F5F0] border-2 border-slate-300 hover:bg-slate-200 active:scale-95 text-[#102A43] font-extrabold text-sm flex items-center justify-center gap-1 shrink-0"
          >
            <Minus className="w-5 h-5" />
            <span>50p</span>
          </button>

          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-2xl font-extrabold text-[#0F4C5C]">
              £
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.50"
              min="0.50"
              value={finalPrice === 0 ? "" : finalPrice}
              onChange={(e) => handleDirectInput(e.target.value)}
              aria-label="Final shop price in GBP"
              className="w-full h-14 pl-9 pr-3 rounded-xl border-2 border-[#0F4C5C]/40 bg-white text-center text-3xl font-extrabold text-[#0B3948] focus:outline-none focus:border-[#0F4C5C]"
            />
          </div>

          <button
            type="button"
            onClick={() => stepPrice(0.5)}
            aria-label="Increase price by 50p"
            className="h-14 px-4 rounded-xl bg-[#F7F5F0] border-2 border-slate-300 hover:bg-slate-200 active:scale-95 text-[#102A43] font-extrabold text-sm flex items-center justify-center gap-1 shrink-0"
          >
            <Plus className="w-5 h-5" />
            <span>50p</span>
          </button>
        </div>
      </section>

      {/* Gift Aid & Donor ID Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E6F4F1] text-[#0F4C5C] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#102A43]">
                Retail Gift Aid
              </div>
              <div className="text-xs text-slate-600">
                Adds 25% extra value for Sue Ryder
              </div>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onGiftAidChange(false)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                !giftAid
                  ? "bg-white text-[#102A43] shadow-sm"
                  : "text-slate-600"
              }`}
            >
              No
            </button>
            <button
              type="button"
              onClick={() => onGiftAidChange(true)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                giftAid
                  ? "bg-[#0F4C5C] text-white shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Yes
            </button>
          </div>
        </div>

        {giftAid && (
          <div className="pt-1">
            <label className="block text-xs font-bold text-[#102A43] mb-1">
              Donor ID (Optional)
            </label>
            <input
              type="text"
              value={donorId}
              onChange={(e) => onDonorIdChange(e.target.value)}
              placeholder="e.g. GA-10482"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-[#F7F5F0] font-mono font-bold text-sm text-[#102A43] uppercase focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
        )}
      </section>

      {/* Confirm & Generate Barcode Button */}
      <button
        type="button"
        disabled={finalPrice <= 0 || !itemTitle.trim()}
        onClick={onConfirm}
        className="w-full min-h-[58px] rounded-2xl bg-[#0F4C5C] hover:bg-[#0B3948] disabled:opacity-50 active:scale-[0.99] text-white font-extrabold text-base shadow-md flex items-center justify-center gap-2.5 px-5 transition"
      >
        <Barcode className="w-5 h-5" />
        <span>Confirm &amp; Generate Price Tag</span>
      </button>
    </div>
  );
}
