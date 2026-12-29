import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { apiRouter } from "./routes/api";
import { errorHandler } from "./middleware/errorHandler";

export const app = express();
app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", apiRouter);
app.use(errorHandler);
