import PackageSchedule from "../../components/PackageSchedule/PackageSchedule";
import React from "react";
import { useNavigate, useParams } from "react-router";
import {
  FaUser,
  FaPhoneAlt,
  FaCalendarAlt,
  FaClock,
  FaCut,
  FaUserTie,
  FaArrowRight,
  FaCheck,
  FaTimes,
} from "react-icons/fa";

import { paymentText, cancellation } from "../../utils/booking";
import Button from "../../components/Button/Button";
import Dots from "../../components/Dots/Dots";
import {
  useBusinessAppointment,
  useUpdateBusinessAppointmentStatus,
} from "../../hooks/appointments/useBusinessAppointments";
import { useThemeColor } from "../../context/ThemeColor";
import { themeText, themeBgSoft, themeBgSolid } from "../../utils/themeClasses";
import type { AppointmentStatus } from "../../types/appointments";

const statusMeta: Record<
  AppointmentStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "در انتظار تأیید",
    className:
      "bg-amber-100 text-amber-800 dark:bg-neutral-800 dark:text-amber-200",
  },
  confirmed: {
    label: "تأیید شده",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-neutral-800 dark:text-emerald-200",
  },
  canceled: {
    label: "لغو شده",
    className: "bg-red-100 text-red-800 dark:bg-neutral-800 dark:text-red-200",
  },
};

/** Only statuses the owner may set from this page — never restore to pending */
type OwnerAllowedStatus = "confirmed" | "canceled";

function formatDateFa(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString("fa-IR");
  } catch {
    return isoDate;
  }
}

function formatTime(t: string): string {
  if (!t) return "—";
  return t.slice(0, 5);
}

const OwnerAppointment: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const appointmentId = Number(id);
  const navigate = useNavigate();
  const { themeColor } = useThemeColor();

  const {
    data: appt,
    isLoading,
    isError,
    refetch,
  } = useBusinessAppointment(
    Number.isFinite(appointmentId) && appointmentId > 0
      ? appointmentId
      : undefined,
  );

  const updateMut = useUpdateBusinessAppointmentStatus();

  const setStatus = (status: OwnerAllowedStatus) => {
    if (!appt) return;
    // Hard guard: never re-open canceled/confirmed as pending from client
    if (appt.status !== "pending" && !(appt.status === "confirmed" && status === "canceled")) return;

    const msg = status === "confirmed" ? "نوبت تأیید شود؟" : cancellation(appt);
    if (!window.confirm(msg)) return;

    updateMut.mutate({ id: appt.id, payload: { status } });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Dots />
      </div>
    );
  }

  if (isError || !appt) {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-4 text-center">
        <p className="rounded-2xl bg-red-50 p-4 text-red-600 dark:bg-neutral-900">
          نوبت یافت نشد یا دسترسی ندارید
        </p>
        <div className="mx-auto flex w-full max-w-xs gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(-1)}
          >
            بازگشت
          </Button>
          <Button type="button" onClick={() => refetch()}>
            تلاش مجدد
          </Button>
        </div>
      </div>
    );
  }

  const st = statusMeta[appt.status] ?? statusMeta.pending;
  const canDecide = appt.status !== "canceled" && !updateMut.isPending;

  const rows: {
    icon: React.ReactNode;
    label: string;
    value: string;
    dir?: "ltr";
  }[] = [
    {
      icon: <FaUser size={14} />,
      label: "مشتری",
      value: appt.customer_name,
    },
    {
      icon: <FaPhoneAlt size={14} />,
      label: "تلفن",
      value: appt.customer_phone,
      dir: "ltr",
    },
    {
      icon: <FaCut size={14} />,
      label: "خدمت",
      value: appt.service_name,
    },
    {
      icon: <FaUserTie size={14} />,
      label: "آرایشگر",
      value: appt.employee_name,
    },
    {
      icon: <FaCalendarAlt size={14} />,
      label: "تاریخ",
      value: formatDateFa(appt.date),
    },
    {
      icon: <FaClock size={14} />,
      label: "ساعت",
      value: `${formatTime(appt.start_time)} – ${formatTime(appt.end_time)}`,
      dir: "ltr",
    },
  ];

  return (
    <div dir="rtl" className="mx-auto max-w-lg space-y-4 pb-20">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 dark:hover:bg-neutral-800"
          aria-label="بازگشت"
        >
          <FaArrowRight size={16} />
        </button>
        <div>
          <h1 className="text-[1.35rem] font-extrabold text-[#173c34] dark:text-white">جزئیات نوبت</h1>
          <p className="text-xs text-gray-500">مدیریت نوبت مشتری</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#dce4df] bg-white p-4 dark:border-neutral-700 dark:bg-[#181818]">
        <div>
          <p className="text-xs text-gray-500 dark:text-neutral-400">وضعیت نوبت</p><p className="mt-1 break-words text-base font-bold">{appt.customer_name||"مشتری"}</p>
          <span
            className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${st.className}`}
          >
            {st.label}
          </span>
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${themeBgSoft[themeColor]} ${themeText[themeColor]}`}
        >
          #{appt.id}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#dce4df] bg-white dark:border-neutral-700 dark:bg-[#181818]">
        <h2 className="px-4 pt-4 pb-2 text-sm font-bold">اطلاعات نوبت</h2><ul className="divide-y divide-gray-100 dark:divide-neutral-700">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center gap-3 px-4 py-3.5">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${themeBgSoft[themeColor]} ${themeText[themeColor]} dark:!bg-neutral-800`}
              >
                {row.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-gray-500">{row.label}</p>
                <p
                  className="break-words text-sm font-medium text-gray-900 dark:text-white"
                  dir={row.dir}
                >
                  {row.value || "—"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {paymentText(appt)&&<div className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm dark:border-neutral-700 dark:bg-[#181818]"><h2 className="mb-2 font-bold">وضعیت پرداخت</h2><p className="text-neutral-600 dark:text-neutral-300">{paymentText(appt)}</p></div>}
      {appt.package_booking && <PackageSchedule services={appt.package_booking.services}/>}
      {/* Only pending: confirm or reject. No restore / activate for canceled. */}
      {canDecide && (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={updateMut.isPending}
            onClick={() => setStatus("canceled")}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-rose-300"
          >
            <FaTimes size={14} />
            {appt.status==="confirmed"?"لغو نوبت":"رد نوبت"}
          </button>
          <button
            type="button"
            disabled={updateMut.isPending || appt.status !== "pending"}
            onClick={() => setStatus("confirmed")}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white transition disabled:opacity-60 ${themeBgSolid[themeColor]}`}
          >
            <FaCheck size={14} />
            تأیید نوبت
          </button>
        </div>
      )}

      {appt.status === "confirmed" && (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/60 py-5 text-center text-sm text-emerald-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-emerald-200">
          این نوبت تأیید شده است؛ فقط لغو آن مجاز است.
        </div>
      )}

      {appt.status === "canceled" && (
        <div className="rounded-2xl border border-dashed border-red-300 bg-red-50/60 py-5 text-center text-sm text-red-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-red-200">
          این نوبت لغو شده است. امکان فعال‌سازی مجدد از پنل وجود ندارد.
        </div>
      )}

      <Button
        type="button"
        variant="secondary"
        onClick={() => navigate("/manage-appointments")}
      >
        بازگشت به لیست نوبت‌ها
      </Button>
    </div>
  );
};

export default OwnerAppointment;
