import { useId, useRef, useState, type FormEvent } from "react";
import { LuArrowRight, LuShieldCheck, LuSmartphone } from "react-icons/lu";
import Button from "../../components/Button/Button";
import { normalizeRegistrationOtp } from "../../utils/registrationOtp";

interface Props {
  phone: string;
  otp: string;
  requiresPassword: boolean;
  recoveryPassword: string;
  onRecoveryPasswordChange: (value: string) => void;
  onOtpChange: (value: string) => void;
  onVerify: () => void;
  onResend: () => void;
  onEditPhone: () => void;
  seconds: number;
  isLoading: boolean;
  isRateLimited: boolean;
  rateLimitSeconds: number;
  error: string;
}

/** One native input for OTP autofill/accessibility; six visual digit cells. */
export default function VerifyRegistration({
  phone, otp, requiresPassword, recoveryPassword, onRecoveryPasswordChange, onOtpChange, onVerify, onResend, onEditPhone, seconds,
  isLoading, isRateLimited, rateLimitSeconds, error,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const [focused, setFocused] = useState(false);
  const disabled = isLoading || isRateLimited;
  const hasPassword = !requiresPassword || recoveryPassword.length >= 8;
  const recoveryId = useId();
  const count = Math.max(seconds, rateLimitSeconds);
  const formattedCount = `${String(Math.floor(count / 60)).padStart(2, "0")}:${String(count % 60).padStart(2, "0")}`;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!disabled && hasPassword && otp.length === 6) onVerify();
  }

  return (
    <main dir="rtl" className="min-h-dvh bg-gray-50 px-4 py-6 dark:bg-gray-900 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-md flex-col justify-center">
        <button type="button" onClick={onEditPhone} disabled={isLoading}
          className="mb-6 flex w-fit items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium text-gray-600 transition hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:text-gray-300 dark:hover:text-emerald-400">
          <LuArrowRight size={18} aria-hidden="true" /> بازگشت
        </button>
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white p-2 shadow-sm dark:bg-gray-800">
            <img className="h-full w-full rounded-full object-contain" src="/images/logo-main.png" alt="نارژین" />
          </div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
            <LuShieldCheck size={16} aria-hidden="true" /> مرحله ۲ از ۲
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">تأیید شماره موبایل</h1>
          <p className="mt-2 text-sm leading-7 text-gray-500 dark:text-gray-300">
            کد ۶ رقمی ارسال‌شده به شماره زیر را وارد کنید.
          </p>
        </div>

        <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-7">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gray-50 px-3 py-3 dark:bg-gray-900/40">
            <div className="flex items-center gap-2">
              <LuSmartphone size={19} className="shrink-0 text-emerald-600" aria-hidden="true" />
              <b dir="ltr" className="font-mono text-sm tracking-wide text-gray-800 dark:text-gray-100">{phone}</b>
            </div>
            <button type="button" onClick={onEditPhone} disabled={isLoading}
              className="rounded-lg px-1 py-1 text-xs font-semibold text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400">
              اصلاح شماره
            </button>
          </div>

          <form onSubmit={submit} aria-busy={isLoading} noValidate>
            <label htmlFor={inputId} className="mb-3 block text-sm font-semibold text-gray-800 dark:text-gray-100">
              کد تأیید
            </label>
            <div dir="ltr" className="relative grid grid-cols-6 gap-1.5 sm:gap-2">
              {Array.from({ length: 6 }, (_, index) => {
                const active = focused && Math.min(otp.length, 5) === index;
                return (
                  <span key={index} aria-hidden="true" data-otp-cell={index}
                    className={`pointer-events-none flex h-12 min-w-0 items-center justify-center rounded-xl border-2 font-mono text-xl font-bold tabular-nums transition sm:h-14 sm:text-2xl ${error
                      ? "border-red-300 bg-red-50 text-red-800 dark:border-red-700 dark:bg-red-950/30 dark:text-red-100"
                      : active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-100 dark:border-emerald-400 dark:bg-emerald-900/30 dark:text-white dark:ring-emerald-900"
                        : otp[index]
                          ? "border-emerald-200 bg-emerald-50/60 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-white"
                          : "border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-600 dark:bg-gray-900/30"}`}>
                    {otp[index] ?? "·"}
                  </span>
                );
              })}
              <input ref={inputRef} id={inputId} name="otp" type="text" inputMode="numeric"
                autoComplete="one-time-code" autoFocus enterKeyHint="done" autoCapitalize="off" spellCheck={false}
                aria-label="کد تأیید شش رقمی"
                aria-describedby={error ? `${hintId} ${errorId}` : hintId}
                aria-invalid={!!error} value={otp} disabled={isLoading}
                onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                onChange={(e) => onOtpChange(normalizeRegistrationOtp(e.target.value))}
                onPaste={(e) => {
                  const value = normalizeRegistrationOtp(e.clipboardData.getData("text"));
                  if (value) {
                    e.preventDefault();
                    onOtpChange(value);
                  }
                }}
                className="absolute inset-0 z-10 h-full w-full cursor-text rounded-xl bg-transparent text-transparent outline-none [caret-color:transparent] selection:bg-transparent selection:text-transparent"
                style={{ fontSize: "16px" }} />
            </div>
            <p id={hintId} className="mt-3 text-xs leading-6 text-gray-500 dark:text-gray-400">
              کد را تایپ یا جای‌گذاری کنید؛ در گوشی‌های سازگار، کد پیامک پیشنهاد می‌شود.
            </p>
            {error && <p id={errorId} role="alert" className="mt-3 text-sm leading-6 text-red-700 dark:text-red-400">{error}</p>}
            {requiresPassword && (
              <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 dark:border-emerald-800 dark:bg-gray-900/30">
                <label htmlFor={recoveryId} className="block text-sm font-semibold text-gray-800 dark:text-gray-100">رمز عبور حساب</label>
                <p className="mb-2 mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">
                  صفحه دوباره بارگذاری شده است. برای امنیت، رمز عبور ذخیره نشده؛ لطفاً آن را دوباره وارد کنید.
                </p>
                <input id={recoveryId} type="password" autoComplete="new-password" value={recoveryPassword}
                  onChange={(e) => onRecoveryPasswordChange(e.target.value)}
                  minLength={8} disabled={isLoading} placeholder="حداقل ۸ کاراکتر"
                  className="primary-input h-11 w-full" />
              </div>
            )}
            <Button type="submit" disabled={disabled || !hasPassword || otp.length !== 6}
              className="mt-6 h-12 w-full disabled:cursor-not-allowed disabled:opacity-60">
              {isLoading ? "در حال بررسی..." : "تأیید و ثبت‌نام"}
            </Button>
          </form>

          <div className="mt-6 border-t border-gray-100 pt-4 text-center dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400">پیامک را دریافت نکردید؟</p>
            <button type="button" onClick={() => { onResend(); inputRef.current?.focus(); }}
              disabled={disabled || !hasPassword || count > 0}
              className="mt-2 inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-semibold text-emerald-700 enabled:hover:underline disabled:cursor-not-allowed disabled:text-gray-400 dark:text-emerald-400 dark:disabled:text-gray-500">
              ارسال مجدد کد
              {count > 0 && <span dir="ltr" className="font-mono tabular-nums">{formattedCount}</span>}
            </button>
          </div>
        </section>
        <p className="mt-5 text-center text-xs text-gray-500 dark:text-gray-400">
          کد موقت است و نباید در اختیار کسی قرار گیرد.
        </p>
      </div>
    </main>
  );
}
