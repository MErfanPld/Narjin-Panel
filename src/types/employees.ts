import { User } from "./users";

/** Swagger Employee.user is often a string; sometimes a full User object */
export type EmployeeUser = User | string;

export const employeePermissionOptions = [
  { key: "view_all_appointments", label: "مشاهده همه نوبت‌های سالن", description: "علاوه بر نوبت‌های خودش، نوبت کارکنان دیگر و نوبت‌های بدون کارمند را می‌بیند." },
  { key: "confirm_appointments", label: "تأیید نوبت", description: "درخواست‌های در انتظار را تأیید می‌کند." },
  { key: "reject_appointments", label: "رد نوبت", description: "درخواست‌های در انتظار را رد و زمان رزرو را آزاد می‌کند." },
  { key: "cancel_confirmed_appointments", label: "لغو نوبت تأییدشده", description: "می‌تواند نوبت قطعی را لغو کند؛ بازپرداخت با مدیر سالن است." },
  { key: "view_customer_phone", label: "مشاهده شماره مشتری", description: "برای هماهنگی نوبت‌های مجاز خود به شماره تماس مشتری دسترسی دارد." },
] as const;
export type EmployeeAppointmentPermission = (typeof employeePermissionOptions)[number]["key"];

export interface Employee {
  id: number;
  user: EmployeeUser;
  skill: string;
  business?: string | number;
  appointment_permissions?: EmployeeAppointmentPermission[];
}

export interface GetEmployeesItem {
  id: number;
  skill: string;
  user: EmployeeUser;
  business?: string | number;
  appointment_permissions?: EmployeeAppointmentPermission[];
}

export type GetEmployees = GetEmployeesItem[];

/** POST /business/employees/create/ */
export type EmployeeCreatePayload = {
  first_name: string;
  last_name: string;
  phone_number: string;
  skill: string;
  password?: string;
  appointment_permissions?: EmployeeAppointmentPermission[];
};

/** PUT /business/employees/update/{id}/ */
export type EmployeeUpdatePayload = {
  first_name: string;
  last_name: string;
  skill: string;
  appointment_permissions?: EmployeeAppointmentPermission[];
};

export type NewEmployeePromiseType = {
  id: number;
  user: string | { id?: number; name?: string; phone?: string };
  skill: string;
  business?: string;
  appointment_permissions?: EmployeeAppointmentPermission[];
};

export function isUserObject(
  user: EmployeeUser | null | undefined,
): user is User {
  return typeof user === "object" && user !== null;
}

export function getEmployeeDisplayName(user?: EmployeeUser | null): string {
  if (user == null) return "بدون نام";
  if (typeof user === "string") {
    const t = user.trim();
    return t || "بدون نام";
  }
  const full = [user.first_name, user.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  if (full) return full;
  if ("name" in user && typeof (user as { name?: string }).name === "string") {
    const n = (user as { name: string }).name.trim();
    if (n) return n;
  }
  return "بدون نام";
}

export function getEmployeeFirstName(user?: EmployeeUser | null): string {
  if (user == null) return "بدون نام";
  if (typeof user === "string") {
    const parts = user.trim().split(/\s+/);
    return parts[0] || "بدون نام";
  }
  return user.first_name?.trim() || getEmployeeDisplayName(user);
}

export function getEmployeeLastName(user?: EmployeeUser | null): string {
  if (user == null) return "";
  if (typeof user === "string") {
    const parts = user.trim().split(/\s+/);
    return parts.slice(1).join(" ");
  }
  return user.last_name?.trim() || "";
}

export function getEmployeePhone(user?: EmployeeUser | null): string {
  if (!isUserObject(user)) return "—";
  return user.phone_number || "—";
}

export function getEmployeeImage(user?: EmployeeUser | null): string | null {
  if (!isUserObject(user)) return null;
  return user.image || null;
}

export function getEmployeeIsActive(user?: EmployeeUser | null): boolean {
  if (!isUserObject(user)) return true;
  return user.is_active !== false;
}

export function getEmployeeIsOwner(user?: EmployeeUser | null): boolean {
  if (!isUserObject(user)) return false;
  return !!user.is_owner;
}

export function getEmployeeIsStaff(user?: EmployeeUser | null): boolean {
  if (!isUserObject(user)) return false;
  return !!user.is_staff;
}

export function getEmployeeUserId(user?: EmployeeUser | null): number | null {
  if (!isUserObject(user)) return null;
  return typeof user.id === "number" ? user.id : null;
}

export function getEmployeeLabel(emp: {
  id: number;
  skill?: string;
  user?: EmployeeUser | null;
}): string {
  const name = getEmployeeDisplayName(emp.user);
  return emp.skill?.trim() ? `${name} — ${emp.skill}` : name;
}
