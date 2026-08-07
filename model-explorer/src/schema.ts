import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

/**
 * THE SOURCE OF TRUTH for the uPanel data model.
 *
 * One definition drives four consumers:
 *   - TypeScript types        (designer)
 *   - JSON Schema             (versioned contract artifact -> C# DTOs for the plugin)
 *   - these docs              (rendered from the schema, so they cannot drift)
 *   - runtime validation      (the ERC / QA engine)
 *
 * Vocabulary for the substation layer follows IEC 61850-6 (SCL):
 * Substation > VoltageLevel > Bay > ConductingEquipment > Terminal, bonded by
 * ConnectivityNode. The panel layer keeps uPanel's own names.
 */

export const SCHEMA_VERSION = "0.5.0";

// ---------------------------------------------------------------- primitives

export const Terminal = z
  .object({
    id: z.string().describe("Terminal id as printed on the device (Z07, B01, A1, 11)."),
    fn: z
      .string()
      .optional()
      .describe("Signal function carried by this terminal (IAW, VA, TRIP, PWR+)."),
    connectivityNodeId: z
      .string()
      .optional()
      .describe("IEC 61850 ConnectivityNode this terminal bonds to, if any."),
  })
  .describe(
    "A physical landing point on a device. The atom of the connectivity graph - every conductor ends on a Terminal.",
  );

export const ConnectivityNode = z
  .object({
    id: z.string().describe("Unique node id."),
    name: z.string().optional().describe("Human label (e.g. BUS-A, CT1-CIRCUIT)."),
  })
  .describe(
    "IEC 61850 ConnectivityNode: an equipotential point where terminals are electrically common. Derivable from conductors, but may be named explicitly.",
  );

// ------------------------------------------------- substation layer (SCL/IEC)

export const ConductingEquipmentType = z
  .enum(["CBR", "DIS", "CTR", "VTR", "PTR", "SAR", "LIN", "CAP", "REA", "GEN"])
  .describe(
    "IEC 61850-6 equipment type code. CBR=circuit breaker, DIS=disconnector, CTR=current transformer, VTR=voltage transformer, PTR=power transformer, SAR=surge arrester, LIN=line, CAP=capacitor, REA=reactor, GEN=generator.",
  );

export const ConductingEquipment = z
  .object({
    id: z.string().describe("Unique equipment id within the substation."),
    name: z.string().describe("Equipment designation (52L1-H1, 89L1, CT1)."),
    type: ConductingEquipmentType,
    terminals: z
      .array(Terminal)
      .default([])
      .describe("Primary-side terminals, bonded to ConnectivityNodes."),
  })
  .describe(
    "Primary plant in a Bay - the symbols on the single-line diagram. Rendered on the SLD; not rack-mounted.",
  );

export const Bay = z
  .object({
    id: z.string().describe("Unique bay id."),
    name: z.string().describe("Bay name (LINE 1, XFMR 1, FEEDER 11F11)."),
    kind: z
      .enum(["line", "transformer", "feeder", "bus", "capacitor", "reactor"])
      .optional()
      .describe("Functional bay classification, used to pick typical circuits."),
    equipment: z.array(ConductingEquipment).default([]).describe("Primary plant in this bay."),
    panelIds: z
      .array(z.string())
      .default([])
      .describe("Panels that protect / control this bay - the bridge to the panel layer."),
  })
  .describe(
    "IEC 61850 Bay: a functional group of primary plant (one line, one transformer). The unit a protection scheme is designed around.",
  );

export const VoltageLevel = z
  .object({
    id: z.string().describe("Unique voltage-level id."),
    name: z.string().describe("Voltage level name (230kV, 34.5kV)."),
    nominalKV: z.number().describe("Nominal voltage in kV."),
    bays: z.array(Bay).default([]).describe("Bays at this voltage level."),
  })
  .describe("IEC 61850 VoltageLevel: groups bays operating at one nominal voltage.");

export const Substation = z
  .object({
    id: z.string().describe("Unique substation id."),
    name: z.string().describe("Substation name (KUHL RIDGE)."),
    voltageLevels: z.array(VoltageLevel).default([]).describe("Voltage levels in this substation."),
    connectivityNodes: z
      .array(ConnectivityNode)
      .default([])
      .describe("Named equipotential nodes referenced by terminals."),
  })
  .describe(
    "IEC 61850 Substation: the root of the physical hierarchy. Optional - a panel-scope contract omits it.",
  );

// ------------------------------------------------------------- panel layer

export const Panel = z
  .object({
    id: z.string().optional().describe("Unique panel id, referenced by Bay.panelIds."),
    templateId: z.string().describe("Catalog template this panel was built from (FE-LINE.1MPT.CS)."),
    name: z.string().describe("Panel name as printed on the elevation."),
    subtitle: z.string().optional().describe("Second title line (LINE (1 XFMR DESIGN))."),
    widthIn: z.number().describe("Enclosure width in inches."),
    heightIn: z.number().describe("Enclosure height in inches."),
    marginTopIn: z.number().describe("Dead space above the rack area, in inches."),
    marginBottomIn: z.number().describe("Dead space below the rack area, in inches."),
    totalRU: z.number().int().describe("Rack capacity in rack units (1RU = 1.75in)."),
    bayId: z.string().optional().describe("Bay this panel serves."),
  })
  .describe("A 19-inch rack enclosure. Geometry here drives the front/rear/inside elevations.");

export const DeviceCategory = z
  .enum([
    "Relay",
    "Meter",
    "Test Switch",
    "Lockout",
    "Control Switch",
    "DFR",
    "Filler",
    "Power",
    "Terminal Block",
    "Fuse",
    "CT Block",
  ])
  .describe(
    "Device classification. Drives symbol choice and which typical circuits can bind to it.",
  );

export const Device = z
  .object({
    instanceId: z.string().describe("Stable unique id. Written to CAD entities as Xdata for regeneration."),
    type: z.string().describe("Catalog type / model number (SEL-411L, FT-19R)."),
    category: DeviceCategory,
    tag: z.string().describe("Functional tag (87L1P, 11H1, 86BF1)."),
    desig: z.string().optional().describe("Rear designator used on wiring diagrams (AA, DA, GA)."),
    nameplate: z.string().optional().describe("Nameplate id (NP2), feeds the engraving schedule."),
    panelId: z.string().optional().describe("Panel this device belongs to."),
    topRU: z.number().int().optional().describe("Rack placement: RU band from the top (0-indexed)."),
    ru: z.number().int().optional().describe("Rack placement: height in rack units."),
    heightIn: z.number().optional().describe("Rack placement: height in inches (ru x 1.75)."),
    xFrac: z.number().optional().describe("Rack placement: horizontal start as a fraction of rack width."),
    wFrac: z.number().optional().describe("Rack placement: width as a fraction of rack width."),
    terminals: z.array(Terminal).default([]).describe("Terminals exposed by this device."),
    data: z
      .array(z.object({ key: z.string(), value: z.string() }))
      .default([])
      .describe("Free-form per-instance data fields."),
  })
  .describe(
    "A device instance. Rack-mounted devices carry placement; INLINE devices (fuses, terminal blocks, CT blocks) omit it and exist only in the connectivity graph.",
  );

// ------------------------------------------------------------ connectivity

export const Endpoint = z
  .object({
    instanceId: z.string().describe("Device this end lands on."),
    terminalId: z.string().describe("Terminal on that device."),
  })
  .describe("One end of a conductor: a (device, terminal) pair.");

export const Conductor = z
  .object({
    id: z.string().describe("Wire number (W001)."),
    from: Endpoint,
    to: Endpoint,
    gauge: z.string().optional().describe("Conductor size (#12, #10)."),
    color: z.string().optional().describe("Insulation colour / spec (GRAY SIS)."),
    circuit: z
      .string()
      .optional()
      .describe("Circuit class (CT, PT, DC, AC, ALARM, COMM) - drives wire spec defaults."),
  })
  .describe(
    "A physical wire joining two terminals. The edge of the connectivity graph. Every from-to row, rear-view label, and schematic line derives from these.",
  );

export const Cable = z
  .object({
    id: z.string().describe("Cable tag (PNL1-2A)."),
    from: z.string().describe("Origin (PANEL 2)."),
    to: z.string().describe("Destination (PANEL 1, MC1, DC PANEL #1)."),
    cores: z.number().int().describe("Conductor count."),
    gauge: z.string().describe("Conductor size (#12)."),
    destDrawing: z.string().optional().describe("Destination drawing reference (WD-C14)."),
  })
  .describe("A multi-core inter-panel cable. Feeds the cable schedule.");

export const CatalogItem = z
  .object({
    type: z.string().describe("Catalog type / model number - the key devices reference."),
    category: DeviceCategory,
    defaultRu: z.number().int().describe("Default rack height when placed."),
    defaultTag: z.string().describe("Suggested functional tag."),
    rackMounted: z.boolean().describe("True = occupies a rack slot; false = inline/internal device."),
    terminals: z.array(Terminal).default([]).describe("The device type's terminal set - the electrical truth."),
  })
  .describe(
    "TYPE-level definition. Every SEL-411L shares one CatalogItem; instances differ only by tag, wiring and placement. Symbols attach here, never to an instance.",
  );

// ------------------------------------------------------------------- root

export const UPanelContract = z
  .object({
    schemaVersion: z.string().describe("Semantic version of this contract document."),
    substation: Substation.optional().describe(
      "IEC 61850 substation hierarchy. Optional - omitted by panel-scope contracts.",
    ),
    panel: Panel.optional().describe("The panel this document describes (panel-scope contracts)."),
    devices: z.array(Device).default([]).describe("All device instances, rack-mounted and inline."),
    conductors: z.array(Conductor).default([]).describe("All wires. The edges of the graph."),
    cables: z.array(Cable).default([]).describe("Inter-panel cables."),
  })
  .describe(
    "Root of the neutral, CAD-agnostic contract exchanged between the designer and any renderer (AutoCAD today, Revit later). Declarative design intent - never drawing instructions.",
  );

// --------------------------------------------------------------- registry

/** Every named type, in the order the docs present them. */
export const registry = {
  Substation,
  VoltageLevel,
  Bay,
  ConductingEquipment,
  ConnectivityNode,
  Panel,
  Device,
  Terminal,
  Conductor,
  Endpoint,
  Cable,
  CatalogItem,
} as const;

/** Presentation grouping for the docs nav. */
export const GROUPS: { title: string; note: string; types: string[] }[] = [
  {
    title: "Substation (IEC 61850)",
    note: "Physical hierarchy, SCL vocabulary. Drives the single-line diagram.",
    types: ["Substation", "VoltageLevel", "Bay", "ConductingEquipment", "ConnectivityNode"],
  },
  {
    title: "Panel",
    note: "The rack and what is mounted in it. Drives the elevations.",
    types: ["Panel", "Device", "Terminal"],
  },
  {
    title: "Connectivity",
    note: "The graph. Drives schematics, rear labels, from-to and cable schedules.",
    types: ["Conductor", "Endpoint", "Cable"],
  },
  {
    title: "Catalog",
    note: "Type-level definitions, reused across every project.",
    types: ["CatalogItem"],
  },
];

/** The versioned JSON Schema artifact - what the plugin and AI agents consume. */
export function buildJsonSchema(): Record<string, unknown> {
  return zodToJsonSchema(UPanelContract, {
    name: "UPanelContract",
    definitions: registry,
  }) as Record<string, unknown>;
}
