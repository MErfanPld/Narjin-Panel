/**
 * Mapping مسیر فرانت → کلید فیچر بک‌اند
 *
 * مهم:
 * - کلیدها باید دقیقاً با key برگشتی از /landing/subscription/access/ یکی باشند.
 * - کلیدهای بستهٔ بک‌اند (acl/permissions.py ← FEATURE_BUNDLES):
 *   business_core (همیشه فعال)، services، employees، reservations، working_hours، packages، sliders، payment_cards.
 * - این فایل فقط برای Route Guard و Sidebar است.
 * - لیست مجاز بودن فیچر را هرگز از اینجا نگیرید؛ همیشه از useFeatures استفاده کنید.
 */
export const FEATURE_ROUTE_MAP: Record<string, string | null> = {
  // مدیریت نوبت‌ها
  "/manage-appointments": "reservations",
  "/owner-appointment": "reservations",
  "/update-appointment": "reservations",
  // بازه‌های زمانی رزرو جزو بستهٔ «خدمات و زمان‌های قابل رزرو» هستند
  "/available-times": "services",
  "/update-slots": "services",
  "/working-time": "working_hours",

  // پرسنل
  "/manage-employees": "employees",

  // خدمات
  "/manage-services": "services",

  // مشتریان (بستهٔ پایهٔ همیشه‌فعال)
  "/customers-list": "business_core",

  // پرداخت
  "/manual-payments": "payment_cards",
  "/bank-cards": "payment_cards",
  "/submit-manual-payment": "payment_cards",

  // پروفایل سالن
  "/business-logo": "business_core",
  "/sliders": "sliders",
  "/packages": "packages",

  // رزرو آنلاین (QR و لینک رزرو؛ بستهٔ پایه)
  "/reserve": "business_core",
  "/booking-qr": "business_core",

  // بدون محدودیت فیچر
  "/dashboard": null,
  "/help": null,
  "/user-profile": null,
  "/settings": null,
  "/plans": null,
  "/subscription/buy": null,
  "/users": null,
};

export function getFeatureKeyForPath(pathname: string): string | null {
  if (Object.prototype.hasOwnProperty.call(FEATURE_ROUTE_MAP, pathname)) {
    return FEATURE_ROUTE_MAP[pathname];
  }

  const sortedRoutes = Object.keys(FEATURE_ROUTE_MAP).sort(
    (a, b) => b.length - a.length,
  );

  for (const route of sortedRoutes) {
    if (pathname === route || pathname.startsWith(`${route}/`)) {
      return FEATURE_ROUTE_MAP[route];
    }
  }

  return null;
}

/**
 * فقط برای خوانایی و autocomplete در کامپوننت‌ها.
 * این object فقط نام‌های شناخته‌شده است؛ منبع حقیقت همچنان access است.
 * اگر بک‌اند کلید جدیدی اضافه کرد، لازم نیست این object را حتماً آپدیت کنید.
 */
export const FEATURE = {
  businessCore: "business_core",
  employees: "employees",
  packages: "packages",
  services: "services",
  reservations: "reservations",
  workingHours: "working_hours",
  sliders: "sliders",
  paymentCards: "payment_cards",
} as const;

export type KnownFeatureKey = (typeof FEATURE)[keyof typeof FEATURE];
