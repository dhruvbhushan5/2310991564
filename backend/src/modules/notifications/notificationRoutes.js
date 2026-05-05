import { Router } from "express";
import { AppError } from "../../shared/errors.js";
import {
  createNotificationBodySchema,
  listNotificationsQuerySchema,
  markAllReadBodySchema,
  markReadBodySchema
} from "./notificationSchemas.js";

function parseOrThrow(schema, value) {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new AppError("Validation failed", 422, "VALIDATION_ERROR", result.error.flatten());
  }

  return result.data;
}

export function notificationRoutes({ notificationService }) {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      const studentId = Number(req.header("X-Student-Id"));

      if (!Number.isInteger(studentId) || studentId <= 0) {
        throw new AppError("X-Student-Id header is required", 400, "STUDENT_HEADER_REQUIRED");
      }

      const query = parseOrThrow(listNotificationsQuerySchema, req.query);
      const response = await notificationService.listNotifications({ studentId, query, log: req.log });

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  });

  router.patch("/:notificationId/read", async (req, res, next) => {
    try {
      const body = parseOrThrow(markReadBodySchema, req.body);
      const response = await notificationService.markAsRead({
        notificationId: req.params.notificationId,
        studentId: body.student_id,
        log: req.log
      });

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  });

  router.patch("/read-all", async (req, res, next) => {
    try {
      const body = parseOrThrow(markAllReadBodySchema, req.body);
      const response = await notificationService.markAllAsRead({
        studentId: body.student_id,
        notificationType: body.notification_type,
        log: req.log
      });

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const payload = parseOrThrow(createNotificationBodySchema, req.body);
      const response = await notificationService.createNotificationBatch({ payload, log: req.log });

      res.status(202).json(response);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
