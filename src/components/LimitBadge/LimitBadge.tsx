import React from "react";
import { Link } from "react-router";
import { useFeatures } from "../../hooks/subscription/useFeature";

/**
 * نمایش مصرف/سقف یک محدودیت پلن (مثلاً «۳ از ۵ کارمند»).
 * اگر سقفی تعریف نشده یا نامحدود باشد چیزی نشان نمی‌دهد. وقتی سقف پر شد پیام ارتقا (فقط برای مالک) می‌آید.
 */
const LimitBadge: React.FC<{ limitKey: string; unit?: string }> = ({
  limitKey,
  unit = "مورد",
}) => {
  const { getLimit, isLimitReached, role } = useFeatures();
  const info = getLimit(limitKey);
  if (!info || info.limit === null) return null;
  const reached = isLimitReached(limitKey);
  return (
    <div
      role="status"
      className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ring-1 ${
        reached
          ? "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-900/20 dark:text-amber-200 dark:ring-amber-800/40"
          : "bg-gray-50 text-gray-600 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700"
      }`}
    >
      <span>
        {info.used.toLocaleString("fa-IR")} از {info.limit.toLocaleString("fa-IR")}{" "}
        {unit} در پلن شما استفاده شده
        {reached ? " — سقف پر شده است." : "."}
      </span>
      {reached && role !== "employee" && (
        <Link to="/plans" className="font-bold underline">
          ارتقای پلن
        </Link>
      )}
    </div>
  );
};

export default LimitBadge;
