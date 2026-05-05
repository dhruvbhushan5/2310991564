const PRIORITY_RANK = {
  Placement: 3,
  Result: 2,
  Event: 1
};

export function getNotificationType(notification) {
  return notification.notification_type || notification.notificationType || "Event";
}

export function getCreatedAt(notification) {
  return notification.created_at || notification.createdAt || new Date(0).toISOString();
}

export function getIsRead(notification) {
  return notification.is_read ?? notification.isRead ?? false;
}

export function getTopUnreadNotifications(notifications, topN = 10) {
  return [...notifications]
    .filter((notification) => !getIsRead(notification))
    .sort((left, right) => {
      const priorityDiff =
        (PRIORITY_RANK[getNotificationType(right)] || 0) -
        (PRIORITY_RANK[getNotificationType(left)] || 0);

      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      return new Date(getCreatedAt(right)) - new Date(getCreatedAt(left));
    })
    .slice(0, topN);
}
