import { useState } from "react";
import { Rack } from "./Rack";
import { InsideView } from "./InsideView";
import { PANEL, TEMPLATE } from "./template";
import {
  CATALOG,
  DND_TYPE,
  RU_IN,
  canPlace,
  catalogByType,
  type Placed,
} from "./model";

export default function App() {
  const [placed, setPlaced] = useState<Placed[]>(() =>
    TEMPLATE.map((seed) => ({
      ...seed,
      instanceId: crypto.randomUUID(),
      data: [],
    })),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = placed.find((p) => p.instanceId === selectedId) ?? null;

  function handleDrop(type: string, topRU: number) {
    const item = catalogByType(type);
    if (!canPlace(placed, PANEL, topRU, item.defaultRu, 0, 1)) return;
    const instanceId = crypto.randomUUID();
    setPlaced((prev) => [
      ...prev,
      {
        instanceId,
        type,
        tag: item.defaultTag,
        topRU,
        ru: item.defaultRu,
        xFrac: 0,
        wFrac: 1,
        data: [],
      },
    ]);
    setSelectedId(instanceId);
  }

  function updateTag(tag: string) {
    if (!selected) return;
    setPlaced((prev) =>
      prev.map((p) =>
        p.instanceId === selected.instanceId ? { ...p, tag } : p,
      ),
    );
  }

  function removeSelected() {
    if (!selected) return;
    setPlaced((prev) =>
      prev.filter((p) => p.instanceId !== selected.instanceId),
    );
    setSelectedId(null);
  }

  function exportContract() {
    const contract = {
      schemaVersion: "0.2.0",
      panel: PANEL,
      equipment: [...placed]
        .sort((a, b) => a.topRU - b.topRU || a.xFrac - b.xFrac)
        .map((p) => ({
          instanceId: p.instanceId,
          type: p.type,
          category: catalogByType(p.type).category,
          tag: p.tag,
          desig: p.desig,
          nameplate: p.np,
          topRU: p.topRU,
          ru: p.ru,
          heightIn: p.ru * RU_IN,
          xFrac: p.xFrac,
          wFrac: p.wFrac,
          terminals: catalogByType(p.type).terminals,
          data: p.data,
        })),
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
    <div
      style={{ display: "flex", height: "100vh", width: "100vw", fontSize: 13 }}
    >
      {/* Catalog */}
      <aside
        style={{
          width: 180,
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
              {item.category} · {item.defaultRu}RU
            </div>
          </div>
        ))}
      </aside>

      {/* Views */}
      <main
        style={{
          flex: 1,
          padding: 12,
          overflow: "auto",
          background: "#f7f7f7",
        }}
      >
        <div style={{ marginBottom: 10 }}>
          <strong>{PANEL.name}</strong> — {PANEL.subtitle} · {PANEL.widthIn}"W ×{" "}
          {PANEL.heightIn}"H · {PANEL.totalRU}RU (1RU = {RU_IN}")
          <button onClick={exportContract} style={{ marginLeft: 12 }}>
            Export contract JSON
          </button>
        </div>

        {/* Row 1: front + rear */}
        <div style={{ display: "flex", gap: 32, alignItems: "flex-start" }}>
          <Rack
            caption="FRONT ELEVATION"
            detail="DETAIL A-A"
            view="front"
            panel={PANEL}
            placed={placed}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onDropItem={handleDrop}
          />
          <Rack
            caption="REAR VIEW"
            detail="terminals"
            view="rear"
            panel={PANEL}
            placed={placed}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onDropItem={handleDrop}
          />
        </div>

        {/* Row 2: inside-left + front + inside-right */}
        <div
          style={{
            display: "flex",
            gap: 24,
            alignItems: "flex-start",
            marginTop: 24,
          }}
        >
          <InsideView
            side="left"
            caption="INSIDE LEFT"
            detail="DETAIL B-B"
            panel={PANEL}
          />
          <Rack
            caption="FRONT"
            view="front"
            panel={PANEL}
            placed={placed}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onDropItem={handleDrop}
          />
          <InsideView
            side="right"
            caption="INSIDE RIGHT"
            detail="DETAIL C-C"
            panel={PANEL}
          />
        </div>
      </main>

      {/* Properties */}
      <aside
        style={{
          width: 230,
          flexShrink: 0,
          borderLeft: "1px solid #ccc",
          padding: 10,
          overflowY: "auto",
        }}
      >
        <h3 style={{ margin: "0 0 8px" }}>Properties</h3>
        {!selected && (
          <div style={{ color: "#888" }}>Select equipment to edit.</div>
        )}
        {selected && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 11, color: "#666" }}>
              {selected.type} · {selected.ru}RU (
              {(selected.ru * RU_IN).toFixed(2)}") · @RU
              {selected.topRU}
              {selected.desig ? ` · ${selected.desig}` : ""}
              {selected.np ? ` · ${selected.np}` : ""}
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 11, color: "#666" }}>Tag</span>
              <input
                value={selected.tag}
                onChange={(e) => updateTag(e.target.value)}
              />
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
            <button
              onClick={removeSelected}
              style={{ marginTop: 4, color: "#b91c1c" }}
            >
              Delete
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
