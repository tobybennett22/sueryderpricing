import {
  DEFAULT_SHOP_SETTINGS,
  type PricedItemRecord,
  type ShopSettings,
} from "./types";

const HISTORY_KEY = "tagright_shift_history_v1";
const SETTINGS_KEY = "tagright_shop_settings_v1";
const MAX_HISTORY_ITEMS = 120;

export function loadShiftHistory(): PricedItemRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveShiftHistory(items: PricedItemRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    // If localStorage quota is hit (e.g. thumbnails), strip oldest thumbnails and retry
    try {
      const stripped = items.slice(0, 60).map((item, idx) =>
        idx > 15 ? { ...item, thumbnailDataUrl: undefined } : item
      );
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(stripped));
    } catch {
      // Ignore storage failure
    }
  }
}

export function loadShopSettings(): ShopSettings {
  if (typeof window === "undefined") return DEFAULT_SHOP_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SHOP_SETTINGS;
    return { ...DEFAULT_SHOP_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SHOP_SETTINGS;
  }
}

export function saveShopSettings(settings: ShopSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage failure
  }
}

export function isSameLocalDay(isoString: string, refDate = new Date()): boolean {
  const d = new Date(isoString);
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
}
