import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { NotificationRepository } from "./modules/notifications/notificationRepository.js";
import { notificationRoutes } from "./modules/notifications/notificationRoutes.js";
import { NotificationService } from "./modules/notifications/notificationService.js";

export function createApp({ logger }) {
  const app = express();
  const notificationRepository = new NotificationRepository();
  const notificationService = new NotificationService({ repository: notificationRepository });

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json({ limit: "1mb" }));
  app.use(requestLogger(logger));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/v1/notifications", notificationRoutes({ notificationService }));

  app.use(errorHandler(logger));

  return app;
}
