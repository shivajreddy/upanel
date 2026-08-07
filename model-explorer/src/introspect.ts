/**
 * Turns the generated JSON Schema into a documentation model.
 *
 * The docs render from THIS, not from hand-written prose - so a schema change
 * is immediately and necessarily reflected in the documentation.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
export type SchemaNode = Record<string, any>;

export type FieldDoc = {
  name: string;
  typeLabel: string;
  ref?: string; // another named type this field points at
  required: boolean;
  description?: string;
  enumValues?: string[];
};

export type TypeDoc = {
  name: string;
  description?: string;
  fields: FieldDoc[];
};

/** zod-to-json-schema emits `definitions`; other generators use `$defs`. */
export function defsOf(schema: SchemaNode): Record<string, SchemaNode> {
  return (schema.definitions ?? schema.$defs ?? {}) as Record<string, SchemaNode>;
}

function refName(node: SchemaNode | undefined): string | undefined {
  const r = node?.$ref;
  return typeof r === "string" ? r.split("/").pop() : undefined;
}

/** Human-readable type label: "Terminal", "Terminal[]", "string", "CBR | DIS | ...". */
export function typeLabel(node: SchemaNode | undefined): string {
  if (!node) return "unknown";

  const ref = refName(node);
  if (ref) return ref;

  if (node.type === "array") return `${typeLabel(node.items)}[]`;
  if (Array.isArray(node.enum)) return node.enum.join(" | ");

  const union = node.anyOf ?? node.oneOf;
  if (Array.isArray(union)) {
    return union
      .filter((u: SchemaNode) => u?.type !== "null")
      .map((u: SchemaNode) => typeLabel(u))
      .join(" | ");
  }

  if (typeof node.type === "string") return node.type;
  if (node.properties) return "object";
  return "unknown";
}

/** The named type a field links to, following arrays and unions. */
function linkedRef(node: SchemaNode | undefined): string | undefined {
  if (!node) return undefined;
  const direct = refName(node);
  if (direct) return direct;
  if (node.type === "array") return linkedRef(node.items);
  const union = node.anyOf ?? node.oneOf;
  if (Array.isArray(union)) {
    for (const u of union) {
      const r = linkedRef(u);
      if (r) return r;
    }
  }
  return undefined;
}

function enumValues(node: SchemaNode | undefined): string[] | undefined {
  if (!node) return undefined;
  if (Array.isArray(node.enum)) return node.enum as string[];
  if (node.type === "array") return enumValues(node.items);
  return undefined;
}

export function describeType(schema: SchemaNode, name: string): TypeDoc | undefined {
  const defs = defsOf(schema);
  const node = defs[name];
  if (!node) return undefined;

  const required = new Set<string>(Array.isArray(node.required) ? node.required : []);
  const props = (node.properties ?? {}) as Record<string, SchemaNode>;

  const fields: FieldDoc[] = Object.entries(props).map(([fname, fnode]) => {
    // A field whose type is a bare $ref inherits its description from the target.
    const ref = linkedRef(fnode);
    const target = ref ? defs[ref] : undefined;
    return {
      name: fname,
      typeLabel: typeLabel(fnode),
      ref,
      required: required.has(fname),
      description: fnode.description ?? (refName(fnode) ? target?.description : undefined),
      enumValues: enumValues(fnode),
    };
  });

  return { name, description: node.description, fields };
}

/** Types that reference the given type (reverse index, for "used by"). */
export function usedBy(schema: SchemaNode, name: string): string[] {
  const defs = defsOf(schema);
  const out: string[] = [];
  for (const [tname, node] of Object.entries(defs)) {
    if (tname === name) continue;
    const props = (node.properties ?? {}) as Record<string, SchemaNode>;
    if (Object.values(props).some((p) => linkedRef(p) === name)) out.push(tname);
  }
  return out;
}

/**
 * Live instances of a type inside a contract document, so every type page can
 * show real data next to its definition.
 */
export function instancesOf(doc: SchemaNode | null, typeName: string): unknown[] {
  if (!doc) return [];
  const sub = doc.substation as SchemaNode | undefined;
  const levels = (sub?.voltageLevels ?? []) as SchemaNode[];
  const bays = levels.flatMap((v) => (v.bays ?? []) as SchemaNode[]);

  switch (typeName) {
    case "UPanelContract":
      return [doc];
    case "Substation":
      return sub ? [sub] : [];
    case "VoltageLevel":
      return levels;
    case "Bay":
      return bays;
    case "ConductingEquipment":
      return bays.flatMap((b) => (b.equipment ?? []) as SchemaNode[]);
    case "ConnectivityNode":
      return (sub?.connectivityNodes ?? []) as SchemaNode[];
    case "Panel":
      return doc.panel ? [doc.panel] : [];
    case "Device":
      return (doc.devices ?? []) as SchemaNode[];
    case "Conductor":
      return (doc.conductors ?? []) as SchemaNode[];
    case "Cable":
      return (doc.cables ?? []) as SchemaNode[];
    case "Terminal":
      return ((doc.devices ?? []) as SchemaNode[]).flatMap((d) => (d.terminals ?? []) as SchemaNode[]);
    case "Endpoint":
      return ((doc.conductors ?? []) as SchemaNode[]).flatMap((c) => [c.from, c.to]);
    default:
      return [];
  }
}
