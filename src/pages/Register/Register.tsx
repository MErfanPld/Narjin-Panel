import {isAxiosError} from "axios";
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { FaPhoneAlt, FaUser } from "react-icons/fa";
import { IoIosLock } from "react-icons/io";
import { IoEye, IoEyeOff } from "react-icons/io5";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import Button from "../../components/Button/Button";
import { useForm, SubmitHandler } from "react-hook-form";
import { useRegister } from "../../hooks/accounts/register/useRegister";
import { RegisterType } from "../../types/register";
import { useThemeColor } from "../../context/ThemeColor";
import { useAuth } from "../../context/AuthContext";
import { useRateLimitGuard } from "../../hooks/useRateLimitGuard";
import VerifyRegistration from "./VerifyRegistration";
import { normalizeRegistrationOtp, otpSecondsRemaining } from "../../utils/registrationOtp";
import { parseApiError } from "../../utils/parseApiError";
import { saveRegistrationChallenge, restoreRegistrationChallenge, forgetRegistrationChallenge } from "../../utils/registrationSession";

/* -------------------------------------------------------------------------- */
/* Theme color → safe class strings (Tailwind can see these literally)        */
/* -------------------------------------------------------------------------- */

const ACCENT_CLASSES = {
  green: {
    text: "text-emerald-700 dark:text-emerald-400",
    hover: "hover:text-emerald-600 dark:hover:text-emerald-300",
  },
  blue: {
    text: "text-blue-700 dark:text-blue-400",
    hover: "hover:text-blue-600 dark:hover:text-blue-300",
  },
  purple: {
    text: "text-violet-700 dark:text-violet-400",
    hover: "hover:text-violet-600 dark:hover:text-violet-300",
  },
  red: {
    text: "text-red-700 dark:text-red-400",
    hover: "hover:text-red-600 dark:hover:text-red-300",
  },
} as const;

function useAccent(themeColor: string) {
  return useMemo(() => {
    const key = (
      themeColor in ACCENT_CLASSES ? themeColor : "green"
    ) as keyof typeof ACCENT_CLASSES;
    return ACCENT_CLASSES[key];
  }, [themeColor]);
}

/* -------------------------------------------------------------------------- */
/* Phone normalization (paste + Persian keyboard friendly)                    */
/* -------------------------------------------------------------------------- */

const PERSIAN_DIGITS: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

function normalizePhoneInput(raw: string): string {
  const latin = raw.replace(/[۰-۹٠-٩]/g, (d) => PERSIAN_DIGITS[d] ?? d);
  const digits = latin.replace(/\D/g, "");
  if (/^(0098|98)9\d{9}$/.test(digits)) return "0" + digits.slice(-10);
  if (/^9\d{9}$/.test(digits)) return "0" + digits;
  return digits;
}

/* -------------------------------------------------------------------------- */
/* Error outline helper                                                       */
/* -------------------------------------------------------------------------- */

const inputErrorClass = (hasError: boolean) =>
  hasError
    ? "outline outline-1 outline-red-400 dark:outline-red-500 focus:outline-red-500"
    : "";

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

const Register: React.FC = () => {
  const [restored] = useState(() => restoreRegistrationChallenge());
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<RegisterType>({
    mode: "onBlur",
    defaultValues: restored?.data,
  });

  const [isVisible, setIsVisible] = useState(false);
  const [challenge, setChallenge] = useState(restored?.data.phone_number ?? "");
  const [otp, setOtp] = useState("");
  const [resendAt, setResendAt] = useState(restored ? restored.sentAt + 60_000 : 0);
  const [seconds, setSeconds] = useState(otpSecondsRemaining(restored ? restored.sentAt + 60_000 : 0));
  const [verifyError, setVerifyError] = useState("");
  const draft = useRef<RegisterType | null>(restored?.data ?? null);
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const inFlight = useRef(false);
  const otpController = useRef<AbortController | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const verifying = /^\/register\/verify\/?$/.test(location.pathname);

  const stopWebOtp = useCallback(() => {
    otpController.current?.abort();
    otpController.current = null;
  }, []);

  const startWebOtp = useCallback(() => {
    stopWebOtp();
    // Start listening BEFORE requesting the message, so a fast SMS is not missed.
    if (!window.isSecureContext || !("OTPCredential" in window) || !navigator.credentials?.get) return;
    const controller = new AbortController();
    otpController.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 5 * 60 * 1000);
    const options = { otp: { transport: ["sms"] }, signal: controller.signal } as CredentialRequestOptions;
    void navigator.credentials.get(options).then((credential) => {
      if (!credential || controller.signal.aborted || otpController.current !== controller) return;
      const code = normalizeRegistrationOtp((credential as Credential & { code?: string }).code ?? "");
      if (code.length === 6) {
        setOtp(code);
        setVerifyError("");
      }
    }).catch(() => {
      // Unsupported browser, timeout, dismissal, or denied permission: manual entry still works.
    }).finally(() => {
      window.clearTimeout(timeout);
      if (otpController.current === controller) otpController.current = null;
    });
  }, [stopWebOtp]);

  useEffect(() => {
    return () => {
      // The ref is discarded on unmount; do not erase it during StrictMode's
      // development cleanup/replay of an already restored challenge.
      stopWebOtp();
    };
  }, [stopWebOtp]);

  useEffect(() => {
    if (!resendAt) return;
    const tick = () => setSeconds(otpSecondsRemaining(resendAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  const wasVerifying = useRef(verifying);
  useEffect(() => {
    // React Router may commit a state update before a transition to /verify.
    // Clear only when returning FROM verification, never during initial navigation.
    if (wasVerifying.current && !verifying) {
      stopWebOtp();
      forgetRegistrationChallenge();
      draft.current = null;
      setRecoveryPassword("");
      setChallenge("");
      setOtp("");
      setVerifyError("");
      setResendAt(0);
      setSeconds(0);
    }
    wasVerifying.current = verifying;
  }, [verifying, stopWebOtp]);

  const registerMutation = useRegister();
  const { themeColor } = useThemeColor();
  const rateLimit = useRateLimitGuard();

  const accent = useAccent(themeColor);

  const firstNameId = useId();
  const firstNameErrorId = useId();
  const lastNameId = useId();
  const lastNameErrorId = useId();
  const phoneId = useId();
  const phoneErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();

  /* Live password length indicator */
  const passwordValue = watch("password") ?? "";
  const passwordLength = passwordValue.length;
  const passwordMeetsMin = passwordLength >= 8;

  const toggleVisibility = useCallback(() => {
    setIsVisible((prev) => !prev);
  }, []);

  const isLoading = registerMutation.isPending;
  const isRateLimited = rateLimit.isLimited;
  const submitDisabled = isLoading || isRateLimited;

  const sendChallenge = (data: RegisterType, resend = false) => {
    if (rateLimit.isLimited || inFlight.current || registerMutation.isPending) return;
    inFlight.current = true;
    const payload: RegisterType = {
      first_name: data.first_name.trim(),
      last_name: data.last_name.trim(),
      phone_number: data.phone_number,
      password: data.password,
    };
    draft.current = payload;
    setOtp("");
    setVerifyError("");
    startWebOtp();
    registerMutation.mutate(payload, {
      onError: (error) => {
        if (isAxiosError(error) && error.response?.data?.code === "otp_required") {
          const sentAt = Date.now();
          saveRegistrationChallenge(payload, sentAt);
          setChallenge(payload.phone_number);
          setResendAt(sentAt + 60_000);
          setSeconds(60);
          // Save only metadata before navigation, so PWA reloads cannot lose the OTP step.
          if (!resend) navigate("/register/verify");
          return;
        }
        stopWebOtp();
        if (resend) setVerifyError(parseApiError(error));
        else draft.current = null;
        rateLimit.triggerFromError(error);
      },
      onSettled: () => { inFlight.current = false; },
    });
  };

  const handleRegister: SubmitHandler<RegisterType> = (data) => sendChallenge(data);

  const requiredPassword = !draft.current?.password;
  const verificationPassword = draft.current?.password || recoveryPassword;

  const handleVerify = () => {
    if (!draft.current || verificationPassword.length < 8 || otp.length !== 6 || submitDisabled || inFlight.current) return;
    inFlight.current = true;
    stopWebOtp();
    setVerifyError("");
    registerMutation.mutate({ ...draft.current, password: verificationPassword, otp }, {
      onError: (error) => {
        setVerifyError(parseApiError(error));
        rateLimit.triggerFromError(error);
      },
      onSettled: () => { inFlight.current = false; },
    });
  };

  const editPhone = () => {
    if (inFlight.current) return;
    stopWebOtp();
    if (draft.current) {
      reset({ ...draft.current, password: verificationPassword });
    }
    forgetRegistrationChallenge();
    draft.current = null;
    setRecoveryPassword("");
    setChallenge("");
    setOtp("");
    setVerifyError("");
    setResendAt(0);
    setSeconds(0);
    registerMutation.reset();
    navigate("/register", { replace: true });
  };

  // Authentication is the source of truth. This guard takes precedence over
  // stale/missing OTP state even during a router transition or PWA reload.
  if (authLoading) {
    return <div dir="rtl" role="status" className="flex min-h-dvh items-center justify-center bg-gray-50 text-gray-500 dark:bg-gray-900 dark:text-gray-300">در حال بارگذاری…</div>;
  }
  if (isAuthenticated) {
    return <Navigate to="/role-authentication" replace />;
  }

  // If a PWA reload returned to /register, resume a still-valid challenge.
  // An intentional Back or Edit clears the challenge instead.
  if (!verifying && restored && challenge && draft.current && !wasVerifying.current) {
    return <Navigate to="/register/verify" replace />;
  }

  if (verifying) {
    if (!challenge || !draft.current) return <Navigate to="/register" replace />;
    return <VerifyRegistration
      phone={challenge} otp={otp}
      requiresPassword={requiredPassword}
      recoveryPassword={recoveryPassword}
      onRecoveryPasswordChange={setRecoveryPassword}
      onOtpChange={(value) => { setOtp(value); setVerifyError(""); }}
      onVerify={handleVerify}
      onResend={() => {
        if (draft.current && verificationPassword.length >= 8 && otpSecondsRemaining(resendAt) === 0) {
          sendChallenge({ ...draft.current, password: verificationPassword }, true);
        }
      }}
      onEditPhone={editPhone}
      seconds={seconds}
      isLoading={isLoading}
      isRateLimited={isRateLimited}
      rateLimitSeconds={rateLimit.secondsLeft}
      error={verifyError}
    />;
  }

  if (location.pathname !== "/register" && location.pathname !== "/register/") {
    return <Navigate to="/register" replace />;
  }

  const submitLabel = isRateLimited
    ? `لطفاً ${rateLimit.secondsLeft} ثانیه صبر کنید`
    : isLoading
      ? "در حال ارسال کد..."
      : "دریافت کد تأیید";

  return (
    <section
      dir="rtl"
      className="min-h-dvh w-full nr-auth-page h-dvh overflow-y-auto
    [-webkit-overflow-scrolling:touch]
    scrollbar-none
    [&::-webkit-scrollbar]:hidden"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8 sm:px-6">
        {/* Brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 rounded-2xl bg-white p-2 shadow-md dark:bg-gray-800">
            <img
              src="/images/logo-main.png"
              alt="لوگو"
              className="h-20 w-20 rounded-xl border border-primary-green-200 object-contain"
            />
          </div>
          <h1 className={`text-2xl font-bold leading-relaxed sm:text-3xl ${accent.text}`}>
            ایجاد حساب کاربری
          </h1>
          <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500 dark:text-gray-300">
            چند دقیقه وقت بگذارید؛ بعد از ثبت‌نام می‌توانید نقش خود را انتخاب
            کنید.
          </p>
        </div>

        {/* Card */}
        <div className="nr-auth-card p-5 sm:p-8">
          <form
            onSubmit={handleSubmit(handleRegister)}
            className="flex flex-col gap-5"
            noValidate
            aria-busy={isLoading}
          >
            {/* Name row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor={firstNameId}
                  className="block text-sm font-medium text-gray-700 dark:text-gray-200"
                >
                  نام
                </label>
                <div className="relative">
                  <input
                    id={firstNameId}
                    type="text"
                    autoComplete="given-name"
                    placeholder="مثلاً سارا"
                    aria-invalid={!!errors.first_name}
                    aria-describedby={
                      errors.first_name ? firstNameErrorId : undefined
                    }
                    className={`primary-input h-11 pe-10 ${inputErrorClass(
                      !!errors.first_name,
                    )}`}
                    {...register("first_name", {
                      required: "نام الزامی است",
                      validate: (value) => value.trim().length >= 2 || "نام باید حداقل ۲ کاراکتر باشد",
                      maxLength: { value: 100, message: "حداکثر ۱۰۰ کاراکتر" },
                      minLength: {
                        value: 2,
                        message: "نام باید حداقل ۲ کاراکتر باشد",
                      },
                    })}
                  />
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                    <FaUser aria-hidden="true" />
                  </span>
                </div>
                {errors.first_name && (
                  <p
                    id={firstNameErrorId}
                    className="text-sm text-red-700 dark:text-red-400"
                    role="alert"
                  >
                    {errors.first_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={lastNameId}
                  className="block text-sm font-medium text-gray-700 dark:text-gray-200"
                >
                  نام خانوادگی
                </label>
                <div className="relative">
                  <input
                    id={lastNameId}
                    type="text"
                    autoComplete="family-name"
                    placeholder="مثلاً محمدی"
                    aria-invalid={!!errors.last_name}
                    aria-describedby={
                      errors.last_name ? lastNameErrorId : undefined
                    }
                    className={`primary-input h-11 pe-10 ${inputErrorClass(
                      !!errors.last_name,
                    )}`}
                    {...register("last_name", {
                      required: "نام خانوادگی الزامی است",
                      minLength: {
                        value: 2,
                        message: "نام خانوادگی باید حداقل ۲ کاراکتر باشد",
                      },
                    })}
                  />
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                    <FaUser aria-hidden="true" />
                  </span>
                </div>
                {errors.last_name && (
                  <p
                    id={lastNameErrorId}
                    className="text-sm text-red-700 dark:text-red-400"
                    role="alert"
                  >
                    {errors.last_name.message}
                  </p>
                )}
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label
                htmlFor={phoneId}
                className="block text-sm font-medium text-gray-700 dark:text-gray-200"
              >
                شماره تلفن
              </label>
              <div className="relative">
                <input
                  id={phoneId}
                  type="tel"
                  inputMode="numeric"
                  maxLength={16}
                  autoComplete="username"
                  placeholder="09123456789"
                  aria-invalid={!!errors.phone_number}
                  aria-describedby={
                    errors.phone_number ? phoneErrorId : undefined
                  }
                  className={`primary-input h-11 pl-10 ${inputErrorClass(
                    !!errors.phone_number,
                  )}`}
                  {...register("phone_number", {
                    required: "شماره تلفن الزامی است",
                    pattern: {
                      value: /^09[0-9]{9}$/,
                      message: "شماره باید ۱۱ رقم و با ۰۹ شروع شود",
                    },
                    setValueAs: normalizePhoneInput,
                  })}
                />
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                  <FaPhoneAlt aria-hidden="true" />
                </span>
              </div>
              {errors.phone_number && (
                <p
                  id={phoneErrorId}
                  className="text-sm text-red-700 dark:text-red-400"
                  role="alert"
                >
                  {errors.phone_number.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label
                htmlFor={passwordId}
                className="block text-sm font-medium text-gray-700 dark:text-gray-200"
              >
                رمز عبور
              </label>
              <div className="relative">
                <input
                  id={passwordId}
                  type={isVisible ? "text" : "password"}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="حداقل ۸ کاراکتر"
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password ? passwordErrorId : undefined
                  }
                  className={`primary-input h-11 px-10 text-left ${inputErrorClass(
                    !!errors.password,
                  )}`}
                  {...register("password", {
                    required: "رمز عبور الزامی است",
                    minLength: {
                      value: 8,
                      message: "رمز عبور باید حداقل ۸ کاراکتر باشد",
                    },
                  })}
                />
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                  <IoIosLock size={18} aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={toggleVisibility}
                  aria-label={isVisible ? "مخفی کردن رمز" : "نمایش رمز"}
                  aria-pressed={isVisible}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 transition-colors hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:text-gray-500 dark:hover:text-gray-200 dark:focus-visible:ring-gray-500 dark:focus-visible:ring-offset-gray-800"
                >
                  {isVisible ? (
                    <IoEyeOff size={18} aria-hidden="true" />
                  ) : (
                    <IoEye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  id={passwordErrorId}
                  className="text-sm text-red-700 dark:text-red-400"
                  role="alert"
                >
                  {errors.password.message}
                </p>
              )}
              <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                <span className="flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span
                      key={i}
                      className={`inline-block h-1.5 w-1.5 rounded-full transition-colors ${
                        i < passwordLength
                          ? passwordMeetsMin
                            ? "bg-emerald-500"
                            : "bg-gray-400 dark:bg-gray-500"
                          : "bg-gray-200 dark:bg-gray-700"
                      }`}
                    />
                  ))}
                </span>
                <span>
                  {passwordMeetsMin
                    ? "طول رمز کافی است"
                    : `حداقل ۸ کاراکتر (${passwordLength}/۸)`}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitDisabled}
              className="h-11 w-full active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none"
              aria-live="polite"
            >
              {submitLabel}
            </Button>

            {isRateLimited && (
              <p
                className="text-center text-sm text-amber-600 dark:text-amber-400"
                role="status"
              >
                تعداد درخواست‌ها زیاد است. پس از پایان شمارش می‌توانید دوباره
                تلاش کنید.
              </p>
            )}
          </form>

          {/* Divider */}
          <div className="mt-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200 dark:bg-gray-600" />
            <span className="text-xs text-gray-400 dark:text-gray-500">یا</span>
            <div className="h-px flex-1 bg-gray-200 dark:bg-gray-600" />
          </div>

          {/* Login link */}
          <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-300">
            قبلاً ثبت‌نام کرده‌اید؟{" "}
            <Link
              to="/login"
              className={`rounded font-semibold ${accent.text} ${accent.hover} underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-gray-500 dark:focus-visible:ring-offset-gray-800`}
            >
              ورود
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
};

export default Register;
