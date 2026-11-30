import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/utils/errors";
import { normalizeCanadianPhone, normalizeEmail, parseCanadianPhone } from "@/lib/utils/phone";

describe("Canadian phone normalization", () => {
  it("normalizes all supported Canadian phone formats to E.164", () => {
    const inputs = [
      "+1 416 555 0123",
      "(416) 555-0123",
      "416-555-0123",
      "4165550123",
      "+14165550123",
      "1-416-555-0123",
    ];

    for (const input of inputs) {
      expect(normalizeCanadianPhone(input)).toBe("+14165550123");
    }
  });

  it("accepts other valid Canadian area codes", () => {
    expect(parseCanadianPhone("604-234-5678")).toBe("+16042345678");
    expect(parseCanadianPhone("514-345-6789")).toBe("+15143456789");
    expect(parseCanadianPhone("403-987-6543")).toBe("+14039876543");
  });

  it("rejects non-Canadian area codes and invalid numbers", () => {
    const invalidInputs = [
      "",
      "123",
      "416555012", // 9 digits
      "2125550123", // US area code (New York)
      "4155550123", // US area code (San Francisco)
      "4161234567", // exchange starts with 1
      "4160234567", // exchange starts with 0
      "4169111234", // N11 exchange code
      "+4165550123", // '+' without country code 1
      "416-abc-0123", // letters
      "24165550123", // 11 digits not starting with 1
    ];

    for (const input of invalidInputs) {
      expect(parseCanadianPhone(input)).toBeNull();
      expect(() => normalizeCanadianPhone(input)).toThrow(ValidationError);
    }
  });
});

describe("normalizeEmail", () => {
  it("trims whitespace and lowercases email", () => {
    expect(normalizeEmail("  Agent.User@Example.COM ")).toBe("agent.user@example.com");
  });
});
