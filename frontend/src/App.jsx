import RefreshIcon from "@mui/icons-material/Refresh";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import { Alert, Box, Button, Container, Paper, Stack, Typography } from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchNotifications, markNotificationAsRead } from "./api/notificationsApi.js";
import { NotificationFilters } from "./components/NotificationFilters.jsx";
import { NotificationsPage } from "./pages/NotificationsPage.jsx";
import { PriorityNotificationsPage } from "./pages/PriorityNotificationsPage.jsx";

const defaultPagination = {
  page: 1,
  limit: 5,
  total: 0,
  total_pages: 1,
  has_next: false
};

export default function App() {
  const [notifications, setNotifications] = useState([]);
  const [notificationType, setNotificationType] = useState("");
  const [limit, setLimit] = useState(5);
  const [page, setPage] = useState(1);
  const [view, setView] = useState("all");
  const [pagination, setPagination] = useState(defaultPagination);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [markingReadId, setMarkingReadId] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    setWarning("");

    try {
      const response = await fetchNotifications({ limit, page, notificationType });
      setNotifications(response.data);
      setPagination(response.pagination);
      setWarning(response.warning || "");
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }, [limit, page, notificationType]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !(item.is_read ?? item.isRead)).length,
    [notifications]
  );

  async function handleMarkRead(notificationId) {
    setMarkingReadId(notificationId);
    setError("");

    try {
      const response = await markNotificationAsRead(notificationId);
      const readAt = response.data?.read_at || new Date().toISOString();

      setNotifications((currentNotifications) =>
        currentNotifications.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true, isRead: true, read_at: readAt, readAt }
            : notification
        )
      );
    } catch (nextError) {
      setError(nextError.message || "Unable to mark notification as read.");
    } finally {
      setMarkingReadId("");
    }
  }

  function handleTypeChange(nextType) {
    setNotificationType(nextType);
    setPage(1);
  }

  function handleLimitChange(nextLimit) {
    setLimit(nextLimit);
    setPage(1);
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        py: { xs: 2, md: 4 },
        background:
          "linear-gradient(180deg, rgba(231, 241, 250, 0.95) 0%, rgba(247, 249, 251, 1) 42%, rgba(255, 255, 255, 1) 100%)"
      }}
    >
      <Container maxWidth="md">
        <Stack spacing={2.5}>
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2, sm: 3 },
              borderColor: "rgba(23, 105, 170, 0.18)",
              boxShadow: "0 18px 50px rgba(15, 23, 42, 0.08)"
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", sm: "center" }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box
                  sx={{
                    display: "grid",
                    placeItems: "center",
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    bgcolor: "primary.main",
                    color: "primary.contrastText"
                  }}
                >
                  <NotificationsActiveIcon />
                </Box>
                <Box>
                  <Typography variant="h4">Campus Notifications</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Live placement, result, and event updates
                  </Typography>
                </Box>
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <Paper variant="outlined" sx={{ px: 1.5, py: 1, minWidth: 120 }}>
                  <Typography variant="caption" color="text.secondary">
                    Unread here
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <DoneAllIcon fontSize="small" color="primary" />
                    <Typography variant="h6">{unreadCount}</Typography>
                  </Stack>
                </Paper>
                <Paper variant="outlined" sx={{ px: 1.5, py: 1, minWidth: 120 }}>
                  <Typography variant="caption" color="text.secondary">
                    Total
                  </Typography>
                  <Typography variant="h6">{pagination.total}</Typography>
                </Paper>
                <Button startIcon={<RefreshIcon />} variant="contained" onClick={loadNotifications} disabled={loading}>
                  Refresh
                </Button>
              </Stack>
            </Stack>
          </Paper>

          <NotificationFilters
            notificationType={notificationType}
            limit={limit}
            onTypeChange={handleTypeChange}
            onLimitChange={handleLimitChange}
            view={view}
            onViewChange={setView}
          />

          {warning && <Alert severity="warning">{warning}</Alert>}

          {view === "all" ? (
            <NotificationsPage
              notifications={notifications}
              loading={loading}
              error={error}
              pagination={pagination}
              markingReadId={markingReadId}
              onMarkRead={handleMarkRead}
              onPageChange={setPage}
            />
          ) : (
            <PriorityNotificationsPage
              notifications={notifications}
              loading={loading}
              error={error}
              markingReadId={markingReadId}
              onMarkRead={handleMarkRead}
            />
          )}
        </Stack>
      </Container>
    </Box>
  );
}
