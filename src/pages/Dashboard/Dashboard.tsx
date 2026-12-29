import { paymentText, schedule } from "../../utils/booking";
import React, { useMemo } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  LuNotebookText,
  LuUsers,
  LuCircleAlert,
} from "react-icons/lu";
import {
  MdOutlineEventAvailable,
  MdPeopleOutline,
  MdWarningAmber,
} from "react-icons/md";
import { GrLineChart } from "react-icons/gr";
import { FiArrowUpRight, FiCalendar, FiClock, FiLock, FiScissors, FiUsers, FiCreditCard } from "react-icons/fi";
import { useFeatures } from "../../hooks/subscription/useFeature";
import { getFeatureKeyForPath } from "../../constants/featureRoutes";
import { toPersianDigits } from "../../utils/jalali";
import { HiArrowLeft } from "react-icons/hi";

import { useGetDashboardToday } from "../../hooks/dashboard/useGetDashboardToday";
import { ThemeColorName, useThemeColor } from "../../context/ThemeColor";
import { useAcl } from "../../context/AclContext";
import {
  DashboardResponse,
  AdminDashboardResponse,
  UserDashboardResponse,
} from "../../types/dashboard";
import Dots from "../../components/Dots/Dots";
import { useGetEmployees } from "../../hooks/employees/useGetEmployees";
import {
  getEmployeeDisplayName,
  getEmployeePhone,
} from "../../types/employees";
import { useBusinessMe } from "../../hooks/business/useBusinessMe";
import {
  themeText,
  themeBgSoft,
  themeBgSolid,
  themeBarFill,
} from "../../utils/themeClasses";
import { SalonQrCard } from "../../components/SalonQrCard/SalonQrCard";

/* -------------------------------------------------------------------------- */
/* Shared design tokens                                                       */
/* -------------------------------------------------------------------------- */

const cardBase =
  "rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-neutral-700 dark:bg-[#181818]";

const interactive =
  "transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.99] motion-reduce:transform-none";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const isAdminDashboard = (
  d: DashboardResponse | undefined,
): d is AdminDashboardResponse => d?.type === "admin";

const isUserDashboard = (
  d: DashboardResponse | undefined,
): d is UserDashboardResponse => d?.type === "user";

const formatMoney = (v: number) =>
  `${Number(v || 0).toLocaleString("fa-IR")} تومان`;

const statusMeta = (status: string) => {
  switch (status) {
    case "pending":
      return {
        chip: "bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
      };
    case "confirmed":
    case "completed":
      return {
        chip: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
      };
    case "cancelled":
    case "canceled":
      return {
        chip: "bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
      };
    default:
      return {
        chip: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
      };
  }
};

/* -------------------------------------------------------------------------- */
/* Primitives                                                                 */
/* -------------------------------------------------------------------------- */

const Card: React.FC<{
  className?: string;
  as?: "div" | "span";
  children: React.ReactNode;
}> = ({ className = "", as: Tag = "div", children }) => (
  <Tag className={`${cardBase} ${className}`}>{children}</Tag>
);

const SectionTitle: React.FC<{
  children: React.ReactNode;
  action?: React.ReactNode;
}> = ({ children, action }) => (
  <div className="col-span-full mt-5 flex items-end justify-between gap-2">
    <h3 className="truncate text-lg font-bold text-gray-900 dark:text-white">
      {children}
    </h3>
    {action}
  </div>
);

const StatCard: React.FC<{
  label: React.ReactNode;
  icon: React.ReactNode;
  className?: string;
}> = ({ label, icon, className = "col-span-full" }) => (
  <Card className={`relative overflow-hidden p-4 ${className}`}>
    <div className="absolute left-3 top-3 opacity-40">{icon}</div>
    <div className="truncate pr-1 text-base font-semibold text-gray-800 dark:text-gray-100">
      {label}
    </div>
  </Card>
);

const StatusChip: React.FC<{ status: string; label?: string }> = ({
  status,
  label,
}) => (
  <span
    aria-label={`وضعیت: ${label ?? status}`}
    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta(status).chip}`}
  >
    {label ?? status}
  </span>
);

/* -------------------------------------------------------------------------- */
/* Empty state                                                                */
/* -------------------------------------------------------------------------- */

const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  action?: React.ReactNode;
}> = ({ icon, title, action }) => (
  <div className="col-span-full rounded-2xl border border-dashed border-gray-200 bg-white py-8 text-center dark:border-neutral-700 dark:bg-[#181818]">
    {icon}
    <p className="mt-2 text-sm text-gray-500">{title}</p>
    {action}
  </div>
);

/* -------------------------------------------------------------------------- */
/* Admin (owner)                                                              */
/* -------------------------------------------------------------------------- */

const AdminDashboardView: React.FC<{
  data: AdminDashboardResponse;
  themeColor: ThemeColorName;
}> = ({ data, themeColor }) => {
  const { data: employees, isPending: employeesLoading, isError: employeesError } = useGetEmployees();
  const { data: business } = useBusinessMe();
  const { hasFeature, isLocked, panelOk } = useFeatures();
  const employeeList = employees ?? [];
  const tc = themeColor;
  // API exposes overlapping 1-, 7- and 30-day totals, not a daily history.
  // Show those real values as a comparison; do not invent a daily trend.
  const income = data.income;
  const bars = useMemo(() => {
    if (!income) return [];
    const amounts = [
      { label: "امروز", value: Number(income.today) },
      { label: "۷ روز اخیر", value: Number(income.week) },
      { label: "۳۰ روز اخیر", value: Number(income.month) },
    ].filter(item => Number.isFinite(item.value));
    const max = Math.max(1, ...amounts.map(item => item.value));
    return amounts.map(item => ({ ...item, percent: Math.max(0, item.value / max * 100) }));
  }, [income]);
  const pendingCount = data.appointments?.filter(a => a.status === "pending").length ?? 0;
  const todayLabel = new Intl.DateTimeFormat("fa-IR", {timeZone:"Asia/Tehran", weekday:"long", day:"numeric", month:"long"}).format(new Date());
  const digits = (value: number | string) => toPersianDigits(String(value));
  const links = [
    {to:"/manage-appointments", label:"نوبت‌ها", icon:FiCalendar, tone:"bg-emerald-100 text-emerald-800 dark:bg-neutral-800 dark:text-emerald-300"},
    {to:"/available-times", label:"زمان آزاد", icon:FiClock, tone:"bg-sky-100 text-sky-800 dark:bg-neutral-800 dark:text-sky-300"},
    {to:"/manage-services", label:"خدمات", icon:FiScissors, tone:"bg-violet-100 text-violet-800 dark:bg-neutral-800 dark:text-violet-300"},
    {to:"/manual-payments", label:"مالی", icon:FiCreditCard, tone:"bg-amber-100 text-amber-800 dark:bg-neutral-800 dark:text-amber-300"},
    {to:"/manage-employees", label:"آرایشگران", icon:FiUsers, tone:"bg-emerald-100 text-emerald-800 dark:bg-neutral-800 dark:text-emerald-300"},
  ];
  return <>
    <header className="col-span-full flex min-w-0 items-center justify-between gap-3 px-1 pt-1">
      <div className="min-w-0"><p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{todayLabel}</p><h1 className="mt-1 text-[1.35rem] font-extrabold leading-9 text-[#173c34] dark:text-white">روز بخیر، مدیر سالن</h1>{business?.name&&<p className="truncate text-xs text-neutral-500 dark:text-neutral-400">{business.name}</p>}</div>
      {business?.is_active===true&&<span className="shrink-0 rounded-full border border-emerald-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-emerald-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-emerald-300">● سالن فعال</span>}
    </header>
    <section aria-label="درآمد کلی سالن" className="col-span-full space-y-2.5 overflow-hidden rounded-[1.4rem] border border-[#175746] bg-gradient-to-br from-[#082d27] via-[#114b3e] to-[#176151] p-4 text-white shadow-[0_8px_24px_rgba(16,79,64,.13)] dark:border-neutral-700 dark:from-[#171717] dark:via-[#161616] dark:to-[#101010] dark:shadow-none">
      <div className="flex items-start justify-between gap-2"><p className="text-sm font-medium text-emerald-100 dark:text-neutral-300">درآمد ۷ روز اخیر</p><span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] text-white">۷ روز اخیر</span></div>
      {income && Number.isFinite(Number(income.week))?<h2 className="nr-income-number break-words font-extrabold tabular-nums">{Number(income.week).toLocaleString("fa-IR")} <span className="text-xs font-normal text-emerald-100 dark:text-neutral-300">تومان</span></h2>:<p className="text-sm text-white/80">اطلاعات درآمد در دسترس نیست.</p>}
      <div className="grid grid-cols-2 gap-2">
        {([{label:"امروز",value:income?.today},{label:"۳۰ روز اخیر",value:income?.month}]).map(item=><div key={item.label} className="min-w-0 rounded-xl border border-white/15 bg-white/[.07] px-3 py-2"><p className="text-[11px] text-emerald-100 dark:text-neutral-300">{item.label}</p><strong className="mt-1 block break-words text-sm tabular-nums">{item.value!==undefined ? formatMoney(item.value) : "—"}</strong></div>)}
      </div>
      <Link to="/manual-payments" className="inline-flex min-h-7 items-center gap-1 text-xs font-medium text-emerald-100 dark:text-emerald-300">مدیریت پرداخت‌ها <FiArrowUpRight/></Link>
      <p className="text-[10px] leading-4 text-white/75">بر اساس مبالغ تأییدشدهٔ داشبورد. کیف پول و پرداخت آنلاین فعال نیست.</p>
    </section>
    <SectionTitle>عملیات سریع</SectionTitle>
    <div className="col-span-full grid grid-cols-4 gap-2">
      {links.slice(0,4).map(({to,label,icon:Icon,tone})=>{const key=getFeatureKeyForPath(to);const locked=!!key&&(!panelOk||!hasFeature(key)||isLocked(key));return <Link key={to} to={locked?"/plans":to} state={locked?{from:to,reason:"feature_locked"}:undefined} aria-label={label+(locked?"، نیاز به ارتقای پلن":"")} className={cardBase+" relative flex min-h-20 min-w-0 flex-col items-center justify-center gap-2 p-2 text-center text-[11px] font-semibold "+focusRing}><span className={"grid size-9 place-items-center rounded-xl "+tone}><Icon size={19}/></span><span>{label}</span>{locked&&<FiLock className="absolute left-1.5 top-1.5 text-amber-700 dark:text-amber-300" size={11}/>}</Link>;})}
    </div>
    <div className="col-span-full grid grid-cols-3 gap-2">
      {[
        {label:"نوبت امروز", value:digits(data.today_appointments), Icon:FiCalendar, tone:"text-emerald-800 bg-emerald-100 dark:text-emerald-300 dark:bg-neutral-800"},
        {label:"منتظر (اخیر)", value:digits(pendingCount), Icon:FiClock, tone:"text-amber-800 bg-amber-100 dark:text-amber-300 dark:bg-neutral-800"},
        {label:"آرایشگر", value:employeesLoading?"…":employeesError?"—":digits(employeeList.length), Icon:FiUsers, tone:"text-violet-800 bg-violet-100 dark:text-violet-300 dark:bg-neutral-800"},
      ].map(({label,value,Icon,tone})=><div key={label} className={cardBase+" min-w-0 p-3"}><span className={"grid size-9 place-items-center rounded-xl "+tone}><Icon size={18}/></span><strong className="mt-2 block break-words text-xl font-extrabold text-[#173c34] dark:text-white">{value}</strong><p className="mt-1 text-[10px] leading-5 text-neutral-500 dark:text-neutral-400">{label}</p></div>)}
    </div>
    {pendingCount>0&&<Link to="/manage-appointments" className="col-span-full flex min-h-14 items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs font-semibold text-amber-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-amber-300"><span>{digits(pendingCount)} نوبت در فهرست اخیر نیاز به بررسی دارد.</span><HiArrowLeft className="shrink-0" size={16}/></Link>}
    <SectionTitle action={<Link to="/manage-appointments" className={themeText[tc]+" text-xs font-semibold"}>همه رزروها</Link>}>رزروهای اخیر</SectionTitle>
    {!data.appointments?.length&&<EmptyState title="هنوز رزروی ثبت نشده است."/>}
    {data.appointments?.slice(0,8).map(a=><Link key={a.id} to="/manage-appointments" className={cardBase+" col-span-full flex min-w-0 items-center gap-3 p-3 "+focusRing}>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-neutral-800 dark:text-emerald-300"><FiCalendar size={20}/></span>
      <div className="min-w-0 flex-1"><h4 className="break-words text-sm font-bold">{a.service?.name||"سرویس"}</h4>{a.employee_name&&<p className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">{a.employee_name}</p>}<p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{schedule(a)}</p></div>
      <StatusChip status={a.status} label={a.get_status||a.status}/>
    </Link>)}
    <SectionTitle>نمودار درآمد</SectionTitle>
    <Card className="col-span-full p-4">
      <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2 font-semibold"><GrLineChart className={themeText[tc]}/> مقایسهٔ بازه‌ها</div>{bars.every(bar=>bar.value===0)&&<span className="text-[11px] text-neutral-500 dark:text-neutral-400">هنوز درآمدی ثبت نشده</span>}</div>
      <div className="mt-4 space-y-4" role="img" aria-label="مقایسه درآمد واقعی امروز، هفت روز و سی روز اخیر">
        {bars.map(bar=><div key={bar.label}><div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs"><span className="font-medium text-neutral-600 dark:text-neutral-300">{bar.label}</span><strong className="tabular-nums">{formatMoney(bar.value)}</strong></div><div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"><div className="h-full rounded-full bg-gradient-to-l from-[#0a5946] to-[#76bf9c] dark:from-emerald-700 dark:to-emerald-300" style={{width:bar.percent+"%"}}/></div></div>)}
      </div>
      <p className="mt-3 text-[10px] leading-5 text-neutral-500 dark:text-neutral-400">این بازه‌ها همپوشانی دارند؛ نمودار روند روزانه نیست.</p>
    </Card>
    <div className="col-span-full grid grid-cols-2 gap-2"><Card className="p-3"><p className="text-xs text-neutral-500 dark:text-neutral-400">همه رزروها</p><strong className="mt-1 block text-xl font-extrabold">{digits(data.total_appointments)}</strong></Card><Card className="p-3"><p className="text-xs text-neutral-500 dark:text-neutral-400">مشتریان فعال</p><strong className="mt-1 block text-xl font-extrabold">{digits(data.active_users)}</strong></Card></div>
    <SalonQrCard code={business?.random_code} name={business?.name} themeColor={tc}/>
    <SectionTitle action={<Link to="/manage-employees" className={themeText[tc]+" flex items-center gap-1 text-xs font-semibold"}>مدیریت <HiArrowLeft/></Link>}>آرایشگران سالن</SectionTitle>
    {employeesLoading&&<p role="status" className="col-span-full p-4 text-center text-sm text-neutral-500">در حال دریافت فهرست آرایشگران…</p>}
    {employeesError&&<p role="alert" className="col-span-full p-4 text-center text-sm text-rose-700 dark:text-rose-300">بارگذاری آرایشگران ناموفق بود.</p>}
    {!employeesLoading&&!employeesError&&!employeeList.length&&<EmptyState icon={<LuUsers size={30} className="mx-auto text-neutral-400"/>} title="هنوز آرایشگری اضافه نشده" action={<Link to="/manage-employees" className={themeText[tc]+" mt-3 inline-block text-sm font-semibold"}>افزودن آرایشگر</Link>}/>}
    {employeeList.slice(0,6).map(emp=><Card key={emp.id} className="col-span-full flex min-w-0 items-center gap-3 p-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-800 dark:bg-neutral-800 dark:text-violet-300"><MdPeopleOutline size={22}/></span><div className="min-w-0 flex-1"><h4 className="truncate text-sm font-bold">{getEmployeeDisplayName(emp.user)}</h4><p className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">{emp.skill?.trim()||"بدون مهارت"}</p><p className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400" dir="ltr">{getEmployeePhone(emp.user)}</p></div><Link to="/manage-employees" className={themeText[tc]+" shrink-0 text-xs font-semibold"}>جزئیات</Link></Card>)}
  </>;
};

/* -------------------------------------------------------------------------- */
/* Customer                                                                   */
/* -------------------------------------------------------------------------- */

const UserDashboardView: React.FC<{
  data: UserDashboardResponse;
  themeColor: ThemeColorName;
}> = ({ data, themeColor }) => {
  const next = data.next_appointment;
  const tc = themeColor;

  return (
    <>
      {data.unpaid_reminder && (
        <div className="col-span-full flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-900/30">
          <MdWarningAmber
            size={22}
            className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
          />
          <div className="min-w-0">
            <p className="font-semibold text-amber-800 dark:text-amber-200">
              پرداخت ناقص
            </p>
            <p className="text-sm text-amber-800 dark:text-amber-200">
              یک یا چند رزرو هنوز پرداخت نشده است.
            </p>
            <Link
              to="/submit-manual-payment"
              className={`mt-2 inline-flex items-center gap-1 text-sm font-medium text-amber-800 underline hover:opacity-80 dark:text-amber-200 ${focusRing}`}
            >
              مدیریت فیش‌ها <HiArrowLeft size={14} />
            </Link>
          </div>
        </div>
      )}

      {next ? (
        <Link
          to={`/view-appointment/${next.id}`}
          className={`col-span-full block rounded-2xl p-5 text-white shadow-lg hover:shadow-xl ${themeBgSolid[tc]} ${interactive} ${focusRing}`}
        >
          <div className="mb-2 flex items-center gap-2 text-white/90">
            <MdOutlineEventAvailable size={20} />
            <span className="text-sm font-medium">نوبت بعدی</span>
          </div>
          <h4 className="truncate text-xl font-bold">
            {next.service?.name ?? "سرویس"}
          </h4>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-white/90">
            <span>{schedule(next)}</span>
              {next.employee_name && (
              <span className="truncate">{next.employee_name}</span>
            )}
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium">
              {next.get_status || next.status}
            </span>
          </div>
          {next.status === "pending" && (
            <p className="mt-2 text-xs text-white/80">
              در انتظار تأیید سالن — بعد از تأیید، وضعیت به «تأیید شده» تغییر
              می‌کند.
            </p>
          )}
        </Link>
      ) : (
        <Card className="col-span-full p-6 text-center">
          <p className="font-medium text-gray-600 dark:text-gray-300">
            نوبت فعالی ندارید
          </p>
          <Link
            to="/reserve"
            className={`mt-3 inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 ${themeBgSolid[tc]} ${interactive} ${focusRing}`}
          >
            رزرو نوبت جدید
          </Link>
        </Card>
      )}

      <StatCard
        className="col-span-full"
        icon={<LuNotebookText size={22} className={themeText[tc]} />}
        label={
          <>
            مجموع رزروها:{" "}
            <span className="text-gray-500">{data.total_appointments}</span>
          </>
        }
      />

      <SectionTitle
        action={
          <Link
            to="/appointments-list"
            className={`shrink-0 text-sm font-semibold hover:opacity-70 ${themeText[tc]} ${focusRing}`}
          >
            همه رزروها
          </Link>
        }
      >
        آخرین رزروها
      </SectionTitle>

      {!data.last_appointments?.length && (
        <div className="col-span-full py-6 text-center text-sm text-gray-500">
          هنوز رزروی ثبت نکرده‌اید.
        </div>
      )}

      {data.last_appointments?.map((a) => (
        <Link
          key={a.id}
          to={`/view-appointment/${a.id}`}
          className={`col-span-full p-4 ${cardBase} ${interactive} ${focusRing}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
              {a.service?.name ?? "سرویس"}
            </span>
            <StatusChip status={a.status} label={a.get_status || a.status} />
          </div>
          <div className="mt-2 space-y-1 text-sm text-gray-800 dark:text-gray-100">
            <p>{schedule(a)}</p>
            {a.payment_status && <p>{paymentText(a)}</p>}
          </div>
          {a.employee_name && (
            <p className="mt-1 truncate text-xs text-gray-500">
              {a.employee_name}
            </p>
          )}
        </Link>
      ))}
    </>
  );
};

/* -------------------------------------------------------------------------- */
/* Owner fallback                                                             */
/* -------------------------------------------------------------------------- */

const OwnerLimitedDashboard: React.FC<{ themeColor: ThemeColorName }> = ({
  themeColor,
}) => {
  const { data: business } = useBusinessMe();
  const tc = themeColor;

  return (
    <div className="col-span-full space-y-4">
      <SalonQrCard
        code={business?.random_code}
        name={business?.name}
        themeColor={tc}
      />

      <div
        className={`rounded-2xl border border-gray-100 p-5 shadow-sm dark:border-gray-700 ${themeBgSoft[tc]}`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${themeBgSoft[tc]} ${themeText[tc]}`}
          >
            <LuCircleAlert size={20} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-800 dark:text-white">
              گزارش‌های کامل در حال آماده‌سازی است
            </p>
            <p className="mt-1.5 text-sm leading-6 text-gray-600 dark:text-gray-300">
              پنل مدیریت فعال است. فعلاً از میانبرهای زیر سالن را مدیریت کنید.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { to: "/manage-employees", label: "آرایشگران" },
          { to: "/manage-services", label: "خدمات" },
          { to: "/available-times", label: "زمان‌ها" },
          { to: "/manage-appointments", label: "رزروها" },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`rounded-xl p-4 text-center text-sm font-medium text-gray-700 dark:text-gray-200 ${cardBase} ${interactive} ${focusRing}`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

const Dashboard: React.FC = () => {
  const {
    data: dashboardData,
    error,
    isError,
    isPending,
    isFetching,
  } = useGetDashboardToday();

  const { themeColor } = useThemeColor();
  const {
    role,
    isLoading: aclLoading,
    isBusinessOwner,
    isOwner,
    isSuperuser,
  } = useAcl();

  // اول نقش را مشخص کن، بعد subscription را فقط برای مالک بگیر
  const isOwnerClient =
    isBusinessOwner || isOwner || isSuperuser || role === "admin";

  if (isPending || aclLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Dots />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-4 text-center"
      >
        <p className="font-medium text-rose-500">خطا در دریافت داشبورد</p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {(error as Error)?.message ?? "لطفاً دوباره تلاش کنید."}
        </p>
      </div>
    );
  }

  const apiIsAdmin = isAdminDashboard(dashboardData);
  const apiIsUser = isUserDashboard(dashboardData);

  const showAdminFull = isOwnerClient && apiIsAdmin;
  const showAdminLimited = isOwnerClient && !apiIsAdmin;
  const showUser = !isOwnerClient && apiIsUser;

  return (
    <div className="relative pb-8">
      {isFetching && !isPending && (
        <div
          className={`absolute left-0 right-0 top-0 h-0.5 animate-pulse opacity-50 ${themeBarFill[themeColor]}`}
          aria-hidden="true"
        />
      )}

      <motion.div
        className="grid grid-cols-12 gap-3"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        {!showAdminFull&&<h3 className="col-span-full mt-2 truncate text-xl font-bold text-gray-900 dark:text-white">{isOwnerClient ? "گزارشات کسب‌وکار" : "داشبورد من"}</h3>}

        {showAdminFull && (
          <AdminDashboardView
            data={dashboardData as AdminDashboardResponse}
            themeColor={themeColor}
          />
        )}

        {showAdminLimited && <OwnerLimitedDashboard themeColor={themeColor} />}

        {showUser && (
          <UserDashboardView
            data={dashboardData as UserDashboardResponse}
            themeColor={themeColor}
          />
        )}

        {!showAdminFull && !showAdminLimited && !showUser && (
          <div className="col-span-full py-10 text-center text-gray-500">
            داده‌ای برای نمایش وجود ندارد.
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Dashboard;
