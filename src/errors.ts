import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code = "APP_ERROR"
  ) {
    super(message);
  }
}

export function notFound(message: string): AppError {
  return new AppError(404, message, "NOT_FOUND");
}

export function conflict(message: string): AppError {
  return new AppError(409, message, "CONFLICT");
}

export function badRequest(message: string): AppError {
  return new AppError(400, message, "BAD_REQUEST");
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.flatten()
      }
    });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message
      }
    });
  }

  const pgError = error as { code?: string; constraint?: string };
  if (pgError.code === "23P01" && pgError.constraint === "booking_sessions_no_parent_overlap") {
    return res.status(409).json({
      error: {
        code: "BOOKING_TIME_CONFLICT",
        message: "This offering overlaps with an already booked session for the parent"
      }
    });
  }

  if (pgError.code === "23505") {
    return res.status(409).json({
      error: {
        code: "DUPLICATE_BOOKING",
        message: "This booking already exists"
      }
    });
  }

  console.error(error);
  return res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Unexpected server error"
    }
  });
}
