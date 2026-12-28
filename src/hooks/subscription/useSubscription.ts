import {useGetProfile} from "../profile/useGetProfile";
import {useUserType} from "../../context/UserTypeContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getPlans,
  getSubscriptionAccess,
  getSubscriptionStatus,
  selectPlan,
  createOrder,
  cancelOrder,
  uploadReceipt,
  listOrders,
  checkFeature,
} from "../../services/landing/subscription";
import { useAuth } from "../../context/AuthContext";
import type {
  CreateOrderPayload,
  SelectPlanPayload,
} from "../../types/subscription";

export const subscriptionKeys = {
  all: ["subscription"] as const,
  access: ["subscription-access"] as const,
  status: ["subscription-status"] as const,
  plans: ["landing-plans"] as const,
  orders: ["subscription-orders"] as const,
  feature: (key: string) => ["subscription-feature", key] as const,
};

export const usePlans = () =>
  useQuery({
    queryKey: subscriptionKeys.plans,
    queryFn: getPlans,
    staleTime: 5 * 60_000,
  });

/**
 * اصلی‌ترین هوک — فقط از access استفاده کن
 */
export const useSubscriptionAccess = (enabled = true) => {
  const {data:profile} = useGetProfile();
  const {userType} = useUserType();
  const hasSalonRole = userType === "owner" || profile?.has_salon_role || profile?.is_owner || profile?.is_superuser;
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: subscriptionKeys.access,
    queryFn: getSubscriptionAccess,
    enabled: Boolean(isAuthenticated && enabled && hasSalonRole),
    staleTime: 30_000,
    retry: false,
  });
};

/** فقط برای سازگاری یا صفحهٔ وضعیت */
export const useSubscriptionStatus = (enabled = true) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: subscriptionKeys.status,
    queryFn: getSubscriptionStatus,
    enabled: Boolean(isAuthenticated && enabled),
    staleTime: 30_000,
    retry: false,
  });
};

export const useOrders = (enabled = true) => {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: subscriptionKeys.orders,
    queryFn: listOrders,
    enabled: Boolean(isAuthenticated && enabled),
    staleTime: 30_000,
  });
};

export const useFeatureCheck = (key: string, enabled = true) =>
  useQuery({
    queryKey: subscriptionKeys.feature(key),
    queryFn: () => checkFeature(key),
    enabled: Boolean(key && enabled),
    staleTime: 60_000,
    retry: false,
  });

export const useSelectPlan = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SelectPlanPayload | number) =>
      selectPlan(typeof payload === "number" ? { plan_id: payload } : payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: subscriptionKeys.access });
      qc.invalidateQueries({ queryKey: subscriptionKeys.status });
      toast.success("پلن انتخاب شد.");
    },
    onError: () => toast.error("خطا در انتخاب پلن"),
  });
};

export const useCreateOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => createOrder(payload),
    onSuccess: () => {
      // ساخت سفارش access را عوض نمی‌کند؛ invalidate آن باعث mount دوبارهٔ صفحه و گم‌شدن state می‌شد

      qc.invalidateQueries({ queryKey: subscriptionKeys.access });
      qc.invalidateQueries({ queryKey: subscriptionKeys.status });
      qc.invalidateQueries({ queryKey: subscriptionKeys.orders });
    },
    onError: () => toast.error("خطا در ایجاد سفارش"),
  });
};

export const useUploadReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      file,
      userNote,
    }: {
      orderId: number;
      file: File;
      userNote?: string;
    }) => uploadReceipt(orderId, file, userNote),
    onSuccess: () => {
      // access عوض نمی‌شود (فقط بعد از تأیید ادمین)؛ invalidate آن RoleRoute را دوباره mount می‌کرد و state صفحه را می‌پراند
      qc.invalidateQueries({ queryKey: subscriptionKeys.access });
      qc.invalidateQueries({ queryKey: subscriptionKeys.status });
      qc.invalidateQueries({ queryKey: subscriptionKeys.orders });
      toast.success("فیش ارسال شد. منتظر بررسی ادمین باشید.");
    },
    onError: () => toast.error("خطا در ارسال فیش"),
  });
};

export const useCancelOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cancelOrder,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: subscriptionKeys.orders });
      qc.invalidateQueries({ queryKey: subscriptionKeys.access });
      qc.invalidateQueries({ queryKey: subscriptionKeys.status });
    },
    onError: () => { qc.invalidateQueries({ queryKey: subscriptionKeys.orders }); },
  });
};
