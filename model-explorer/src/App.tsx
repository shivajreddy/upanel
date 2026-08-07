import { useMemo, useState } from "react";
import { buildJsonSchema, GROUPS, SCHEMA_VERSION } from "./schema";
import { describeType, instancesOf, usedBy, type SchemaNode } from "./introspect";
import { JsonView } from "./JsonView";
import { GraphView } from "./GraphView";
import panelDoc from "../../contract/panel.contract.json";
import substationDoc from "../../contract/substation.example.json";

const DOCS: Record<string, { label: string; doc: SchemaNode }> = {
  substation: { label: "substation.example.json", doc: substationDoc as SchemaNode },
  panel: { label: "panel.contract.json", doc: panelDoc as SchemaNode },
};

type RightTab = "instances" | "document" | "graph";

export default function App() {
  const schema = useMemo(() => buildJsonSchema(), []);
  const [typeName, setTypeName] = useState("UPanelContract");
  const [docKey, setDocKey] = useState<keyof typeof DOCS>("substation");
  const [tab, setTab] = useState<RightTab>("instances");

  const doc = DOCS[docKey].doc;
  const type = describeType(schema, typeName);
  const consumers = usedBy(schema, typeName);
  const instances = instancesOf(doc, typeName);

  const link: React.CSSProperties = { color: "#2563eb", cursor: "pointer", textDecoration: "none" };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", fontSize: 13 }}>
      {/* header */}
      <header
        style={{
          padding: "8px 14px",
          borderBottom: "1px solid #ddd",
          display: "flex",
          alignItems: "baseline",
          gap: 14,
          background: "#fafafa",
        }}
      >
        <strong style={{ fontSize: 15 }}>uPanel Model Explorer</strong>
        <span style={{ color: "#666" }}>schema {SCHEMA_VERSION}</span>
        <span style={{ flex: 1 }} />
        <span style={{ color: "#666", fontSize: 11 }}>agent surface:</span>
        <a href="/schema.json" style={link}>/schema.json</a>
        <a href="/llms.txt" style={link}>/llms.txt</a>
        <a href="/examples/" style={link}>/examples/</a>
      </header>

      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* left: type nav */}
        <nav style={{ width: 230, borderRight: "1px solid #ddd", overflowY: "auto", padding: 10 }}>
          <div style={{ fontSize: 11, color: "#666", marginBottom: 4 }}>DOCUMENT</div>
          <select
            value={docKey}
            onChange={(e) => setDocKey(e.target.value as keyof typeof DOCS)}
            style={{ width: "100%", marginBottom: 12, fontSize: 12 }}
          >
            {Object.entries(DOCS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          <div
            onClick={() => setTypeName("UPanelContract")}
            style={{
              padding: "4px 6px",
              marginBottom: 10,
              borderRadius: 3,
              cursor: "pointer",
              fontWeight: 700,
              background: typeName === "UPanelContract" ? "#dbeafe" : "transparent",
            }}
          >
            UPanelContract <span style={{ color: "#888", fontWeight: 400 }}>(root)</span>
          </div>

          {GROUPS.map((g) => (
            <div key={g.title} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#444" }}>{g.title}</div>
              <div style={{ fontSize: 10, color: "#888", marginBottom: 4 }}>{g.note}</div>
              {g.types.map((t) => (
                <div
                  key={t}
                  onClick={() => setTypeName(t)}
                  style={{
                    padding: "3px 6px",
                    borderRadius: 3,
                    cursor: "pointer",
                    background: typeName === t ? "#dbeafe" : "transparent",
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          ))}
        </nav>

        {/* center: type reference, generated from the schema */}
        <main style={{ flex: 1, overflowY: "auto", padding: "14px 18px", minWidth: 0 }}>
          {!type && <div style={{ color: "#888" }}>Unknown type.</div>}
          {type && (
            <>
              <h2 style={{ margin: "0 0 4px" }}>{type.name}</h2>
              <p style={{ margin: "0 0 14px", color: "#444", maxWidth: 760 }}>{type.description}</p>

              <table style={{ borderCollapse: "collapse", width: "100%", maxWidth: 900 }}>
                <thead>
                  <tr style={{ textAlign: "left", background: "#f5f5f5" }}>
                    <th style={th}>Field</th>
                    <th style={th}>Type</th>
                    <th style={th}>Req</th>
                    <th style={th}>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {type.fields.map((f) => (
                    <tr key={f.name} style={{ borderBottom: "1px solid #eee" }}>
                      <td style={{ ...td, fontWeight: 600, whiteSpace: "nowrap" }}>{f.name}</td>
                      <td style={{ ...td, whiteSpace: "nowrap" }}>
                        {f.ref ? (
                          <span onClick={() => setTypeName(f.ref!)} style={link}>{f.typeLabel}</span>
                        ) : (
                          <code style={{ color: "#b45309" }}>{f.typeLabel}</code>
                        )}
                      </td>
                      <td style={{ ...td, color: f.required ? "#b91c1c" : "#999" }}>
                        {f.required ? "yes" : "—"}
                      </td>
                      <td style={{ ...td, color: "#444" }}>{f.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {consumers.length > 0 && (
                <p style={{ marginTop: 14, color: "#666" }}>
                  Referenced by:{" "}
                  {consumers.map((c, i) => (
                    <span key={c}>
                      {i > 0 && ", "}
                      <span onClick={() => setTypeName(c)} style={link}>{c}</span>
                    </span>
                  ))}
                </p>
              )}
            </>
          )}
        </main>

        {/* right: the live document */}
        <aside style={{ width: 470, borderLeft: "1px solid #ddd", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: 4, padding: 8, borderBottom: "1px solid #eee" }}>
            {(["instances", "document", "graph"] as RightTab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  fontSize: 11,
                  padding: "3px 8px",
                  border: "1px solid #bbb",
                  borderRadius: 3,
                  background: tab === t ? "#dbeafe" : "#fff",
                  cursor: "pointer",
                }}
              >
                {t}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: 10, fontFamily: "monospace", fontSize: 11 }}>
            {tab === "instances" && (
              <>
                <div style={{ fontFamily: "system-ui", color: "#666", marginBottom: 6 }}>
                  {instances.length} live <b>{typeName}</b> in {DOCS[docKey].label}
                </div>
                {instances.length === 0 && (
                  <div style={{ fontFamily: "system-ui", color: "#999" }}>
                    No instances in this document.
                  </div>
                )}
                {instances.map((inst, i) => (
                  <div key={i} style={{ marginBottom: 8, paddingBottom: 6, borderBottom: "1px solid #f0f0f0" }}>
                    <JsonView value={inst} />
                  </div>
                ))}
              </>
            )}

            {tab === "document" && <JsonView value={doc} name={DOCS[docKey].label} />}

            {tab === "graph" && (
              <GraphView
                devices={(doc.devices ?? []) as never}
                conductors={(doc.conductors ?? []) as never}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { padding: "6px 8px", borderBottom: "1px solid #ddd", fontSize: 11 };
const td: React.CSSProperties = { padding: "5px 8px", verticalAlign: "top" };
