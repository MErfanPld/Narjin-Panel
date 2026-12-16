import React from "react";
import { Navigate, useLocation } from "react-router";
import { getFeatureKeyForPath } from "../../constants/featureRoutes";
import FeatureLocked from "../FeatureLocked/FeatureLocked";
import Loading from "../Loading/Loading";
import { useFeatures } from "../../hooks/subscription/useFeature";
import { gateDecision, lockedNotice } from "../../utils/entitlements";

interface FeatureGateProps {
  children: React.ReactNode;
  /** اگر مشخص نشود، از مسیر فعلی با getFeatureKeyForPath گرفته می‌شود */
  featureKey?: string | null;
  /** در صورت قفل بودن، به جای صفحهٔ قفل، به /plans ریدایرکت شود */
  redirectOnLocked?: boolean;
}

/**
 * Route Guard فیچر
 * - منبع حقیقت: GET /landing/subscription/access/
 * - کلیدها کاملاً از backend می‌آیند
 * - null = مسیر بدون محدودیت فیچر
 */
const FeatureGate: React.FC<FeatureGateProps> = ({
  children,
  featureKey,
  redirectOnLocked = false,
}) => {
  const { pathname } = useLocation();
  const { hasFeature, isLocked, isLoading, panelOk, status, getFeature, role, access } =
    useFeatures();

  const key =
    featureKey !== undefined ? featureKey : getFeatureKeyForPath(pathname);

  const decision = gateDecision({
    isLoading,
    panelOk,
    status,
    key,
    isLocked: isLocked(key),
    hasFeature: hasFeature(key),
    redirectOnLocked,
    role,
  });

  if (decision.kind === "loading") return <Loading />;
  if (decision.kind === "allow") return <>{children}</>;

  if (decision.redirect) {
    return (
      <Navigate
        to="/plans"
        replace
        state={{
          from: pathname,
          ...(decision.kind === "expired"
            ? { reason: "subscription_required" }
            : { lockedFeature: key }),
        }}
      />
    );
  }

  const feature = key ? getFeature(key) : undefined;
  const notice = lockedNotice(access, decision.kind === "expired" ? undefined : feature?.title);
  return (
    <FeatureLocked
      title={notice.title}
      description={notice.description}
      showUpgrade={notice.showUpgrade}
      featureKey={decision.kind === "expired" ? undefined : key}
    />
  );
};

export default FeatureGate;
