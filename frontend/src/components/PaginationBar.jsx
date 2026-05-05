import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { Button, Stack, Typography } from "@mui/material";

export function PaginationBar({ page, totalPages, hasNext, onPageChange }) {
  const canGoBack = page > 1;
  const canGoNext = hasNext || page < totalPages;

  return (
    <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
      <Button
        startIcon={<NavigateBeforeIcon />}
        variant="outlined"
        disabled={!canGoBack}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <Typography variant="body2" color="text.secondary">
        Page {page} of {Math.max(totalPages || 1, 1)}
      </Typography>
      <Button
        endIcon={<NavigateNextIcon />}
        variant="outlined"
        disabled={!canGoNext}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </Stack>
  );
}
