import { NextResponse } from "next/server";
import { AppError } from "./errors";

export interface SuccessPayload<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ErrorPayload {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function successResponse<T>(
  data: T,
  status = 200,
  meta?: Record<string, unknown>,
): NextResponse<SuccessPayload<T>> {
  const body: SuccessPayload<T> = meta ? { success: true, data, meta } : { success: true, data };
  return NextResponse.json(body, { status });
}

export function errorResponse(error: unknown): NextResponse<ErrorPayload> {
  if (error instanceof AppError) {
    const errorBody: ErrorPayload["error"] = {
      code: error.code,
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    };

    return NextResponse.json({ success: false, error: errorBody }, { status: error.statusCode });
  }

  console.error("Unhandled API error:", error);

  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      },
    },
    { status: 500 },
  );
}
