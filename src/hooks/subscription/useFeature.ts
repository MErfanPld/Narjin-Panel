import { useMemo } from "react";
import { useSubscriptionAccess } from "./useSubscription";
import {
  buildFeatureIndex,
  canUsePanel,
  hasFeatureKey,
  hasPermissionCode,
  isLockedKey,
  limitReached,
} from "../../utils/entitlements";
import type { AccessFeature, AccessLimit } from "../../types/subscription";

export { canUsePanel } from "../../utils/entitlements";

/**
 * منبع حقیقت فیچر، سقف و پرمیشن از access endpoint (برای مالک و کارمند).
 * کلیدها کاملاً از backend می‌آیند — هیچ hardcode نداریم.
 * برای کارمند: permissions = نقش ∩ اشتراک سالن (محاسبه در بک‌اند).
 */
export const useFeatures = (enabled = true) => {
  const {
    data: access,
    isLoading,
    isError,
    isFetching,
  } = useSubscriptionAccess(enabled);

  const panelOk = canUsePanel(access);
  const index = useMemo(() => buildFeatureIndex(access), [access]);
  const { allowedKeys, featureMap, features, lockedFeatures, permissions, limits } =
    index;

  /** نمایش منو / بخش: وجود کلید در features */
  const hasFeature = (key?: string | null): boolean =>
    hasFeatureKey(index, panelOk, key);

  /** دسترسی دقیق (مثلاً دکمهٔ حذف) */
  const hasPermission = (code?: string | null): boolean =>
    hasPermissionCode(index, panelOk, code);

  /** قابلیت قفل‌شده → نمایش «ارتقا» */
  const isLocked = (key?: string | null): boolean => isLockedKey(index, key);

  const getFeature = (key: string): AccessFeature | undefined =>
    featureMap.get(key.toLowerCase());

  /** سقف و مصرف یک محدودیت عددی (مثلاً "max_employees")؛ null اگر تعریف نشده */
  const getLimit = (limitKey: string): AccessLimit | null =>
    limits[limitKey] ?? null;

  const isLimitReached = (limitKey: string): boolean =>
    limitReached(limits[limitKey]);

  return {
    isLoading: isLoading || isFetching,
    /** فقط بارگذاری اولیه (refetch پس‌زمینه نباید UI را unmount کند) */
    isInitialLoading: isLoading,
    isError,
    panelOk,
    status: access?.status ?? null,
    state: access?.state ?? null,
    role: access?.role ?? null,
    source: access?.source ?? null,
    period: access?.period ?? null,
    daysRemaining: access?.days_remaining ?? null,
    features,
    lockedFeatures,
    permissions,
    limits,
    allowedKeys,
    hasFeature,
    hasPermission,
    isLocked,
    getFeature,
    getLimit,
    isLimitReached,
    access: access ?? null,
  };
};
