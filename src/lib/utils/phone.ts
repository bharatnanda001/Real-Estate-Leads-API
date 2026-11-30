import { ValidationError } from "./errors";

/**
 * Assigned Canadian NANP area codes (NPAs).
 */
export const CANADIAN_AREA_CODES = new Set<string>([
  // Alberta
  "368",
  "403",
  "587",
  "780",
  "825",
  // British Columbia
  "236",
  "250",
  "604",
  "672",
  "778",
  // Manitoba
  "204",
  "431",
  "584",
  // New Brunswick
  "506",
  // Newfoundland and Labrador
  "709",
  "879",
  // Northern Canada (NT, NU, YT)
  "867",
  // Nova Scotia & Prince Edward Island
  "782",
  "902",
  // Ontario
  "226",
  "249",
  "289",
  "343",
  "365",
  "382",
  "416",
  "437",
  "519",
  "548",
  "613",
  "647",
  "683",
  "705",
  "742",
  "753",
  "807",
  "905",
  "942",
  // Quebec
  "263",
  "354",
  "367",
  "418",
  "438",
  "450",
  "468",
  "514",
  "579",
  "581",
  "819",
  "873",
  // Saskatchewan
  "306",
  "474",
  "639",
]);

const ALLOWED_INPUT_CHARS = /^[+\d\s().-]+$/;

/**
 * Parses and validates a Canadian phone number, returning E.164 (`+1XXXXXXXXXX`)
 * or `null` if the input is not a valid Canadian NANP number.
 */
export function parseCanadianPhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || !ALLOWED_INPUT_CHARS.test(trimmed)) {
    return null;
  }

  // '+' may appear only at the very start
  if (trimmed.indexOf("+", 1) !== -1) {
    return null;
  }

  const hasPlusPrefix = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  let nationalNumber: string;
  if (digits.length === 10) {
    if (hasPlusPrefix) {
      // "+4165550123" is not valid E.164 (missing country code 1)
      return null;
    }
    nationalNumber = digits;
  } else if (digits.length === 11 && digits.startsWith("1")) {
    nationalNumber = digits.slice(1);
  } else {
    return null;
  }

  const areaCode = nationalNumber.slice(0, 3);
  const exchangeCode = nationalNumber.slice(3, 6);

  if (!CANADIAN_AREA_CODES.has(areaCode)) {
    return null;
  }

  // NANP exchange code (NXX): N must be 2-9, and cannot be N11 service codes
  const exchangeFirstDigit = exchangeCode[0];
  if (!exchangeFirstDigit || exchangeFirstDigit < "2" || exchangeFirstDigit > "9") {
    return null;
  }
  if (exchangeCode[1] === "1" && exchangeCode[2] === "1") {
    return null;
  }

  return `+1${nationalNumber}`;
}

/**
 * Normalizes a Canadian phone number to E.164 (`+1XXXXXXXXXX`) or throws ValidationError.
 */
export function normalizeCanadianPhone(input: string): string {
  const normalized = parseCanadianPhone(input);
  if (!normalized) {
    throw new ValidationError("Invalid Canadian phone number");
  }
  return normalized;
}

/**
 * Normalizes an email address for case-insensitive duplicate matching.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
