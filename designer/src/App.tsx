import { useState } from "react";
import { Rack } from "./Rack";
import { InsideView } from "./InsideView";
import { PANEL, DEVICES, CONDUCTORS, CABLES } from "./template";
import {
  CATALOG,
  DND_TYPE,
  RU_IN,
  canPlace,
  catalogByType,
  conductorsOf,
  hasPlacement,
  terminalsOf,
  type Conductor,
  type Device,
  type Endpoint,
} from "./model";

const INLINE_TYPES = ["Terminal Block", "Fuse", "CT Shorting Block"];

function nextWireId(cs: Conductor[]): string {
  const max = cs.reduce((m, c) => {
    const n = parseInt(c.id.replace(/\D/g, ""), 10);
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `W${String(max + 1).padStart(3, "0")}`;
}

// Small form to wire a terminal of `from` to a terminal of another device.
// Keyed by from.instanceId in the parent so it resets on selection change.
function WireEditor({
  from,
  devices,
  onAdd,
}: {
  from: Device;
  devices: Device[];
  onAdd: (fromTerminal: string, to: Endpoint) => void;
}) {
  const fromTerms = terminalsOf(from);
  const targets = devices.filter((d) => d.instanceId !== from.instanceId);
  const [fromTerm, setFromTerm] = useState(fromTerms[0]?.id ?? "");
  const [toDev, setToDev] = useState(targets[0]?.instanceId ?? "");
  const [toTerm, setToTerm] = useState(
    () => terminalsOf(devices.find((d) => d.instanceId === targets[0]?.instanceId) ?? from)[0]?.id ?? "",
  );

  const target = devices.find((d) => d.instanceId === toDev);
  const toTerms = target ? terminalsOf(target) : [];

  function pickToDev(id: string) {
    setToDev(id);
    const t = devices.find((d) => d.instanceId === id);
    setToTerm(t ? terminalsOf(t)[0]?.id ?? "" : "");
  }

  if (fromTerms.length === 0)
    return <div style={{ fontSize: 11, color: "#888" }}>This device has no terminals.</div>;

  const sel: React.CSSProperties = { fontSize: 11, width: "100%" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 4 }}>
      <select style={sel} value={fromTerm} onChange={(e) => setFromTerm(e.target.value)}>
        {fromTerms.map((t) => (
          <option key={t.id} value={t.id}>
            {t.id}
            {t.fn ? `:${t.fn}` : ""}
          </option>
        ))}
      </select>
      <div style={{ textAlign: "center", fontSize: 10, color: "#888" }}>▼ to</div>
      <select style={sel} value={toDev} onChange={(e) => pickToDev(e.target.value)}>
        {targets.map((d) => (
          <option key={d.instanceId} value={d.instanceId}>
            {d.tag}
            {d.desig ? ` (${d.desig})` : ""}
          </option>
        ))}
      </select>
      <select style={sel} value={toTerm} onChange={(e) => setToTerm(e.target.value)}>
        {toTerms.map((t) => (
          <option key={t.id} value={t.id}>
            {t.id}
            {t.fn ? `:${t.fn}` : ""}
          </option>
        ))}
      </select>
      <button
        disabled={!fromTerm || !toDev || !toTerm}
        onClick={() => onAdd(fromTerm, { instanceId: toDev, terminalId: toTerm })}
      >
        + Add wire
      </button>
    </div>
  );
}

export default function App() {
  const [devices, setDevices] = useState<Device[]>(DEVICES);
  const [conductors, setConductors] = useState<Conductor[]>(CONDUCTORS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inlineType, setInlineType] = useState(INLINE_TYPES[0]);

  const selected = devices.find((d) => d.instanceId === selectedId) ?? null;
  const inlineDevices = devices.filter((d) => !hasPlacement(d));
  const tagOf = (id: string) => devices.find((d) => d.instanceId === id)?.tag ?? id;

  function handleDrop(type: string, topRU: number) {
    const item = catalogByType(type);
    if (!item.rackMounted) return;
    if (!canPlace(devices, PANEL, topRU, item.defaultRu, 0, 1)) return;
    const instanceId = crypto.randomUUID();
    setDevices((prev) => [
      ...prev,
      { instanceId, type, tag: item.defaultTag, topRU, ru: item.defaultRu, xFrac: 0, wFrac: 1, data: [] },
    ]);
    setSelectedId(instanceId);
  }

  function addInline() {
    const item = catalogByType(inlineType);
    const instanceId = crypto.randomUUID();
    setDevices((prev) => [...prev, { instanceId, type: inlineType, tag: item.defaultTag, data: [] }]);
    setSelectedId(instanceId);
  }

  function updateTag(tag: string) {
    if (!selected) return;
    setDevices((prev) => prev.map((d) => (d.instanceId === selected.instanceId ? { ...d, tag } : d)));
  }

  function removeSelected() {
    if (!selected) return;
    const id = selected.instanceId;
    setDevices((prev) => prev.filter((d) => d.instanceId !== id));
    setConductors((prev) => prev.filter((c) => c.from.instanceId !== id && c.to.instanceId !== id));
    setSelectedId(null);
  }

  function addWire(fromTerminal: string, to: Endpoint) {
    if (!selected) return;
    setConductors((prev) => [
      ...prev,
      {
        id: nextWireId(prev),
        from: { instanceId: selected.instanceId, terminalId: fromTerminal },
        to,
        gauge: "#12",
        color: "GRAY SIS",
      },
    ]);
  }

  function removeWire(id: string) {
    setConductors((prev) => prev.filter((c) => c.id !== id));
  }

  function exportContract() {
    const contract = {
      schemaVersion: "0.4.0",
      panel: PANEL,
      devices: devices.map((d) => ({
        instanceId: d.instanceId,
        type: d.type,
        category: catalogByType(d.type).category,
        tag: d.tag,
        desig: d.desig,
        nameplate: d.np,
        topRU: d.topRU,
        ru: d.ru,
        heightIn: d.ru !== undefined ? d.ru * RU_IN : undefined,
        xFrac: d.xFrac,
        wFrac: d.wFrac,
        terminals: terminalsOf(d),
        data: d.data,
      })),
      conductors,
      cables: CABLES,
    };
    const blob = new Blob([JSON.stringify(contract, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "panel.contract.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw", fontSize: 13 }}>
      {/* Catalog + inline devices */}
      <aside style={{ width: 190, flexShrink: 0, borderRight: "1px solid #ccc", padding: 10, overflowY: "auto" }}>
        <h3 style={{ margin: "0 0 8px" }}>Catalog</h3>
        {CATALOG.filter((c) => c.rackMounted).map((item) => (
          <div
            key={item.type}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DND_TYPE, item.type);
              e.dataTransfer.effectAllowed = "copy";
            }}
            style={{ padding: "5px 8px", marginBottom: 5, border: "1px solid #888", borderRadius: 3, background: "#fafafa", cursor: "grab" }}
          >
            <div style={{ fontWeight: 600, fontSize: 12 }}>{item.type}</div>
            <div style={{ color: "#666", fontSize: 11 }}>{item.category} · {item.defaultRu}RU</div>
          </div>
        ))}

        <h3 style={{ margin: "14px 0 6px" }}>Inline devices</h3>
        {inlineDevices.map((d) => (
          <div
            key={d.instanceId}
            onClick={() => setSelectedId(d.instanceId)}
            style={{
              padding: "4px 8px",
              marginBottom: 4,
              border: d.instanceId === selectedId ? "2px solid #2563eb" : "1px solid #bbb",
              borderRadius: 3,
              background: "#fff",
              cursor: "pointer",
              fontSize: 12,
            }}
          >
            <b>{d.tag}</b> <span style={{ color: "#666" }}>· {d.type}</span>
          </div>
        ))}
        <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
          <select style={{ flex: 1, fontSize: 11 }} value={inlineType} onChange={(e) => setInlineType(e.target.value)}>
            {INLINE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <button onClick={addInline}>+</button>
        </div>
      </aside>

      {/* Views */}
      <main style={{ flex: 1, padding: 12, overflow: "auto", background: "#f7f7f7" }}>
        <div style={{ marginBottom: 10 }}>
          <strong>{PANEL.name}</strong> — {PANEL.subtitle} · {PANEL.widthIn}"W × {PANEL.heightIn}"H · {PANEL.totalRU}RU
          <span style={{ marginLeft: 12, color: "#666" }}>
            {devices.length} devices · {conductors.length} wires
          </span>
          <button onClick={exportContract} style={{ marginLeft: 12 }}>Export contract JSON</button>
        </div>

        <div style={{ display: "flex", gap: 32, alignItems: "flex-start" }}>
          <Rack caption="FRONT ELEVATION" detail="DETAIL A-A" view="front" panel={PANEL} devices={devices} selectedId={selectedId} onSelect={setSelectedId} onDropItem={handleDrop} />
          <Rack caption="REAR VIEW" detail="terminals" view="rear" panel={PANEL} devices={devices} selectedId={selectedId} onSelect={setSelectedId} onDropItem={handleDrop} />
        </div>

        <div style={{ display: "flex", gap: 24, alignItems: "flex-start", marginTop: 24 }}>
          <InsideView side="left" caption="INSIDE LEFT" detail="DETAIL B-B" panel={PANEL} />
          <Rack caption="FRONT" view="front" panel={PANEL} devices={devices} selectedId={selectedId} onSelect={setSelectedId} onDropItem={handleDrop} />
          <InsideView side="right" caption="INSIDE RIGHT" detail="DETAIL C-C" panel={PANEL} />
        </div>
      </main>

      {/* Properties + connectivity */}
      <aside style={{ width: 250, flexShrink: 0, borderLeft: "1px solid #ccc", padding: 10, overflowY: "auto" }}>
        <h3 style={{ margin: "0 0 8px" }}>Properties</h3>
        {!selected && <div style={{ color: "#888" }}>Select a device (rack or inline) to edit.</div>}
        {selected && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 11, color: "#666" }}>
              {selected.type} · {catalogByType(selected.type).category}
              {hasPlacement(selected) ? ` · @RU${selected.topRU} · ${selected.ru}RU` : " · inline"}
              {selected.desig ? ` · ${selected.desig}` : ""}
              {selected.np ? ` · ${selected.np}` : ""}
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 11, color: "#666" }}>Tag</span>
              <input value={selected.tag} onChange={(e) => updateTag(e.target.value)} />
            </label>

            <div>
              <div style={{ fontSize: 11, color: "#666", marginBottom: 2 }}>
                Terminals ({terminalsOf(selected).length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                {terminalsOf(selected).map((t) => (
                  <span key={t.id} style={{ border: "1px solid #bbb", borderRadius: 2, padding: "0 3px", fontSize: 10 }}>
                    {t.id}
                    {t.fn ? `:${t.fn}` : ""}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: "#666", marginBottom: 2, fontWeight: 600 }}>
                Wires ({conductorsOf(conductors, selected.instanceId).length})
              </div>
              {conductorsOf(conductors, selected.instanceId).map((c) => {
                const outgoing = c.from.instanceId === selected.instanceId;
                const local = outgoing ? c.from.terminalId : c.to.terminalId;
                const other = outgoing ? c.to : c.from;
                return (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, marginBottom: 2 }}>
                    <span style={{ color: "#888" }}>{c.id}</span>
                    <span style={{ flex: 1 }}>
                      {local} → {tagOf(other.instanceId)}.{other.terminalId}
                    </span>
                    <button onClick={() => removeWire(c.id)} style={{ fontSize: 10 }}>✕</button>
                  </div>
                );
              })}
              <WireEditor key={selected.instanceId} from={selected} devices={devices} onAdd={addWire} />
            </div>

            <button onClick={removeSelected} style={{ marginTop: 4, color: "#b91c1c" }}>
              Delete device
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
