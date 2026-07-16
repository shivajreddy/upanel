import { useCallback, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  ConnectionMode,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type Connection,
  type XYPosition,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ComponentNode } from "./ComponentNode";
import { PanelNode, PANEL_HEADER, PANEL_POS, PANEL_GUTTER } from "./PanelNode";
import { TemplatePicker } from "./TemplatePicker";
import type { PanelTemplate } from "./templates";
import { getSymbol, rectsOverlap, type ComponentData, type Rect } from "./symbols";

const nodeTypes = { component: ComponentNode, panel: PanelNode };

const CATALOG: ComponentData[] = [
  { kind: "relay", label: "Protective Relay (SEL-411L)" },
  { kind: "terminalStrip", label: "Terminal Block", terminalCount: 8 },
  { kind: "auxRelay", label: "Lockout Relay (86)" },
];

const GAP = 6; // min spacing between components

let seq = 0;
const nextId = () => `n${seq++}`;

function rectOf(n: Node): Rect {
  const g = getSymbol(n.data as unknown as ComponentData);
  return { x: n.position.x, y: n.position.y, w: g.width, h: g.height };
}

function Canvas({ template }: { template: PanelTemplate }) {
  const bodyPx = template.rows * template.rowHeight;

  const initialNodes = useMemo<Node[]>(
    () => [
      {
        id: "panel",
        type: "panel",
        position: PANEL_POS,
        data: template as unknown as Record<string, unknown>,
        draggable: false,
        selectable: false,
        connectable: false,
        deletable: false,
      },
    ],
    [template],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { screenToFlowPosition } = useReactFlow();
  const dragStart = useRef<Record<string, XYPosition>>({});

  const onConnect = useCallback(
    (c: Connection) => setEdges((eds) => addEdge(c, eds)),
    [setEdges],
  );

  // Snap a candidate to the nearest row and clamp it inside the panel body.
  const place = useCallback(
    (relX: number, relY: number, w: number, h: number) => {
      const row = Math.max(
        0,
        Math.min(template.rows - 1, Math.floor((relY - PANEL_HEADER) / template.rowHeight)),
      );
      let y = PANEL_HEADER + row * template.rowHeight + 4;
      y = Math.min(y, PANEL_HEADER + bodyPx - h - 4);
      y = Math.max(y, PANEL_HEADER + 4);
      const x = Math.max(PANEL_GUTTER, Math.min(template.width - PANEL_GUTTER - w, relX));
      return { x, y };
    },
    [template, bodyPx],
  );

  const inPanel = useCallback(
    (relX: number, relY: number) =>
      relX >= 0 && relX <= template.width && relY >= PANEL_HEADER && relY <= PANEL_HEADER + bodyPx,
    [template, bodyPx],
  );

  const onDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const p = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      // Signal that components may only be dropped inside the panel.
      e.dataTransfer.dropEffect = inPanel(p.x - PANEL_POS.x, p.y - PANEL_POS.y) ? "move" : "none";
    },
    [screenToFlowPosition, inPanel],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData("application/reactflow");
      if (!raw) return;
      const item = JSON.parse(raw) as ComponentData;
      const geo = getSymbol(item);

      const p = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const relX = p.x - PANEL_POS.x;
      const relY = p.y - PANEL_POS.y;
      if (!inPanel(relX, relY)) return; // only into panel rows

      const { x, y } = place(relX - geo.width / 2, relY, geo.width, geo.height);
      const cand: Rect = { x, y, w: geo.width, h: geo.height };

      setNodes((nds) => {
        const clash = nds.some((n) => n.type === "component" && rectsOverlap(cand, rectOf(n), GAP));
        if (clash) return nds; // no overlapping
        return nds.concat({
          id: nextId(),
          type: "component",
          parentId: "panel",
          extent: "parent",
          position: { x, y },
          data: item,
        });
      });
    },
    [screenToFlowPosition, setNodes, place, inPanel],
  );

  const onNodeDragStart = useCallback((_: unknown, node: Node) => {
    dragStart.current[node.id] = node.position;
  }, []);

  // On drag end: snap to row, and revert if it would overlap another component.
  const onNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      if (node.type !== "component") return;
      const geo = getSymbol(node.data as unknown as ComponentData);
      const { x, y } = place(node.position.x, node.position.y, geo.width, geo.height);
      const cand: Rect = { x, y, w: geo.width, h: geo.height };

      setNodes((nds) => {
        const clash = nds.some(
          (n) => n.id !== node.id && n.type === "component" && rectsOverlap(cand, rectOf(n), GAP),
        );
        const pos = clash ? (dragStart.current[node.id] ?? { x, y }) : { x, y };
        return nds.map((n) => (n.id === node.id ? { ...n, position: pos } : n));
      });
    },
    [setNodes, place],
  );

  return (
    <div style={{ flex: 1, height: "100%" }} onDrop={onDrop} onDragOver={onDragOver}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStart={onNodeDragStart}
        onNodeDragStop={onNodeDragStop}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}

export default function App() {
  const [template, setTemplate] = useState<PanelTemplate | null>(null);

  // Stage 1 — pick a panel template.
  if (!template) return <TemplatePicker onPick={setTemplate} />;

  // Stage 2 — drop catalog items into the chosen panel.
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", width: "100vw" }}>
      <header
        style={{
          height: 44,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "0 12px",
          borderBottom: "1px solid #ccc",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <strong>{template.name}</strong>
        <button onClick={() => setTemplate(null)} style={{ marginLeft: "auto", fontSize: 12 }}>
          Change template
        </button>
      </header>

      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <aside
          style={{
            width: 210,
            flexShrink: 0,
            borderRight: "1px solid #ccc",
            padding: 12,
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <h3 style={{ margin: "0 0 12px" }}>Catalog</h3>
          {CATALOG.map((item) => (
            <div
              key={item.label}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("application/reactflow", JSON.stringify(item));
                e.dataTransfer.effectAllowed = "move";
              }}
              style={{
                padding: "8px 10px",
                marginBottom: 8,
                border: "1px solid #888",
                borderRadius: 4,
                background: "#fafafa",
                cursor: "grab",
                fontSize: 13,
              }}
            >
              {item.label}
            </div>
          ))}
          <p style={{ fontSize: 11, color: "#666", marginTop: 16 }}>
            Drag a component into a panel row. Drag terminal → terminal to wire.
          </p>
        </aside>

        <ReactFlowProvider>
          <Canvas template={template} />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
