import type { RegisterType } from "../types/register";

const KEY = "narjin_registration_challenge";
const TTL = 5 * 60 * 1000;

type PublicDraft = Pick<RegisterType, "first_name" | "last_name" | "phone_number">;
type Saved = { data: PublicDraft; sentAt: number };
export type RestoredRegistration = { data: RegisterType; sentAt: number };

let memory: RestoredRegistration | null = null;
let expiryTimer: ReturnType<typeof setTimeout> | null = null;

function isCurrent(sentAt: number, now: number): boolean {
  return Number.isFinite(sentAt) && sentAt <= now + 5_000 && now - sentAt < TTL;
}

export function forgetRegistrationChallenge(): void {
  if (expiryTimer) clearTimeout(expiryTimer);
  expiryTimer = null;
  memory = null;
  try { sessionStorage.removeItem(KEY); } catch { /* storage may be unavailable */ }
}

export function saveRegistrationChallenge(data: RegisterType, sentAt = Date.now()): void {
  if (expiryTimer) clearTimeout(expiryTimer);
  // Only short-lived in-memory state may contain the password. Never write it to browser storage.
  memory = {
    data: { first_name: data.first_name, last_name: data.last_name,
      phone_number: data.phone_number, password: data.password },
    sentAt,
  };
  expiryTimer = setTimeout(() => { memory = null; expiryTimer = null; }, TTL);
  const saved: Saved = {
    data: { first_name: data.first_name, last_name: data.last_name, phone_number: data.phone_number },
    sentAt,
  };
  try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* memory fallback */ }
}

export function restoreRegistrationChallenge(now = Date.now()): RestoredRegistration | null {
  if (memory && isCurrent(memory.sentAt, now)) return memory;
  memory = null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const saved: Saved = JSON.parse(raw);
    if (!saved?.data || !isCurrent(saved.sentAt, now)
      || typeof saved.data.first_name !== "string"
      || typeof saved.data.last_name !== "string"
      || typeof saved.data.phone_number !== "string"
      || !/^09[0-9]{9}$/.test(saved.data.phone_number)) {
      forgetRegistrationChallenge();
      return null;
    }
    // A hard reload cannot recover the password by design. Ask for it on the OTP page.
    return { data: {
      first_name: saved.data.first_name, last_name: saved.data.last_name,
      phone_number: saved.data.phone_number, password: "",
    }, sentAt: saved.sentAt };
  } catch {
    forgetRegistrationChallenge();
    return null;
  }
}
