import type { Request, Response, NextFunction } from "express";
import { listProjects } from "../services/projectService";

export async function projects(request: Request, response: Response, next: NextFunction) {
  try {
    const search = typeof request.query.search === "string" ? request.query.search : undefined;
    response.json(await listProjects(search));
  } catch (error) {
    next(error);
  }
}
