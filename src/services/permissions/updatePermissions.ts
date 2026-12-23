import { PermissionsRequest } from "../../types/permissions";
import api from "../../utils/api";
export const updatePermissions = async (id: number, data: PermissionsRequest) => (await api.put(`/acl/permissions/${id}/`, data)).data;
