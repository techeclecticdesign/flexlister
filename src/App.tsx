import Header from "./components/Header";
import ItemsList from "./components/ItemsList";
import useItems from "./hooks/useItems";
import { useState } from "react";
import "./App.css";

function App() {
  const { items, loading, error, reload } = useItems();

  const [moveMode, setMoveMode] = useState<boolean>(false);
  const [moveSourcePosition, setMoveSourcePosition] = useState<number | null>(null);

  const handleStartMove = (position: number) => {
    setMoveSourcePosition(position);
    setMoveMode(true);
  };

  const handleExitMove = () => {
    setMoveSourcePosition(null);
    setMoveMode(false);
  };

  const handleFinishMove = async () => {
    setMoveSourcePosition(null);
    setMoveMode(false);
    try {
      await reload();
    } catch (e) {
      console.error("reload after move failed:", e);
    }
  };

  return (
    <main className="container">
      <Header moveMode={moveMode} onExitMove={handleExitMove} />
      {loading && <p>Loading…</p>}
      {error && (
        <p style={{ color: "red" }}>
          {error} <button onClick={reload}>Retry</button>
        </p>
      )}
      {!loading && !error && (
        <ItemsList
          items={items}
          onStartMove={handleStartMove}
          moveMode={moveMode}
          moveSourcePosition={moveSourcePosition}
          onMoveComplete={handleFinishMove}
        />
      )}
    </main>
  );
}

export default App;
