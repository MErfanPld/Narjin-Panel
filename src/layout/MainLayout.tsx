import React, { useMemo } from "react";
import { Outlet, useLocation } from "react-router";
import Navigation from "../components/Navigation/Navigation";
import TopBar from "../components/TopBar/TopBar";
import Sidebar from "../components/Sidebar/Sidebar";
import { useHomeTour } from "../hooks/drivers/useHomeTour";
import {
  SubscriptionStatusBanner,
  type BannerSubscription,
} from "../components/SubscriptionStatusBanner/SubscriptionStatusBanner";
import { useSubscriptionAccess } from "../hooks/subscription/useSubscription";
import { useThemeColor } from "../context/ThemeColor";
import { useAuth } from "../context/AuthContext";
import { useUserType } from "../context/UserTypeContext";
import {
  markSubscriptionBannerShown,
  shouldShowSubscriptionBanner,
} from "../utils/subscriptionBannerPrefs";

const BANNER_HIDDEN_PATHS = ["/plans", "/subscription/buy", "/auth", "/login"];

const MainLayout: React.FC = () => {
  useHomeTour();

  const { pathname } = useLocation();
  const { themeColor } = useThemeColor();
  const { user } = useAuth();
  const { userType } = useUserType();

  const isOwner = userType === "owner" || !!user?.is_owner;
  const hideBanner =
    !isOwner || BANNER_HIDDEN_PATHS.some((p) => pathname.startsWith(p));

  const { data: access, isLoading: subLoading } = useSubscriptionAccess(
    isOwner && !hideBanner,
  );

  const status = String(access?.status ?? "").toLowerCase();
  const forceUrgent =
    access?.can_use_panel === false ||
    status === "blocked" ||
    status === "trial" ||
    (typeof access?.days_remaining === "number" && access.days_remaining <= 3);

  const showBanner =
    !hideBanner && shouldShowSubscriptionBanner({ forceUrgent });

  const bannerSubscription: BannerSubscription | null = useMemo(() => {
    if (!access) return null;
    return {
      status: access.status,
      can_use_panel: access.can_use_panel,
      days_remaining: access.days_remaining ?? null,
      trial_end: access.trial_end ?? null,
      paid_until: access.paid_until ?? access.period?.ends_at ?? null,
      end_date: access.period?.ends_at ?? access.paid_until ?? null,
      start_date: access.period?.starts_at ?? null,
      plan: access.plan ?? null,
      plan_name: access.plan?.title ?? access.period?.plan_title ?? null,
      active: !!access.can_use_panel,
      is_active: !!access.can_use_panel,
      message: access.message ?? null,
    };
  }, [access]);

  return (
    <div className="nr-shell flex h-dvh w-full flex-col overflow-hidden">
      <div
        id="mainPageForScroll"
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 pt-3 sm:px-4 -webkit-overflow-scrolling-touch
          [&::-webkit-scrollbar]:w-1
          [&::-webkit-scrollbar-track]:rounded-full
          [&::-webkit-scrollbar-track]:bg-slate-300
          [&::-webkit-scrollbar-thumb]:rounded-full
          [&::-webkit-scrollbar-thumb]:bg-slate-400"
      >
        <TopBar />

        {showBanner && (
          <div className="mb-4">
            <SubscriptionStatusBanner
              subscription={bannerSubscription}
              isLoading={subLoading}
              themeColor={themeColor}
              dismissible={!forceUrgent} // بحرانی را سخت‌تر ببند
              onDismiss={() => {
                markSubscriptionBannerShown();
              }}
            />
          </div>
        )}

        <main className="mx-auto w-full max-w-xl min-w-0 pb-[calc(6rem+env(safe-area-inset-bottom))]">
          <Outlet />
        </main>
        <Navigation />
      </div>
      <Sidebar />
    </div>
  );
};

export default MainLayout;
