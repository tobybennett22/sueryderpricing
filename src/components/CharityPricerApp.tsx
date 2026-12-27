"use client";

import { useEffect, useState } from "react";
import {
  Camera,
  History,
  Settings,
  PoundSterling,
} from "lucide-react";
import { CaptureStep, type CapturedPhoto } from "./CaptureStep";
import { ReviewStep } from "./ReviewStep";
import { BarcodeStep } from "./BarcodeStep";
import { ShiftHistoryView } from "./ShiftHistoryView";
import { SettingsSheet } from "./SettingsSheet";
import { processImageFile } from "@/lib/image";
import { buildBarcodeValue, formatGBP } from "@/lib/barcode";
import { getDemoPricingResult } from "@/lib/demo";
import {
  isSameLocalDay,
  loadShiftHistory,
  loadShopSettings,
  saveShiftHistory,
  saveShopSettings,
} from "@/lib/storage";
import {
  DEFAULT_SHOP_SETTINGS,
  type AIPricingResult,
  type ItemCondition,
  type PricedItemRecord,
  type PrintLabelSize,
  type ShopSettings,
} from "@/lib/types";

type ActiveTab = "price" | "history";
type WorkflowStage = "capture" | "review" | "barcode";

export function CharityPricerApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("price");
  const [stage, setStage] = useState<WorkflowStage>("capture");

  // Settings & Shift History (persisted in localStorage)
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [history, setHistory] = useState<PricedItemRecord[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Capture state
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [condition, setCondition] = useState<ItemCondition>("Good (Standard)");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStage, setLoadingStage] = useState(
    "Identifying brand & checking UK retail value..."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Review / Override state
  const [aiResult, setAiResult] = useState<AIPricingResult | null>(null);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [itemTitle, setItemTitle] = useState("");
  const [category, setCategory] = useState("Womenswear");
  const [finalPrice, setFinalPrice] = useState(5.0);
  const [giftAid, setGiftAid] = useState(false);
  const [donorId, setDonorId] = useState("");

  // Active Barcode record & print label size
  const [activeRecord, setActiveRecord] = useState<PricedItemRecord | null>(
    null
  );
  const [labelSize, setLabelSize] = useState<PrintLabelSize>("50x25");

  // Hydrate persisted state on client
  useEffect(() => {
    const loadedSettings = loadShopSettings();
    setSettings(loadedSettings);
    setLabelSize(loadedSettings.defaultLabelSize);
    setHistory(loadShiftHistory());
  }, []);

  const handleSettingsChange = (next: ShopSettings) => {
    setSettings(next);
    setLabelSize(next.defaultLabelSize);
    saveShopSettings(next);

    // If viewing an active barcode, immediately refresh its encoded barcode to match new settings
    if (activeRecord) {
      const { value, symbology } = buildBarcodeValue({
        settings: next,
        category: activeRecord.category,
        priceGBP: activeRecord.finalPrice_GBP,
        donorId: activeRecord.giftAid ? activeRecord.donorId : "",
      });
      const updated: PricedItemRecord = {
        ...activeRecord,
        barcodeValue: value,
        barcodeSymbology: symbology,
      };
      setActiveRecord(updated);
      setHistory((prev) => {
        const nextList = prev.map((r) => (r.id === updated.id ? updated : r));
        saveShiftHistory(nextList);
        return nextList;
      });
    }
  };

  const handleAddPhoto = async (file: File, slotIndex: 0 | 1) => {
    setErrorMessage(null);
    try {
      const processed = await processImageFile(file);
      const photoObj: CapturedPhoto = {
        id: `${Date.now()}-${slotIndex}`,
        dataUrl: processed.dataUrl,
        base64: processed.base64,
        mimeType: processed.mimeType,
        thumbnailDataUrl: processed.thumbnailDataUrl,
        label: slotIndex === 0 ? "Main Item" : "Brand / Label Close-up",
      };

      setPhotos((prev) => {
        const next = [...prev];
        if (slotIndex === 0) {
          next[0] = photoObj;
        } else {
          next[1] = photoObj;
        }
        return next.filter(Boolean);
      });
    } catch {
      setErrorMessage(
        "Could not read that photo. Please try taking another picture."
      );
    }
  };

  const handleRemovePhoto = (slotIndex: 0 | 1) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== slotIndex));
  };

  const applyPricingResult = (result: AIPricingResult) => {
    setAiResult(result);
    setItemTitle(result.itemTitle);
    setCategory(result.category);
    setFinalPrice(result.suggestedCharityPrice_GBP);
    setEditingRecordId(null);
    setStage("review");
  };

  const handleAnalyze = async () => {
    if (photos.length === 0) return;
    setErrorMessage(null);
    setIsAnalyzing(true);
    setLoadingStage("Identifying brand & checking UK retail value...");

    const stageTimer = window.setTimeout(() => {
      setLoadingStage("Calculating UK charity shop price guide...");
    }, 2400);

    try {
      const res = await fetch("/api/price-item", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(settings.shopPin?.trim()
            ? { "X-Shop-Pin": settings.shopPin.trim() }
            : {}),
        },
        body: JSON.stringify({
          images: photos.map((p) => ({
            base64: p.base64,
            mimeType: p.mimeType,
          })),
          condition,
          useSearchGrounding: settings.useSearchGrounding,
          branchPricingRules: settings.branchPricingRules,
          shopPin: settings.shopPin,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error || "Failed to identify item. Please try again."
        );
      }

      applyPricingResult(data as AIPricingResult);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while checking UK retail value."
      );
    } finally {
      window.clearTimeout(stageTimer);
      setIsAnalyzing(false);
    }
  };

  const handleRunDemo = (presetIndex: number) => {
    setErrorMessage(null);
    const demo = getDemoPricingResult(condition, presetIndex);
    applyPricingResult(demo);
  };

  const handleIsbnLookup = async (isbn: string) => {
    setErrorMessage(null);
    setIsAnalyzing(true);
    setLoadingStage("Looking up ISBN in free book database...");
    try {
      const res = await fetch(
        `/api/isbn-lookup?isbn=${encodeURIComponent(isbn)}&condition=${encodeURIComponent(condition)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data?.error || "Could not find that ISBN.");
        return;
      }
      applyPricingResult(data as AIPricingResult);
    } catch {
      setErrorMessage("Network error looking up ISBN. Check connection and retry.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualPrice = () => {
    setErrorMessage(null);
    const manualResult: AIPricingResult = {
      itemTitle: "Donated Shop Item",
      category: "Womenswear",
      brandDetected: "Manual Entry",
      estimatedRRP_GBP: 15,
      suggestedCharityPrice_GBP: 4.0,
      eBaySoldGuide_GBP: "Manual",
      recommendOnlineListing: false,
      pricingRationale: [
        "Manual pricing mode — no AI API call used.",
        "Adjust the title, category, and price below, then print your barcode tag.",
      ],
    };
    applyPricingResult(manualResult);
  };

  const handleConfirmTag = () => {
    if (!aiResult) return;

    const cleanPrice = Math.max(0.5, Math.round(finalPrice * 100) / 100);
    const { value: barcodeValue, symbology: barcodeSymbology } =
      buildBarcodeValue({
        settings,
        category,
        priceGBP: cleanPrice,
        donorId: giftAid ? donorId : "",
      });

    const recordId =
      editingRecordId ||
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `item-${Date.now()}`);

    const record: PricedItemRecord = {
      id: recordId,
      createdAt: new Date().toISOString(),
      thumbnailDataUrl:
        photos[0]?.thumbnailDataUrl ?? activeRecord?.thumbnailDataUrl,
      condition,
      itemTitle: itemTitle.trim() || aiResult.itemTitle,
      category,
      brandDetected: aiResult.brandDetected,
      estimatedRRP_GBP: aiResult.estimatedRRP_GBP,
      suggestedCharityPrice_GBP: aiResult.suggestedCharityPrice_GBP,
      finalPrice_GBP: cleanPrice,
      eBaySoldGuide_GBP: aiResult.eBaySoldGuide_GBP,
      recommendOnlineListing: aiResult.recommendOnlineListing,
      pricingRationale: aiResult.pricingRationale,
      groundingSources: aiResult.groundingSources,
      giftAid,
      donorId: giftAid ? donorId.trim().toUpperCase() : "",
      barcodeValue,
      barcodeSymbology,
      isDemo: aiResult.isDemo,
    };

    setActiveRecord(record);
    setEditingRecordId(record.id);

    setHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== record.id);
      const next = [record, ...filtered];
      saveShiftHistory(next);
      return next;
    });

    setStage("barcode");
  };

  const handleNextItem = () => {
    setPhotos([]);
    setAiResult(null);
    setActiveRecord(null);
    setEditingRecordId(null);
    setErrorMessage(null);
    setGiftAid(false);
    setDonorId("");
    setStage("capture");
    setActiveTab("price");
  };

  const handleOpenHistoryItem = (item: PricedItemRecord) => {
    setActiveRecord(item);
    setEditingRecordId(item.id);
    setAiResult({
      itemTitle: item.itemTitle,
      category: item.category,
      brandDetected: item.brandDetected,
      estimatedRRP_GBP: item.estimatedRRP_GBP,
      suggestedCharityPrice_GBP: item.suggestedCharityPrice_GBP,
      eBaySoldGuide_GBP: item.eBaySoldGuide_GBP,
      recommendOnlineListing: item.recommendOnlineListing,
      pricingRationale: item.pricingRationale,
      groundingSources: item.groundingSources,
      isDemo: item.isDemo,
    });
    setCondition(item.condition);
    setItemTitle(item.itemTitle);
    setCategory(item.category);
    setFinalPrice(item.finalPrice_GBP);
    setGiftAid(item.giftAid);
    setDonorId(item.donorId);
    setActiveTab("price");
    setStage("barcode");
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveShiftHistory(next);
      return next;
    });
    if (activeRecord?.id === id) {
      handleNextItem();
    }
  };

  const handleClearHistory = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Clear all items from your Shift History log?")
    ) {
      return;
    }
    setHistory([]);
    saveShiftHistory([]);
  };

  // Shift stats for top header pill
  const todayItems = history.filter((i) => isSameLocalDay(i.createdAt));
  const todayTotal = todayItems.reduce((sum, i) => sum + i.finalPrice_GBP, 0);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F7F5F0] text-[#102A43]">
      {/* Sticky Top Header */}
      <header className="no-print sticky top-0 z-30 bg-[#0F4C5C] text-white shadow-sm">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("price")}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="h-10 px-2 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0">
              <img
                src="/sue-ryder-logo.svg"
                alt="Sue Ryder"
                className="h-7 w-auto block"
              />
            </div>
            <div>
              <div className="text-base font-extrabold leading-tight tracking-tight">
                TagRight UK
              </div>
              <div className="text-[11px] text-teal-100 leading-tight">
                Charity Shop Pricer
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {/* Live shift value pill */}
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className="hidden xs:inline-flex sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/20 text-xs font-bold"
              title="Today's priced shop floor value"
            >
              <PoundSterling className="w-3.5 h-3.5" />
              <span>{formatGBP(todayTotal)}</span>
              <span className="opacity-75">({todayItems.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open shop and barcode settings"
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center active:scale-95 transition"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Step Indicator when on Price tab */}
        {activeTab === "price" && (
          <div className="max-w-lg mx-auto px-4 pb-2.5">
            <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
              {[
                { id: "capture", label: "1. Snap" },
                { id: "review", label: "2. Review" },
                { id: "barcode", label: "3. Print Tag" },
              ].map((s) => {
                const isCurrent = stage === s.id;
                const isComplete =
                  (stage === "review" && s.id === "capture") ||
                  (stage === "barcode" && s.id !== "barcode");
                return (
                  <div
                    key={s.id}
                    className={`py-1 px-2 rounded-lg text-center transition ${
                      isCurrent
                        ? "bg-white text-[#0F4C5C]"
                        : isComplete
                        ? "bg-white/25 text-white"
                        : "bg-white/10 text-teal-100/80"
                    }`}
                  >
                    {s.label}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-28">
        {activeTab === "price" ? (
          <>
            {stage === "capture" && (
              <CaptureStep
                photos={photos}
                condition={condition}
                useSearchGrounding={settings.useSearchGrounding}
                isAnalyzing={isAnalyzing}
                loadingStage={loadingStage}
                errorMessage={errorMessage}
                onAddPhoto={handleAddPhoto}
                onRemovePhoto={handleRemovePhoto}
                onConditionChange={setCondition}
                onToggleGrounding={(enabled) =>
                  handleSettingsChange({
                    ...settings,
                    useSearchGrounding: enabled,
                  })
                }
                onAnalyze={handleAnalyze}
                onManualPrice={handleManualPrice}
                onIsbnLookup={handleIsbnLookup}
                onRunDemo={handleRunDemo}
              />
            )}

            {stage === "review" && aiResult && (
              <ReviewStep
                aiResult={aiResult}
                condition={condition}
                thumbnailDataUrl={
                  photos[0]?.thumbnailDataUrl ?? activeRecord?.thumbnailDataUrl
                }
                itemTitle={itemTitle}
                category={category}
                finalPrice={finalPrice}
                giftAid={giftAid}
                donorId={donorId}
                onItemTitleChange={setItemTitle}
                onCategoryChange={setCategory}
                onFinalPriceChange={setFinalPrice}
                onGiftAidChange={setGiftAid}
                onDonorIdChange={setDonorId}
                onBack={() => setStage("capture")}
                onConfirm={handleConfirmTag}
              />
            )}

            {stage === "barcode" && activeRecord && (
              <BarcodeStep
                record={activeRecord}
                settings={settings}
                labelSize={labelSize}
                onLabelSizeChange={setLabelSize}
                onEditItem={() => setStage("review")}
                onOpenSettings={() => setSettingsOpen(true)}
                onNextItem={handleNextItem}
              />
            )}
          </>
        ) : (
          <ShiftHistoryView
            items={history}
            shopHeader={settings.shopHeader}
            onOpenItem={handleOpenHistoryItem}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
          />
        )}
      </main>

      {/* Bottom Mobile Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="no-print fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,76,92,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-lg mx-auto grid grid-cols-2 h-16">
          <button
            type="button"
            onClick={() => setActiveTab("price")}
            className={`flex flex-col items-center justify-center gap-1 font-bold text-xs transition ${
              activeTab === "price" ? "text-[#0F4C5C]" : "text-slate-500"
            }`}
          >
            <Camera className="w-5 h-5" />
            <span>Price Item</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex flex-col items-center justify-center gap-1 font-bold text-xs transition relative ${
              activeTab === "history" ? "text-[#0F4C5C]" : "text-slate-500"
            }`}
          >
            <div className="relative">
              <History className="w-5 h-5" />
              {todayItems.length > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0F4C5C] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {todayItems.length}
                </span>
              )}
            </div>
            <span>Recent Scans</span>
          </button>
        </div>
      </nav>

      {/* Settings Drawer / Modal */}
      <SettingsSheet
        open={settingsOpen}
        settings={settings}
        onChange={handleSettingsChange}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
