import { useQuery } from "@tanstack/react-query";
import { getAppointmentById } from "../../services/appointments/getAppointmentById";

export const useAppointmentById = (id: number) => {
  return useQuery({
    queryKey: ["appointments", id],
    staleTime: 0,
    queryFn: () => getAppointmentById(id),
    enabled: !!id,
    refetchInterval: (query) => query.state.data?.payment_status === "pending_review" ? 15000 : false,
  });
};
