import { useCallback, useEffect, useRef, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "pwa-install-dismissed-at";
const DISMISS_DAYS = 7;

const isDismissedRecently = () => {
  const at = localStorage.getItem(DISMISS_KEY);
  if (!at) return false;
  return (Date.now() - Number(at)) / (1000 * 60 * 60 * 24) < DISMISS_DAYS;
};

export function usePwaInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [canShow, setCanShow] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;

    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    setCanShow(!isDismissedRecently());

    // رویداد فقط وقتی نگه داشته (preventDefault) می‌شود که بنر نصب خودمان قابل‌نمایش باشد و
    // دکمهٔ آن prompt() را صدا بزند. اگر کاربر اخیراً بنر را بسته، رویداد را رها می‌کنیم
    // (نه رابط بدون trigger داریم و نه نصب را به کاربر تحمیل می‌کنیم).
    const onBeforeInstall = (e: Event) => {
      if (isDismissedRecently()) return;
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferred(null);
      setCanShow(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptingRef = useRef(false);

  const promptInstall = useCallback(async () => {
    // prompt() فقط یک‌بار برای هر رویداد مجاز است؛ کلیک تکراری/هم‌زمان را نادیده بگیر
    if (!deferred || promptingRef.current) return false;
    promptingRef.current = true;
    let outcome: "accepted" | "dismissed";
    try {
      await deferred.prompt();
      ({ outcome } = await deferred.userChoice);
    } catch {
      outcome = "dismissed";
    } finally {
      promptingRef.current = false;
    }
    setDeferred(null);
    if (outcome === "accepted") {
      setIsInstalled(true);
      setCanShow(false);
      return true;
    }
    return false;
  }, [deferred]);

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDeferred(null);
    setCanShow(false);
  }, []);

  const remindLater = useCallback(() => {
    // remind in 1 day
    localStorage.setItem(
      DISMISS_KEY,
      String(Date.now() - (DISMISS_DAYS - 1) * 24 * 60 * 60 * 1000),
    );
    setDeferred(null);
    setCanShow(false);
  }, []);

  return {
    canPrompt: Boolean(deferred) && canShow && !isInstalled,
    canShowBanner: canShow && !isInstalled,
    isInstalled,
    promptInstall,
    dismiss,
    remindLater,
    /** true when browser supports native install prompt */
    hasNativePrompt: Boolean(deferred),
  };
}
