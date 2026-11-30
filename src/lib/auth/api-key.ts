import crypto from "node:crypto";
import { InternalServerError, UnauthorizedError } from "@/lib/utils/errors";

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

/**
 * Validates the `x-api-key` header against `process.env.API_KEY` using
 * constant-time digest comparison to prevent timing side-channel leaks.
 */
export function authenticateRequest(request: Request): void {
  const expectedKey = process.env.API_KEY?.trim();

  if (!expectedKey) {
    throw new InternalServerError("Server authentication is not configured");
  }

  const providedKey = request.headers.get("x-api-key")?.trim();

  if (!providedKey) {
    throw new UnauthorizedError("Missing API key");
  }

  const expectedDigest = sha256(expectedKey);
  const providedDigest = sha256(providedKey);

  if (!crypto.timingSafeEqual(expectedDigest, providedDigest)) {
    throw new UnauthorizedError("Invalid API key");
  }
}
