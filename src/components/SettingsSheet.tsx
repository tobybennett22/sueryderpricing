"use client";

import { X, RotateCcw } from "lucide-react";
import {
  DEFAULT_SHOP_SETTINGS,
  type BarcodeSymbology,
  type PrintLabelSize,
  type ShopSettings,
} from "@/lib/types";
import { buildBarcodeValue } from "@/lib/barcode";

interface SettingsSheetProps {
  open: boolean;
  settings: ShopSettings;
  onChange: (next: ShopSettings) => void;
  onClose: () => void;
}

export function SettingsSheet({
  open,
  settings,
  onChange,
  onClose,
}: SettingsSheetProps) {
  if (!open) return null;

  const sampleBarcode = buildBarcodeValue({
    settings,
    category: "Womenswear",
    priceGBP: 4.5,
    donorId: "GA104",
  });

  const update = <K extends keyof ShopSettings>(
    key: K,
    value: ShopSettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Shop & Barcode Settings"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#102A43]">
              Shop &amp; Barcode Settings
            </h2>
            <p className="text-xs text-slate-600">
              Configure your till scanner format &amp; thermal label roll
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-100 text-slate-700 hover:bg-slate-200 active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Shop Header */}
          <div>
            <label className="block text-sm font-bold text-[#102A43] mb-1.5">
              Tag Header Text
            </label>
            <input
              type="text"
              value={settings.shopHeader}
              onChange={(e) => update("shopHeader", e.target.value)}
              placeholder="Sue Ryder • Charity Retail"
              className="w-full h-12 px-3.5 rounded-xl border border-slate-300 text-base text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>

          {/* Symbology */}
          <div>
            <label className="block text-sm font-bold text-[#102A43] mb-1.5">
              Barcode Standard
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "CODE128", label: "Code 128", desc: "Alphanumeric SKU" },
                  { id: "EAN13", label: "EAN-13", desc: "13-digit EPOS" },
                ] as { id: BarcodeSymbology; label: string; desc: string }[]
              ).map((opt) => {
                const active = settings.barcodeSymbology === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update("barcodeSymbology", opt.id)}
                    className={`p-3 rounded-xl border-2 text-left transition ${
                      active
                        ? "border-[#0F4C5C] bg-[#E6F4F1] text-[#0B3948]"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <div className="font-bold text-sm">{opt.label}</div>
                    <div className="text-xs opacity-80">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Code 128 Options */}
          {settings.barcodeSymbology === "CODE128" && (
            <div className="space-y-3 bg-[#F7F5F0] p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block text-sm font-bold text-[#102A43] mb-1">
                  Shop Prefix
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={settings.barcodePrefix}
                  onChange={(e) =>
                    update(
                      "barcodePrefix",
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                    )
                  }
                  placeholder="SR"
                  className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 font-mono font-bold text-base text-[#102A43]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-[#102A43] mb-1">
                  Code 128 Format Template
                </label>
                <select
                  value={settings.code128Format}
                  onChange={(e) => update("code128Format", e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 font-mono text-sm text-[#102A43]"
                >
                  <option value="{PREFIX}-{CAT}-{PENCE}">
                    {"{PREFIX}-{CAT}-{PENCE}"} (e.g. SR-WMN-0450)
                  </option>
                  <option value="{PREFIX}-{CAT}-{PENCE}-{DONOR}">
                    {"{PREFIX}-{CAT}-{PENCE}-{DONOR}"} (includes Donor ID)
                  </option>
                  <option value="{PREFIX}-{PENCE}">
                    {"{PREFIX}-{PENCE}"} (e.g. SR-0450)
                  </option>
                </select>
              </div>
            </div>
          )}

          {/* Live preview */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Sample Barcode (£4.50 Womenswear):
            </span>
            <span className="font-mono text-sm font-bold text-[#0F4C5C]">
              {sampleBarcode.value}
            </span>
          </div>

          {/* Default Print Label Size */}
          <div>
            <label className="block text-sm font-bold text-[#102A43] mb-1.5">
              Default Thermal / Print Label Size
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "50x25", label: "50×25mm", sub: "Standard Roll" },
                  { id: "57x32", label: "57×32mm", sub: "Wide Roll" },
                  { id: "a4", label: "A4 Sheet", sub: "Office Printer" },
                ] as { id: PrintLabelSize; label: string; sub: string }[]
              ).map((size) => {
                const active = settings.defaultLabelSize === size.id;
                return (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => update("defaultLabelSize", size.id)}
                    className={`p-2.5 rounded-xl border-2 text-center transition ${
                      active
                        ? "border-[#0F4C5C] bg-[#E6F4F1] text-[#0B3948]"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <div className="font-bold text-sm">{size.label}</div>
                    <div className="text-[11px] opacity-75">{size.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stock Rotation Week Code */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-3">
            <div>
              <div className="text-sm font-bold text-[#102A43]">
                Print Stock Rotation Week
              </div>
              <div className="text-xs text-slate-600">
                Adds ISO week code (e.g. WK49) on tags for 3–4 week rotation
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showWeekCode !== false}
              onChange={(e) => update("showWeekCode", e.target.checked)}
              className="w-5 h-5 accent-[#0F4C5C] cursor-pointer"
            />
          </div>

          {/* Branch Pricing Rules */}
          <div>
            <label className="block text-sm font-bold text-[#102A43] mb-1">
              Branch Pricing Rules (AI Guidance)
            </label>
            <p className="text-xs text-slate-600 mb-1.5">
              Custom floor rules followed by the AI pricer for your branch
            </p>
            <textarea
              rows={2}
              value={settings.branchPricingRules ?? ""}
              onChange={(e) => update("branchPricingRules", e.target.value)}
              placeholder="e.g. Primark max £3.50; M&S £6-£12; Barbour always online"
              className="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>

          {/* Optional Shop Access PIN */}
          <div>
            <label className="block text-sm font-bold text-[#102A43] mb-1">
              Shop Access PIN (Optional)
            </label>
            <input
              type="password"
              value={settings.shopPin ?? ""}
              onChange={(e) => update("shopPin", e.target.value)}
              placeholder="Leave blank unless branch PIN is enabled"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>

          {/* Reset & Done */}
          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_SHOP_SETTINGS)}
              className="inline-flex items-center gap-1.5 px-3.5 h-12 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-xl bg-[#0F4C5C] text-white font-bold text-base hover:bg-[#0B3948] active:scale-[0.99]"
            >
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
