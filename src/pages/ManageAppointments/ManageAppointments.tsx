import {paymentText} from "../../utils/booking";
import api from "../../utils/api";
import {useBusinessMe} from "../../hooks/business/useBusinessMe";
import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import {
  LuCalendarDays,
  LuCheck,
  LuPhone,
  LuUser,
  LuX,
  LuClock3,
  LuScissors,
} from "react-icons/lu";
import { Link } from "react-router";
import { FiChevronLeft, FiRefreshCw, FiSettings, FiCalendar } from "react-icons/fi";
import { toPersianDigits } from "../../utils/jalali";
import Button from "../../components/Button/Button";
import { useThemeColor } from "../../context/ThemeColor";
import { useGetBusinessAppointments } from "../../hooks/appointments/useGetBusinessAppointments";
import { useUpdateBusinessAppointment } from "../../hooks/appointments/useUpdateBusinessAppointment";
import { BusinessAppointment } from "../../services/appointments/getBusinessAppointments";
import { toPersianLabel, formatTime } from "../../utils/date";
import { themeText } from "../../utils/themeClasses";
import EmptyState from "../../components/EmptyState/EmptyState";
import { IoCalendarOutline } from "react-icons/io5";
import SearchBar from "../../components/SearchBar/SearchBar";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import Dots from "../../components/Dots/Dots";
import { parseApiError } from "../../utils/parseApiError";

type FilterKey = "today" | "pending" | "confirmed" | "canceled" | "all";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "today", label: "امروز" },
  { key: "pending", label: "در انتظار" },
  { key: "confirmed", label: "تأیید شده" },
  { key: "canceled", label: "رد / لغو" },
  { key: "all", label: "تاریخچه" },
];

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const statusMeta = (status?: string) => {
  switch (status) {
    case "pending":
      return {
        label: "در انتظار تأیید",
        chip: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-neutral-800 dark:text-amber-300",
        bar: "border-s-amber-500 bg-[#fff9ee] dark:bg-[#181818]",
      };
    case "confirmed":
      return {
        label: "تأیید شده",
        chip: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-neutral-800 dark:text-emerald-300",
        bar: "border-s-emerald-600 bg-[#f1faf5] dark:bg-[#181818]",
      };
    case "canceled":
      return {
        label: "لغو / رد شده",
        chip: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-neutral-800 dark:text-rose-300",
        bar: "border-s-rose-500 bg-[#fff5f5] dark:bg-[#181818]",
      };
    default:
      return {
        label: status || "نامشخص",
        chip: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-gray-300",
        bar: "border-s-gray-400 bg-white dark:bg-[#181818]",
      };
  }
};

const ManageAppointments: React.FC = () => {
  const {data:salon, refetch:refreshSalon} = useBusinessMe();
  const [savingMode,setSavingMode] = useState(false);
  const { themeColor } = useThemeColor();
  const [filter, setFilter] = useState<FilterKey>("pending");
  const [dateFilter,setDateFilter]=useState("");
  const [employeeFilter,setEmployeeFilter]=useState("");
  const [showSettings,setShowSettings]=useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 250);

  const {
    data: appointments = [],
    isError,
    isPending,
    error,
    refetch,
    isFetching,
  } = useGetBusinessAppointments();

  const updateMutation = useUpdateBusinessAppointment();

  const employeeOptions=useMemo(()=>[...new Set(appointments.map(a=>a.employee_name).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"fa")),[appointments]);
  const dateOptions=useMemo(()=>{
    const today=todayISO();
    return Array.from({length:5},(_,i)=>{
      const d=new Date(today+"T12:00:00");d.setDate(d.getDate()+i-2);
      const iso=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
      return {iso,label:new Intl.DateTimeFormat("fa-IR",{weekday:"short"}).format(d),day:new Intl.DateTimeFormat("fa-IR",{day:"numeric"}).format(d)};
    });
  },[]);
  const dateScoped=useMemo(()=>appointments.filter(a=>(!dateFilter||a.date===dateFilter)&&(!employeeFilter||a.employee_name===employeeFilter)),[appointments,dateFilter,employeeFilter]);
  const counts=useMemo(()=>({
    today:dateScoped.filter(a=>a.date===todayISO()).length,
    pending:dateScoped.filter(a=>a.status==="pending").length,
    confirmed:dateScoped.filter(a=>a.status==="confirmed").length,
    canceled:dateScoped.filter(a=>a.status==="canceled").length,
    all:dateScoped.length
  }),[dateScoped]);
  const sorted=useMemo(()=>dateScoped.filter(a=>filter==="all"||(filter==="today"?a.date===todayISO():a.status===filter)).slice().sort((a,b)=>b.date.localeCompare(a.date)||a.start_time.localeCompare(b.start_time)),[dateScoped,filter]);

  const handleStatus = async (
    item: BusinessAppointment,
    status: "confirmed" | "canceled",
  ) => {
    if (item.status !== "pending" && !(item.status === "confirmed" && status === "canceled")) {
      toast.error("این تغییر وضعیت مجاز نیست");
      return;
    }
    const toastId = toast.loading(
      status === "confirmed" ? "در حال تأیید..." : "در حال رد...",
    );
    setBusyId(item.id);
    try {
      await updateMutation.mutateAsync({ id: item.id, payload: { status } });
      toast.success(status === "confirmed" ? "نوبت تأیید شد" : "نوبت رد شد", {
        id: toastId,
      });
    } catch (err) {
      toast.error(
        parseApiError(err) ||
          (status === "confirmed" ? "تأیید ناموفق" : "رد ناموفق"),
        { id: toastId },
      );
    } finally {
      setBusyId(null);
    }
  };

  const visibleAppointments = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((item) => {
      const name = (item.customer_name || "").toLowerCase();
      const phone = (item.customer_phone || "").toLowerCase();
      const service = (item.service_name || "").toLowerCase();
      return name.includes(q) || phone.includes(q) || service.includes(q);
    });
  }, [sorted, debouncedSearch]);

  const groups=useMemo(()=>{
    const days=new Map<string,BusinessAppointment[]>();
    for(const a of visibleAppointments){if(!days.has(a.date))days.set(a.date,[]);days.get(a.date)!.push(a);}
    return [...days.entries()];
  },[visibleAppointments]);
  const digit=(n:number|string)=>toPersianDigits(String(n));
  if (isError) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-12 text-center">
        <p className="text-rose-600">خطا در دریافت نوبت‌ها</p>
        <p className="text-xs text-gray-500">{parseApiError(error)}</p>
        <Button type="button" onClick={() => refetch()}>
          تلاش مجدد
        </Button>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Dots />
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto max-w-3xl space-y-4 pb-10">
      <header className="flex items-start justify-between gap-3 px-1">
        <div><p className="text-xs text-neutral-500 dark:text-neutral-400">مدیریت رزروها</p><h1 className="mt-1 text-[1.35rem] font-extrabold text-[#173c34] dark:text-white">برنامه نوبت‌ها</h1></div>
        <button type="button" aria-label="بروزرسانی" onClick={()=>refetch()} disabled={isFetching} className="grid size-11 shrink-0 place-items-center rounded-xl border border-neutral-200 bg-white text-neutral-600 disabled:opacity-50 dark:border-neutral-700 dark:bg-[#181818] dark:text-neutral-200"><FiRefreshCw className={isFetching?"animate-spin":""} size={19}/></button>
      </header>
      <section className="rounded-2xl border border-neutral-200 bg-white p-3 dark:border-neutral-700 dark:bg-[#181818]" aria-label="انتخاب روز نوبت‌ها">
        <div className="grid grid-cols-5 gap-1.5">
          {dateOptions.map(day=>{const active=dateFilter===day.iso||(filter==="today"&&!dateFilter&&day.iso===todayISO());return <button key={day.iso} type="button" aria-pressed={active} aria-label={toPersianLabel(day.iso)} onClick={()=>{setDateFilter(day.iso);if(filter==="today")setFilter("all");}} className={"flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 text-center "+(active?"border-emerald-800 bg-[#155b49] text-white dark:bg-neutral-800 dark:border-emerald-400":"border-neutral-200 text-neutral-800 dark:border-neutral-700 dark:text-neutral-100")}><span className={"text-[10px] "+(active?"text-white/80":"text-neutral-500 dark:text-neutral-400")}>{day.label}</span><strong className="text-lg">{day.day}</strong></button>;})}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[11px] text-neutral-500 dark:text-neutral-400">{dateFilter?toPersianLabel(dateFilter):"همه تاریخ‌ها"} · {digit(dateScoped.length)} نوبت ثبت‌شده</span><button type="button" className="min-h-9 px-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300" onClick={()=>{setDateFilter("");if(filter==="today")setFilter("all");}}>همه تاریخ‌ها</button></div>
      </section>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <label className="min-w-0"><span className="sr-only">فیلتر آرایشگر</span><select aria-label="فیلتر آرایشگر" value={employeeFilter} onChange={e=>setEmployeeFilter(e.target.value)} className="min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-700 dark:border-neutral-700 dark:bg-[#181818] dark:text-neutral-200"><option value="">همه آرایشگران</option>{employeeOptions.map(name=><option key={name}>{name}</option>)}</select></label>
        {salon&&<button type="button" aria-label="تنظیم نحوه تأیید" aria-expanded={showSettings} onClick={()=>setShowSettings(v=>!v)} className="grid size-11 place-items-center rounded-xl border border-neutral-200 bg-white text-emerald-800 dark:border-neutral-700 dark:bg-[#181818] dark:text-emerald-300"><FiSettings size={20}/></button>}
      </div>
      {salon&&showSettings&&<label className="block rounded-2xl border border-neutral-200 bg-white p-4 text-sm dark:border-neutral-700 dark:bg-[#181818]">نحوه تأیید نوبت‌ها
        <select className="primary-input mt-2" value={salon.booking_confirmation_mode ?? "automatic"}
          disabled={savingMode} onChange={async event => {
            setSavingMode(true);
            try {
              await api.patch("/business/"+salon.id+"/",{booking_confirmation_mode:event.target.value});
              await refreshSalon();
              toast.success("نحوه تأیید ذخیره شد");
            } catch(error) { toast.error(parseApiError(error)); }
            finally { setSavingMode(false); }
          }}>
          <option value="automatic">تأیید خودکار نوبت‌ها</option>
          <option value="manual">تأیید دستی توسط مدیر سالن</option>
        </select>
        <p className="mt-2 text-xs leading-6 text-neutral-500 dark:text-neutral-400">{salon.booking_confirmation_mode === "manual" ? "نوبت‌های جدید منتظر بررسی شما می‌مانند." : "نوبت‌های جدید خودکار تأیید می‌شوند."}</p>
      </label>}
      <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="جستجو نام مشتری، موبایل یا سرویس..." resultCount={visibleAppointments.length} totalCount={sorted.length}/>
      <div className="flex flex-wrap gap-1.5" aria-label="وضعیت نوبت‌ها">
        {FILTERS.map(f=>{const active=filter===f.key;return <button key={f.key} type="button" aria-pressed={active} onClick={()=>{setFilter(f.key);if(f.key==="today")setDateFilter("");}} className={"min-h-10 rounded-full border px-3 text-xs font-semibold "+(active?"border-emerald-200 bg-[#e1f1e7] text-emerald-900 dark:border-emerald-500 dark:bg-neutral-800 dark:text-emerald-300":"border-neutral-200 bg-white text-neutral-600 dark:border-neutral-700 dark:bg-[#181818] dark:text-neutral-300")}>{f.label} <span className="ms-0.5 tabular-nums">{digit(counts[f.key])}</span></button>;})}
      </div>
      <div className="flex items-center justify-between px-1"><h2 className="text-base font-extrabold">نوبت‌ها {dateFilter?toPersianLabel(dateFilter):""}</h2><span className="text-xs text-neutral-500 dark:text-neutral-400">{digit(visibleAppointments.length)} مورد</span></div>

      {visibleAppointments.length === 0 ? (
        <EmptyState
          icon={<IoCalendarOutline />}
          title="نوبتی برای نمایش نیست"
          description="وقتی مشتری رزرو کند، نوبت‌ها اینجا نمایش داده می‌شوند."
        />
      ) : (
        <div className="space-y-5">
          {groups.map(([date,items])=><section key={date} className="space-y-2"><h3 className="flex items-center gap-2 px-1 text-xs font-semibold text-neutral-600 dark:text-neutral-300"><FiCalendar size={15}/> {toPersianLabel(date)} <span className="ms-auto text-neutral-500"> {digit(items.length)} نوبت</span></h3>{items.map((item) => {
            const meta = statusMeta(item.status);
            const canAct = busyId == null;
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`min-w-0 rounded-2xl border border-neutral-200 border-s-4 p-3 dark:border-neutral-700 ${meta.bar}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-gray-800 dark:text-white">
                        {item.customer_name || "مشتری"}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.chip}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                      <LuPhone size={13} />
                      <span dir="ltr">{item.customer_phone || "—"}</span>
                    </p>
                  </div>
                  <span className="grid min-h-10 shrink-0 place-items-center rounded-xl bg-white/80 px-2 text-sm font-bold tabular-nums text-neutral-800 dark:bg-neutral-800 dark:text-neutral-100" dir="ltr">{digit(formatTime(item.start_time))}</span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <LuScissors className={themeText[themeColor]} size={16} />
                    {item.service_name || "سرویس"}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <LuUser className={themeText[themeColor]} size={16} />
                    {item.employee_name || "آرایشگر"}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <LuCalendarDays
                      className={themeText[themeColor]}
                      size={16}
                    />
                    {toPersianLabel(item.date) || item.date || "—"}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <LuClock3 className={themeText[themeColor]} size={16} />
                    {formatTime(item.start_time)}
                    {item.end_time ? ` – ${formatTime(item.end_time)}` : ""}
                  </div>
                </div>

                {paymentText(item)&&<p className="mt-2 text-xs text-neutral-600 dark:text-neutral-300">{paymentText(item)}</p>}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-neutral-200 pt-2 dark:border-neutral-700"><span className="text-xs text-neutral-500 dark:text-neutral-400">{item.duration_minutes ? digit(item.duration_minutes)+" دقیقه" : "#"+digit(item.id)}</span><Link to={`/owner-appointment/${item.id}`} aria-label={`جزئیات نوبت ${item.id}`} className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">جزئیات <FiChevronLeft/></Link></div>
                {item.status !== "canceled" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {item.status === "pending" && (
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => handleStatus(item, "confirmed")}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 sm:flex-none"
                    >
                      <LuCheck size={16} /> تأیید
                    </button>)}
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => { if (window.confirm("نوبت لغو شود؟")) void handleStatus(item, "canceled"); }}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-rose-300 sm:flex-none"
                    >
                      <LuX size={16} /> {item.status === "confirmed" ? "لغو" : "رد"}
                    </button>
                  </div>
                )}
              </motion.article>
            );
          })}</section>)}
        </div>
      )}
    </div>
  );
};

export default ManageAppointments;
