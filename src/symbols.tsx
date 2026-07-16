// P&C schematic symbol definitions: geometry (terminals with side + position)
// and the SVG linework used to draw each device in wiring-diagram style.

export type Side = "left" | "right" | "top" | "bottom";

export type Terminal = {
  id: string; // unique within the component
  label: string; // "" hides the printed label
  x: number; // px within the symbol
  y: number;
  side: Side;
};

export type ComponentData = {
  kind: "relay" | "terminalStrip" | "auxRelay";
  label: string;
  terminalCount?: number; // terminalStrip only
};

export type SymbolGeo = {
  width: number;
  height: number;
  terminals: Terminal[];
};

export const S_HEADER = 22;
const PITCH = 22;

// ---- geometry -------------------------------------------------------------

function relaySymbol(): SymbolGeo {
  const left = ["IAW", "IBW", "ICW", "INW", "VA", "VB", "VC", "VN"];
  const right = ["IN1", "IN2", "IN3", "IN4", "OUT1", "OUT2", "OUT3", "OUT4"];
  const width = 214;
  const rows = Math.max(left.length, right.length);
  const height = S_HEADER + rows * PITCH + 8;
  const terminals: Terminal[] = [];
  left.forEach((id, i) =>
    terminals.push({ id, label: id, x: 0, y: S_HEADER + i * PITCH + PITCH / 2, side: "left" }),
  );
  right.forEach((id, i) =>
    terminals.push({ id, label: id, x: width, y: S_HEADER + i * PITCH + PITCH / 2, side: "right" }),
  );
  return { width, height, terminals };
}

function terminalStripSymbol(count: number): SymbolGeo {
  const width = 96;
  const height = S_HEADER + count * PITCH + 6;
  const terminals: Terminal[] = [];
  for (let i = 0; i < count; i++) {
    const y = S_HEADER + i * PITCH + PITCH / 2;
    const n = String(i + 1);
    terminals.push({ id: `${n}L`, label: "", x: 0, y, side: "left" });
    terminals.push({ id: `${n}R`, label: "", x: width, y, side: "right" });
  }
  return { width, height, terminals };
}

export const COIL_AREA = 46;

function auxRelaySymbol(): SymbolGeo {
  const width = 156;
  const contacts = [
    ["11", "12"],
    ["21", "22"],
    ["33", "34"],
  ];
  const height = S_HEADER + COIL_AREA + contacts.length * PITCH + 8;
  const terminals: Terminal[] = [
    { id: "A1", label: "A1", x: width * 0.34, y: S_HEADER, side: "top" },
    { id: "A2", label: "A2", x: width * 0.66, y: S_HEADER, side: "top" },
  ];
  contacts.forEach((c, i) => {
    const y = S_HEADER + COIL_AREA + i * PITCH + PITCH / 2;
    terminals.push({ id: c[0], label: c[0], x: 0, y, side: "left" });
    terminals.push({ id: c[1], label: c[1], x: width, y, side: "right" });
  });
  return { width, height, terminals };
}

export function getSymbol(d: ComponentData): SymbolGeo {
  switch (d.kind) {
    case "relay":
      return relaySymbol();
    case "terminalStrip":
      return terminalStripSymbol(d.terminalCount ?? 8);
    case "auxRelay":
      return auxRelaySymbol();
  }
}

// ---- rendering ------------------------------------------------------------

const svgStyle = {
  position: "absolute" as const,
  left: 0,
  top: 0,
  pointerEvents: "none" as const,
  overflow: "visible" as const,
};

function frame(geo: SymbolGeo) {
  return (
    <>
      <rect
        x={0.75}
        y={0.75}
        width={geo.width - 1.5}
        height={geo.height - 1.5}
        rx={4}
        fill="#fff"
        stroke="#222"
        strokeWidth={1.5}
      />
      <line x1={0} y1={S_HEADER} x2={geo.width} y2={S_HEADER} stroke="#222" />
    </>
  );
}

function RelayBody({ geo, label }: { geo: SymbolGeo; label: string }) {
  const divY = S_HEADER + 4 * PITCH; // between CT/VT and DI/DO groups
  return (
    <svg width={geo.width} height={geo.height} style={svgStyle}>
      {frame(geo)}
      <text x={geo.width / 2} y={15} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#111">
        {label}
      </text>
      <line x1={6} y1={divY} x2={geo.width - 6} y2={divY} stroke="#ccc" strokeDasharray="3 3" />
      {geo.terminals.map((t) =>
        t.side === "left" ? (
          <line key={t.id} x1={0} y1={t.y} x2={9} y2={t.y} stroke="#222" />
        ) : (
          <line key={t.id} x1={geo.width - 9} y1={t.y} x2={geo.width} y2={t.y} stroke="#222" />
        ),
      )}
    </svg>
  );
}

function StripBody({ geo, count }: { geo: SymbolGeo; count: number }) {
  return (
    <svg width={geo.width} height={geo.height} style={svgStyle}>
      {frame(geo)}
      <text x={geo.width / 2} y={15} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#111">
        TB
      </text>
      {Array.from({ length: count }).map((_, i) => {
        const y = S_HEADER + i * PITCH + PITCH / 2;
        return (
          <g key={i}>
            <line x1={0} y1={y} x2={geo.width} y2={y} stroke="#222" />
            <rect x={geo.width / 2 - 10} y={y - 8} width={20} height={16} fill="#fff" stroke="#222" />
            <text x={geo.width / 2} y={y + 4} textAnchor="middle" fontSize={10} fill="#111">
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function AuxBody({ geo, label }: { geo: SymbolGeo; label: string }) {
  const cx = geo.width / 2;
  const coilW = 56;
  const coilH = 26;
  const coilX = cx - coilW / 2;
  const coilY = S_HEADER + 10;
  const dev = label.match(/\((\d+)\)/)?.[1] ?? "86";
  const contactYs = geo.terminals.filter((t) => t.side === "left").map((t) => t.y);

  return (
    <svg width={geo.width} height={geo.height} style={svgStyle}>
      {frame(geo)}
      <text x={cx} y={15} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#111">
        {label}
      </text>

      {/* coil */}
      <line x1={geo.width * 0.34} y1={S_HEADER} x2={geo.width * 0.34} y2={coilY} stroke="#222" />
      <line x1={geo.width * 0.66} y1={S_HEADER} x2={geo.width * 0.66} y2={coilY} stroke="#222" />
      <rect x={coilX} y={coilY} width={coilW} height={coilH} fill="#fff" stroke="#222" strokeWidth={1.5} />
      <text x={cx} y={coilY + coilH / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="#111">
        {dev}
      </text>

      {/* NO contacts */}
      {contactYs.map((y, i) => (
        <g key={i} stroke="#222" strokeWidth={1.2} fill="none">
          <line x1={0} y1={y} x2={cx - 13} y2={y} />
          <circle cx={cx - 13} cy={y} r={1.6} fill="#222" />
          <line x1={cx - 13} y1={y} x2={cx + 7} y2={y - 10} />
          <line x1={cx + 13} y1={y} x2={geo.width} y2={y} />
          <circle cx={cx + 13} cy={y} r={1.6} fill="#222" />
        </g>
      ))}
    </svg>
  );
}

export function SymbolBody({ data, geo }: { data: ComponentData; geo: SymbolGeo }) {
  switch (data.kind) {
    case "relay":
      return <RelayBody geo={geo} label={data.label} />;
    case "terminalStrip":
      return <StripBody geo={geo} count={data.terminalCount ?? 8} />;
    case "auxRelay":
      return <AuxBody geo={geo} label={data.label} />;
  }
}

// ---- collision helper -----------------------------------------------------

export type Rect = { x: number; y: number; w: number; h: number };

export function rectsOverlap(a: Rect, b: Rect, gap = 0): boolean {
  return !(
    a.x + a.w + gap <= b.x ||
    b.x + b.w + gap <= a.x ||
    a.y + a.h + gap <= b.y ||
    b.y + b.h + gap <= a.y
  );
}
