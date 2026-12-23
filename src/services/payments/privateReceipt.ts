import api from "../../utils/api";

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

/** Use a fixed, first-party endpoint; never send a JWT to an arbitrary image URL. */
export async function fetchManualReceipt(id: number, signal?: AbortSignal): Promise<Blob> {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Invalid receipt ID");
  }
  const { data } = await api.get<Blob>(`/payments/manual-payments/${id}/receipt/`, {
    responseType: "blob",
    signal,
  });
  if (!(data instanceof Blob) || !IMAGE_TYPES.has(data.type) || data.size === 0) {
    throw new Error("Invalid receipt image");
  }
  return data;
}
