import { Stack } from "@mui/material";
import { NotificationList } from "../components/NotificationList.jsx";
import { PaginationBar } from "../components/PaginationBar.jsx";

export function NotificationsPage({
  notifications,
  loading,
  error,
  pagination,
  markingReadId,
  onMarkRead,
  onPageChange
}) {
  return (
    <Stack spacing={2}>
      <NotificationList
        notifications={notifications}
        loading={loading}
        error={error}
        markingReadId={markingReadId}
        onMarkRead={onMarkRead}
      />
      {!loading && !error && (
        <PaginationBar
          page={pagination.page}
          totalPages={pagination.total_pages}
          hasNext={pagination.has_next}
          onPageChange={onPageChange}
        />
      )}
    </Stack>
  );
}
