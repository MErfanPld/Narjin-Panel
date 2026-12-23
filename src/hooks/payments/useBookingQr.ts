import { useQuery } from "@tanstack/react-query";
import { getBookingQr } from "../../services/payments/qr";

export const useBookingQr = (
  randomCode: string | undefined | null,
  baseUrl?: string,
  mode?: "code",
) => {
  const code = (randomCode ?? "").trim();

  return useQuery({
    queryKey: ["booking-qr", code, baseUrl ?? "", mode ?? "link"],
    queryFn: () => getBookingQr(code, baseUrl, mode),
    enabled: code.length > 0,
    staleTime: 5 * 60_000,
  });
};
