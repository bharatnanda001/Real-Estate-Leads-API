import { describe, expect, it } from "vitest";
import {
  createLeadSchema,
  leadIdSchema,
  listLeadsQuerySchema,
  updateLeadSchema,
} from "@/lib/validation/lead-schema";

describe("createLeadSchema", () => {
  it("accepts a valid lead payload", () => {
    const result = createLeadSchema.safeParse({
      name: "Jane Doe",
      phone: "(416) 555-0123",
      email: "jane@example.com",
      source: "website",
      budget: 850000,
      looking_for: "2-bedroom condo in downtown Toronto",
    });

    expect(result.success).toBe(true);
  });

  it("rejects mass-assignment fields like status, id, created_at, updated_at", () => {
    const result = createLeadSchema.safeParse({
      name: "Jane Doe",
      phone: "416-555-0123",
      source: "website",
      status: "qualified",
      id: "550e8400-e29b-41d4-a716-446655440000",
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative budget, invalid source, and invalid phone", () => {
    expect(
      createLeadSchema.safeParse({
        name: "Jane Doe",
        phone: "416-555-0123",
        source: "tiktok",
      }).success,
    ).toBe(false);

    expect(
      createLeadSchema.safeParse({
        name: "Jane Doe",
        phone: "416-555-0123",
        source: "website",
        budget: -100,
      }).success,
    ).toBe(false);

    expect(
      createLeadSchema.safeParse({
        name: "Jane Doe",
        phone: "212-555-0123",
        source: "website",
      }).success,
    ).toBe(false);
  });
});

describe("listLeadsQuerySchema", () => {
  it("applies default page=1 and limit=20", () => {
    const result = listLeadsQuerySchema.parse({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  it("rejects limit > 100 and page < 1", () => {
    expect(listLeadsQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
    expect(listLeadsQuerySchema.safeParse({ page: "0" }).success).toBe(false);
  });
});

describe("leadIdSchema and updateLeadSchema", () => {
  it("validates UUIDs", () => {
    expect(leadIdSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success).toBe(true);
    expect(leadIdSchema.safeParse("not-a-uuid").success).toBe(false);
  });

  it("requires at least status or note on update", () => {
    expect(updateLeadSchema.safeParse({}).success).toBe(false);
    expect(updateLeadSchema.safeParse({ status: "contacted" }).success).toBe(true);
    expect(updateLeadSchema.safeParse({ note: "Called client" }).success).toBe(true);
  });
});
