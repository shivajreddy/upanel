import { useEffect, useState } from "react";
import { parseDetail, type Detail } from "./dxf";
import { DetailView } from "./DetailView";

type LibEntry = { name: string; file: string; annotation?: Record<string, string> };

export default function App() {
  const [lib, setLib] = useState<LibEntry[]>([]);
  const [entry, setEntry] = useState<LibEntry | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showTerminals, setShowTerminals] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  // The "available details" library (manifest of DXF files under public/details).
  useEffect(() => {
    fetch("/details/index.json")
      .then((r) => r.json())
      .then((entries: LibEntry[]) => {
        setLib(entries);
        if (entries[0]) load(entries[0]);
      })
      .catch(() => setError("Could not read /details/index.json"));
  }, []);

  async function load(e: LibEntry) {
    setEntry(e);
    setError(null);
    setSelected(null);
    try {
      const text = await fetch(`/details/${e.file}`).then((r) => r.text());
      setDetail(parseDetail(e.name, text));
    } catch (err) {
      setError(`Failed to load ${e.file}: ${(err as Error).message}`);
      setDetail(null);
    }
  }

  async function onDrop(ev: React.DragEvent) {
    ev.preventDefault();
    const file = ev.dataTransfer.files?.[0];
    if (!file) return;
    if (!/\.dxf$/i.test(file.name)) {
      setError(`${file.name} is not a DXF. Export from AutoCAD with DXFOUT (DWG cannot be read directly).`);
      return;
    }
    try {
      const text = await file.text();
      setEntry({ name: file.name, file: file.name });
      setDetail(parseDetail(file.name, text));
      setError(null);
      setSelected(null);
    } catch (err) {
      setError(`Parse failed: ${(err as Error).message}`);
    }
  }

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      style={{ display: "flex", height: "100vh", background: "#151a22", color: "#d8dee9", fontSize: 13 }}
    >
      {/* Available details */}
      <aside
        style={{
          width: 230,
          flexShrink: 0,
          borderRight: "1px solid #2a3340",
          padding: 12,
          overflowY: "auto",
        }}
      >
        <h3 style={{ margin: "0 0 8px", fontSize: 14 }}>Available details</h3>
        {lib.map((e) => (
          <div
            key={e.file}
            onClick={() => load(e)}
            style={{
              padding: "6px 8px",
              marginBottom: 6,
              borderRadius: 3,
              cursor: "pointer",
              background: entry?.file === e.file ? "#2b3a52" : "#1e2430",
              border: "1px solid #3a4553",
            }}
          >
            <div style={{ fontWeight: 600 }}>{e.name}</div>
            <div style={{ color: "#8a97a8", fontSize: 11 }}>{e.file}</div>
          </div>
        ))}

        <div
          style={{
            marginTop: 12,
            padding: 10,
            border: "1px dashed #4a5768",
            borderRadius: 4,
            color: "#8a97a8",
            fontSize: 11,
          }}
        >
          Drop a <b>.dxf</b> anywhere to preview it.
        </div>

        {error && <div style={{ marginTop: 10, color: "#ff8a8a", fontSize: 11 }}>{error}</div>}

        {detail && detail.attributes.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 11, color: "#8a97a8", marginBottom: 4 }}>
              block attributes ({detail.attributes.length})
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
              {detail.attributes.map((a) => (
                <span
                  key={a.tag}
                  style={{
                    border: "1px solid #3a4553",
                    borderRadius: 2,
                    padding: "0 4px",
                    fontSize: 10,
                    color: "#9fb4cc",
                  }}
                >
                  {a.tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Viewer */}
      <main
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          padding: 14,
        }}
      >
        <div
          style={{
            flexShrink: 0,
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <strong style={{ fontSize: 15 }}>{entry?.name ?? "—"}</strong>
          <label style={{ fontSize: 12 }}>
            <input
              type="checkbox"
              checked={showTerminals}
              onChange={(e) => setShowTerminals(e.target.checked)}
            />{" "}
            terminals + annotation
          </label>
          {selected && <span style={{ color: "#ffcc00", fontSize: 12 }}>picked: {selected}</span>}
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            border: "1px solid #3a4553",
            borderRadius: 4,
            overflow: "hidden",
          }}
        >
          {detail ? (
            <DetailView
              detail={detail}
              showTerminals={showTerminals}
              annotation={entry?.annotation}
              selected={selected}
              onPickTerminal={setSelected}
            />
          ) : (
            <div style={{ padding: 16, color: "#8a97a8" }}>No detail loaded.</div>
          )}
        </div>

        {/* What the parser understood */}
        {detail && (
          <div
            style={{
              flexShrink: 0,
              marginTop: 10,
              display: "flex",
              gap: 24,
              flexWrap: "wrap",
              alignItems: "flex-start",
            }}
          >
            <Stat label="entities" value={detail.stats.entities} />
            <Stat label="blocks" value={detail.stats.blocks} />
            <Stat label="primitives" value={detail.prims.length} />
            <Stat label="terminals" value={detail.terminals.length} />
            <Stat label="attributes" value={detail.attributes.length} />
            <div>
              <div style={{ fontSize: 11, color: "#8a97a8" }}>layers</div>
              <div style={{ fontSize: 12 }}>{detail.stats.layers.join(", ") || "—"}</div>
            </div>
          </div>
        )}

        {detail && detail.terminals.length === 0 && (
          <div style={{ flexShrink: 0, marginTop: 8, color: "#ffb86b", fontSize: 12 }}>
            No terminal anchors found. Add TEXT/POINT on a layer matching{" "}
            <code>TERMINALS</code> or <code>INSERTION POINTS</code>, named with the terminal id.
          </div>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: "#8a97a8" }}>{label}</div>
      <div style={{ fontSize: 16 }}>{value}</div>
    </div>
  );
}
