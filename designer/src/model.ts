// Domain model, grounded in the Ulteig P&C panel + schematic drawings.
//
// The spine is a CONNECTIVITY GRAPH: every physical thing - relays, meters,
// test switches, fuses, terminal blocks, CT/PT shorting blocks - is a Device
// with Terminals. Wires are Conductors joining one terminal to another.
// Every drawing (front / rear / schematic / from-to list) is a projection of
// this one graph. Rack placement is just optional geometry a device may carry.

// ---- scale ---------------------------------------------------------------

export const PX_PER_IN = 8; // render scale
export const RU_IN = 1.75; // one rack unit in inches
export const RACK_INSET = 6; // px inset of the rack area inside the panel box
export const DND_TYPE = "application/x-upanel-type";

export const ruPx = RU_IN * PX_PER_IN; // 14px per RU
export const inPx = (v: number) => v * PX_PER_IN;

// ---- catalog -------------------------------------------------------------

export type Terminal = { id: string; fn?: string };

export type Category =
  | "Relay"
  | "Meter"
  | "Test Switch"
  | "Lockout"
  | "Control Switch"
  | "DFR"
  | "Filler"
  | "Power"
  | "Terminal Block"
  | "Fuse"
  | "CT Block";

export type CatalogItem = {
  type: string; // catalog / model number
  category: Category;
  defaultRu: number;
  defaultTag: string;
  terminals: Terminal[];
  rackMounted: boolean; // true = occupies a rack slot; false = internal/inline device
};

const seq = (n: number, prefix = ""): Terminal[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i + 1}` }));

export const CATALOG: CatalogItem[] = [
  {
    type: "SEL-311L", category: "Relay", defaultRu: 4, defaultTag: "87L1P", rackMounted: true,
    terminals: [
      { id: "Z07", fn: "IAW" }, { id: "Z08", fn: "IBW" }, { id: "Z09", fn: "ICW" },
      { id: "Z10", fn: "IAX" }, { id: "Z11", fn: "IBX" }, { id: "Z12", fn: "ICX" },
      { id: "Z13", fn: "VA" }, { id: "Z14", fn: "VB" }, { id: "Z15", fn: "VC" },
      { id: "B01", fn: "TRIP" }, { id: "B03", fn: "CLOSE" }, { id: "B05", fn: "52A" },
      { id: "A01", fn: "PWR+" }, { id: "A02", fn: "PWR-" },
    ],
  },
  {
    type: "SEL-411L", category: "Relay", defaultRu: 5, defaultTag: "87L1P", rackMounted: true,
    terminals: [
      { id: "Z01", fn: "IAW" }, { id: "Z02", fn: "IBW" }, { id: "Z03", fn: "ICW" },
      { id: "Z07", fn: "IAX" }, { id: "Z08", fn: "IBX" }, { id: "Z09", fn: "ICX" },
      { id: "Z13", fn: "VAY" }, { id: "Z15", fn: "VBY" }, { id: "Z17", fn: "VCY" },
      { id: "B01", fn: "TRIP" }, { id: "B03", fn: "CLOSE" },
    ],
  },
  {
    type: "SEL-351S", category: "Relay", defaultRu: 3, defaultTag: "11H1", rackMounted: true,
    terminals: [
      { id: "Z01", fn: "IA" }, { id: "Z02", fn: "IB" }, { id: "Z03", fn: "IC" },
      { id: "Z09", fn: "VA" }, { id: "Z10", fn: "VB" }, { id: "Z11", fn: "VC" },
      { id: "OUT101", fn: "TRIP" }, { id: "OUT102", fn: "CLOSE" },
      { id: "IN101", fn: "52A" }, { id: "IN102", fn: "BFI" },
      { id: "Z25", fn: "PWR+" }, { id: "Z26", fn: "PWR-" },
    ],
  },
  {
    type: "SEL-735", category: "Meter", defaultRu: 5, defaultTag: "MTR1", rackMounted: true,
    terminals: [
      { id: "Z01", fn: "IAW" }, { id: "Z02", fn: "IBW" }, { id: "Z03", fn: "ICW" },
      { id: "Z09", fn: "VA" }, { id: "Z10", fn: "VB" }, { id: "Z11", fn: "VC" },
      { id: "A01", fn: "PWR+" }, { id: "A02", fn: "PWR-" },
    ],
  },
  { type: "FT-19R", category: "Test Switch", defaultRu: 3, defaultTag: "TS", rackMounted: true, terminals: seq(10) },
  {
    type: "78PB10D", category: "Lockout", defaultRu: 4, defaultTag: "86BF1", rackMounted: true,
    terminals: [
      { id: "11" }, { id: "12" }, { id: "21" }, { id: "22" },
      { id: "31" }, { id: "32" }, { id: "41" }, { id: "42" },
    ],
  },
  {
    type: "74PD202LT", category: "Control Switch", defaultRu: 4, defaultTag: "52CS", rackMounted: true,
    terminals: [
      { id: "A" }, { id: "B" }, { id: "C" }, { id: "D" },
      { id: "E" }, { id: "F" }, { id: "G" }, { id: "H" },
    ],
  },
  { type: "DFR Module", category: "DFR", defaultRu: 3, defaultTag: "DFR-VTL1", rackMounted: true, terminals: seq(8, "V") },
  { type: "Power Strip", category: "Power", defaultRu: 1, defaultTag: "PWR", rackMounted: true, terminals: [] },
  { type: "Blank Panel", category: "Filler", defaultRu: 1, defaultTag: "BLANK PANEL", rackMounted: true, terminals: [] },

  // ---- inline / internal devices (first-class in the graph, not rack-mounted) ----
  { type: "Terminal Block", category: "Terminal Block", defaultRu: 0, defaultTag: "TS", rackMounted: false, terminals: seq(12) },
  {
    type: "Fuse", category: "Fuse", defaultRu: 0, defaultTag: "FU", rackMounted: false,
    terminals: [{ id: "1", fn: "LINE" }, { id: "2", fn: "LOAD" }],
  },
  { type: "CT Shorting Block", category: "CT Block", defaultRu: 0, defaultTag: "CTB", rackMounted: false, terminals: seq(4) },
];

export const CATEGORY_COLOR: Record<Category, string> = {
  Relay: "#dbeafe",
  Meter: "#dcfce7",
  "Test Switch": "#fef9c3",
  Lockout: "#fee2e2",
  "Control Switch": "#f3e8ff",
  DFR: "#e0e7ff",
  Filler: "#f3f4f6",
  Power: "#fce7f3",
  "Terminal Block": "#e5e7eb",
  Fuse: "#ffedd5",
  "CT Block": "#cffafe",
};

// ---- devices + connectivity ----------------------------------------------

/** A device instance. Rack-mounted devices carry placement (topRU/ru/xFrac/wFrac); inline devices don't. */
export type Device = {
  instanceId: string;
  type: string; // -> CatalogItem.type
  tag: string;
  desig?: string;
  np?: string;
  topRU?: number;
  ru?: number;
  xFrac?: number;
  wFrac?: number;
  data: { key: string; value: string }[];
};

export type PlacedDevice = Device & { topRU: number; ru: number; xFrac: number; wFrac: number };

export type Endpoint = { instanceId: string; terminalId: string };

/** A physical wire between two device terminals. */
export type Conductor = {
  id: string; // wire number
  from: Endpoint;
  to: Endpoint;
  gauge?: string; // e.g. "#12"
  color?: string; // e.g. "GRAY SIS"
  circuit?: string; // CT | PT | DC | AC | ALARM | COMM
};

/** An inter-panel cable (feeds the cable schedule). */
export type Cable = {
  id: string;
  from: string;
  to: string;
  cores: number;
  gauge: string;
  destDrawing?: string;
};

export type Panel = {
  templateId: string;
  name: string;
  subtitle: string;
  widthIn: number;
  heightIn: number;
  marginTopIn: number;
  marginBottomIn: number;
  totalRU: number;
};

export function catalogByType(type: string): CatalogItem {
  const item = CATALOG.find((c) => c.type === type);
  if (!item) throw new Error(`Unknown catalog type: ${type}`);
  return item;
}

export function terminalsOf(device: Device): Terminal[] {
  return catalogByType(device.type).terminals;
}

export function hasPlacement(d: Device): d is PlacedDevice {
  return (
    d.topRU !== undefined && d.ru !== undefined && d.xFrac !== undefined && d.wFrac !== undefined
  );
}

/** Pixel rectangle of a placed device inside the panel box (origin = panel box top-left). */
export function placedRect(d: PlacedDevice, panel: Panel) {
  const innerW = panel.widthIn * PX_PER_IN - 2 * RACK_INSET;
  return {
    x: RACK_INSET + d.xFrac * innerW,
    y: panel.marginTopIn * PX_PER_IN + d.topRU * ruPx,
    w: d.wFrac * innerW,
    h: d.ru * ruPx,
  };
}

/** 2D (RU band x horizontal fraction) overlap / bounds check against rack-mounted devices. */
export function canPlace(
  devices: Device[],
  panel: Panel,
  topRU: number,
  ru: number,
  xFrac = 0,
  wFrac = 1,
  ignoreId?: string,
): boolean {
  if (topRU < 0 || topRU + ru > panel.totalRU) return false;
  for (const d of devices) {
    if (d.instanceId === ignoreId || !hasPlacement(d)) continue;
    const vOverlap = topRU < d.topRU + d.ru && d.topRU < topRU + ru;
    const hOverlap = xFrac < d.xFrac + d.wFrac && d.xFrac < xFrac + wFrac;
    if (vOverlap && hOverlap) return false;
  }
  return true;
}

/** Conductors that touch a given device (either endpoint). */
export function conductorsOf(conductors: Conductor[], instanceId: string): Conductor[] {
  return conductors.filter((c) => c.from.instanceId === instanceId || c.to.instanceId === instanceId);
}
