import DarkModeToggle from "../../components/DarkModeToggle/DarkModeToggle";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { LuBookOpen, LuChevronLeft } from "react-icons/lu";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useUserType } from "../../context/UserTypeContext";
import { useJoinedBusiness } from "../../context/JoinedBusinessContext";
import CustomModal from "../../components/CustomModal/CustomModal";
import { employeePermissionOptions, type EmployeeAppointmentPermission } from "../../types/employees";
import api from "../../utils/api";
import { parseApiError } from "../../utils/parseApiError";

type Status = "confirmed" | "pending" | "canceled";
type Action = "confirm" | "reject" | "cancel";
type Scope = "mine" | "all";
type Assignment = {
  id: number;
  salon_id?: number;
  salon_name: string;
  service_name: string;
  package_name?:string;
  package_position?:number;
  customer_name: string;
  customer_phone?: string;
  employee_name?: string;
  is_assigned_to_me?: boolean;
  date: string;
  start_time: string;
  end_time: string;
  status: Status;
  allowed_actions?: Action[];
};
type Page = { count: number; next: string | null; previous: string | null; results: Assignment[] };
type Access = { salons: { id: number; name: string; appointment_permissions: EmployeeAppointmentPermission[] }[] };

const statusLabel = { confirmed: "تأیید شده", pending: "در انتظار تأیید", canceled: "لغو شده" };
const statusStyle = { confirmed: "bg-emerald-100 text-emerald-800", pending: "bg-amber-100 text-amber-900", canceled: "bg-gray-100 text-gray-700" };
const actionPermission: Record<Action, EmployeeAppointmentPermission> = {
  confirm: "confirm_appointments",
  reject: "reject_appointments",
  cancel: "cancel_confirmed_appointments",
};
const actionLabel: Record<Action,string> = { confirm:"تأیید نوبت", reject:"رد نوبت", cancel:"لغو نوبت" };
const actionDescription: Record<Action,string> = {
  confirm:"درخواست مشتری به نوبت قطعی تبدیل می‌شود.",
  reject:"درخواست مشتری لغو و زمان برای رزروهای بعدی آزاد می‌شود.",
  cancel:"نوبت قطعی لغو و زمان آزاد می‌شود. هماهنگی بازپرداخت احتمالی با مدیر سالن است.",
};
const readableDate = (date: string) => new Date(date + "T00:00:00Z").toLocaleDateString("fa-IR", { dateStyle: "long", timeZone: "UTC" });
const readableTime = (time: string) => time.slice(0, 5).replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export default function EmployeePortal() {
  const { user, logout } = useAuth();
  const { clearUserType } = useUserType();
  const { clearJoinedBusiness } = useJoinedBusiness();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<Scope>("mine");
  const [status, setStatus] = useState<Status | "">("");
  const [selected, setSelected] = useState<{ item: Assignment; action: Action } | null>(null);
  const access = useQuery({
    queryKey: ["employeeAccess", user?.id],
    queryFn: async () => (await api.get<Access>("/reservations/employee/access/")).data,
    retry: false, refetchInterval: 30000,
  });
  const hasAll = access.data?.salons.some(s => s.appointment_permissions.includes("view_all_appointments")) ?? false;
  const effectiveScope = scope === "all" && hasAll ? "all" : "mine";
  const effectivePage = scope !== effectiveScope ? 1 : page;
  const query = useQuery({
    queryKey: ["employeeAssignments", user?.id, effectiveScope, status, effectivePage],
    queryFn: async () => (await api.get<Page>("/reservations/employee/appointments/", { params: { scope: effectiveScope, status: status || undefined, page: effectivePage } })).data,
    retry: false, refetchInterval: 30000,
  });
  const grantsFor = (item: Assignment) =>
    access.isSuccess && !access.isFetching
      ? access.data.salons.find(s => s.id === item.salon_id)?.appointment_permissions ?? []
      : [];
  const visibleItems = (query.data?.results ?? []).filter(item =>
    item.is_assigned_to_me !== false ||
    (effectiveScope === "all" && grantsFor(item).includes("view_all_appointments"))
  );
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["employeeAssignments", user?.id] });
    void client.invalidateQueries({ queryKey: ["employeeAccess", user?.id] });
  };
  const mutation = useMutation({
    mutationFn: async ({ item, action }: { item: Assignment; action: Action }) =>
      (await api.post<Assignment>(`/reservations/employee/appointments/${item.id}/action/`, { action })).data,
    onSuccess: () => { setSelected(null); toast.success("وضعیت نوبت به‌روزرسانی شد."); refresh(); },
    onError: (error) => { setSelected(null); toast.error(parseApiError(error)); refresh(); },
  });
  const signOut = () => {
    logout();
    clearUserType();
    clearJoinedBusiness();
    navigate("/auth", { replace: true });
  };

  return <main dir="rtl" className="h-dvh overflow-y-auto overflow-x-hidden overscroll-contain bg-[#f5f4f0] px-4 py-6 text-gray-900 dark:bg-neutral-950 dark:text-gray-100">
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="rounded-[1.5rem] bg-gradient-to-br from-emerald-950 to-emerald-700 p-6 text-white shadow-lg dark:from-neutral-900 dark:to-neutral-800 dark:ring-1 dark:ring-neutral-700">
        <div className="flex items-center justify-between gap-3"><p className="text-sm opacity-90">پنل کارمند نارژین</p><DarkModeToggle variant="default" /></div>
        <h1 className="mt-2 text-2xl font-bold">سلام، {user?.first_name}</h1>
        <p className="mt-3 text-sm leading-7">برنامه کاری و نوبت‌های سالن، مطابق دسترسی‌هایی که مدیر برای شما فعال کرده است.</p>
      </header>
      <Link to="/help" className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"><LuBookOpen size={21} aria-hidden="true"/></span><span className="min-w-0 flex-1"><span className="block font-bold">آموزش نارژین</span><span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">راهنمای کارمند، نوبت‌ها و سطح دسترسی</span></span><LuChevronLeft aria-hidden="true" className="text-gray-400"/></Link>
      {access.isSuccess && <details className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <summary className="cursor-pointer font-semibold">دسترسی‌های من</summary>
        <div className="mt-3 space-y-3">
          {access.data.salons.map(salon => <div key={salon.id} className="border-t border-neutral-200/80 pt-3 dark:border-neutral-800">
            <h3 className="font-bold text-sm">{salon.name}</h3>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">مشاهده نوبت‌های خودم</span>
              {employeePermissionOptions.filter(p => salon.appointment_permissions.includes(p.key)).map(p =>
                <span key={p.key} className="rounded-full bg-gray-100 px-2 py-1 text-gray-700">{p.label}</span>)}
            </div>
          </div>)}
        </div>
      </details>}
      <section aria-label="برنامه نوبت‌ها" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">نوبت‌های پیش رو</h2>
          <button type="button" className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900" disabled={query.isFetching || access.isFetching} onClick={refresh}>به‌روزرسانی</button>
        </div>
        {hasAll && <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-200 p-1 dark:bg-neutral-800">
          {([{ key:"mine", label:"نوبت‌های من" },{ key:"all", label:"همه نوبت‌های سالن" }] as const).map(tab =>
            <button type="button" key={tab.key} aria-pressed={effectiveScope === tab.key} className={`rounded-lg px-2 py-3 text-xs font-semibold ${effectiveScope===tab.key ? "bg-white text-emerald-800 shadow-sm dark:bg-neutral-900 dark:text-emerald-300" : "text-gray-600 dark:text-gray-200"}`} onClick={()=>{setScope(tab.key);setPage(1);}}>{tab.label}</button>)}
        </div>}
        <div className="flex flex-wrap gap-2">
          {([{key:"",label:"همه وضعیت‌ها"},{key:"pending",label:"در انتظار"},{key:"confirmed",label:"تأیید شده"},{key:"canceled",label:"لغو شده"}] as const).map(tab =>
            <button type="button" key={tab.key} aria-pressed={status===tab.key} className={`rounded-full border px-3 py-2 text-xs ${status===tab.key?"border-emerald-800 bg-emerald-100 text-emerald-800":"border-gray-300 bg-white dark:bg-neutral-900"}`} onClick={()=>{setStatus(tab.key);setPage(1);}}>{tab.label}</button>)}
        </div>
        {query.isLoading && <p role="status" className="py-8 text-center text-sm">در حال دریافت برنامه…</p>}
        {query.isError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{parseApiError(query.error)}</p>}
        {query.isSuccess && visibleItems.length === 0 && <p className="rounded-xl bg-white p-6 text-center dark:bg-neutral-900">در این بخش نوبتی پیدا نشد.</p>}
        {query.isSuccess && visibleItems.map(item => {
          const grants = grantsFor(item);
          const actions = (item.allowed_actions ?? []).filter(action => grants.includes(actionPermission[action]));
          return <article key={item.id} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 break-words font-bold">{item.service_name}</h3>{item.package_name&&<p className="text-xs text-gray-500 dark:text-gray-300">پکیج: {item.package_name} · تصمیم‌گیری با مالک سالن</p>}
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs ${statusStyle[item.status]}`}>{statusLabel[item.status]}</span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{item.salon_name}{effectiveScope==="all" && item.employee_name ? ` · ${item.employee_name}` : ""}</p>
            <p className="text-sm">مشتری: {item.customer_name}</p>
            {item.customer_phone && grants.includes("view_customer_phone") && <p className="text-sm">تماس: <a className="font-semibold text-emerald-700 underline dark:text-emerald-300" href={`tel:${item.customer_phone}`} dir="ltr">{item.customer_phone}</a></p>}
            <p className="rounded-xl bg-neutral-50 p-3 text-sm font-semibold text-emerald-800 dark:bg-neutral-950 dark:text-emerald-200">{readableDate(item.date)}، {readableTime(item.start_time)} تا {readableTime(item.end_time)}</p>
            {!!actions.length && <div className="flex flex-wrap gap-2 border-t border-neutral-200/80 pt-3 dark:border-neutral-800">
              {actions.map(action => <button key={action} type="button" disabled={mutation.isPending || query.isFetching} onClick={()=>setSelected({item,action})} className={`flex-1 rounded-xl px-3 py-3 text-sm font-semibold disabled:opacity-50 ${action==="confirm"?"bg-emerald-700 text-white":"border border-red-300 bg-red-50 text-red-700"}`}>{actionLabel[action]}</button>)}
            </div>}
          </article>;
        })}
        {query.isSuccess && (effectivePage > 1 || query.data.next) && <nav aria-label="صفحه‌های برنامه" className="flex justify-between">
          <button type="button" disabled={effectivePage === 1 || query.isFetching} onClick={() => setPage(p => p - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">قبل</button>
          <button type="button" disabled={!query.data.next || query.isFetching} onClick={() => setPage(p => p + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">بعد</button>
        </nav>}
      </section>
      <button type="button" onClick={signOut} className="w-full rounded-xl border border-red-300 bg-white p-3 font-semibold text-red-700 dark:bg-neutral-900 dark:text-red-400">خروج از حساب</button>
      <CustomModal isOpen={selected !== null} onClose={()=>{if(!mutation.isPending)setSelected(null)}} title={selected ? actionLabel[selected.action] : "تغییر وضعیت نوبت"}>
        {selected && <div className="space-y-4">
          <p className="font-bold">{selected.item.customer_name} · {selected.item.service_name}</p>
          <p className="text-sm leading-7 text-gray-600 dark:text-gray-300">{actionDescription[selected.action]}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="rounded-xl border p-3" disabled={mutation.isPending} onClick={()=>setSelected(null)}>انصراف</button>
            <button type="button" className={`rounded-xl p-3 font-semibold text-white ${selected.action==="confirm"?"bg-emerald-700":"bg-red-700"}`} disabled={mutation.isPending} onClick={()=>mutation.mutate(selected)}>{mutation.isPending?"در حال ثبت…":"تأیید عملیات"}</button>
          </div>
        </div>}
      </CustomModal>
    </div>
  </main>;
}
