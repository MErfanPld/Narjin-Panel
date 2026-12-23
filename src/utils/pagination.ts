import api from "./api";

/**
 * بک‌اند نارژین بعضی لیست‌ها را صفحه‌بندی می‌کند: {count, next, previous, results}.
 * لیست‌های دیگر هنوز آرایهٔ ساده‌اند. این تابع هر دو را به آرایه تبدیل می‌کند.
 * اگر ساختار هیچ‌کدام نبود خطا می‌دهد (به‌جای نمایش بی‌صدای لیست خالی).
 */
export function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const results = (data as { results?: unknown }).results;
    if (Array.isArray(results)) return results as T[];
  }
  throw new Error("ساختار پاسخ لیست نامعتبر است");
}

const PAGE_SIZE = 100; // حداکثر مجاز بک‌اند
const MAX_PAGES = 50; // سقف ایمنی

/**
 * همهٔ صفحه‌های یک لیست را می‌گیرد و به‌صورت آرایه برمی‌گرداند.
 * برای endpoint غیرصفحه‌بندی‌شده هم کار می‌کند (پاسخ آرایه → همان بار اول برمی‌گردد).
 */
export async function getAllPages<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data } = await api.get(url, {
      params: { ...params, page_size: PAGE_SIZE, page },
    });
    all.push(...unwrapList<T>(data));
    const next = (data as { next?: unknown } | null)?.next;
    if (Array.isArray(data) || typeof next !== "string" || !next) return all;
    if (page === MAX_PAGES) throw new Error("تعداد صفحات بیش از حد مجاز است؛ فهرست کامل دریافت نشد.");
  }
  return all;
}
