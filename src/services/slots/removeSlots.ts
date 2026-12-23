import api from "../../utils/api";
export const removeSlots = async (id: number) => (await api.delete(`/business/slots/${id}/`)).data;
