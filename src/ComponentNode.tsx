import { Handle, Position, type NodeProps } from "@xyflow/react";
import { type CSSProperties } from "react";
import { getSymbol, SymbolBody, type ComponentData, type Terminal } from "./symbols";

export type { ComponentData } from "./symbols";

function posOf(side: Terminal["side"]): Position {
  return side === "left"
    ? Position.Left
    : side === "right"
      ? Position.Right
      : side === "top"
        ? Position.Top
        : Position.Bottom;
}

function labelStyle(t: Terminal): CSSProperties {
  const base: CSSProperties = {
    position: "absolute",
    fontSize: 9,
    color: "#333",
    pointerEvents: "none",
    whiteSpace: "nowrap",
    lineHeight: 1,
  };
  switch (t.side) {
    case "left":
      return { ...base, left: t.x + 8, top: t.y, transform: "translateY(-50%)" };
    case "right":
      return { ...base, left: t.x - 8, top: t.y, transform: "translate(-100%, -50%)" };
    case "top":
      return { ...base, left: t.x, top: t.y + 9, transform: "translateX(-50%)" };
    default:
      return { ...base, left: t.x, top: t.y - 9, transform: "translate(-50%, -100%)" };
  }
}

const handleStyle: CSSProperties = {
  width: 7,
  height: 7,
  background: "#555",
  border: "1px solid #222",
  borderRadius: 2,
  transform: "translate(-50%, -50%)",
};

export function ComponentNode({ data }: NodeProps) {
  const d = data as unknown as ComponentData;
  const geo = getSymbol(d);

  return (
    <div style={{ position: "relative", width: geo.width, height: geo.height }}>
      <SymbolBody data={d} geo={geo} />

      {geo.terminals.map((t) => (
        <Handle
          key={`${t.side}-${t.id}`}
          id={t.id}
          type="source"
          position={posOf(t.side)}
          style={{ ...handleStyle, left: t.x, top: t.y }}
        />
      ))}

      {geo.terminals
        .filter((t) => t.label)
        .map((t) => (
          <span key={`lbl-${t.side}-${t.id}`} style={labelStyle(t)}>
            {t.label}
          </span>
        ))}
    </div>
  );
}
