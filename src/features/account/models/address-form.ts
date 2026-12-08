import { isApiError } from "@/lib/api";

/**
 * Rules of the address form: the phone of the recipient, and what the user
 * is told when the backend refuses the address.
 *
 * Our own words are returned as keys under `account.addresses.errors`
 * (translated at display); the backend's reasons are passed through as text.
 */

/** An account keeps at most this many addresses (the backend's own limit). */
export const MAX_ADDRESSES = 20;

export type AddressErrorKey =
  | "limit"
  | "fullNameRequired"
  | "phoneRequired"
  | "cityRequired"
  | "zoneRequired"
  | "phoneBurkina"
  | "phoneInternational"
  | "network"
  | "saveFailed";

/** A message for the form: one of ours (a key), or the backend's own text. */
export type AddressFormMessage = { key: AddressErrorKey } | { text: string };

export type AddressPhoneCheck = { ok: true; e164: string } | { ok: false; messageKey: AddressErrorKey };

/**
 * The phone of the recipient in E.164 (`+226XXXXXXXX` for Burkina Faso).
 *
 * Spaces, dashes, dots and brackets are ignored, `00` reads as `+`. For an
 * address in Burkina Faso, 8 digits alone, or `226` and 8 digits, are a
 * Burkina number. Elsewhere the number is asked with its country code.
 */
export function normalizeAddressPhone(raw: string, countryCode: string): AddressPhoneCheck {
  let phone = raw.replace(/[\s\-.()]/g, "");
  if (phone.startsWith("00")) phone = `+${phone.slice(2)}`;

  if (countryCode === "BF" && !phone.startsWith("+")) {
    if (/^\d{8}$/.test(phone)) phone = `+226${phone}`;
    else if (/^226\d{8}$/.test(phone)) phone = `+${phone}`;
  }

  if (phone.startsWith("+226")) {
    return /^\+226\d{8}$/.test(phone) ? { ok: true, e164: phone } : { ok: false, messageKey: "phoneBurkina" };
  }
  if (/^\+[1-9]\d{7,14}$/.test(phone)) return { ok: true, e164: phone };
  return { ok: false, messageKey: countryCode === "BF" ? "phoneBurkina" : "phoneInternational" };
}

/**
 * What the user reads when saving an address fails: the reasons the backend
 * gives for a refused address (its fields, or its limit of addresses), our
 * words for anything else.
 */
export function addressSaveErrorMessage(err: unknown): AddressFormMessage {
  if (isApiError(err) && err.status === 422) {
    const fields = err.details?.errors as Record<string, string[]> | undefined;
    const reasons = fields ? Object.values(fields).flat().filter(Boolean) : [];
    if (reasons.length > 0) return { text: reasons.join(" ") };
    if (/maximum d'adresses|maximum number of addresses/i.test(err.message)) return { key: "limit" };
    if (err.message) return { text: err.message };
  }
  if (isApiError(err) && (err.code === "NETWORK_ERROR" || err.code === "TIMEOUT")) {
    return { key: "network" };
  }
  return { key: "saveFailed" };
}
