import { User, Users } from "../../types/users";
import { getAllPages } from "../../utils/pagination";

export const getUsers = async (): Promise<Users> => {
  return getAllPages<User>("/dashboard/users/");
};
