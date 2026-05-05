import BusinessCenterIcon from "@mui/icons-material/BusinessCenter";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import SchoolIcon from "@mui/icons-material/School";
import { Box, Button, Chip, Paper, Stack, Tooltip, Typography } from "@mui/material";
import { getCreatedAt, getIsRead, getNotificationType } from "../utils/priority.js";

const typeConfig = {
  Placement: {
    color: "primary",
    icon: <BusinessCenterIcon fontSize="small" />
  },
  Result: {
    color: "secondary",
    icon: <SchoolIcon fontSize="small" />
  },
  Event: {
    color: "info",
    icon: <CalendarMonthIcon fontSize="small" />
  }
};

export function NotificationCard({ notification, markingRead, onMarkRead }) {
  const type = getNotificationType(notification);
  const isRead = getIsRead(notification);
  const config = typeConfig[type] || typeConfig.Event;
  const createdAt = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(getCreatedAt(notification)));

  return (
    <Paper
      variant="outlined"
      sx={{
        position: "relative",
        overflow: "hidden",
        p: { xs: 1.75, sm: 2.25 },
        borderColor: isRead ? "divider" : "primary.main",
        boxShadow: isRead ? "none" : "0 10px 30px rgba(23, 105, 170, 0.12)",
        opacity: isRead ? 0.78 : 1,
        transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 14px 34px rgba(15, 23, 42, 0.12)"
        },
        "&::before": {
          content: '""',
          position: "absolute",
          inset: "0 auto 0 0",
          width: 5,
          bgcolor: isRead ? "divider" : `${config.color}.main`
        }
      }}
    >
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Chip icon={config.icon} label={type} size="small" color={config.color} />
          <Tooltip title={isRead ? "Already read" : "Mark this notification as read"}>
            <Chip
              label={isRead ? "Read" : "Unread"}
              size="small"
              color={isRead ? "default" : "warning"}
              variant={isRead ? "outlined" : "filled"}
              onClick={isRead ? undefined : () => onMarkRead(notification.id)}
              sx={{ cursor: isRead ? "default" : "pointer" }}
            />
          </Tooltip>
        </Stack>

        <Box>
          <Typography variant="subtitle1" fontWeight={isRead ? 600 : 800}>
            {notification.title || "Campus notification"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {notification.message || notification.description || "No message available."}
          </Typography>
        </Box>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between">
          <Typography variant="caption" color="text.secondary">
            {createdAt}
          </Typography>
          {!isRead && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<MarkEmailReadIcon />}
              disabled={markingRead}
              onClick={() => onMarkRead(notification.id)}
            >
              {markingRead ? "Updating" : "Mark read"}
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
