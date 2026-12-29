import { FormEvent, useMemo, useState } from "react";
import { FiCalendar, FiCheckCircle, FiClock, FiEdit2, FiFilter, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import CustomModal from "../../components/CustomModal/CustomModal";
import PersianDayPicker from "../../components/PersianDayPicker/PersianDayPicker";
import FeatureLocked from "../../components/FeatureLocked/FeatureLocked";
import Loading from "../../components/Loading/Loading";
import { useGetSlots } from "../../hooks/slots/useGetSlots";
import { useAddSlots } from "../../hooks/slots/useAddSlots";
import { useUpdateSlots } from "../../hooks/slots/useUpdateSlots";
import { useRemoveSlots } from "../../hooks/slots/useRemoveSlots";
import { useGetServices } from "../../hooks/services/useGetServices";
import { useHasFeature } from "../../hooks/subscription/useHasFeature";
import { SlotsResponse } from "../../types/slots";
import { formatTime, toPersianLabel } from "../../utils/date";
import { todayIso, toPersianDigits } from "../../utils/jalali";
import { parseApiError } from "../../utils/parseApiError";
import { FEATURE } from "../../constants/featureRoutes";

type Status = "all" | "available" | "unavailable";
type FormValues = { date: string; time: string; service: number; available: boolean };
const blank = (date = todayIso(), service = 0): FormValues => ({ date, service, time: "09:00", available: true });
const surface = "rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800";
const control = "min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-900 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700";
const digit = (n: number | string) => toPersianDigits(String(n));
const statusText = (available: boolean) => available ? "آزاد" : "رزرو شده";

export default function AvailableTimes() {
  const { hasFeature, isLoading: featureLoading } = useHasFeature(FEATURE.services);
  const { data: slots, isPending, isError, error, refetch } = useGetSlots();
  const { data: services, isPending: servicesPending, isError: servicesError, refetch: refetchServices } = useGetServices();
  const add = useAddSlots(), update = useUpdateSlots(), remove = useRemoveSlots();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("all");
  const [serviceFilter, setServiceFilter] = useState(0);
  const [dateFilter, setDateFilter] = useState("");
  const [showFilterCalendar, setShowFilterCalendar] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit" | null>(null);
  const [selected, setSelected] = useState<SlotsResponse | null>(null);
  const [form, setForm] = useState<FormValues>(() => blank());
  const [showCalendar, setShowCalendar] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SlotsResponse | null>(null);
  const [formError, setFormError] = useState("");
  const busy = add.isPending || update.isPending || remove.isPending;
  const serviceNames = useMemo(() => new Map(services?.map(service => [service.id, service.name])), [services]);
  const serviceName = (id: number) => serviceNames.get(id) || "خدمت شماره " + digit(id);
  const counts = useMemo(() => ({
    all: slots?.length || 0,
    available: slots?.filter(slot => slot.is_available).length || 0,
    unavailable: slots?.filter(slot => !slot.is_available).length || 0,
  }), [slots]);
  const groups = useMemo(() => {
    const days = new Map<string, SlotsResponse[]>();
    const rows = [...(slots || [])].filter(slot =>
      (status === "all" || slot.is_available === (status === "available")) &&
      (!serviceFilter || slot.service === serviceFilter) && (!dateFilter || slot.date === dateFilter)
    ).sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time));
    for (const slot of rows) {
      if (!days.has(slot.date)) days.set(slot.date, []);
      days.get(slot.date)!.push(slot);
    }
    return { days: [...days], count: rows.length };
  }, [slots, status, serviceFilter, dateFilter]);
  const resetFilters = () => { setStatus("all"); setServiceFilter(0); setDateFilter(""); setShowFilterCalendar(false); };
  const openAdd = (date = dateFilter || todayIso()) => {
    setSelected(null); setForm(blank(date, serviceFilter)); setShowCalendar(false); setFormError(""); setFormMode("add");
  };
  const openEdit = (slot: SlotsResponse) => {
    const time = formatTime(slot.start_time);
    setSelected(slot); setForm({ date: slot.date, time: /^\d{2}:\d{2}$/.test(time) ? time : "09:00", service: slot.service, available: slot.is_available });
    setShowCalendar(false); setFormError(""); setFormMode("edit");
  };
  const closeForm = () => { if (!busy) { setFormMode(null); setSelected(null); setShowCalendar(false); setFormError(""); } };
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["slots"] });
    void queryClient.invalidateQueries({ queryKey: ["available-times"] });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!form.service || !form.date || !/^([01]\d|2[0-3]):[0-5]\d$/.test(form.time)) {
      setFormError("خدمت، تاریخ و ساعت شروع را کامل انتخاب کنید."); return;
    }
    setFormError("");
    const payload = { service_id: form.service, date: form.date, start_time: form.time + ":00", is_available: form.available };
    const onSuccess = () => {
      invalidate(); toast.success(formMode === "edit" ? "زمان به‌روزرسانی شد" : "زمان ثبت شد");
      setFormMode(null); setSelected(null); setShowCalendar(false);
    };
    const onError = (err: unknown) => setFormError(parseApiError(err));
    if (formMode === "edit" && selected) update.mutate({ id: selected.id, updateSlot: payload }, { onSuccess, onError });
    else if (formMode === "add") add.mutate(payload, { onSuccess, onError });
  };
  const confirmDelete = () => {
    if (!deleteTarget || busy) return;
    remove.mutate(deleteTarget.id, {
      onSuccess: () => { invalidate(); setDeleteTarget(null); toast.success("زمان حذف شد"); },
      onError: err => toast.error(parseApiError(err)),
    });
  };

  if (featureLoading) return <Loading />;
  if (!hasFeature) return <FeatureLocked title="زمان‌های در دسترس در پلن شما فعال نیست" description="برای تعریف و مدیریت زمان‌های رزرو، پلن مناسب را از صفحه پلن‌ها تهیه کنید." />;

  return (
    <section dir="rtl" className="mx-auto w-full max-w-6xl min-w-0 space-y-5 px-1 pb-12 pt-5 text-gray-900 sm:px-2 dark:text-gray-100">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"><FiCalendar size={23} /></div>
          <div className="min-w-0"><h1 className="text-xl font-extrabold sm:text-2xl">زمان‌های در دسترس</h1><p className="mt-1 text-xs leading-6 text-gray-500 sm:text-sm dark:text-gray-400">ساعت‌های قابل رزرو سالن را به تفکیک روز و خدمت مدیریت کنید.</p></div>
        </div>
        <button type="button" className={primary + " w-full shrink-0 sm:w-auto"} onClick={() => openAdd()} disabled={servicesPending || servicesError || !services?.length || busy}><FiPlus size={19} /> افزودن ساعت آزاد</button>
      </header>

      {servicesError && <div role="alert" className={surface + " flex flex-wrap items-center justify-between gap-2 p-4 text-sm text-rose-700 dark:text-rose-300"}>بارگذاری خدمات ناموفق بود. <button className={secondary} onClick={() => refetchServices()}>تلاش مجدد</button></div>}
      {!servicesPending && !servicesError && !services?.length && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">برای ثبت ساعت آزاد ابتدا در بخش <a href="/manage-services" className="font-bold underline">مدیریت خدمات</a> یک خدمت تعریف کنید.</div>}
      {!isPending && !isError && <div className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="خلاصه زمان‌ها">
        {([{ key: "all", label: "همه زمان‌ها", icon: FiCalendar, color: "text-gray-500 dark:text-gray-300" }, { key: "available", label: "آزاد", icon: FiCheckCircle, color: "text-emerald-700 dark:text-emerald-300" }, { key: "unavailable", label: "رزرو شده", icon: FiClock, color: "text-amber-700 dark:text-amber-300" }] as const).map(item => (
          <button type="button" key={item.key} aria-pressed={status === item.key} onClick={() => setStatus(item.key)} className={surface + " min-w-0 p-3 text-start transition hover:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500 sm:p-4 " + (status === item.key ? "ring-2 ring-emerald-600 dark:ring-emerald-400" : "")}>
            <item.icon className={item.color + " mb-2 size-4 sm:size-5"} /><span className="block text-lg font-extrabold tabular-nums sm:text-2xl">{digit(counts[item.key])}</span><span className="mt-1 block text-[11px] leading-5 text-gray-600 sm:text-sm dark:text-gray-300">{item.label}</span>
          </button>
        ))}
      </div>}

      <div className={surface + " space-y-3 p-3 sm:p-4"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold"><FiFilter /> فیلتر زمان‌ها</h2>
          <button type="button" className="inline-flex min-h-10 items-center gap-1 px-2 text-xs font-medium text-emerald-800 hover:underline dark:text-emerald-300" onClick={resetFilters}><FiX /> پاک کردن فیلترها</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block min-w-0 text-xs font-medium text-gray-600 dark:text-gray-300">خدمت<select className={control + " mt-1.5"} aria-label="فیلتر خدمت" value={serviceFilter} onChange={event => setServiceFilter(Number(event.target.value))}><option value={0}>همه خدمات</option>{services?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <div className="min-w-0"><span className="block text-xs font-medium text-gray-600 dark:text-gray-300">تاریخ</span><button type="button" aria-label="فیلتر تاریخ" aria-expanded={showFilterCalendar} className={control + " mt-1.5 flex items-center justify-between"} onClick={() => setShowFilterCalendar(v => !v)}><span>{dateFilter ? toPersianLabel(dateFilter) : "همه تاریخ‌ها"}</span><FiCalendar /></button></div>
        </div>
        {showFilterCalendar && <div className="max-w-sm"><PersianDayPicker variant="inline" value={dateFilter} onChange={setDateFilter} onConfirm={() => setShowFilterCalendar(false)} /></div>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-base font-bold">برنامه زمان‌بندی</h2>
        {!isPending && !isError && <p className="text-xs text-gray-500 dark:text-gray-400">{digit(groups.count)} زمان در {digit(groups.days.length)} روز</p>}
      </div>
      {isError ? <div role="alert" className={surface + " space-y-3 p-6 text-center"}><p className="text-sm text-rose-700 dark:text-rose-300">{parseApiError(error)}</p><button className={secondary} onClick={() => refetch()}>تلاش مجدد</button></div>
        : isPending ? <div className="space-y-3" aria-label="در حال بارگذاری" role="status">{[1, 2, 3].map(n => <div key={n} className={surface + " h-24 animate-pulse bg-gray-100 dark:bg-gray-700"} />)}</div>
        : groups.days.length ? <div className="space-y-4">{groups.days.map(([date, rows]) => (
          <div key={date} className={surface + " overflow-hidden"}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-700 dark:bg-gray-900/30 sm:px-5">
              <h3 className="flex items-center gap-2 text-sm font-bold"><FiCalendar className="text-emerald-700 dark:text-emerald-300" /> <span>{toPersianLabel(date)}</span>{date === todayIso() && <span className="rounded-md bg-emerald-100 px-2 py-1 text-[10px] text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">امروز</span>}</h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">{digit(rows.length)} زمان</span>
            </div>
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">{rows.map(slot => (
              <li key={slot.id} className="flex flex-col gap-3 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="min-w-[78px] shrink-0 rounded-xl bg-gray-100 p-2 text-center dark:bg-gray-700"><span className="block text-base font-extrabold tabular-nums" dir="ltr">{digit(formatTime(slot.start_time))}</span>{slot.end_time && <span className="block text-xs text-gray-500 dark:text-gray-300" dir="ltr">{digit(formatTime(slot.end_time))}</span>}</div>
                  <div className="min-w-0"><p className="break-words text-sm font-semibold">{serviceName(slot.service)}</p><span className={"mt-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium " + (slot.is_available ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" : "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200")}><span className="size-1.5 rounded-full bg-current" />{statusText(slot.is_available)}</span></div>
                </div>
                {slot.is_available && <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0"><button className={secondary + " text-xs"} type="button" disabled={busy || servicesPending || servicesError} onClick={() => openEdit(slot)}><FiEdit2 /> ویرایش ساعت</button><button type="button" className={secondary + " text-rose-700 dark:text-rose-300"} disabled={busy} onClick={() => setDeleteTarget(slot)}><FiTrash2 /> حذف</button></div>}
              </li>
            ))}</ul>
          </div>
        ))}</div> : <div className={surface + " flex flex-col items-center gap-3 px-5 py-10 text-center"}>
          <div className="grid size-14 place-items-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300"><FiCalendar size={25} /></div>
          <h3 className="font-bold">{counts.all ? "زمانی مطابق فیلترها یافت نشد" : "هنوز زمانی ثبت نشده است"}</h3>
          <p className="text-sm leading-6 text-gray-500 dark:text-gray-400">{counts.all ? "فیلترها را تغییر دهید تا زمان‌های دیگر را ببینید." : "اولین ساعت قابل رزرو سالن را ثبت کنید."}</p>
          {counts.all ? <button className={secondary} onClick={resetFilters}>نمایش همه زمان‌ها</button> : <button className={primary} onClick={() => openAdd()} disabled={servicesPending || servicesError || !services?.length}>ثبت اولین ساعت</button>}
        </div>}

      <CustomModal isOpen={formMode !== null} onClose={closeForm} title={formMode === "edit" ? "ویرایش ساعت آزاد" : "افزودن ساعت آزاد"}>
        <form dir="rtl" onSubmit={submit} className="space-y-4 text-gray-900 dark:text-gray-100">
          <p className="text-sm leading-6 text-gray-500 dark:text-gray-400">خدمت، روز و ساعت شروع را مشخص کنید.</p>
          <label className="block text-sm font-medium">خدمت <select aria-label="انتخاب خدمت" required disabled={busy} value={form.service || ""} onChange={e => setForm(v => ({ ...v, service: Number(e.target.value) }))} className={control + " mt-1.5"}><option value="">انتخاب خدمت</option>{services?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <div className="space-y-3">
            <div><span className="text-sm font-medium">تاریخ شمسی</span><button type="button" aria-label="انتخاب تاریخ شمسی" aria-expanded={showCalendar} className={control + " mt-1.5 flex items-center justify-between"} onClick={() => setShowCalendar(v => !v)} disabled={busy}><span>{toPersianLabel(form.date)}</span><FiCalendar /></button></div>
            {showCalendar && <PersianDayPicker variant="inline" value={form.date} onChange={date => setForm(v => ({...v, date}))} onConfirm={() => setShowCalendar(false)} disabled={busy} />}
          </div>
          <fieldset disabled={busy}><legend className="text-sm font-medium">ساعت شروع (۲۴ ساعته)</legend><div className="mt-1.5 grid grid-cols-2 gap-3" dir="ltr">
            <label className="text-xs text-gray-500 dark:text-gray-400"><select className={control + " text-center"} aria-label="ساعت" value={form.time.split(":")[0]} onChange={e => setForm(v => ({...v, time: e.target.value + ":" + v.time.split(":")[1]}))}>{Array.from({length:24},(_,n)=>String(n).padStart(2,"0")).map(n=><option key={n} value={n}>{digit(n)}</option>)}</select><span className="mt-1 block text-center">ساعت</span></label>
            <label className="text-xs text-gray-500 dark:text-gray-400"><select className={control + " text-center"} aria-label="دقیقه" value={form.time.split(":")[1]} onChange={e => setForm(v => ({...v, time: v.time.split(":")[0] + ":" + e.target.value}))}>{Array.from({length:60},(_,n)=>String(n).padStart(2,"0")).map(n=><option key={n} value={n}>{digit(n)}</option>)}</select><span className="mt-1 block text-center">دقیقه</span></label>
          </div></fieldset>
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-600"><div><span className="block text-sm font-semibold">قابل رزرو (آزاد)</span><span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">این ساعت برای رزرو مشتری فعال باشد.</span></div><input type="checkbox" className="size-5 shrink-0 accent-emerald-700" checked={form.available} disabled={busy} onChange={e=>setForm(v=>({...v,available:e.target.checked}))}/></label>
          {formError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{formError}</p>}
          <div className="grid grid-cols-3 gap-2 border-t border-gray-200 pt-4 dark:border-gray-700"><button type="button" className={secondary} onClick={closeForm} disabled={busy}>انصراف</button><button className={primary + " col-span-2"} type="submit" disabled={busy}>{busy ? "در حال ذخیره..." : formMode === "edit" ? "ذخیره تغییرات" : "ثبت ساعت"}</button></div>
        </form>
      </CustomModal>
      <CustomModal isOpen={!!deleteTarget} onClose={() => { if (!busy) setDeleteTarget(null); }} title="حذف ساعت آزاد">
        {deleteTarget && <div dir="rtl" className="space-y-4 text-gray-900 dark:text-gray-100"><p className="text-sm leading-7">ساعت {digit(formatTime(deleteTarget.start_time))} روز {toPersianLabel(deleteTarget.date)} برای «{serviceName(deleteTarget.service)}» حذف شود؟</p><p className="text-xs text-gray-500 dark:text-gray-400">این عمل قابل بازگشت نیست.</p><div className="grid grid-cols-2 gap-2"><button className={secondary} disabled={busy} onClick={() => setDeleteTarget(null)}>انصراف</button><button type="button" className="min-h-11 rounded-xl bg-rose-700 px-3 py-2 text-sm font-bold text-white hover:bg-rose-800 disabled:opacity-50" onClick={confirmDelete} disabled={busy}>{busy ? "در حال حذف..." : "حذف زمان"}</button></div></div>}
      </CustomModal>
    </section>
  );
}
