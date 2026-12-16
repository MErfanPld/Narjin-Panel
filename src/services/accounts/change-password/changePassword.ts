import api from "../../../utils/api";
import { setAccessToken, setRefreshToken } from "../../../utils/tokenHelper";
import type { ChangePasswordType } from "../../../types/change-password-type";

export const changePassword = async (payload: ChangePasswordType) => {
  const { data } = await api.post("/accounts/change-password/", {
    old_password: payload.old_password,
    new_password: payload.new_password,
    confirm_password: payload.confirm_password,
  });
  // بک‌اند بعد از تغییر رمز همهٔ نشست‌های قبلی را باطل می‌کند و توکن تازه برای ادامهٔ همین نشست می‌دهد
  if (typeof data?.access === "string") setAccessToken(data.access);
  if (typeof data?.refresh === "string") setRefreshToken(data.refresh);
  return data;
};
