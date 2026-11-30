import { afterEach, describe, expect, it } from "vitest";
import { authenticateRequest } from "@/lib/auth/api-key";
import { InternalServerError, UnauthorizedError } from "@/lib/utils/errors";

describe("authenticateRequest", () => {
  const originalApiKey = process.env.API_KEY;

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.API_KEY;
    } else {
      process.env.API_KEY = originalApiKey;
    }
  });

  it("throws InternalServerError when API_KEY is not configured", () => {
    delete process.env.API_KEY;
    const request = new Request("http://localhost/api/leads", {
      headers: { "x-api-key": "some-key" },
    });

    expect(() => authenticateRequest(request)).toThrow(InternalServerError);
  });

  it("throws UnauthorizedError when x-api-key header is missing", () => {
    process.env.API_KEY = "secret-test-key";
    const request = new Request("http://localhost/api/leads");

    expect(() => authenticateRequest(request)).toThrow(UnauthorizedError);
  });

  it("throws UnauthorizedError when x-api-key header is invalid", () => {
    process.env.API_KEY = "secret-test-key";
    const request = new Request("http://localhost/api/leads", {
      headers: { "x-api-key": "wrong-key" },
    });

    expect(() => authenticateRequest(request)).toThrow(UnauthorizedError);
  });

  it("passes when x-api-key matches configured API_KEY", () => {
    process.env.API_KEY = "secret-test-key";
    const request = new Request("http://localhost/api/leads", {
      headers: { "x-api-key": "secret-test-key" },
    });

    expect(() => authenticateRequest(request)).not.toThrow();
  });
});
