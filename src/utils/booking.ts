export type PackageServiceSlot = {
  position:number;
  service_id:number;
  service_name:string;
  slot_id:number;
  employee_id:number|null;
  employee_name:string;
  start_time:string;
  end_time:string;
  duration_minutes:number;
};
export type PackageBookingOption = {
  date:string;
  start_time:string;
  end_time:string;
  duration_minutes:number;
  slot_ids:number[];
  services:PackageServiceSlot[];
  total_price:string;
  quote:string;
};
export type PackageBookingInfo = {id:number;name:string;services:PackageServiceSlot[]};

export type BookingInfo = {
  package_booking?: PackageBookingInfo;
  duration_minutes?: number;
  date?: string | null;
  start_time?: string;
  end_time?: string;
  salon_code?: string;
  payment_status?: string;
  paid_amount?: string;
  remaining_amount?: string;
  total_amount?: string;
  rejection_reason?: string;
};

export const digits = (s: string) => s.replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) & 15));
export const persian = (s: string) => s.replace(/[0-9]/g, c => "۰۱۲۳۴۵۶۷۸۹"[Number(c)]);
export function schedule(b: BookingInfo) {
  if (!b.date || !b.start_time) return "زمان ثبت نشده";
  const parts = new Intl.DateTimeFormat("fa-IR", {
    timeZone:"Asia/Tehran", weekday:"long", day:"numeric", month:"long", year:"numeric"
  }).formatToParts(new Date(b.date + "T12:00:00Z"));
  const day = ["weekday","day","month","year"].map(k=>parts.find(p=>p.type===k)?.value).join(" ");
  return persian(day + " ساعت " + b.start_time.slice(0,5) + (b.end_time ? " تا " + b.end_time.slice(0,5) : ""));
}
export function duration(raw?: string | number) {
  if (!raw) return "—";
  const [a,b] = String(raw).split(":").map(Number);
  const minutes = b === undefined ? a : a*60+b;
  const h = Math.floor(minutes/60), m = minutes%60;
  return persian([h && h+" ساعت", m && m+" دقیقه"].filter(Boolean).join(" و ") || "—");
}
export function canPay(b: BookingInfo & {status:string}) {
  return b.status !== "canceled" && ["unpaid","rejected","partially_paid"].includes(b.payment_status || "") && Number(b.remaining_amount)>0;
}
export function paymentText(b: BookingInfo) {
  const labels: Record<string,string> = {
    pending_review:"فیش شما در انتظار بررسی است", paid:"پرداخت با موفقیت تأیید شده است",
    rejected:"فیش پرداخت رد شده است " + (b.rejection_reason || ""),
    partially_paid:"بخشی از مبلغ پرداخت شده است", refund_pending:"بازگشت وجه نیازمند بررسی سالن است",
    refunded:"وجه بازگردانده شده است", unpaid:"پرداخت نشده"
  };
  return labels[b.payment_status || ""] || "";
}
export function cancellation(b: BookingInfo) {
  if (b.package_booking) return Number(b.paid_amount)>0 || b.payment_status==="pending_review"
    ? "تمام خدمات پکیج لغو می‌شوند. بازگشت وجه نیازمند بررسی سالن است. ادامه می‌دهید؟" : "تمام خدمات پکیج لغو شوند؟";
  return Number(b.paid_amount)>0 || b.payment_status==="pending_review"
    ? "برای این نوبت پرداخت یا فیش ثبت شده است. بازگشت وجه نیازمند بررسی سالن است. نوبت لغو شود؟"
    : "این نوبت لغو شود؟";
}
export const cleanCard = (s:string) => digits(s).toUpperCase().replace(/[\s-]/g,"");
export function validCard(value:string) {
  const s = cleanCard(value);
  if (/^IR\d{24}$/.test(s)) return [...(s.slice(4)+"1827"+s.slice(2,4))].reduce((r,d)=>(r*10+Number(d))%97,0)===1;
  return /^\d{16}$/.test(s) && new Set(s).size>1 && [...s].reduce((sum,d,i)=>{
    const n=Number(d)*(i%2?1:2);
    return sum+(n>9?n-9:n);
  },0)%10===0;
}
