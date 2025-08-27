import { useEffect, useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Item } from "../types";

export default function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke<Item[]>("list_items");
      setItems(data);
    } catch (e: any) {
      setError(e?.toString?.() ?? "Failed to load items");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handler = () => {
      void load();
    };
    window.addEventListener("items-changed", handler);
    return () => {
      window.removeEventListener("items-changed", handler);
    };
  }, [load]);

  return { items, loading, error, reload: load };
}
