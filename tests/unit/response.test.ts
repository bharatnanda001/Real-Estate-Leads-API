import { describe, expect, it, vi } from "vitest";
import { ConflictError, ValidationError } from "@/lib/utils/errors";
import { errorResponse, successResponse } from "@/lib/utils/response";

describe("response utilities", () => {
  it("formats success responses consistently", async () => {
    const res = successResponse({ id: "123" }, 201);
    expect(res.status).toBe(201);
    await expect(res.json()).resolves.toEqual({
      success: true,
      data: { id: "123" },
    });
  });

  it("formats AppError instances with their status code and code", async () => {
    const res = errorResponse(new ConflictError("Duplicate phone", { existingLeadId: "abc" }));
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({
      success: false,
      error: {
        code: "DUPLICATE_LEAD",
        message: "Duplicate phone",
        details: { existingLeadId: "abc" },
      },
    });

    const valRes = errorResponse(new ValidationError("Bad input"));
    expect(valRes.status).toBe(400);
  });

  it("hides internal error details for unexpected errors", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = errorResponse(new Error("postgres connection string leaked"));
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
    });
    consoleSpy.mockRestore();
  });
});
