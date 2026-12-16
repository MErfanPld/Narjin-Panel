// src/components/Settings/sections/BannerPrefsSection.tsx
import React, { useState } from "react";
import { LuBellRing, LuClock, LuEyeOff } from "react-icons/lu";
import { useThemeColor } from "../../../context/ThemeColor";
import {
  themeBgSoft,
  themeBorder,
  themeText,
} from "../../../utils/themeClasses";
import {
  type BannerDisplayMode,
  getBannerDisplayMode,
  setBannerDisplayMode,
} from "../../../utils/subscriptionBannerPrefs";

const OPTIONS: {
  value: BannerDisplayMode;
  title: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    value: "smart_24h",
    title: "هوشمند (پیشنهادی)",
    desc: "حداکثر یک‌بار در هر ۲۴ ساعت؛ در حالت بحرانی (انقضا / مسدود) همیشه نشان داده می‌شود.",
    icon: <LuClock size={18} />,
  },
  {
    value: "always",
    title: "همیشه",
    desc: "بنر وضعیت اشتراک در پنل همیشه نمایش داده شود.",
    icon: <LuBellRing size={18} />,
  },
  {
    value: "never",
    title: "هرگز",
    desc: "بنر اشتراک نشان داده نشود. از منوی پلن‌ها همچنان در دسترس است.",
    icon: <LuEyeOff size={18} />,
  },
];

export const BannerPrefsSection: React.FC = () => {
  const { themeColor } = useThemeColor();
  const [mode, setMode] = useState<BannerDisplayMode>(() =>
    getBannerDisplayMode(),
  );

  const onSelect = (value: BannerDisplayMode) => {
    setMode(value);
    setBannerDisplayMode(value);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-gray-900 dark:text-white">
          بنر وضعیت اشتراک
        </h2>
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
          مشخص کنید بنر بالای پنل چقدر دیده شود. این تنظیم فقط روی همین دستگاه
          ذخیره می‌شود.
        </p>
      </div>

      <ul className="space-y-2" role="radiogroup" aria-label="نمایش بنر اشتراک">
        {OPTIONS.map((opt) => {
          const selected = mode === opt.value;
          return (
            <li key={opt.value}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelect(opt.value)}
                className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3.5 text-right transition ${
                  selected
                    ? `${themeBorder[themeColor]} ${themeBgSoft[themeColor]} ring-2 ring-offset-2 dark:ring-offset-gray-900`
                    : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-gray-600"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    selected
                      ? `${themeBgSoft[themeColor]} ${themeText[themeColor]}`
                      : "bg-gray-100 text-gray-500 dark:bg-gray-800"
                  }`}
                >
                  {opt.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-gray-900 dark:text-white">
                    {opt.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-gray-500 dark:text-gray-400">
                    {opt.desc}
                  </span>
                </span>
                <span
                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    selected
                      ? `${themeBorder[themeColor]} border-transparent bg-current ${themeText[themeColor]}`
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                  aria-hidden
                >
                  {selected && (
                    <span className="h-2 w-2 rounded-full bg-white dark:bg-gray-900" />
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
