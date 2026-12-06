import express, { Express, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import { env } from "./config/env.js";
import { pool } from "./db/pool.js";
import { transactionRoutes } from "./modules/transaction/transaction.route.js";
import { errorHandler } from "./error.js";

export function createApp(): Express {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin: `http://${env.WEB_HOST}:${env.WEB_PORT}`,
    }),
  );

  app.use(express.json());

  app.get("/health", async (_req: Request, res: Response) => {
    try {
      await pool.query("SELECT 1");
      res.status(200).json({ status: "healthy", db: "connected" });
    } catch (err) {
      console.error("health check failed:", err);
      res.status(503).json({ status: "degraded", db: "disconnected" });
    }
  });

  app.use('/transactions', transactionRoutes);

  app.use((_req, res) => {
    console.error('route not found');
    res.status(404).json();
  });

  app.use(errorHandler());

  return app;
}
