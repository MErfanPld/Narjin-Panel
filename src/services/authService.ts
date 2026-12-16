import { ChangePasswordType } from "../types/change-password-type";
import { LoginType } from "../types/login";
import { RegisterType } from "../types/register";
import api from "../utils/api";
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
} from "../utils/tokenHelper";

export const registerUser = async (userData: RegisterType) => {
  const response = await api.post("/accounts/register/", userData);
  return response.data;
};

export const loginUser = async (credentials: LoginType) => {
  const response = await api.post("/accounts/login/", credentials);
  return response.data;
};

export const changePassword = async (data: ChangePasswordType) => {
  const response = await api.post("/accounts/change-password/", data);
  return response.data;
};

/**
 * خروج: توکن‌ها در سرور هم باطل می‌شوند (refresh در blacklist، access باطل).
 * ابتدا توکن‌ها محلی پاک می‌شوند تا UI فوراً خارج شود؛ اگر درخواست سرور شکست بخورد
 * (آفلاین یا توکن منقضی) خروج محلی همچنان معتبر است.
 */
export const logoutUser = async () => {
  const refresh = getRefreshToken();
  const access = getAccessToken();
  clearAuthTokens();
  if (!refresh || !access) return;
  try {
    await api.post(
      "/accounts/logout/",
      { refresh },
      { headers: { Authorization: `Bearer ${access}` } },
    );
  } catch {
    /* ignore */
  }
};
