/** Preserve leading zeroes, support Persian and Arabic keyboards and pasted codes. */
export function normalizeRegistrationOtp(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[^0-9]/g, "")
    .slice(0, 6);
}

/** Absolute timestamp avoids incorrect countdown when mobile tabs go into the background. */
export function otpSecondsRemaining(until: number, now = Date.now()): number {
  return Math.max(0, Math.ceil((until - now) / 1000));
}
