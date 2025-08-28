import type { Item } from "../types";
import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import MiniButton from "./MiniButton";
import EastIcon from "@mui/icons-material/East";

type Props = {
  items: Item[];
  onStartMove?: (position: number) => void;
  moveMode?: boolean;
  moveSourcePosition?: number | null;
  onMoveComplete?: () => void;
};

export default function ItemsList({
  items,
  onStartMove,
  moveMode = false,
  moveSourcePosition = null,
  onMoveComplete,
}: Props) {
  const [removing, setRemoving] = useState<Record<number, boolean>>({});
  const [hovered, setHovered] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);

  const rowStyle = {
    padding: "1px 20%",
    display: "flex",
    alignItems: "center",
    gap: 12,
    borderRadius: 4,
    transition: "background 120ms linear",
    cursor: moveMode ? "pointer" : "default",
  };

  const performMove = async (destHover: number) => {
    if (moving) return;
    if (moveSourcePosition == null) return;
    setMoving(true);
    try {
      await invoke("move_item", { source: moveSourcePosition, destHover: destHover });
      onMoveComplete?.();
    } catch (e) {
      console.error("move_item failed:", e);
    } finally {
      setMoving(false);
    }
  };

  const handleRemove = async (position: number) => {
    if (removing[position]) return;
    setRemoving((s) => ({ ...s, [position]: true }));
    try {
      await invoke("remove_item", { position });
      window.dispatchEvent(new Event("items-changed"));
    } catch (e) {
      console.error("remove_item failed:", e);
    } finally {
      setRemoving((s) => {
        const copy = { ...s };
        delete copy[position];
        return copy;
      });
    }
  };

  const handleStartMove = (position: number) => {
    onStartMove?.(position);
  };

  const moveToBottom = async (position: number) => {
    if (moving) return;
    setMoving(true);
    try {
      await invoke("move_item", { source: position, destHover: items.length + 1 });
      onMoveComplete?.();
    } catch (e) {
      console.error("move_item (moveToBottom) failed:", e);
    } finally {
      setMoving(false);
    }
  };

  return (
    <ul style={{ listStyle: "none", padding: 0, marginBottom: 8 }}>
      {items.length === 0 ? (
        <li style={{ padding: "1px 20%", color: "#666" }}>No items yet.</li>
      ) : (
        items.map((it, idx) => {
          const isHovered = hovered === it.position;
          const isSource = moveMode && moveSourcePosition === it.position;
          const showIcon = moveMode && isHovered;
          const background = isSource
            ? "#f3f3f3"
            : moveMode && isHovered
              ? "#d8d8d8"
              : "transparent";

          return (
            <li
              key={`item-${it.position}-${idx}`}
              onMouseEnter={() => {
                if (moveMode) setHovered(it.position);
              }}
              onMouseLeave={() => {
                if (moveMode) setHovered((h) => (h === it.position ? null : h));
              }}
              onClick={() => {
                if (moveMode && moveSourcePosition != null) {
                  void performMove(it.position);
                }
              }}
              style={rowStyle}
            >
              <div
                style={{
                  width: 32,
                  display: "flex",
                  justifyContent: "center",
                }}
              >
                <EastIcon
                  fontSize="small"
                  sx={{
                    visibility: showIcon ? "visible" : "hidden",
                    opacity: showIcon ? 1 : 0,
                    transition: "opacity 120ms linear, visibility 120ms",
                    color: "primary.main",
                  }}
                />
              </div>
              <span
                style={{
                  flex: 1,
                  textAlign: "left",
                  padding: "1px 12px",
                  background,
                  borderRadius: 4,
                  transition: "background 120ms linear",
                }}
              >
                {it.name}
              </span>
              <div
                style={{ display: "flex", gap: 8 }}
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                <MiniButton
                  onClick={() => {
                    void handleRemove(it.position);
                  }}
                  disabled={!!removing[it.position] || moving}
                  color="error"
                >
                  {removing[it.position] ? "Removing…" : "Remove"}
                </MiniButton>
                <MiniButton
                  onClick={() => {
                    handleStartMove(it.position);
                  }}
                  color="primary"
                  disabled={moving}
                >
                  Move
                </MiniButton>
                <MiniButton
                  onClick={() => {
                    void moveToBottom(it.position);
                  }}
                  color="success"
                  disabled={moving}
                >
                  Bottom
                </MiniButton>
              </div>
            </li>
          );
        })
      )}
      <li
        key="insert-bottom"
        onMouseEnter={() => {
          if (moveMode) setHovered(items.length + 1);
        }}
        onMouseLeave={() => {
          if (moveMode) setHovered((h) => (h === items.length + 1 ? null : h));
        }}
        onClick={() => {
          if (moveMode && moveSourcePosition != null) {
            void performMove(items.length + 1);
          }
        }}
        style={rowStyle}
      >
        <div
          style={{
            width: 32,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <EastIcon
            fontSize="small"
            sx={{
              visibility: moveMode && hovered === items.length + 1 ? "visible" : "hidden",
              opacity: moveMode && hovered === items.length + 1 ? 1 : 0,
              transition: "opacity 120ms linear, visibility 120ms",
              color: "primary.main",
            }}
          />
        </div>
        <span
          style={{
            flex: 1,
            textAlign: "left",
            padding: "1px 20%",
            background: moveMode && hovered === items.length + 1 ? "#d8d8d8" : "transparent",
            borderRadius: 4,
            transition: "background 120ms linear",
          }}
          aria-hidden
        >
          &nbsp;
        </span>
        <div style={{ padding: "1px 32px", width: 64 }} />
      </li>
    </ul>
  );
}
