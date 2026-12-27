import {persian} from "../../utils/booking";
import type {PackageServiceSlot} from "../../utils/booking";
import {LuClock3, LuUserRound} from "react-icons/lu";

export default function PackageSchedule({services,title="ترتیب اجرای خدمات پکیج"}:{services:PackageServiceSlot[];title?:string}) {
  return <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
    <h2 className="font-bold text-gray-800 dark:text-white">{title}</h2>
    <ol className="space-y-2" dir="rtl">{services.map((line,i)=><li className="flex items-start gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-700/50" key={line.slot_id}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-bold text-gray-700 dark:bg-gray-600 dark:text-gray-100">{persian(String(i+1))}</span>
      <div className="min-w-0 flex-1"><p className="break-words font-semibold text-gray-900 dark:text-white">{line.service_name}</p>
        <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-gray-500 dark:text-gray-300"><LuClock3/>{persian(line.start_time.slice(0,5))} تا {persian(line.end_time.slice(0,5))} · {persian(String(line.duration_minutes))} دقیقه</p>
        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-300"><LuUserRound/>{line.employee_name || "بدون کارمند"}</p>
      </div>
    </li>)}</ol>
  </section>;
}
