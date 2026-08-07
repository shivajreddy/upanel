type Device = { instanceId: string; tag: string; category: string };
type Conductor = { id: string; from: { instanceId: string }; to: { instanceId: string } };

const COLOR: Record<string, string> = {
  Relay: "#dbeafe",
  Meter: "#dcfce7",
  "Test Switch": "#fef9c3",
  Lockout: "#fee2e2",
  "Control Switch": "#f3e8ff",
  "Terminal Block": "#e5e7eb",
  Fuse: "#ffedd5",
  "CT Block": "#cffafe",
};

/**
 * The connectivity graph, drawn directly: devices are nodes, conductors are edges.
 * This is the model's true shape - every drawing is a projection of it.
 */
export function GraphView({
  devices,
  conductors,
}: {
  devices: Device[];
  conductors: Conductor[];
}) {
  const W = 620;
  const H = 460;
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.min(W, H) / 2 - 70;

  const pos = new Map<string, { x: number; y: number }>();
  devices.forEach((d, i) => {
    const a = (i / Math.max(devices.length, 1)) * Math.PI * 2 - Math.PI / 2;
    pos.set(d.instanceId, { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  });

  const wired = new Set<string>();
  conductors.forEach((c) => {
    wired.add(c.from.instanceId);
    wired.add(c.to.instanceId);
  });

  return (
    <div>
      <svg width={W} height={H} style={{ border: "1px solid #ddd", background: "#fff" }}>
        {conductors.map((c) => {
          const a = pos.get(c.from.instanceId);
          const b = pos.get(c.to.instanceId);
          if (!a || !b) return null;
          return (
            <g key={c.id}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#2563eb" strokeWidth={1.5} />
              <text
                x={(a.x + b.x) / 2}
                y={(a.y + b.y) / 2 - 3}
                fontSize={9}
                fill="#2563eb"
                textAnchor="middle"
              >
                {c.id}
              </text>
            </g>
          );
        })}
        {devices.map((d) => {
          const p = pos.get(d.instanceId);
          if (!p) return null;
          const on = wired.has(d.instanceId);
          return (
            <g key={d.instanceId}>
              <rect
                x={p.x - 34}
                y={p.y - 11}
                width={68}
                height={22}
                rx={3}
                fill={COLOR[d.category] ?? "#f3f4f6"}
                stroke={on ? "#2563eb" : "#bbb"}
                strokeWidth={on ? 1.5 : 1}
              />
              <text x={p.x} y={p.y + 4} fontSize={9} textAnchor="middle" fill="#111">
                {d.tag.length > 11 ? d.tag.slice(0, 11) + "…" : d.tag}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ fontSize: 11, color: "#666", marginTop: 6 }}>
        {devices.length} devices · {conductors.length} conductors · nodes outlined blue carry wires
      </div>
    </div>
  );
}
