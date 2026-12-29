import {useState} from "react";
import {useNavigate,useParams} from "react-router";
import {useMutation,useQuery,useQueryClient} from "@tanstack/react-query";
import toast from "react-hot-toast";
import {LuCalendarClock,LuStore} from "react-icons/lu";
import {useGetPackageById} from "../../hooks/packages/useGetPackageById";
import {useJoinedBusiness} from "../../context/JoinedBusinessContext";
import {useUserType} from "../../context/UserTypeContext";
import {useThemeColor} from "../../context/ThemeColor";
import {mediaUrl,themeText,themeBgSoft} from "../../utils/themeClasses";
import {todayIso} from "../../utils/jalali";
import {duration,persian,type PackageBookingOption} from "../../utils/booking";
import {parseApiError} from "../../utils/parseApiError";
import {bookPackage,getPackageOptions} from "../../services/packages/booking";
import Button from "../../components/Button/Button";
import Loading from "../../components/Loading/Loading";
import PersianDayPicker from "../../components/PersianDayPicker/PersianDayPicker";
import PackageSchedule from "../../components/PackageSchedule/PackageSchedule";

export default function PackagesInfo(){
  const {id}=useParams<{id:string}>();
  const packageId=Number(id);
  const {data:pkg,isPending,isError}=useGetPackageById(packageId);
  const {joinedBusiness,isReady}=useJoinedBusiness();
  const {userType,isReady:roleReady}=useUserType();
  const {themeColor}=useThemeColor();
  const [day,setDay]=useState(todayIso());
  const [selectedId,setSelectedId]=useState<number|null>(null);
  const navigate=useNavigate(), qc=useQueryClient();
  const code=(pkg?.business?.random_code||"").trim();
  const joined=!!joinedBusiness?.random_code && joinedBusiness.random_code===code;
  const canBook=!!pkg && !!code && joined && isReady && roleReady && userType==="customer";
  const key=["package-options",code,packageId,day];
  const options=useQuery({queryKey:key,queryFn:()=>getPackageOptions(code,packageId,day),enabled:canBook,staleTime:0,retry:false});
  const selected=options.data?.find(x=>x.slot_ids[0]===selectedId);
  const mutation=useMutation({mutationFn:(option:PackageBookingOption)=>bookPackage(code,packageId,option),
    onSuccess:(booking)=>{
      toast.success("کل پکیج با موفقیت رزرو شد.");
      for(const q of ["appointments","appointment","dashboard-today","available-times","package-options","notifications"]) void qc.invalidateQueries({queryKey:[q]});
      navigate(`/view-appointment/${booking.id}`,{replace:true});
    },
    onError:(err)=>{toast.error(parseApiError(err));setSelectedId(null);void qc.invalidateQueries({queryKey:key});}
  });
  if(isPending||!isReady||!roleReady)return <Loading/>;
  if(isError||!pkg)return <div className="space-y-4 p-6 text-center"><p>پکیج یافت نشد.</p><Button type="button" onClick={()=>navigate(-1)}>بازگشت</Button></div>;
  const price=Number(pkg.total_price);
  return <section className="mx-auto max-w-lg space-y-4 pb-10" dir="rtl">
    <button type="button" onClick={()=>navigate(-1)} className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">بازگشت</button>
    <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <img className="aspect-video w-full object-cover" alt={pkg.name} src={pkg.image?mediaUrl(pkg.image):"/images/no-image.jpg"}/>
      <div className="space-y-3 p-5"><p className="text-xs text-gray-500">پکیج خدمات سالن · {pkg.business?.name}</p>
      <h1 className="text-xl font-bold text-gray-900 dark:text-white">{pkg.name}</h1>
      {pkg.desc&&<p className="whitespace-pre-line text-sm text-gray-600 dark:text-gray-300">{pkg.desc}</p>}
      <p className={`text-2xl font-extrabold ${themeText[themeColor]}`}>{Number.isFinite(price)?price.toLocaleString("fa-IR"):"—"} تومان</p></div>
    </div>
    <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"><h2 className="font-bold">خدمات پکیج، به ترتیب اجرا</h2>
      <ol className="space-y-2">{pkg.services.map((s,i)=><li key={s.id} className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm dark:border-gray-700 dark:bg-gray-800"><span className="min-w-0 break-words">{persian(String(i+1))}. {s.name}</span><span className="shrink-0 text-xs text-gray-500 dark:text-gray-300">{duration(s.duration)}</span></li>)}</ol>
    </section>
    {userType==="customer" && !joined ? <div className="rounded-2xl border p-4 text-center"><LuStore className="mx-auto"/><p className="my-3 text-sm">برای رزرو این پکیج، ابتدا به سالن ارائه‌دهنده متصل شوید.</p><Button type="button" onClick={()=>navigate("/join-salon")}>انتخاب سالن</Button></div> : null}
    {canBook&&<>
      <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 font-bold"><LuCalendarClock/> انتخاب تاریخ و ساعت شروع</h2>
        <p className="text-xs leading-6 text-gray-500 dark:text-gray-400">همه خدمات پکیج باید در همان روز، پشت‌سرهم و بدون تداخل زمانی قابل انجام باشند.</p>
        <PersianDayPicker variant="inline" label="تاریخ رزرو پکیج" value={day} min={todayIso()} clearable={false} onChange={(v)=>{if(v){setDay(v);setSelectedId(null);}}}/>
        {options.isFetching ? <p role="status" className="py-4 text-center text-sm">در حال بررسی ساعت‌های آزاد…</p> : options.isError ? <div className="space-y-2"><p role="alert" className="text-sm text-red-600">{parseApiError(options.error)}</p><Button type="button" onClick={()=>options.refetch()}>تلاش مجدد</Button></div> :
          !options.data?.length ? <p className="rounded-xl bg-gray-50 p-4 text-sm dark:bg-gray-700">در این تاریخ زمان پیوسته برای همه خدمات وجود ندارد. روز دیگری انتخاب کنید.</p> :
          <div className="grid grid-cols-1 gap-2 min-[350px]:grid-cols-2">{options.data.map(o=><button type="button" key={o.slot_ids[0]} aria-pressed={selectedId===o.slot_ids[0]} onClick={()=>setSelectedId(o.slot_ids[0])} className={`rounded-xl border p-3 text-sm font-semibold ${selectedId===o.slot_ids[0]?`${themeBgSoft[themeColor]} ${themeText[themeColor]} border-current`:"border-gray-200 dark:border-gray-600"}`}>{persian(o.start_time.slice(0,5))} تا {persian(o.end_time.slice(0,5))}</button>)}</div>}
      </section>
      {selected&&<><PackageSchedule services={selected.services}/><section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"><div className="mb-3 flex justify-between gap-4"><span>مبلغ کل پکیج</span><strong className={themeText[themeColor]}>{Number(selected.total_price).toLocaleString("fa-IR")} تومان</strong></div><p className="mb-3 text-xs leading-6 text-gray-500">یک رزرو واحد ثبت می‌شود. در صورت نیاز به پرداخت، فیش کارت‌به‌کارت را از صفحه جزئیات همان رزرو ثبت کنید.</p><Button type="button" disabled={mutation.isPending||options.isFetching} onClick={()=>mutation.mutate(selected)}>{mutation.isPending?"در حال ثبت…":"رزرو کامل پکیج"}</Button></section></>}
    </>}
  </section>;
}
