import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { useUserType } from "../../context/UserTypeContext";
import { useJoinedBusiness } from "../../context/JoinedBusinessContext";
import api from "../../utils/api";
import { parseApiError } from "../../utils/parseApiError";

type Assignment = {
  id: number;
  salon_name: string;
  service_name: string;
  customer_name: string;
  date: string;
  start_time: string;
  end_time: string;
  status: "confirmed" | "pending" | "canceled";
};
type Page = { count: number; next: string | null; previous: string | null; results: Assignment[] };

const statusLabel = { confirmed: "تأیید شده", pending: "در انتظار تأیید", canceled: "لغو شده" };
const readableDate = (date: string) => new Date(date + "T00:00:00Z").toLocaleDateString("fa-IR", { dateStyle: "long", timeZone: "UTC" });
const readableTime = (time: string) => time.slice(0, 5).replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export default function EmployeePortal() {
  const { user, logout } = useAuth();
  const { clearUserType } = useUserType();
  const { clearJoinedBusiness } = useJoinedBusiness();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["employeeAssignments", user?.id, page],
    queryFn: async () => (await api.get<Page>("/reservations/employee/appointments/", { params: { page } })).data,
    retry: false,
  });
  const signOut = () => {
    logout();
    clearUserType();
    clearJoinedBusiness();
    navigate("/auth", { replace: true });
  };

  return <main dir="rtl" className="min-h-screen bg-gray-50 px-5 py-8 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
    <div className="mx-auto max-w-lg space-y-6">
      <header className="rounded-2xl bg-primary-green-700 p-5 text-white">
        <p className="text-sm opacity-90">پنل کارمند نارژین</p>
        <h1 className="mt-2 text-2xl font-bold">سلام، {user?.first_name}</h1>
        <p className="mt-3 text-sm leading-7">برنامه نوبت‌های اختصاص‌یافته به شما. تأیید و تغییر نوبت‌ها با مدیر سالن است.</p>
      </header>
      <section aria-label="برنامه نوبت‌های من" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">نوبت‌های پیش رو</h2>
          <button type="button" className="rounded-lg border border-gray-300 p-2 text-sm" disabled={query.isFetching} onClick={() => query.refetch()}>به‌روزرسانی</button>
        </div>
        {query.isLoading && <p role="status" className="py-8 text-center text-sm">در حال دریافت برنامه…</p>}
        {query.isError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{parseApiError(query.error)}</p>}
        {query.isSuccess && query.data.results.length === 0 && <p className="rounded-xl bg-white p-6 text-center dark:bg-gray-800">فعلاً نوبتی به شما اختصاص داده نشده است.</p>}
        {query.isSuccess && query.data.results.map(item =>
          <article key={item.id} className="space-y-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">{item.service_name}</h3>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-800">{statusLabel[item.status]}</span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{item.salon_name}</p>
            <p className="text-sm">مشتری: {item.customer_name}</p>
            <p className="text-sm">{readableDate(item.date)}، {readableTime(item.start_time)} تا {readableTime(item.end_time)}</p>
          </article>
        )}
        {query.isSuccess && (page > 1 || query.data.next) && <nav aria-label="صفحه‌های برنامه" className="flex justify-between">
          <button type="button" disabled={page === 1 || query.isFetching} onClick={() => setPage(p => p - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">قبل</button>
          <button type="button" disabled={!query.data.next || query.isFetching} onClick={() => setPage(p => p + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">بعد</button>
        </nav>}
      </section>
      <button type="button" onClick={signOut} className="w-full rounded-xl border border-red-300 bg-white p-3 font-semibold text-red-700 dark:bg-gray-800 dark:text-red-400">خروج از حساب</button>
    </div>
  </main>;
}
