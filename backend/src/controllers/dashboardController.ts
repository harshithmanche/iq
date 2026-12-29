import type { Request, Response, NextFunction } from "express";
import { getDashboardSummary } from "../services/dashboardService";

export async function dashboard(_request: Request, response: Response, next: NextFunction) {
  try {
    response.json(await getDashboardSummary());
  } catch (error) {
    next(error);
  }
}
