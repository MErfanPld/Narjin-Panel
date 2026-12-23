import api from "../../utils/api";
import { BusinessMeResponse } from "../../types/business";

function pickBusiness(
  data: unknown,
  fallbackCode: string,
): BusinessMeResponse | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;

  // Some APIs nest under .business
  const raw =
    d.business && typeof d.business === "object"
      ? (d.business as Record<string, unknown>)
      : d;

  const id = typeof raw.id === "number" ? raw.id : null;
  if (id == null || id <= 0) return null;

  return {
    ...(raw as unknown as BusinessMeResponse),
    id,
    name: String(raw.name ?? "").trim() || `سالن ${fallbackCode}`,
    random_code: String(raw.random_code ?? fallbackCode),
  };
}

/**
 * Join customer to salon by code.
 * Requires JWT (Swagger: مشتری باید لاگین باشد).
 */
export const resolveBusiness = async (
  randomCode: string,
): Promise<BusinessMeResponse> => {
  const code = randomCode.trim();
  if (!code) {
    throw Object.assign(new Error("کد خالی است"), {
      response: { status: 400, data: { detail: "کد را وارد کنید" } },
    });
  }

  const encoded = encodeURIComponent(code);

  const res = await api.post(`/business/resolve/${encoded}/`);
  const result = pickBusiness(res.data, code);
  if (!result) throw new Error("پاسخ اتصال به سالن نامعتبر است.");
  return result;
};
