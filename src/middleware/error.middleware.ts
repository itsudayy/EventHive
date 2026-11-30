import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

interface PgError {
  code?: string;
  constraint?: string;
  column?: string;
}

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
    return;
  }

  if (err instanceof Error && (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError")) {
    res.status(401).json({
      success: false,
      message: "Unauthorized access",
    });
    return;
  }

  const pgErr = err as PgError;

  if (pgErr?.code === "23505") {
    const message =
      pgErr.constraint === "users_email_key"
        ? "Email already registered"
        : "Duplicate value already exists";
    res.status(409).json({
      success: false,
      message,
    });
    return;
  }

  if (pgErr?.code === "23502") {
    const message = pgErr.column ? `${pgErr.column} is required` : "Missing required field";
    res.status(400).json({
      success: false,
      message,
      ...(pgErr.column ? { errors: [{ field: pgErr.column, message }] } : {}),
    });
    return;
  }

  if (pgErr?.code === "23514") {
    const constraintMessages: Record<string, string> = {
      users_role_check: "Role must be attendee or organizer",
      events_total_seats_check: "total_seats must be greater than 0",
      events_available_seats_check: "available_seats cannot be negative",
      events_check: "available_seats cannot exceed total_seats",
      events_price_check: "price must be 0 or greater",
      bookings_tickets_booked_check: "tickets_booked must be greater than 0",
      bookings_total_price_check: "total_price must be 0 or greater",
      bookings_status_check: "status must be confirmed or cancelled",
    };
    const message =
      (pgErr.constraint && constraintMessages[pgErr.constraint]) || "Validation Error";
    res.status(400).json({
      success: false,
      message,
    });
    return;
  }

  if (pgErr?.code === "22P02" || pgErr?.code === "22007" || pgErr?.code === "22008") {
    res.status(400).json({
      success: false,
      message: "Invalid input format",
    });
    return;
  }

  if (pgErr?.code === "23503") {
    res.status(400).json({
      success: false,
      message: "Invalid reference ID",
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
};
