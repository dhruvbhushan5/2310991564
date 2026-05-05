import axios from "axios";
import { mockNotifications } from "../data/mockNotifications.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/v1";
const STUDENT_ID = import.meta.env.VITE_STUDENT_ID || "1042";

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    Accept: "application/json",
    "X-Student-Id": STUDENT_ID
  }
});

export async function fetchNotifications({ limit, page, notificationType }) {
  try {
    const response = await client.get("/notifications", {
      params: {
        limit,
        page,
        notification_type: notificationType || undefined
      }
    });

    return normalizeNotificationResponse(response.data, { limit, page });
  } catch (error) {
    return getFallbackNotificationResponse({
      limit,
      page,
      notificationType,
      reason: getReadableApiError(error)
    });
  }
}

export async function markNotificationAsRead(notificationId) {
  const response = await client.patch(`/notifications/${notificationId}/read`, {
    student_id: Number(STUDENT_ID)
  });

  return response.data;
}

function getFallbackNotificationResponse({ limit, page, notificationType, reason }) {
  const filtered = mockNotifications
    .filter((notification) => (notificationType ? notification.notification_type === notificationType : true))
    .sort((left, right) => new Date(right.created_at) - new Date(left.created_at));

  const offset = (page - 1) * limit;
  const data = filtered.slice(offset, offset + limit);

  return {
    data,
    pagination: {
      page,
      limit,
      total: filtered.length,
      total_pages: Math.max(1, Math.ceil(filtered.length / limit)),
      has_next: page * limit < filtered.length
    },
    warning: `API unavailable (${reason}). Showing local sample notifications.`
  };
}

function getReadableApiError(error) {
  if (error.response?.status === 401) {
    return "401 Unauthorized";
  }

  if (error.response?.status) {
    return `HTTP ${error.response.status}`;
  }

  return error.message || "network error";
}

function normalizeNotificationResponse(payload, fallbackPagination) {
  const data = Array.isArray(payload) ? payload : payload.data || payload.notifications || [];
  const pagination = payload.pagination || {
    page: fallbackPagination.page,
    limit: fallbackPagination.limit,
    total: data.length,
    total_pages: Math.max(1, Math.ceil(data.length / fallbackPagination.limit)),
    has_next: data.length === fallbackPagination.limit
  };

  return { data, pagination };
}
