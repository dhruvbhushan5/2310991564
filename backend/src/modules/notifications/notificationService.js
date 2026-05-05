import { AppError } from "../../shared/errors.js";

export class NotificationService {
  constructor({ repository }) {
    this.repository = repository;
  }

  async listNotifications({ studentId, query, log }) {
    log.info("notification.list.started", { studentId, query });

    const result = await this.repository.findForStudent({
      studentId,
      limit: query.limit,
      page: query.page,
      notificationType: query.notification_type,
      isRead: query.is_read
    });

    const response = {
      data: result.rows,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: result.total,
        total_pages: Math.ceil(result.total / query.limit),
        has_next: query.page * query.limit < result.total
      }
    };

    log.info("notification.list.completed", {
      studentId,
      count: response.data.length,
      total: result.total
    });

    return response;
  }

  async markAsRead({ notificationId, studentId, log }) {
    log.info("notification.mark_read.started", { notificationId, studentId });

    const notification = await this.repository.markAsRead({ notificationId, studentId });

    if (!notification) {
      throw new AppError("Notification not found", 404, "NOTIFICATION_NOT_FOUND");
    }

    log.info("notification.mark_read.completed", { notificationId, studentId });

    return {
      data: {
        id: notification.id,
        is_read: notification.is_read,
        read_at: notification.read_at
      }
    };
  }

  async markAllAsRead({ studentId, notificationType, log }) {
    log.info("notification.mark_all_read.started", { studentId, notificationType });

    const result = await this.repository.markAllAsRead({ studentId, notificationType });

    log.info("notification.mark_all_read.completed", {
      studentId,
      notificationType,
      updatedCount: result.updated_count
    });

    return { data: result };
  }

  async createNotificationBatch({ payload, log }) {
    log.info("notification.create.started", {
      notificationType: payload.notification_type,
      recipientCount: payload.student_ids.length,
      idempotencyKey: payload.idempotency_key
    });

    const batch = await this.repository.createBatch(payload);

    log.info("notification.create.accepted", {
      batchId: batch.batch_id,
      acceptedCount: batch.accepted_count
    });

    return { data: batch };
  }
}
