// DXF -> flat drawing primitives, in SVG space (Y already flipped, so no
// counter-transforms are needed when rendering text).
//
// Two things are extracted:
//   1. GEOMETRY  - the symbol linework
//   2. TERMINALS - named anchor points (see findTerminals) so the UI can place
//                  from-to annotation and make terminals clickable.

import DxfParser from "dxf-parser";

export type Prim =
  | { k: "line"; x1: number; y1: number; x2: number; y2: number; layer: string }
  | { k: "poly"; pts: [number, number][]; closed: boolean; layer: string }
  | { k: "circle"; cx: number; cy: number; r: number; layer: string }
  | { k: "text"; x: number; y: number; h: number; v: string; rot: number; layer: string };

export type TerminalAnchor = { id: string; x: number; y: number };

/** Block ATTDEF tags (DEVICE_TAG, PART_NO...) - device metadata, not terminals. */
export type AttributeDef = { tag: string; x: number; y: number };

export type Detail = {
  name: string;
  prims: Prim[];
  terminals: TerminalAnchor[];
  attributes: AttributeDef[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  stats: { entities: number; blocks: number; layers: string[] };
};

type Xf = { tx: number; ty: number; sx: number; sy: number; rot: number }; // rot degrees
const ID: Xf = { tx: 0, ty: 0, sx: 1, sy: 1, rot: 0 };

function apply(x: number, y: number, t: Xf): [number, number] {
  const a = (t.rot * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const px = x * t.sx;
  const py = y * t.sy;
  return [t.tx + px * c - py * s, t.ty + px * s + py * c];
}

function compose(parent: Xf, child: Xf): Xf {
  const [tx, ty] = apply(child.tx, child.ty, parent);
  return {
    tx,
    ty,
    sx: parent.sx * child.sx,
    sy: parent.sy * child.sy,
    rot: parent.rot + child.rot,
  };
}

// DXF is Y-up, SVG is Y-down: negate Y once, here.
const P = (xy: [number, number]): [number, number] => [xy[0], -xy[1]];

/**
 * Terminal-anchor layers. Matches our own `TERMINALS` convention plus what real
 * Ulteig blocks appear to use (`PC-INSERTION POINTS`).
 */
const ANCHOR_LAYER = /TERM|INSERTION/i;

export function parseDetail(name: string, dxfText: string): Detail {
  const parser = new DxfParser();
  const dxf: any = parser.parseSync(dxfText);

  const prims: Prim[] = [];
  const terminals: TerminalAnchor[] = [];
  const attributes: AttributeDef[] = [];
  const blocks: Record<string, any> = dxf?.blocks ?? {};
  const layers = new Set<string>();
  let entityCount = 0;

  const emit = (ents: any[], xf: Xf, depth: number) => {
    if (!ents || depth > 8) return;
    for (const e of ents) {
      entityCount++;
      const layer = String(e.layer ?? "0");
      layers.add(layer);

      switch (e.type) {
        case "LINE": {
          const v = e.vertices ?? [];
          if (v.length < 2) break;
          const [x1, y1] = P(apply(v[0].x ?? 0, v[0].y ?? 0, xf));
          const [x2, y2] = P(apply(v[1].x ?? 0, v[1].y ?? 0, xf));
          prims.push({ k: "line", x1, y1, x2, y2, layer });
          break;
        }
        case "LWPOLYLINE":
        case "POLYLINE": {
          const verts = e.vertices ?? [];
          const pts: [number, number][] = [];
          for (let i = 0; i < verts.length; i++) {
            const v = verts[i];
            pts.push(P(apply(v.x ?? 0, v.y ?? 0, xf)));
            const bulge = v.bulge ?? 0;
            const next = verts[i + 1] ?? (e.shape ? verts[0] : undefined);
            if (bulge && next) {
              for (const s of tessellateBulge(v, next, bulge)) pts.push(P(apply(s[0], s[1], xf)));
            }
          }
          if (pts.length > 1) prims.push({ k: "poly", pts, closed: !!e.shape, layer });
          break;
        }
        case "CIRCLE": {
          const c = e.center ?? { x: 0, y: 0 };
          const [cx, cy] = P(apply(c.x ?? 0, c.y ?? 0, xf));
          prims.push({ k: "circle", cx, cy, r: (e.radius ?? 0) * Math.abs(xf.sx), layer });
          break;
        }
        case "ARC": {
          const c = e.center ?? { x: 0, y: 0 };
          const r = e.radius ?? 0;
          const a0 = e.startAngle ?? 0;
          const a1 = e.endAngle ?? Math.PI * 2;
          const span = (a1 - a0 + Math.PI * 2) % (Math.PI * 2) || Math.PI * 2;
          const steps = Math.max(6, Math.ceil((span / (Math.PI * 2)) * 48));
          const pts: [number, number][] = [];
          for (let i = 0; i <= steps; i++) {
            const a = a0 + (span * i) / steps;
            pts.push(P(apply((c.x ?? 0) + r * Math.cos(a), (c.y ?? 0) + r * Math.sin(a), xf)));
          }
          prims.push({ k: "poly", pts, closed: false, layer });
          break;
        }
        case "POINT": {
          const p = e.position ?? { x: 0, y: 0 };
          const [x, y] = P(apply(p.x ?? 0, p.y ?? 0, xf));
          if (ANCHOR_LAYER.test(layer)) terminals.push({ id: `#${terminals.length + 1}`, x, y });
          break;
        }
        case "TEXT":
        case "MTEXT":
        case "ATTDEF":
        case "ATTRIB": {
          const p = e.startPoint ?? e.position ?? { x: 0, y: 0 };
          const [x, y] = P(apply(p.x ?? 0, p.y ?? 0, xf));
          const value = String(e.text ?? e.tag ?? "").trim();
          if (!value) break;

          if (ANCHOR_LAYER.test(layer)) {
            terminals.push({ id: String(e.tag ?? value), x, y });
          } else if (e.type === "ATTDEF") {
            // Device metadata placeholder (DEVICE_TAG, PART_NO...), not a terminal.
            attributes.push({ tag: String(e.tag ?? value), x, y });
          } else {
            prims.push({
              k: "text",
              x,
              y,
              h: (e.textHeight ?? e.height ?? 1) * Math.abs(xf.sy),
              v: value,
              rot: e.rotation ?? 0,
              layer,
            });
          }
          break;
        }
        case "INSERT": {
          const def = blocks[e.name];
          if (!def) break;
          const child: Xf = {
            tx: e.position?.x ?? 0,
            ty: e.position?.y ?? 0,
            sx: e.xScale ?? 1,
            sy: e.yScale ?? 1,
            rot: e.rotation ?? 0,
          };
          // Block definitions are authored relative to their base point.
          const base = def.position ?? { x: 0, y: 0 };
          const inner = compose(xf, child);
          const shifted: Xf = { ...inner };
          const [bx, by] = apply(-(base.x ?? 0), -(base.y ?? 0), inner);
          shifted.tx = bx;
          shifted.ty = by;
          emit(def.entities ?? [], shifted, depth + 1);
          break;
        }
        default:
          break;
      }
    }
  };

  emit(dxf?.entities ?? [], ID, 0);

  return {
    name,
    prims,
    terminals,
    attributes,
    bounds: computeBounds(prims),
    stats: { entities: entityCount, blocks: Object.keys(blocks).length, layers: [...layers].sort() },
  };
}

/** Approximate a bulged polyline segment with intermediate points (excludes endpoints). */
function tessellateBulge(a: any, b: any, bulge: number): [number, number][] {
  const theta = 4 * Math.atan(bulge);
  const dx = (b.x ?? 0) - (a.x ?? 0);
  const dy = (b.y ?? 0) - (a.y ?? 0);
  const chord = Math.hypot(dx, dy);
  if (!chord) return [];
  const r = chord / (2 * Math.sin(Math.abs(theta) / 2));
  const mx = ((a.x ?? 0) + (b.x ?? 0)) / 2;
  const my = ((a.y ?? 0) + (b.y ?? 0)) / 2;
  const h = Math.sqrt(Math.max(0, r * r - (chord / 2) ** 2)) * (bulge > 0 ? 1 : -1);
  const cx = mx - (dy / chord) * h;
  const cy = my + (dx / chord) * h;
  const a0 = Math.atan2((a.y ?? 0) - cy, (a.x ?? 0) - cx);
  const steps = 12;
  const out: [number, number][] = [];
  for (let i = 1; i < steps; i++) {
    const ang = a0 + (theta * i) / steps;
    out.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
  }
  return out;
}

function computeBounds(prims: Prim[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const hit = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const p of prims) {
    if (p.k === "line") { hit(p.x1, p.y1); hit(p.x2, p.y2); }
    else if (p.k === "poly") for (const [x, y] of p.pts) hit(x, y);
    else if (p.k === "circle") { hit(p.cx - p.r, p.cy - p.r); hit(p.cx + p.r, p.cy + p.r); }
    else hit(p.x, p.y);
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  return { minX, minY, maxX, maxY };
}
