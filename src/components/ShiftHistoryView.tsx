"use client";

import {
  Barcode,
  Trash2,
  HeartHandshake,
  PoundSterling,
  PackageCheck,
  Sparkles,
  FileSpreadsheet,
} from "lucide-react";
import type { PricedItemRecord } from "@/lib/types";
import { formatGBP } from "@/lib/barcode";
import { isSameLocalDay } from "@/lib/storage";
import { buildEbaySellerHubCsv } from "@/lib/ebay";

interface ShiftHistoryViewProps {
  items: PricedItemRecord[];
  shopHeader?: string;
  onOpenItem: (item: PricedItemRecord) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export function ShiftHistoryView({
  items,
  shopHeader,
  onOpenItem,
  onDeleteItem,
  onClearAll,
}: ShiftHistoryViewProps) {
  const todayItems = items.filter((item) => isSameLocalDay(item.createdAt));
  const todayTotal = todayItems.reduce(
    (sum, item) => sum + item.finalPrice_GBP,
    0
  );
  const todayGiftAidCount = todayItems.filter((item) => item.giftAid).length;
  const onlineItems = items.filter((item) => item.recommendOnlineListing);

  const handleExportEbayCsv = () => {
    const target = onlineItems.length > 0 ? onlineItems : items;
    if (target.length === 0) return;
    const csv = buildEbaySellerHubCsv(target, shopHeader);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sueryder-ebay-shift-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Today's Shift Summary Card */}
      <section className="rounded-2xl bg-[#0F4C5C] text-white p-4 shadow-md">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-teal-100">
            Today&apos;s Volunteer Shift
          </h2>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-semibold text-teal-100 hover:text-white underline"
            >
              Clear Log
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-white/15 p-3">
            <div className="flex items-center gap-1 text-[11px] text-teal-100 font-semibold">
              <PoundSterling className="w-3.5 h-3.5" />
              Shop Value
            </div>
            <div className="text-xl font-extrabold mt-1">
              {formatGBP(todayTotal)}
            </div>
          </div>

          <div className="rounded-xl bg-white/15 p-3">
            <div className="flex items-center gap-1 text-[11px] text-teal-100 font-semibold">
              <PackageCheck className="w-3.5 h-3.5" />
              Items
            </div>
            <div className="text-xl font-extrabold mt-1">
              {todayItems.length}
            </div>
          </div>

          <div className="rounded-xl bg-white/15 p-3">
            <div className="flex items-center gap-1 text-[11px] text-teal-100 font-semibold">
              <HeartHandshake className="w-3.5 h-3.5" />
              Gift Aid
            </div>
            <div className="text-xl font-extrabold mt-1">
              {todayGiftAidCount}
            </div>
          </div>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={handleExportEbayCsv}
            className="mt-3 w-full h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {onlineItems.length > 0
              ? `Export ${onlineItems.length} Online Item${onlineItems.length === 1 ? "" : "s"} to eBay CSV`
              : `Export Shift (${items.length}) to eBay CSV`}
          </button>
        )}
      </section>

      {/* Item List */}
      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#E6F4F1] text-[#0F4C5C] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[#102A43]">
            No items priced yet this shift
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xs mx-auto">
            Snap your first donated item to get a UK charity price estimate and
            printable barcode tag.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const timeLabel = new Date(item.createdAt).toLocaleTimeString(
              "en-GB",
              { hour: "2-digit", minute: "2-digit" }
            );
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3 flex items-center gap-3"
              >
                {item.thumbnailDataUrl ? (
                  <img
                    src={item.thumbnailDataUrl}
                    alt={item.itemTitle}
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-[#F7F5F0] text-[#0F4C5C] flex items-center justify-center shrink-0">
                    <Barcode className="w-6 h-6" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#102A43] truncate">
                      {item.itemTitle}
                    </span>
                    <span className="text-base font-extrabold text-[#0F4C5C] shrink-0">
                      {formatGBP(item.finalPrice_GBP)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                      {item.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-600">
                      {item.barcodeValue}
                    </span>
                    {item.giftAid && (
                      <span className="text-[10px] font-bold bg-[#E6F4F1] text-[#0F4C5C] px-1.5 py-0.5 rounded">
                        GA{item.donorId ? ` • ${item.donorId}` : ""}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 ml-auto">
                      {timeLabel}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Delete ${item.itemTitle}`}
                  className="w-10 h-10 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
