import { useCallback } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type Connection,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ComponentNode, type ComponentData } from "./ComponentNode";

const nodeTypes = { component: ComponentNode };

const CATALOG: ComponentData[] = [
  { label: "Relay (SEL-411)", left: ["A1", "A2"], right: ["B1", "B2"] },
  { label: "Breaker", left: ["52a"], right: ["52b"] },
  { label: "Terminal Block", left: ["1", "2", "3"], right: ["1", "2", "3"] },
  { label: "CT", left: ["S1"], right: ["S2"] },
];

let seq = 0;
const nextId = () => `n${seq++}`;

function Canvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { screenToFlowPosition } = useReactFlow();

  const onConnect = useCallback(
    (c: Connection) => setEdges((eds) => addEdge(c, eds)),
    [setEdges],
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData("application/reactflow");
      if (!raw) return;
      const item = JSON.parse(raw) as ComponentData;
      const position = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      setNodes((nds) =>
        nds.concat({ id: nextId(), type: "component", position, data: item }),
      );
    },
    [screenToFlowPosition, setNodes],
  );

  return (
    <div style={{ flex: 1, height: "100%" }} onDrop={onDrop} onDragOver={onDragOver}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}

export default function App() {
  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw" }}>
      <aside
        style={{
          width: 200,
          flexShrink: 0,
          borderRight: "1px solid #ccc",
          padding: 12,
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
          Drag a component onto the canvas. Drag terminal → terminal to wire.
        </p>
      </aside>

      <ReactFlowProvider>
        <Canvas />
      </ReactFlowProvider>
    </div>
  );
}
