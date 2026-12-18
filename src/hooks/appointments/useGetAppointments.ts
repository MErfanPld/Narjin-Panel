import { useQuery } from "@tanstack/react-query";
import { getAppointments } from "../../services/appointments/getAppointments";
import { useAuth } from "../../context/AuthContext";
import { useUserType } from "../../context/UserTypeContext";

export const useGetAppointments = () => {
  const { isAuthenticated, user } = useAuth();
  const { userType } = useUserType();
  const isOwner =
    userType === "owner" || !!(user as { is_owner?: boolean })?.is_owner;

  return useQuery({
    queryKey: ["appointments", "mine"],
    staleTime: 0,
    queryFn: getAppointments,
    enabled: isAuthenticated && !isOwner,
    refetchInterval: 60_000,
    retry: false,
  });
};
