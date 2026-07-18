import { useState } from "react";
import { Rack, DND_TYPE } from "./Rack";
import {
  CATALOG,
  canPlace,
  catalogByType,
  type Panel,
  type Placed,
} from "./model";

// A chosen panel template (the user picks this; selection is out of scope).
const PANEL: Panel = {
  templateId: "FE-LINE.1MPT.CS",
  widthIn: 28,
  heightIn: 90,
  totalRU: 45,
};

export default function App() {
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = placed.find((p) => p.instanceId === selectedId) ?? null;

  function handleDrop(type: string, startRU: number) {
    const item = catalogByType(type);
    if (!canPlace(placed, PANEL, startRU, item.ru)) return; // no fit -> ignore
    const instanceId = crypto.randomUUID();
    setPlaced((prev) => [
      ...prev,
      { instanceId, type, tag: item.defaultTag, startRU, data: [] },
    ]);
    setSelectedId(instanceId);
  }

  function updateTag(tag: string) {
    if (!selected) return;
    setPlaced((prev) =>
      prev.map((p) => (p.instanceId === selected.instanceId ? { ...p, tag } : p)),
    );
  }

  function removeSelected() {
    if (!selected) return;
    setPlaced((prev) => prev.filter((p) => p.instanceId !== selected.instanceId));
    setSelectedId(null);
  }

  // Serialize the neutral contract that a CAD add-in would consume.
  function exportContract() {
    const contract = {
      schemaVersion: "0.1.0",
      panel: PANEL,
      equipment: [...placed]
        .sort((a, b) => a.startRU - b.startRU)
        .map((p) => {
          const item = catalogByType(p.type);
          return {
            instanceId: p.instanceId,
            type: p.type,
            category: item.category,
            tag: p.tag,
            startRU: p.startRU,
            ru: item.ru,
            terminals: item.terminals,
            data: p.data,
          };
        }),
    };
    const blob = new Blob([JSON.stringify(contract, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "panel.contract.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw", fontSize: 13 }}>
      {/* Catalog */}
      <aside
        style={{
          width: 190,
          flexShrink: 0,
          borderRight: "1px solid #ccc",
          padding: 10,
          overflowY: "auto",
        }}
      >
        <h3 style={{ margin: "0 0 8px" }}>Catalog</h3>
        {CATALOG.map((item) => (
          <div
            key={item.type}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DND_TYPE, item.type);
              e.dataTransfer.effectAllowed = "copy";
            }}
            style={{
              padding: "5px 8px",
              marginBottom: 5,
              border: "1px solid #888",
              borderRadius: 3,
              background: "#fafafa",
              cursor: "grab",
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 12 }}>{item.type}</div>
            <div style={{ color: "#666", fontSize: 11 }}>
              {item.category} · {item.ru}RU
            </div>
          </div>
        ))}
      </aside>

      {/* Rack views (front + rear, synced) */}
      <main style={{ flex: 1, padding: 12, overflow: "auto", background: "#f7f7f7" }}>
        <div style={{ marginBottom: 10 }}>
          <strong>{PANEL.templateId}</strong> — {PANEL.widthIn}"W × {PANEL.heightIn}"H ·{" "}
          {PANEL.totalRU}RU
          <button onClick={exportContract} style={{ marginLeft: 12 }}>
            Export contract JSON
          </button>
        </div>
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          <Rack
            title="FRONT ELEVATION"
            view="front"
            panel={PANEL}
            placed={placed}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onDropItem={handleDrop}
          />
          <Rack
            title="REAR VIEW (terminals)"
            view="rear"
            panel={PANEL}
            placed={placed}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onDropItem={handleDrop}
          />
        </div>
      </main>

      {/* Property panel */}
      <aside
        style={{
          width: 240,
          flexShrink: 0,
          borderLeft: "1px solid #ccc",
          padding: 10,
        }}
      >
        <h3 style={{ margin: "0 0 8px" }}>Properties</h3>
        {!selected && <div style={{ color: "#888" }}>Select equipment to edit.</div>}
        {selected && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 11, color: "#666" }}>
              {selected.type} · {catalogByType(selected.type).ru}RU · @RU
              {selected.startRU}
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 11, color: "#666" }}>Tag</span>
              <input value={selected.tag} onChange={(e) => updateTag(e.target.value)} />
            </label>
            <div>
              <div style={{ fontSize: 11, color: "#666", marginBottom: 2 }}>
                Terminals ({catalogByType(selected.type).terminals.length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                {catalogByType(selected.type).terminals.map((t) => (
                  <span
                    key={t.id}
                    style={{
                      border: "1px solid #bbb",
                      borderRadius: 2,
                      padding: "0 3px",
                      fontSize: 10,
                    }}
                  >
                    {t.id}
                    {t.fn ? `:${t.fn}` : ""}
                  </span>
                ))}
              </div>
            </div>
            <button onClick={removeSelected} style={{ marginTop: 4, color: "#b91c1c" }}>
              Delete
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
