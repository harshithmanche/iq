import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface AuthenticatedRequest extends Request {
  userId?: string;
  role?: string;
}

export function requireAuth(request: AuthenticatedRequest, response: Response, next: NextFunction) {
  const authorization = request.header("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
  if (!token) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }
  try {
    const claims = jwt.verify(token, env.JWT_SECRET);
    if (typeof claims === "string" || !claims.sub || typeof claims.role !== "string") {
      response.status(401).json({ error: "Invalid access token" });
      return;
    }
    request.userId = claims.sub;
    request.role = claims.role;
    next();
  } catch {
    response.status(401).json({ error: "Invalid or expired access token" });
  }
}
