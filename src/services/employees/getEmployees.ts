import { GetEmployees } from "../../types/employees";
import { getAllPages } from "../../utils/pagination";

/**
 * Owner employees only (scoped by token).
 * Prefer /mine/, fallback to list endpoint.
 */
export const getEmployees = async (): Promise<GetEmployees> => {
  try {
    return getAllPages<GetEmployees[number]>("/business/employees/mine/");
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response
      ?.status;
    if (status === 404 || status === 403) {
      return getAllPages<GetEmployees[number]>("/business/employees/");
    }
    throw err;
  }
};
