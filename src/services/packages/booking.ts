import api from "../../utils/api";
import type { Appointment } from "../../types/appointments";
import type { PackageBookingOption } from "../../utils/booking";

export async function getPackageOptions(code:string,id:number,date:string):Promise<PackageBookingOption[]> {
  const {data}=await api.get(`/reservations/${encodeURIComponent(code)}/packages/${id}/available/`,{params:{date}});
  return data;
}
export async function bookPackage(code:string,id:number,option:PackageBookingOption):Promise<Appointment> {
  const {data}=await api.post(`/reservations/${encodeURIComponent(code)}/packages/${id}/book/`,{
    date:option.date,slot_ids:option.slot_ids,expected_price:option.total_price,quote:option.quote,
  });
  return data;
}
