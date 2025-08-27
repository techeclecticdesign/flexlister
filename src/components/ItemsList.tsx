import type { Item } from "../types";
import MiniButton from "./MiniButton";
import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

type Props = { items: Item[] };

export default function ItemsList({ items }: Props) {
  const [removing, setRemoving] = useState<Record<number, boolean>>({});

  if (items.length === 0) {
    return <p style={{ textAlign: "left" }}>No items yet.</p>;
  }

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

  return (
    <ul style={{ listStyle: "none", padding: 0, marginBottom: 8 }}>
      {items.map((it) => (
        <li
          key={it.position}
          style={{
            padding: "2px 25%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span style={{ textAlign: "left" }}>
            {it.name} {it.position}
          </span>
          <MiniButton onClick={() => handleRemove(it.position)} disabled={!!removing[it.position]}>
            {removing[it.position] ? "Removing…" : "Remove"}
          </MiniButton>
        </li>
      ))}
    </ul>
  );
}
