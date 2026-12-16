import { Appointments } from "../../types/appointments";
import { getAllPages } from "../../utils/pagination";

/** Customer: my bookings */
export const getAppointments = async (): Promise<Appointments> => {
  return getAllPages<Appointments[number]>("/reservations/my-appointments/");
};
