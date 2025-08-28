import { useState, useEffect } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";

type Props = {
  open: boolean;
  initialTitle: string;
  onClose: () => void;
  onApply: (title: string) => Promise<void> | void;
};

export default function SettingsDialog({ open, initialTitle, onClose, onApply }: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setError(null);
    }
  }, [open, initialTitle]);

  const handleApply = async () => {
    setSaving(true);
    setError(null);
    try {
      await onApply(title);
    } catch (e: any) {
      console.error("apply settings failed:", e);
      setError(e?.toString?.() ?? "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="settings-dialog">
      <DialogTitle id="settings-dialog">Settings</DialogTitle>
      <DialogContent dividers>
        <TextField
          label="Title"
          fullWidth
          margin="normal"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={saving}
        />
        {error && <div style={{ color: "red", marginTop: 8 }}>{error}</div>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={handleApply} variant="contained" disabled={saving}>
          {saving ? "Saving…" : "Apply"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
