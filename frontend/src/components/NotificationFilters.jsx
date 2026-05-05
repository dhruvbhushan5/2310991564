import FilterListIcon from "@mui/icons-material/FilterList";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography
} from "@mui/material";

const notificationTypes = ["All", "Placement", "Result", "Event"];

export function NotificationFilters({ notificationType, limit, onTypeChange, onLimitChange, view, onViewChange }) {
  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Tooltip title="Filter notifications">
            <FilterListIcon color="action" />
          </Tooltip>
          <Typography variant="subtitle2">Filters</Typography>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={view}
            onChange={(_event, nextView) => nextView && onViewChange(nextView)}
            aria-label="notification view"
          >
            <ToggleButton value="all">All</ToggleButton>
            <ToggleButton value="priority">Top N</ToggleButton>
          </ToggleButtonGroup>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel id="notification-type-label">Type</InputLabel>
            <Select
              labelId="notification-type-label"
              label="Type"
              value={notificationType || "All"}
              onChange={(event) => onTypeChange(event.target.value === "All" ? "" : event.target.value)}
            >
              {notificationTypes.map((type) => (
                <MenuItem key={type} value={type}>
                  {type}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="limit-label">Limit</InputLabel>
            <Select
              labelId="limit-label"
              label="Limit"
              value={limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
            >
              {[5, 10, 20].map((value) => (
                <MenuItem key={value} value={value}>
                  {value}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Stack>
    </Paper>
  );
}
