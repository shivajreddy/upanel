import {
  CATEGORY_COLOR,
  DND_TYPE,
  PX_PER_IN,
  catalogByType,
  hasPlacement,
  placedRect,
  ruPx,
  type Device,
  type Panel,
} from "./model";

type Props = {
  caption: string;
  detail?: string;
  view: "front" | "rear";
  panel: Panel;
  devices: Device[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onDropItem: (type: string, topRU: number) => void;
};

const GUTTER_L = 34; // RU section labels
const GUTTER_R = 30; // 0..48 scale

export function Rack({
  caption,
  detail,
  view,
  panel,
  devices,
  selectedId,
  onSelect,
  onDropItem,
}: Props) {
  const boxW = panel.widthIn * PX_PER_IN;
  const boxH = panel.heightIn * PX_PER_IN;
  const rackTop = panel.marginTopIn * PX_PER_IN;
  const rackBottom = rackTop + panel.totalRU * ruPx;
  const placed = devices.filter(hasPlacement);

  // 0,5,10..45,48 tick marks (value measured from the bottom of the rack).
  const ticks = [...Array.from({ length: 10 }, (_, i) => i * 5), panel.totalRU];

  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      <div
        style={{
          position: "relative",
          width: GUTTER_L + boxW + GUTTER_R,
          height: boxH,
        }}
      >
        {/* panel box */}
        <div
          onClick={() => onSelect(null)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const type = e.dataTransfer.getData(DND_TYPE);
            if (!type) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const topRU = Math.max(
              0,
              Math.floor((e.clientY - rect.top - rackTop) / ruPx),
            );
            onDropItem(type, topRU);
          }}
          style={{
            position: "absolute",
            left: GUTTER_L,
            top: 0,
            width: boxW,
            height: boxH,
            border: "1.5px solid #333",
            background: "#fff",
            boxSizing: "border-box",
          }}
        >
          {/* title band (in the top dead space) */}
          <div
            style={{
              position: "absolute",
              left: 8,
              right: 8,
              top: 3,
              height: rackTop - 6,
              background: "#7c1fa2",
              color: "#fff",
              fontSize: 8,
              fontWeight: 700,
              textAlign: "center",
              lineHeight: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              borderRadius: 2,
            }}
          >
            <div>{panel.name}</div>
            <div style={{ fontWeight: 400 }}>{panel.subtitle}</div>
          </div>

          {/* placed equipment */}
          {placed.map((p) => {
            const item = catalogByType(p.type);
            const r = placedRect(p, panel);
            const selected = p.instanceId === selectedId;
            const filler =
              item.category === "Filler" || item.category === "Power";
            return (
              <div
                key={p.instanceId}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(p.instanceId);
                }}
                style={{
                  position: "absolute",
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  background: CATEGORY_COLOR[item.category],
                  border: selected ? "2px solid #2563eb" : "1px solid #555",
                  boxSizing: "border-box",
                  borderRadius: 2,
                  overflow: "hidden",
                  cursor: "pointer",
                  padding: "1px 3px",
                  fontSize: 8,
                  lineHeight: 1.1,
                }}
              >
                {p.np && <div style={{ color: "#666" }}>{p.np}</div>}
                <div style={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                  {p.desig ? `${p.desig} ` : ""}
                  {filler ? p.tag : p.tag}
                </div>
                {!filler && (
                  <div style={{ color: "#555", whiteSpace: "nowrap" }}>
                    {p.type}
                  </div>
                )}
                {view === "rear" &&
                  item.terminals.length > 0 &&
                  r.h > 3 * ruPx && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 1,
                        marginTop: 1,
                      }}
                    >
                      {item.terminals.map((t) => (
                        <span
                          key={t.id}
                          title={t.fn ?? t.id}
                          style={{
                            border: "1px solid #999",
                            borderRadius: 1,
                            padding: "0 1px",
                            fontSize: 7,
                            background: "#fafafa",
                          }}
                        >
                          {t.id}
                        </span>
                      ))}
                    </div>
                  )}
              </div>
            );
          })}
        </div>

        {/* left gutter: RU span labels (leftmost device of each band only) */}
        {placed
          .filter((p) => p.xFrac === 0)
          .map((p) => {
            const r = placedRect(p, panel);
            return (
              <div
                key={`ru-${p.instanceId}`}
                style={{
                  position: "absolute",
                  left: 0,
                  top: r.y + r.h / 2 - 6,
                  width: GUTTER_L - 4,
                  textAlign: "right",
                  fontSize: 8,
                  color: "#444",
                }}
              >
                {p.ru}RU
              </div>
            );
          })}

        {/* right gutter: 0..48 scale */}
        {ticks.map((v) => {
          const y = rackBottom - v * ruPx;
          return (
            <div
              key={`t-${v}`}
              style={{
                position: "absolute",
                left: GUTTER_L + boxW,
                top: y - 5,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  left: 2,
                  fontSize: 8,
                  color: "#444",
                }}
              >
                {v}
              </span>
              <div
                style={{
                  position: "absolute",
                  left: -6,
                  top: 5,
                  width: 6,
                  borderTop: "1px solid #999",
                }}
              />
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 4, textAlign: "center" }}>
        <div style={{ fontWeight: 700, fontSize: 12 }}>{caption}</div>
        {detail && <div style={{ fontSize: 10, color: "#666" }}>{detail}</div>}
      </div>
    </div>
  );
}
