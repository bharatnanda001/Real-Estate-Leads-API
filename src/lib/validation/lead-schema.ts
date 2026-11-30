import { z } from "zod";
import { parseCanadianPhone } from "@/lib/utils/phone";

export const LEAD_SOURCES = ["website", "instagram", "facebook", "phone", "referral"] as const;
export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "closed_won",
  "closed_lost",
] as const;

export const createLeadSchema = z.strictObject({
  name: z
    .string({ error: "Name must be a string" })
    .trim()
    .min(1, "Name is required")
    .max(200, "Name must be at most 200 characters"),
  phone: z
    .string({ error: "Phone must be a string" })
    .trim()
    .min(1, "Phone is required")
    .refine((value) => parseCanadianPhone(value) !== null, {
      message: "Invalid Canadian phone number",
    }),
  email: z
    .string({ error: "Email must be a string" })
    .trim()
    .email("Invalid email address")
    .max(320, "Email must be at most 320 characters")
    .nullable()
    .optional(),
  source: z.enum(LEAD_SOURCES, {
    error: `Source must be one of: ${LEAD_SOURCES.join(", ")}`,
  }),
  budget: z
    .number({ error: "Budget must be a number" })
    .finite("Budget must be a finite number")
    .nonnegative("Budget cannot be negative")
    .nullable()
    .optional(),
  looking_for: z
    .string({ error: "looking_for must be a string" })
    .trim()
    .min(1, "looking_for cannot be empty")
    .max(1000, "looking_for must be at most 1000 characters")
    .nullable()
    .optional(),
});

export const listLeadsQuerySchema = z.strictObject({
  status: z
    .enum(LEAD_STATUSES, {
      error: `Status must be one of: ${LEAD_STATUSES.join(", ")}`,
    })
    .optional(),
  source: z
    .enum(LEAD_SOURCES, {
      error: `Source must be one of: ${LEAD_SOURCES.join(", ")}`,
    })
    .optional(),
  page: z.coerce
    .number({ error: "Page must be a number" })
    .int("Page must be an integer")
    .min(1, "Page must be at least 1")
    .default(1),
  limit: z.coerce
    .number({ error: "Limit must be a number" })
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(100, "Limit cannot exceed 100")
    .default(20),
});

export const leadIdSchema = z.string().uuid("Invalid lead ID format");

export const updateLeadSchema = z
  .strictObject({
    status: z
      .enum(LEAD_STATUSES, {
        error: `Status must be one of: ${LEAD_STATUSES.join(", ")}`,
      })
      .optional(),
    note: z
      .string({ error: "Note must be a string" })
      .trim()
      .min(1, "Note cannot be empty")
      .max(2000, "Note must be at most 2000 characters")
      .optional(),
  })
  .refine((data) => data.status !== undefined || data.note !== undefined, {
    message: "At least one of status or note must be provided",
  });

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type ListLeadsQuery = z.infer<typeof listLeadsQuerySchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
