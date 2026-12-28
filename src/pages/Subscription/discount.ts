import type { DiscountQuote, SubscriptionOrder } from "../../types/subscription";
export type AppliedQuote = { planId: number; input: string; quote: DiscountQuote };
export const cleanCode = (code: string) => code.trim();
export const currentQuote = (q: AppliedQuote | null, planId: number | null, code: string) => q && q.planId === planId && q.input === cleanCode(code) ? q.quote : null;
export const canCreateOrder = (planId: number | null, code: string, q: AppliedQuote | null) => !!planId && (!cleanCode(code) || !!currentQuote(q, planId, code));
export const canCancelOrder = (order: Pick<SubscriptionOrder,"status"|"receipt_image">) => order.status === "pending" && !order.receipt_image;
const numeric = (v: unknown) => typeof v === "number" || (typeof v === "string" && v.trim()) ? Number(v) : NaN;
export function validQuote(q: DiscountQuote) {
  return !!q && typeof q.referral_code === "string" && !!q.referral_code.trim() && [q.base_amount,q.discount_percent,q.discount_amount,q.amount].every(v => Number.isFinite(numeric(v)) && numeric(v)>=0) && numeric(q.discount_percent)<=100 && numeric(q.amount)<=numeric(q.base_amount) && numeric(q.discount_amount)<=numeric(q.base_amount);
}
export function priceBreakdown(o: Pick<SubscriptionOrder,"amount"|"base_amount"|"discount_amount"|"discount_percent"|"referral_code"> | DiscountQuote) {
  const amount = numeric(o.amount), base = numeric(o.base_amount), discount = numeric(o.discount_amount), percent = numeric(o.discount_percent);
  return { amount, base: Number.isFinite(base) ? base : amount, discount: Number.isFinite(discount) ? discount : 0, percent: Number.isFinite(percent) ? percent : 0, code: o.referral_code || "" };
}

// Older API versions returned payment details at the top level, and the newer
// endpoint also includes the full immutable order in `order`.
export function readOrderResponse(value: unknown): SubscriptionOrder {
  if (!value || typeof value !== 'object') throw new Error('Invalid order response');
  const envelope = value as Partial<SubscriptionOrder> & {order?: SubscriptionOrder};
  const order = envelope.order ?? envelope;
  if (typeof order.id !== 'number' || typeof order.status !== 'string' || !Number.isFinite(numeric(order.amount))) throw new Error('Invalid order response');
  return order as SubscriptionOrder;
}
export function resumePayload(order: SubscriptionOrder) {
  const planId = order.plan_id || order.plan?.id;
  if (!canCancelOrder(order) || order.card_number || !Number.isSafeInteger(order.id) || !Number.isSafeInteger(planId) || !planId) return null;
  return {plan_id:planId,referral_code:order.referral_code || '',resume_order_id:order.id};
}
export function sameOrderSnapshot(original: SubscriptionOrder, resumed: SubscriptionOrder) {
  const old = priceBreakdown(original), next = priceBreakdown(resumed);
  return original.id === resumed.id && original.tracking_code === resumed.tracking_code && (!!resumed.plan?.id || !!resumed.plan_id ? (original.plan_id || original.plan?.id)===(resumed.plan_id || resumed.plan?.id):true) && old.amount===next.amount && old.base===next.base && old.discount===next.discount && old.percent===next.percent && old.code===next.code && canCancelOrder(resumed);
}
export function withFreshDestination(listed: SubscriptionOrder | null, fresh: SubscriptionOrder | null) {
  if (listed) {
    // An explicitly empty value means the destination is inactive. Never revive
    // it with a cached previous response. Old list APIs omitted this field.
    if (listed.card_number === undefined && fresh?.card_number && sameOrderSnapshot(listed, fresh)) return {...listed,card_number:fresh.card_number,card_bank_name:fresh.card_bank_name,card_holder_name:fresh.card_holder_name};
    return listed;
  }
  return fresh;
}
