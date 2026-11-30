import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { JwtUserPayload, Role } from "../types";
import { AppError } from "../utils/AppError";

export const auth = (...allowedRoles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError(401, "Unauthorized access");
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (!token) {
      throw new AppError(401, "Unauthorized access");
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtUserPayload;

    if (typeof decoded?.id !== "number" || !decoded?.role) {
      throw new AppError(401, "Unauthorized access");
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
      throw new AppError(403, "Forbidden access");
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  };
};
