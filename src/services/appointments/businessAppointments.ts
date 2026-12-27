import api from "../../utils/api";
import { getAllPages } from "../../utils/pagination";
import {
  AppointmentBusiness,
  UpdateAppointmentBusinessPayload,
} from "../../types/appointments";

function normalizeOne(raw: unknown): AppointmentBusiness | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  const id = typeof a.id === "number" ? a.id : Number(a.id);
  if (!Number.isFinite(id) || id <= 0) return null;

  const status = String(a.status ?? "pending") as AppointmentBusiness["status"];

  return {
    id,
    status:
      status === "confirmed" || status === "canceled" ? status : "pending",
    customer_name: String(a.customer_name ?? "—"),
    customer_phone: String(a.customer_phone ?? "—"),
    service_name: String(a.service_name ?? "—"),
    employee_name: String(a.employee_name ?? "—"),
    date: String(a.date ?? ""),
    start_time: String(a.start_time ?? ""),
    end_time: String(a.end_time ?? ""),
    reminder_sent: Boolean(a.reminder_sent),
    package_booking: a.package_booking && typeof a.package_booking==="object"
      ? a.package_booking as AppointmentBusiness["package_booking"] : undefined,
    payment_status: typeof a.payment_status==="string"?a.payment_status:undefined,
    total_amount: typeof a.total_amount==="string"?a.total_amount:undefined,
    remaining_amount: typeof a.remaining_amount==="string"?a.remaining_amount:undefined,
    paid_amount: typeof a.paid_amount==="string"?a.paid_amount:undefined,
  };
}

export const getBusinessAppointments = async (): Promise<
  AppointmentBusiness[]
> => {
  const list = await getAllPages<unknown>("/reservations/business/appointments/");
  return list.map(normalizeOne).filter(Boolean) as AppointmentBusiness[];
};

export const getBusinessAppointment = async (
  id: number,
): Promise<AppointmentBusiness> => {
  const { data } = await api.get(`/reservations/business/appointments/${id}/`);
  const item = normalizeOne(data);
  if (!item) throw new Error("نوبت یافت نشد");
  return item;
};

/** تأیید / رد نوبت */
export const updateBusinessAppointmentStatus = async (
  id: number,
  payload: UpdateAppointmentBusinessPayload,
): Promise<AppointmentBusiness> => {
  const { data } = await api.patch(
    `/reservations/business/appointments/${id}/update/`,
    payload,
  );
  const item = normalizeOne(data);
  if (!item) throw new Error("به‌روزرسانی ناموفق");
  return item;
};
