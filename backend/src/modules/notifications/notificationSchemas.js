import { z } from "zod";

export const notificationTypeSchema = z.enum(["Placement", "Result", "Event"]);

export const listNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  page: z.coerce.number().int().min(1).default(1),
  notification_type: notificationTypeSchema.optional(),
  is_read: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional()
});

export const markReadBodySchema = z.object({
  student_id: z.coerce.number().int().positive()
});

export const markAllReadBodySchema = z.object({
  student_id: z.coerce.number().int().positive(),
  notification_type: notificationTypeSchema.optional()
});

export const createNotificationBodySchema = z.object({
  student_ids: z.array(z.coerce.number().int().positive()).min(1).max(10000),
  notification_type: notificationTypeSchema,
  title: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(4000),
  metadata: z.record(z.unknown()).default({}),
  idempotency_key: z.string().trim().min(8).max(256)
});
