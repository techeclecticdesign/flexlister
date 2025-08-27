import Header from "./components/Header";
import ItemsList from "./components/ItemsList";
import useItems from "./hooks/useItems";
import "./App.css";

function App() {
  const { items, loading, error, reload } = useItems();

  return (
    <main className="container">
      <Header />
      {loading && <p>Loading…</p>}
      {error && (
        <p style={{ color: "red" }}>
          {error} <button onClick={reload}>Retry</button>
        </p>
      )}
      {!loading && !error && <ItemsList items={items} />}
    </main>
  );
}

export default App;
