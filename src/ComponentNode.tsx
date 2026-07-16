import { Handle, Position, type NodeProps } from "@xyflow/react";

export type ComponentData = {
  label: string;
  left: string[];
  right: string[];
};

const HEADER = 24;
const ROW = 22;

export function ComponentNode({ data }: NodeProps) {
  const d = data as ComponentData;
  const rows = Math.max(d.left.length, d.right.length);
  const height = HEADER + rows * ROW + 6;

  return (
    <div
      style={{
        position: "relative",
        width: 150,
        height,
        border: "1px solid #222",
        borderRadius: 4,
        background: "#fff",
        fontSize: 11,
      }}
    >
      <div
        style={{
          height: HEADER,
          lineHeight: `${HEADER}px`,
          textAlign: "center",
          fontWeight: 600,
          borderBottom: "1px solid #222",
          background: "#f2f2f2",
        }}
      >
        {d.label}
      </div>

      {d.left.map((t, i) => {
        const top = HEADER + i * ROW + ROW / 2 + 3;
        return (
          <div key={`L-${t}`}>
            <Handle id={`L-${t}`} type="target" position={Position.Left} style={{ top }} />
            <span style={{ position: "absolute", left: 8, top: top - 7 }}>{t}</span>
          </div>
        );
      })}

      {d.right.map((t, i) => {
        const top = HEADER + i * ROW + ROW / 2 + 3;
        return (
          <div key={`R-${t}`}>
            <span style={{ position: "absolute", right: 8, top: top - 7 }}>{t}</span>
            <Handle id={`R-${t}`} type="source" position={Position.Right} style={{ top }} />
          </div>
        );
      })}
    </div>
  );
}
