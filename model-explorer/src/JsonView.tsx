import { useState } from "react";

/** Collapsible JSON tree - the "live" half of the explorer. */
export function JsonView({
  value,
  name,
  depth = 0,
}: {
  value: unknown;
  name?: string;
  depth?: number;
}) {
  const [open, setOpen] = useState(depth < 2);

  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === "object" && !isArray;

  if (!isArray && !isObject) {
    return (
      <div style={{ paddingLeft: depth * 12 }}>
        {name && <span style={{ color: "#7c3aed" }}>{name}: </span>}
        <span style={{ color: typeof value === "string" ? "#047857" : "#b45309" }}>
          {JSON.stringify(value)}
        </span>
      </div>
    );
  }

  const entries: [string, unknown][] = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v])
    : Object.entries(value as Record<string, unknown>);

  const brace = isArray ? ["[", "]"] : ["{", "}"];

  return (
    <div style={{ paddingLeft: depth * 12 }}>
      <span onClick={() => setOpen(!open)} style={{ cursor: "pointer", userSelect: "none" }}>
        <span style={{ color: "#888" }}>{open ? "▾" : "▸"} </span>
        {name && <span style={{ color: "#7c3aed" }}>{name}: </span>}
        <span style={{ color: "#555" }}>
          {brace[0]}
          {open ? "" : `…${entries.length}`}
          {open ? "" : brace[1]}
        </span>
      </span>
      {open && (
        <>
          {entries.map(([k, v]) => (
            <JsonView key={k} name={k} value={v} depth={depth + 1} />
          ))}
          <div style={{ paddingLeft: depth * 12, color: "#555" }}>{brace[1]}</div>
        </>
      )}
    </div>
  );
}
