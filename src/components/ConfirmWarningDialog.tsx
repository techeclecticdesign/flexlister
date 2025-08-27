import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  loading?: boolean;
  message?: string;
};

export default function ConfirmWarningDialog({
  open,
  onClose,
  onConfirm,
  loading = false,
  message = "This action is destructive. Continue?",
}: Props) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="confirm-warning-dialog"
    >
      <DialogTitle
        id="confirm-warning-dialog"
        sx={{ display: "flex", alignItems: "center", gap: 1 }}
      >
        <Box sx={{ color: "warning.main", display: "flex", alignItems: "center" }}>
          <WarningAmberIcon />
        </Box>
        <Typography variant="h6" component="span">
          Warning
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body1" sx={{ color: "text.primary" }}>
          {message}
        </Typography>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={onConfirm} variant="contained" color="error" disabled={loading}>
          {loading ? "Processing…" : "Continue"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
