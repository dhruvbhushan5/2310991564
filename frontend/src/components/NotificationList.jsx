import { Alert, Box, CircularProgress, Stack, Typography } from "@mui/material";
import { NotificationCard } from "./NotificationCard.jsx";

export function NotificationList({ notifications, loading, error, markingReadId, onMarkRead }) {
  if (loading) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", minHeight: 240 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!notifications.length) {
    return (
      <Alert severity="info">
        <Typography variant="body2">No notifications found for the selected filters.</Typography>
      </Alert>
    );
  }

  return (
    <Stack spacing={1.5}>
      {notifications.map((notification) => (
        <NotificationCard
          key={notification.id || `${notification.title}-${notification.created_at}`}
          notification={notification}
          markingRead={markingReadId === notification.id}
          onMarkRead={onMarkRead}
        />
      ))}
    </Stack>
  );
}
