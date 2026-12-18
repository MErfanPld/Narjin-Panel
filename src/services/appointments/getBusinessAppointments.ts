import { getAllPages } from "../../utils/pagination";

export type BusinessAppointment = import("../../utils/booking").BookingInfo & {
  id: number;
  status: "pending" | "confirmed" | "canceled" | string;
  customer_name: string;
  customer_phone: string;
  service_name: string;
  employee_name: string;
  date: string;
  start_time: string;
  end_time?: string;
  reminder_sent?: boolean;
};

export const getBusinessAppointments = async (): Promise<
  BusinessAppointment[]
> => {
  return getAllPages<BusinessAppointment>("/reservations/business/appointments/");
};
