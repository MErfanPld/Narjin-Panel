import { AxiosError } from "axios";

type ErrorBody =
  | { detail?: string }
  | { error?: string }
  | { non_field_errors?: string[] }
  | Record<string, string[] | string>
  | string;

const validationMessages: Record<string, string> = {
  "This field is required.": "این قسمت را تکمیل کنید.",
  "This field may not be blank.": "این قسمت را تکمیل کنید.",
  "Enter a valid email address.": "نشانی ایمیل را بررسی کنید.",
};

function userMessage(value: unknown): string {
  if (typeof value === "string") {
    if (/<[^>]+>/.test(value)) return "";
    return validationMessages[value] || (/[آ-ی]/.test(value) ? value : "");
  }
  if (Array.isArray(value)) return value.map(userMessage).filter(Boolean).join("، ");
  if (value && typeof value === "object") {
    return Object.entries(value).filter(([key]) => key !== "code")
      .map(([, item]) => userMessage(item)).filter(Boolean).join("، ");
  }
  return "";
}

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
  if (["ECONNABORTED", "ETIMEDOUT"].includes(axiosError.code ?? "")) return "پاسخ سرور طول کشید. دوباره تلاش کنید.";
  if (status === 409) return userMessage(data) || "اطلاعات تغییر کرده است. صفحه را تازه کنید و دوباره تلاش کنید.";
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
    return userMessage(body.detail) || "دسترسی ندارید.";
  }

  if (status === 404) {
    return "مورد درخواستی یافت نشد.";
  }

  if (status === 405) {
    return "این عملیات مجاز نیست.";
  }

  const message = userMessage(data);
  if (message) return message;
  if (status === 400 || status === 422) return "اطلاعات ارسالی پذیرفته نشد. مقدار فیلدها را بررسی کنید.";
  return "درخواست انجام نشد. دوباره تلاش کنید.";
}
