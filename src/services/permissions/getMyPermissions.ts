import { isAxiosError } from "axios";
import type { UserPermissionResponse } from "../../types/permissions";
import api from "../../utils/api";

/**
 * مجوزهای ACL خودِ کاربر. لیست/جزئیات مدیریتی (/acl/user-permissions/ و …/{id}/) فقط
 * سوپریوزر دارد و نباید برای کاربران عادی صدا زده شود.
 * اگر سرور ۴۰۳ بدهد یعنی مجوزی ندارد: بدون خطای کنسول و بدون تلاش مجدد «بدون مجوز» برمی‌گردد.
 */
export const getMyPermissions = async (): Promise<UserPermissionResponse | null> => {
  try {
    const { data } = await api.get<UserPermissionResponse>(
      "/acl/user-permissions/me/",
    );
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 403) return null;
    throw error;
  }
};
