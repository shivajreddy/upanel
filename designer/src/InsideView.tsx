import { PX_PER_IN, type Panel } from "./model";

type Props = {
  side: "left" | "right";
  caption: string;
  detail?: string;
  panel: Panel;
};

const BOX_W = 150;

// Inside-elevation detail (Detail B-B / C-C): the interior side rails carrying
// fuses, terminal blocks, an optional resistor, and the ground bus. Rendered at
// the same dimensional height as the panel; representative interior linework.
export function InsideView({ side, caption, detail, panel }: Props) {
  const boxH = panel.heightIn * PX_PER_IN;
  const gndOuter = side === "left" ? { left: 4 } : { right: 4 };
  const frontEdge = side === "left" ? { right: 6 } : { left: 6 };

  // Two mounting rails carrying terminal points.
  const railXs = side === "left" ? [58, 92] : [58, 92];
  const tbTop = boxH * 0.24;
  const tbBottom = boxH * 0.94;
  const points = Math.floor((tbBottom - tbTop) / 22);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          position: "relative",
          width: BOX_W,
          height: boxH,
          border: "1.5px solid #333",
          background: "#fff",
          boxSizing: "border-box",
        }}
      >
        {/* ground bus (outer edge) */}
        <div
          style={{
            position: "absolute",
            top: 10,
            bottom: 24,
            width: 8,
            border: "1px solid #333",
            background: "#eee",
            ...gndOuter,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 4,
            fontSize: 8,
            color: "#333",
            ...gndOuter,
          }}
        >
          GND
        </div>

        {/* FRONT direction label (inner edge) */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            fontSize: 9,
            color: "#666",
            transform: "rotate(-90deg)",
            ...frontEdge,
          }}
        >
          FRONT
        </div>

        {/* fuses */}
        <div style={{ position: "absolute", top: 8, left: 44, fontSize: 8, color: "#333" }}>
          FUSES (NOTE 7)
        </div>
        {railXs.map((rx) => (
          <div
            key={`fuse-${rx}`}
            style={{
              position: "absolute",
              top: 22,
              left: rx - 8,
              width: 16,
              height: boxH * 0.14,
              border: "1px solid #333",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-around",
              fontSize: 8,
            }}
          >
            <span>+</span>
            <span>+</span>
          </div>
        ))}

        {/* terminal blocks label */}
        <div
          style={{
            position: "absolute",
            top: tbTop - 12,
            left: 40,
            fontSize: 8,
            color: "#333",
          }}
        >
          TERMINAL BLOCKS
        </div>

        {/* terminal-block rails with points */}
        {railXs.map((rx) => (
          <div key={`rail-${rx}`}>
            <div
              style={{
                position: "absolute",
                left: rx,
                top: tbTop,
                height: tbBottom - tbTop,
                borderLeft: "1px solid #999",
              }}
            />
            {Array.from({ length: points }).map((_, i) => (
              <span
                key={i}
                style={{
                  position: "absolute",
                  left: rx - 4,
                  top: tbTop + i * 22 + 4,
                  fontSize: 9,
                  color: "#333",
                }}
              >
                +
              </span>
            ))}
          </div>
        ))}

        {/* resistor (inside right only) */}
        {side === "right" && (
          <>
            <svg
              style={{ position: "absolute", left: 100, top: boxH * 0.5 }}
              width={34}
              height={16}
            >
              <polyline
                points="0,8 4,2 10,14 16,2 22,14 28,2 34,8"
                fill="none"
                stroke="#333"
              />
            </svg>
            <div
              style={{ position: "absolute", left: 100, top: boxH * 0.5 - 10, fontSize: 8 }}
            >
              RESISTOR
            </div>
          </>
        )}
      </div>

      <div style={{ marginTop: 4, textAlign: "center" }}>
        <div style={{ fontWeight: 700, fontSize: 12 }}>{caption}</div>
        {detail && <div style={{ fontSize: 10, color: "#666" }}>{detail}</div>}
      </div>
    </div>
  );
}
