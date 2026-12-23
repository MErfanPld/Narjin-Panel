import { AxiosError } from "axios";

type ErrorBody =
  | { detail?: string }
  | { error?: string }
  | { non_field_errors?: string[] }
  | Record<string, string[] | string>
  | string;

export function parseApiError(error: unknown): string {
  if (!error || typeof error !== "object") {
    return "خطای ناشناخته رخ داد.";
  }

  const axiosError = error as AxiosError<ErrorBody>;
  const status = axiosError.response?.status;
  const data = axiosError.response?.data;

  if (data && typeof data === "object" && "code" in data && data.code === "invalid_otp") return "کد اشتباه یا منقضی شده است.";
  if (status === 429) {
    const retryAfter = axiosError.response?.headers?.["retry-after"];
    return retryAfter
      ? `تعداد درخواست‌ها زیاد است. ${retryAfter} ثانیه صبر کنید.`
      : "کمی صبر کنید و دوباره تلاش کنید.";
  }

  if (status === 401 && axiosError.config?.url?.includes("/accounts/login")) return "شماره موبایل یا رمز عبور صحیح نیست.";
  if (status === 503 && axiosError.config?.url?.includes("/accounts/register")) return "ارسال کد تأیید فعلاً ممکن نیست؛ چند دقیقه دیگر دوباره تلاش کنید.";
  if (status && status >= 500) return "مشکلی در ارتباط با سرور پیش آمده است. دوباره تلاش کنید.";
  if (axiosError.code === "ERR_NETWORK") return "اتصال اینترنت خود را بررسی کنید.";
  if (data && typeof data === "object" && "code" in data && data.code === "duplicate_tracking_code") return "این کد پیگیری قبلاً ثبت شده است.";
  if (status === 401) {
    return "نشست شما منقضی شده. دوباره وارد شوید.";
  }

  // داخل parseApiError، بخش 403 را این‌طور کنید:

  if (status === 403) {
    // بک‌اند: {detail: "متن", code: "..."}؛ شکل قدیمی {detail: {code}} هم پشتیبانی می‌شود
    const body = (typeof data === "object" && data ? data : {}) as {
      code?: string;
      detail?: unknown;
    };
    const code =
      body.code ??
      (typeof body.detail === "object" && body.detail
        ? (body.detail as { code?: string }).code
        : undefined);

    if (code === "subscription_required") {
      return "برای استفاده از این بخش نیاز به اشتراک فعال دارید.";
    }
    // سقف پلن / ویژگی خارج از پلن: پیام سرور برای کاربر قابل‌فهم است
    if (
      (code === "feature_limit_exceeded" || code === "feature_not_available") &&
      typeof body.detail === "string"
    ) {
      return body.detail;
    }

    if (
      typeof data === "object" &&
      data &&
      "detail" in data &&
      (data as { detail?: unknown }).detail
    ) {
      const detail = (data as { detail: unknown }).detail;
      if (typeof detail === "string") return detail;
      if (typeof detail === "object" && detail && "message" in detail) {
        return String((detail as { message?: string }).message);
      }
    }
    return "دسترسی ندارید.";
  }

  if (status === 404) {
    return "مورد درخواستی یافت نشد.";
  }

  if (status === 405) {
    return "این عملیات مجاز نیست.";
  }

  if (!data) return "خطا در ارتباط با سرور.";

  if (typeof data === "string") {
    if (/^\s*<(?:!doctype|html|head|body|h1)\b/i.test(data)) {
      return status === 400
        ? "اطلاعات ارسالی پذیرفته نشد. فیلدها و تصویر را بررسی کنید."
        : "خطا در ارتباط با سرور.";
    }
    return data;
  }

  if ("detail" in data && data.detail) return String(data.detail);
  if ("error" in data && data.error) return String(data.error);

  if ("non_field_errors" in data && Array.isArray(data.non_field_errors)) {
    return data.non_field_errors.join("، ");
  }

  // field errors: { phone_number: ["..."], ... }
  const fieldMessages: string[] = [];
  for (const [key, value] of Object.entries(data)) {
    if (key === "detail" || key === "error" || key === "non_field_errors")
      continue;
    if (Array.isArray(value)) {
      fieldMessages.push(...value.map(String));
    } else if (typeof value === "string") {
      fieldMessages.push(value);
    }
  }

  if (fieldMessages.length) return fieldMessages.join("، ");

  return "خطایی رخ داد. لطفاً دوباره تلاش کنید.";
}
