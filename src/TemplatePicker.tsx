import { PANEL_TEMPLATES, type PanelTemplate } from "./templates";

export function TemplatePicker({ onPick }: { onPick: (t: PanelTemplate) => void }) {
  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        background: "#fafafa",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h2 style={{ margin: 0 }}>Choose a panel template</h2>

      <div style={{ display: "flex", gap: 20 }}>
        {PANEL_TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => onPick(t)}
            style={{
              width: 220,
              padding: 16,
              border: "1px solid #bbb",
              borderRadius: 8,
              background: "#fff",
              cursor: "pointer",
              textAlign: "left",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.name}</div>
            <div style={{ fontSize: 12, color: "#666", marginBottom: 12 }}>
              {t.description}
            </div>
            <div
              style={{
                height: 120,
                border: "2px solid #333",
                borderRadius: 4,
                background: "#f6f7f9",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
            >
              <div style={{ height: 16, background: "#333" }} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                {Array.from({ length: Math.min(t.rows, 8) }).map((_, i) => (
                  <div key={i} style={{ flex: 1, borderBottom: "1px dashed #c4c4cc" }} />
                ))}
              </div>
            </div>
          </button>
        ))}
      </div>

      <p style={{ fontSize: 12, color: "#888", margin: 0 }}>
        Placeholder templates — replace with real Ulteig panel specs.
      </p>
    </div>
  );
}
