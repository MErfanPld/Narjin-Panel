export interface Feature {
  id: number;
  title: string;
  key: string;
  description?: string;
}

export interface PlanFeature {
  feature: Feature;
  is_included?: boolean;
  value?: string | null;
}

export interface Plan {
  id: number;
  title: string;
  price: number;
  duration_days: number;
  is_recommended?: boolean;
  features: PlanFeature[];
}

/** وضعیت اشتراک از access endpoint */
export type SubscriptionAccessStatus = "trial" | "paid" | "blocked";

export interface AccessFeature {
  key: string;
  title: string;
  is_core?: boolean;
  permissions?: string[];
  description?: string;
  /** سقف عددی این ویژگی (null = نامحدود) و مصرف فعلی؛ فقط وقتی limit_key دارد */
  limit_key?: string | null;
  limit?: number | null;
  used?: number;
}

/** سقف و مصرف یک محدودیت عددی (مثلاً max_employees) */
export interface AccessLimit {
  label: string;
  feature: string;
  limit: number | null;
  used: number;
  remaining: number | null;
}

export type SubscriptionState =
  | "none"
  | "pending"
  | "trial"
  | "active"
  | "expired"
  | "canceled";

export type AccessRole = "owner" | "employee";

export interface AccessPeriod {
  starts_at: string;
  ends_at: string;
  source: "purchase" | "trial" | "admin_grant" | "legacy";
  plan_title: string;
  plan_price: number;
  plan_duration_days: number;
}

export interface LockedFeature {
  key: string;
  title: string;
  description?: string;
}

/**
 * پاسخ اصلی: GET /landing/subscription/access/
 * منبع حقیقت دسترسی و فیچر
 */
export interface SubscriptionAccess {
  status: SubscriptionAccessStatus;
  /** وضعیت کاربرپسند: pending | trial | active | expired | canceled | none */
  state?: SubscriptionState;
  /** مالک سالن یا کارمند (برای کارمند permissions = نقش ∩ اشتراک سالن) */
  role?: AccessRole;
  source?: AccessPeriod["source"] | null;
  period?: AccessPeriod | null;
  limits?: Record<string, AccessLimit>;
  can_use_panel: boolean;
  days_remaining?: number | null;
  trial_end?: string | null;
  paid_until?: string | null;
  plan?: { id: number; title: string } | null;
  intended_plan?: { id: number; title: string } | null;
  features: AccessFeature[];
  locked_features: LockedFeature[];
  permissions: string[];
  message?: string | null;
}

/** GET /landing/subscription/status/ — features لیست رشته است */
export interface SubscriptionStatusResponse {
  status: SubscriptionAccessStatus | string;
  can_use_panel?: boolean;
  days_remaining?: number | null;
  trial_end?: string | null;
  paid_until?: string | null;
  plan?: { id: number; title: string } | null;
  features?: string[];
  feature_details?: AccessFeature[];
  locked_features?: LockedFeature[];
  permissions?: string[];
  message?: string | null;
}

/** سازگاری با کدهای قدیمی */
export type SubscriptionStatus = SubscriptionAccessStatus | string;

export interface Subscription {
  id?: number;
  can_use_panel?: boolean;
  status?: SubscriptionStatus;
  trial_end?: string | null;
  paid_until?: string | null;
  days_remaining?: number | null;
  plan?: { id: number; title: string; features?: PlanFeature[] } | null;
  features?: PlanFeature[] | string[] | AccessFeature[];
  feature_details?: AccessFeature[];
  locked_features?: LockedFeature[];
  permissions?: string[];
  active?: boolean;
  is_active?: boolean;
  message?: string | null;
}

export type SubscriptionOrderStatus =
  | "pending"
  | "awaiting_review"
  | "approved"
  | "rejected"
  | "cancelled";

export interface SubscriptionOrder {
  id: number;
  plan: Plan;
  plan_id: number;
  amount: number;
  base_amount?: number | string | null;
  discount_percent?: number | string | null;
  discount_amount?: number | string | null;
  referral_code?: string | null;
  status: SubscriptionOrderStatus;
  tracking_code: string;
  card_number?: string | null;
  card_bank_name?: string | null;
  card_holder_name?: string | null;
  receipt_image?: string | null;
  user_note?: string | null;
  admin_note?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateOrderPayload {
  plan_id: number;
  user_note?: string;
  referral_code?: string;
  resume_order_id?: number;
}

export interface DiscountQuote {
  base_amount: number | string;
  discount_percent: number | string;
  discount_amount: number | string;
  amount: number | string;
  referral_code: string;
}

export interface SelectPlanPayload {
  plan_id: number;
}

export interface FeatureCheckResponse {
  allowed: boolean;
  status?: string;
  days_remaining?: number | null;
  key?: string;
  [key: string]: unknown;
}
