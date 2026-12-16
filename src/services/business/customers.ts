import { getAllPages } from "../../utils/pagination";
import { Customer } from "../../types/customers";

export const getMyCustomers = async (): Promise<Customer[]> => {
  return getAllPages<Customer>("/business/customers/mine/");
};
