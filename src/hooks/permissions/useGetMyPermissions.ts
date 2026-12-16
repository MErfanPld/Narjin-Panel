import { useQuery } from "@tanstack/react-query";
import { getMyPermissions } from "../../services/permissions/getMyPermissions";

/** فقط وقتی enabled باشد (کارمند/کاربر غیرمالک و غیرسوپریوزر) درخواست می‌زند؛ بدون retry و refetch اضافه. */
export const useGetMyPermissions = (enabled: boolean) =>
  useQuery({
    queryKey: ["permissions", "me"],
    queryFn: getMyPermissions,
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
  });
