import { type NodeProps } from "@xyflow/react";
import type { PanelTemplate } from "./templates";

export const PANEL_HEADER = 34;
export const PANEL_POS = { x: 48, y: 24 };
export const PANEL_GUTTER = 22;

export function PanelNode({ data }: NodeProps) {
  const t = data as unknown as PanelTemplate;
  const body = t.rows * t.rowHeight;

  return (
    <div
      style={{
        position: "relative",
        width: t.width,
        height: PANEL_HEADER + body,
        border: "2px solid #333",
        borderRadius: 6,
        background: "#f6f7f9",
        boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
      }}
    >
      <div
        style={{
          height: PANEL_HEADER,
          lineHeight: `${PANEL_HEADER}px`,
          textAlign: "center",
          fontWeight: 700,
          color: "#fff",
          background: "#333",
          borderRadius: "4px 4px 0 0",
        }}
      >
        {t.name}
      </div>

      {Array.from({ length: t.rows }).map((_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 0,
            top: PANEL_HEADER + i * t.rowHeight,
            width: t.width,
            height: t.rowHeight,
            borderBottom: "1px dashed #c4c4cc",
            boxSizing: "border-box",
          }}
        >
          <span
            style={{ position: "absolute", left: 5, top: 3, fontSize: 10, color: "#aaa" }}
          >
            {String(i + 1).padStart(2, "0")}
          </span>
        </div>
      ))}
    </div>
  );
}
