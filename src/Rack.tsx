import { CATEGORY_COLOR, catalogByType, type Panel, type Placed } from "./model";

export const ROW_H = 18;
export const DND_TYPE = "application/x-upanel-type";

type Props = {
  title: string;
  view: "front" | "rear";
  panel: Panel;
  placed: Placed[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onDropItem: (type: string, startRU: number) => void;
};

export function Rack({
  title,
  view,
  panel,
  placed,
  selectedId,
  onSelect,
  onDropItem,
}: Props) {
  const rows = Array.from({ length: panel.totalRU }, (_, i) => i + 1);

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 4 }}>{title}</div>
      <div
        onClick={() => onSelect(null)}
        style={{
          position: "relative",
          width: view === "rear" ? 300 : 210,
          height: panel.totalRU * ROW_H,
          border: "1px solid #333",
          background: "#fff",
        }}
      >
        {/* RU slots (drop targets + ruler) */}
        {rows.map((r) => (
          <div
            key={r}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const type = e.dataTransfer.getData(DND_TYPE);
              if (type) onDropItem(type, r);
            }}
            style={{
              position: "absolute",
              top: (r - 1) * ROW_H,
              left: 0,
              right: 0,
              height: ROW_H,
              borderBottom: "1px dotted #eee",
              boxSizing: "border-box",
              fontSize: 8,
              color: "#c0c0c0",
              paddingLeft: 2,
            }}
          >
            {r}
          </div>
        ))}

        {/* Placed equipment */}
        {placed.map((p) => {
          const item = catalogByType(p.type);
          const selected = p.instanceId === selectedId;
          return (
            <div
              key={p.instanceId}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(p.instanceId);
              }}
              style={{
                position: "absolute",
                top: (p.startRU - 1) * ROW_H + 1,
                left: 14,
                right: 2,
                height: item.ru * ROW_H - 2,
                background: CATEGORY_COLOR[item.category],
                border: selected ? "2px solid #2563eb" : "1px solid #555",
                borderRadius: 2,
                boxSizing: "border-box",
                padding: "1px 4px",
                overflow: "hidden",
                cursor: "pointer",
                fontSize: 10,
              }}
            >
              <div style={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                {p.tag}
                <span style={{ fontWeight: 400, color: "#555" }}>
                  {" "}
                  · {p.type} · {item.ru}RU
                </span>
              </div>
              {view === "rear" && item.terminals.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 2, marginTop: 1 }}>
                  {item.terminals.map((t) => (
                    <span
                      key={t.id}
                      title={t.fn ?? t.id}
                      style={{
                        border: "1px solid #999",
                        borderRadius: 2,
                        padding: "0 2px",
                        fontSize: 8,
                        background: "#fafafa",
                      }}
                    >
                      {t.id}
                      {t.fn ? `:${t.fn}` : ""}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
