import { randomUUID } from "node:crypto";

function createSeedNotification({
  notification_type,
  title,
  message,
  is_read,
  created_at,
  read_at = null,
  metadata = {}
}) {
  return {
    id: randomUUID(),
    student_id: 1042,
    notification_type,
    title,
    message,
    is_read,
    created_at: new Date(created_at).toISOString(),
    read_at: read_at ? new Date(read_at).toISOString() : null,
    metadata
  };
}

const seedNotifications = [
  createSeedNotification({
    notification_type: "Placement",
    title: "Campus Placement Drive",
    message: "Acme Corp placement drive starts tomorrow.",
    is_read: false,
    created_at: "2026-05-05T09:00:00.000Z",
    metadata: { company: "Acme Corp" }
  }),
  createSeedNotification({
    notification_type: "Result",
    title: "Semester Result Published",
    message: "Your semester result is available in the portal.",
    is_read: false,
    created_at: "2026-05-04T14:30:00.000Z",
    metadata: { semester: 6 }
  }),
  createSeedNotification({
    notification_type: "Placement",
    title: "Interview Slots Released",
    message: "Shortlisted students can select interview slots before 6:00 PM today.",
    is_read: false,
    created_at: "2026-05-04T11:15:00.000Z",
    metadata: { drive_id: "drv_interview_slots" }
  }),
  createSeedNotification({
    notification_type: "Event",
    title: "Guest Lecture",
    message: "Cloud reliability session starts at 2:00 PM in the auditorium.",
    is_read: false,
    created_at: "2026-05-03T08:00:00.000Z",
    metadata: { venue: "Main Auditorium" }
  }),
  createSeedNotification({
    notification_type: "Event",
    title: "Tech Fest Registration",
    message: "Registration closes this Friday.",
    is_read: true,
    created_at: "2026-05-02T11:00:00.000Z",
    read_at: "2026-05-03T08:15:00.000Z",
    metadata: { event_id: "evt_tech_fest" }
  }),
  createSeedNotification({
    notification_type: "Result",
    title: "Revaluation Window Open",
    message: "Students may apply for revaluation until May 10.",
    is_read: true,
    created_at: "2026-05-01T12:10:00.000Z",
    read_at: "2026-05-01T13:30:00.000Z",
    metadata: { deadline: "2026-05-10" }
  }),
  createSeedNotification({
    notification_type: "Placement",
    title: "Resume Review Clinic",
    message: "Placement cell mentors are reviewing resumes in Lab 4.",
    is_read: false,
    created_at: "2026-04-30T10:00:00.000Z",
    metadata: { room: "Lab 4" }
  }),
  createSeedNotification({
    notification_type: "Event",
    title: "Sports Meet Schedule",
    message: "Track events begin at 7:00 AM on the main ground.",
    is_read: true,
    created_at: "2026-04-29T09:25:00.000Z",
    read_at: "2026-04-29T10:00:00.000Z",
    metadata: { venue: "Main Ground" }
  }),
  createSeedNotification({
    notification_type: "Result",
    title: "Internal Assessment Marks",
    message: "Internal assessment marks are available for verification.",
    is_read: false,
    created_at: "2026-04-28T15:45:00.000Z",
    metadata: { assessment: "IA-2" }
  }),
  createSeedNotification({
    notification_type: "Placement",
    title: "Pre-Placement Talk",
    message: "Nova Systems pre-placement talk starts at noon.",
    is_read: true,
    created_at: "2026-04-27T08:30:00.000Z",
    read_at: "2026-04-27T09:10:00.000Z",
    metadata: { company: "Nova Systems" }
  }),
  createSeedNotification({
    notification_type: "Event",
    title: "Library Hours Extended",
    message: "Library reading hall will remain open until 10:00 PM this week.",
    is_read: false,
    created_at: "2026-04-26T13:20:00.000Z",
    metadata: { facility: "Library" }
  }),
  createSeedNotification({
    notification_type: "Result",
    title: "Lab Evaluation Result",
    message: "Database systems lab evaluation result has been published.",
    is_read: true,
    created_at: "2026-04-25T11:40:00.000Z",
    read_at: "2026-04-25T12:00:00.000Z",
    metadata: { course: "Database Systems" }
  }),
  createSeedNotification({
    notification_type: "Placement",
    title: "Coding Test Reminder",
    message: "Placement coding test begins at 9:30 AM. Keep your ID card ready.",
    is_read: false,
    created_at: "2026-04-24T17:00:00.000Z",
    metadata: { test: "online_coding" }
  })
];

export class NotificationRepository {
  constructor() {
    this.notifications = [...seedNotifications];
    this.batchesByIdempotencyKey = new Map();
  }

  async findForStudent({ studentId, limit, page, notificationType, isRead }) {
    const filtered = this.notifications
      .filter((item) => item.student_id === studentId)
      .filter((item) => (notificationType ? item.notification_type === notificationType : true))
      .filter((item) => (typeof isRead === "boolean" ? item.is_read === isRead : true))
      .sort((left, right) => new Date(right.created_at) - new Date(left.created_at));

    const offset = (page - 1) * limit;

    return {
      rows: filtered.slice(offset, offset + limit),
      total: filtered.length
    };
  }

  async markAsRead({ notificationId, studentId }) {
    const notification = this.notifications.find(
      (item) => item.id === notificationId && item.student_id === studentId
    );

    if (!notification) {
      return null;
    }

    if (!notification.is_read) {
      notification.is_read = true;
      notification.read_at = new Date().toISOString();
    }

    return notification;
  }

  async markAllAsRead({ studentId, notificationType }) {
    const readAt = new Date().toISOString();
    let updatedCount = 0;

    for (const notification of this.notifications) {
      const matchesStudent = notification.student_id === studentId;
      const matchesType = notificationType ? notification.notification_type === notificationType : true;

      if (matchesStudent && matchesType && !notification.is_read) {
        notification.is_read = true;
        notification.read_at = readAt;
        updatedCount += 1;
      }
    }

    return { updated_count: updatedCount, read_at: readAt };
  }

  async createBatch(payload) {
    const existing = this.batchesByIdempotencyKey.get(payload.idempotency_key);

    if (existing) {
      return existing;
    }

    const batch = {
      batch_id: randomUUID(),
      status: "queued",
      accepted_count: payload.student_ids.length,
      idempotency_key: payload.idempotency_key
    };

    this.batchesByIdempotencyKey.set(payload.idempotency_key, batch);
    return batch;
  }
}
