import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";
import { env } from "../config/env";

const CONNECTION_CODES = new Set(["P1000", "P1001", "P1002", "P1008", "P1017", "P2010", "ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "ECONNRESET", "57P01", "08006", "08001"]);

function isDatabaseConnectionError(err: any): boolean {
  const code = String(err?.code ?? err?.cause?.code ?? "");
  return CONNECTION_CODES.has(code) || err?.name === "PrismaClientInitializationError" || err?.name === "DatabaseNotConfiguredError";
}

function isDatabaseError(err: any): boolean {
  const name = String(err?.name ?? "");
  return name.startsWith("PrismaClient") || name === "DriverAdapterError" || /^P\d{4}$/.test(String(err?.code ?? ""));
}

// Every error leaves the API in this shape:
// { success: false, error: { code, message, details? } }
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid request data", details: err.flatten() },
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  // Malformed JSON body from express.json()
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({
      success: false,
      error: { code: "INVALID_JSON", message: "Request body is not valid JSON" },
    });
    return;
  }

  if (isDatabaseConnectionError(err)) {
    console.error("Database unavailable:", err?.code ?? err?.name);
    res.status(503).json({
      success: false,
      error: { code: "SERVICE_UNAVAILABLE", message: "Service temporarily unavailable, please try again shortly" },
    });
    return;
  }

  console.error("Unhandled error:", err);
  // Database errors can contain table/column/query details, so they are never sent to clients.
  const hideDetails = env.isProduction || isDatabaseError(err);
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      // Never leak internals in production
      message: hideDetails ? "Something went wrong" : String(err?.message ?? err),
    },
  });
};
