import type { Detail } from "./dxf";

type Props = {
  detail: Detail;
  showTerminals: boolean;
  /** from-to annotation keyed by terminal id, e.g. { A1: "GND-2", A2: "XFU1-4" } */
  annotation?: Record<string, string>;
  selected?: string | null;
  onPickTerminal?: (id: string) => void;
};

const GEOM = "#7ab8ff";
const ANNO = "#3ddc84";

export function DetailView({ detail, showTerminals, annotation, selected, onPickTerminal }: Props) {
  const { minX, minY, maxX, maxY } = detail.bounds;
  const w = Math.max(maxX - minX, 1e-6);
  const h = Math.max(maxY - minY, 1e-6);
  const pad = Math.max(w, h) * 0.04;
  const unit = Math.max(w, h) / 400; // scale-independent stroke / marker sizing

  return (
    <svg
      viewBox={`${minX - pad} ${minY - pad} ${w + pad * 2} ${h + pad * 2}`}
      style={{ width: "100%", height: "100%", background: "#1e2430", display: "block" }}
    >
      {/* symbol geometry */}
      <g fill="none" stroke={GEOM} strokeWidth={unit} vectorEffect="non-scaling-stroke">
        {detail.prims.map((p, i) => {
          if (p.k === "line")
            return <line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />;
          if (p.k === "poly") {
            const d = p.pts.map(([x, y], j) => `${j ? "L" : "M"}${x} ${y}`).join(" ") + (p.closed ? " Z" : "");
            return <path key={i} d={d} />;
          }
          if (p.k === "circle") return <circle key={i} cx={p.cx} cy={p.cy} r={p.r} />;
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              fontSize={p.h}
              fill={GEOM}
              stroke="none"
              transform={p.rot ? `rotate(${-p.rot} ${p.x} ${p.y})` : undefined}
            >
              {p.v}
            </text>
          );
        })}
      </g>

      {/* terminal anchors + generated from-to annotation */}
      {showTerminals &&
        detail.terminals.map((t) => {
          const isSel = selected === t.id;
          const note = annotation?.[t.id];
          return (
            <g key={t.id} onClick={() => onPickTerminal?.(t.id)} style={{ cursor: "pointer" }}>
              <circle
                cx={t.x}
                cy={t.y}
                r={unit * 4}
                fill={isSel ? "#ffcc00" : "transparent"}
                stroke={isSel ? "#ffcc00" : ANNO}
                strokeWidth={unit}
                vectorEffect="non-scaling-stroke"
              />
              <text x={t.x + unit * 6} y={t.y - unit * 2} fontSize={unit * 10} fill={ANNO} stroke="none">
                {t.id}
                {note ? `: ${note}` : ""}
              </text>
            </g>
          );
        })}
    </svg>
  );
}

