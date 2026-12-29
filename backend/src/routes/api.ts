import { Router } from "express";
import { prisma } from "../config/prisma";
import { dashboard } from "../controllers/dashboardController";
import { projects } from "../controllers/projectController";
import { login } from "../controllers/authController";
import { requireAuth } from "../middleware/auth";
import { moduleDashboard } from "../controllers/moduleDashboardController";

export const apiRouter = Router();

apiRouter.get("/health", async (_request, response, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    response.json({ status: "ok", database: "connected" });
  } catch (error) {
    next(error);
  }
});
apiRouter.post("/auth/login", login);
apiRouter.get("/dashboard", requireAuth, dashboard);
apiRouter.get("/dashboard/modules/:module", requireAuth, moduleDashboard);
apiRouter.get("/projects", requireAuth, projects);
