import { SlotsResponse } from "../../types/slots";
import { getAllPages } from "../../utils/pagination";

export const getSlots = async (): Promise<SlotsResponse[]> => {
  try {
    return await getAllPages<SlotsResponse>("/business/slots/");
  } catch (error) {
    console.log("Error while fetching the slots: ", error);
    throw error;
  }
};
