import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import SettingsDialog from "./SettingsDialog";
import IconButton from "@mui/material/IconButton";
import SettingsIcon from "@mui/icons-material/Settings";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import ShuffleRoundedIcon from "@mui/icons-material/ShuffleRounded";
import AddItemDialog from "./AddItemDialog";
import ConfirmWarningDialog from "./ConfirmWarningDialog";

type Settings = { title: string; items_label: string };

type Props = {
  moveMode?: boolean;
  onExitMove?: () => void;
};

export default function Header({ moveMode = false, onExitMove }: Props) {
  const [title, setTitle] = useState<string>("FlexLister List");
  const [itemsLabel, setItemsLabel] = useState<string>("Items");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    invoke<Settings>("get_settings")
      .then((s) => {
        if (!mounted || !s) return;
        setTitle(s.title ?? "FlexLister List");
        setItemsLabel(s.items_label ?? "Items");
      })
      .catch((e) => {
        console.error("get_settings failed:", e);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleApply = async (newTitle: string, newItemsLabel: string) => {
    try {
      await invoke("update_settings", { title: newTitle, itemsLabel: newItemsLabel });
      setTitle(newTitle);
      setItemsLabel(newItemsLabel);
      setDialogOpen(false);
    } catch (err) {
      console.error("update_settings failed:", err);
      throw err;
    }
  };

  const handleShuffle = () => {
    if (shuffling) return;
    setConfirmOpen(true);
  };

  const handleConfirmShuffle = async () => {
    setShuffling(true);
    try {
      await invoke("shuffle_items");
      window.dispatchEvent(new Event("items-changed"));
      setConfirmOpen(false);
    } catch (e) {
      console.error("shuffle_items failed:", e);
    } finally {
      setShuffling(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <header style={{ padding: "8px 0 16px 24px", background: "PowderBlue" }}>
        {moveMode ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ width: 48 }} />
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: 0, textAlign: "center", fontSize: 24 }}>
                Select destination position
              </h2>
            </div>
            <div>
              <IconButton aria-label="cancel-move" onClick={() => onExitMove?.()} size="large">
                <CloseIcon />
              </IconButton>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h1 style={{ margin: 0, fontSize: 24, textAlign: "left" }}>{title}</h1>
            <div>
              <IconButton aria-label="add-item" onClick={() => setAddDialogOpen(true)} size="large">
                <AddIcon />
              </IconButton>
              <IconButton
                aria-label="shuffle"
                onClick={handleShuffle}
                size="large"
                disabled={shuffling}
                sx={{ ml: 1 }}
              >
                <ShuffleRoundedIcon />
              </IconButton>
              <IconButton
                aria-label="settings"
                onClick={() => setDialogOpen(true)}
                size="large"
                sx={{ ml: 1 }}
              >
                <SettingsIcon />
              </IconButton>
            </div>
          </div>
        )}
      </header>

      <AddItemDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onAdded={() => {
          window.dispatchEvent(new Event("items-changed"));
          setAddDialogOpen(false);
        }}
      />
      <SettingsDialog
        open={dialogOpen}
        initialTitle={title}
        initialItemsLabel={itemsLabel}
        onClose={() => setDialogOpen(false)}
        onApply={handleApply}
      />
      <ConfirmWarningDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmShuffle}
        loading={shuffling}
        message={
          "Clicking continue will erase the position of all items in your list and reassign them in a completely random order. There is no reversing this once you proceed. If this is not what you want, click Cancel now."
        }
      />
    </>
  );
}
