// src/utils/subscriptionBannerPrefs.ts

export type BannerDisplayMode = "always" | "smart_24h" | "never";

const MODE_KEY = "settings:subscription-banner-mode";
const LAST_SHOWN_KEY = "settings:subscription-banner-last-shown";

const DAY_MS = 24 * 60 * 60 * 1000;

export function getBannerDisplayMode(): BannerDisplayMode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    if (v === "always" || v === "smart_24h" || v === "never") return v;
  } catch {
    /* ignore */
  }
  return "smart_24h"; // پیش‌فرض خوب برای UX
}

export function setBannerDisplayMode(mode: BannerDisplayMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* ignore */
  }
}

/** آیا الان باید بنر را نشان دهیم؟ (urgent همیشه نشان داده می‌شود مگر never) */
export function shouldShowSubscriptionBanner(options?: {
  /** trial_expiring / expired / blocked — نادیده گرفتن ۲۴ساعته */
  forceUrgent?: boolean;
}): boolean {
  const mode = getBannerDisplayMode();
  if (mode === "never") return false;
  if (mode === "always") return true;

  // smart_24h
  if (options?.forceUrgent) return true;

  try {
    const raw = localStorage.getItem(LAST_SHOWN_KEY);
    if (!raw) return true;
    const last = Number(raw);
    if (!Number.isFinite(last)) return true;
    return Date.now() - last >= DAY_MS;
  } catch {
    return true;
  }
}

/** بعد از نمایش / بستن بنر در حالت smart صدا بزن */
export function markSubscriptionBannerShown(): void {
  try {
    localStorage.setItem(LAST_SHOWN_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}
