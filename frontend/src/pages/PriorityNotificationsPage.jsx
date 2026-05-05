import { Alert, Stack, Typography } from "@mui/material";
import { NotificationList } from "../components/NotificationList.jsx";
import { getTopUnreadNotifications } from "../utils/priority.js";

export function PriorityNotificationsPage({ notifications, loading, error, markingReadId, onMarkRead }) {
  const priorityNotifications = getTopUnreadNotifications(notifications, 10);

  return (
    <Stack spacing={1.5}>
      <Alert severity="success">
        <Typography variant="body2">Showing top unread notifications by Placement, Result, Event, then recency.</Typography>
      </Alert>
      <NotificationList
        notifications={priorityNotifications}
        loading={loading}
        error={error}
        markingReadId={markingReadId}
        onMarkRead={onMarkRead}
      />
    </Stack>
  );
}
