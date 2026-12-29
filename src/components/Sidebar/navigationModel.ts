import { FiBookOpen, FiCalendar, FiClock, FiCreditCard, FiGrid, FiHome, FiImage, FiPackage, FiSettings, FiUser, FiUsers, FiScissors, FiFileText } from "react-icons/fi";
import { LuQrCode, LuCrown } from "react-icons/lu";
import type { IconType } from "react-icons";
import { getFeatureKeyForPath } from "../../constants/featureRoutes";

export type MenuRole = "owner" | "customer" | "employee";
type Group = "daily" | "management" | "payments" | "account";
export type NavItem = { path: string; label: string; short?: string; icon: IconType; group: Group; roles: readonly MenuRole[]; keywords?: string; priority?: number };
export type MenuItem = NavItem & { locked: boolean };
const owner = ["owner"] as const;
const customer = ["customer"] as const;
const shared = ["owner", "customer"] as const;
const all = ["owner", "customer", "employee"] as const;
// Existing application routes only. Employee uses its dedicated shell.
export const menuItems: NavItem[] = [
  { path: "/dashboard", label: "داشبورد", icon: FiGrid, group: "management", roles: shared },
  { path: "/home", label: "صفحه اصلی", short: "خانه", icon: FiHome, group: "management", roles: customer },
  { path: "/manage-appointments", label: "مدیریت نوبت‌ها", short: "نوبت‌ها", icon: FiCalendar, group: "daily", roles: owner, priority: 1, keywords: "رزرو وقت برنامه" },
  { path: "/available-times", label: "زمان‌های در دسترس", short: "ساعت‌های آزاد", icon: FiClock, group: "daily", roles: owner, priority: 2, keywords: "وقت خالی زمانهای آزاد" },
  { path: "/customers-list", label: "مشتریان", icon: FiUsers, group: "daily", roles: owner, priority: 3 },
  { path: "/manage-services", label: "خدمات آرایشگاه", short: "خدمات", icon: FiScissors, group: "daily", roles: owner, priority: 4, keywords: "سرویس" },
  { path: "/manage-employees", label: "مدیریت آرایشگران", short: "آرایشگران", icon: FiUsers, group: "daily", roles: owner, priority: 5, keywords: "کارمند پرسنل همکار" },
  { path: "/packages", label: "پکیج‌ها", icon: FiPackage, group: "daily", roles: owner, priority: 6, keywords: "بسته" },
  { path: "/reserve", label: "رزرو نوبت", short: "رزرو", icon: FiCalendar, group: "daily", roles: customer, priority: 1 },
  { path: "/appointments-list", label: "لیست رزروها", short: "نوبت‌ها", icon: FiCalendar, group: "daily", roles: customer, priority: 2, keywords: "نوبت وقت" },
  { path: "/submit-manual-payment", label: "پرداخت کارت‌به‌کارت", short: "پرداخت", icon: FiCreditCard, group: "daily", roles: customer, priority: 3 },
  { path: "/employee", label: "برنامه نوبت‌های من", short: "نوبت‌ها", icon: FiCalendar, group: "daily", roles: ["employee"], priority: 1 },
  { path: "/working-time", label: "ساعات کاری و تعطیلات", icon: FiClock, group: "management", roles: owner },
  { path: "/sliders", label: "بنرهای سالن", icon: FiImage, group: "management", roles: owner },
  { path: "/business-logo", label: "لوگوی سالن", icon: FiImage, group: "management", roles: owner },
  { path: "/booking-qr", label: "کد QR رزرو", icon: LuQrCode, group: "management", roles: owner },
  { path: "/bank-cards", label: "کارت‌های بانکی", icon: FiCreditCard, group: "payments", roles: owner },
  { path: "/manual-payments", label: "فیش‌های پرداخت", icon: FiFileText, group: "payments", roles: owner },
  { path: "/plans", label: "پلن‌ها و اشتراک", icon: LuCrown, group: "payments", roles: owner, keywords: "خرید تمدید اشتراک تعرفه" },
  { path: "/user-profile", label: "پروفایل", icon: FiUser, group: "account", roles: shared, keywords: "حساب کاربری" },
  { path: "/settings", label: "تنظیمات", icon: FiSettings, group: "account", roles: shared },
  { path: "/help", label: "آموزش", icon: FiBookOpen, group: "account", roles: all, keywords: "راهنما پشتیبانی" },
];
export const groupLabels = { daily: "عملیات روزانه", management: "مدیریت سالن", payments: "مالی و پرداخت‌ها", account: "حساب و راهنما" };
export function resolveMenuItems(role: MenuRole | null, panelOk: boolean, hasFeature: (key:string)=>boolean, isLocked: (key:string)=>boolean): MenuItem[] {
  if (!role) return [];
  return menuItems.filter(item => item.roles.includes(role)).map(item => {
    const feature = getFeatureKeyForPath(item.path);
    return { ...item, locked: role === "owner" && !!feature && (!panelOk || isLocked(feature) || !hasFeature(feature)) };
  });
}
export function normalizeMenuSearch(value: string) {
  return value.toLocaleLowerCase("fa").replace(/ي|ى/g,"ی").replace(/ك/g,"ک").replace(/[\u200c\u200d\s]+/g,"").trim();
}
export function matchesMenuSearch(item: MenuItem, query: string) {
  const needle=normalizeMenuSearch(query);
  return normalizeMenuSearch([item.label,item.short,item.keywords].filter(Boolean).join(" ")).includes(needle);
}
export function targetFor(item: Pick<MenuItem,"path"|"locked">) {
  return item.locked ? { path:"/plans", state:{from:item.path,reason:"feature_locked"} } : { path:item.path, state:undefined };
}
export function activePath(pathname:string,path:string) {
  return pathname===path || pathname.startsWith(path+"/");
}
