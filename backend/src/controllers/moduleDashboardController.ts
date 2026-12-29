import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { getModuleDashboard } from "../services/moduleDashboardService";

const moduleSchema = z.enum([
  "production", "quality", "compliance", "supply-chain", "inventory",
  "logistics", "after-sales", "collaboration", "documents", "analytics",
]);

export async function moduleDashboard(request: Request, response: Response, next: NextFunction) {
  const module = moduleSchema.safeParse(request.params.module);
  if (!module.success) {
    response.status(404).json({ error: "Dashboard module not found" });
    return;
  }
  try {
    response.json(await getModuleDashboard(module.data));
  } catch (error) {
    next(error);
  }
}
