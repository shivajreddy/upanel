// Domain model + device catalog, grounded in the Ulteig P&C panel drawings.
//
// A panel is a 19" rack. Vertical position is measured in RU (rack units,
// 1RU = 1.75"). Equipment can also be placed horizontally within the panel
// width (test-switch triplets sit 3-across in one RU band), so a placement
// carries both a vertical span (topRU + ru) and a horizontal span (xFrac + wFrac).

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
  | "Power";

export type CatalogItem = {
  type: string; // catalog / model number
  category: Category;
  defaultRu: number; // height used when dragged from the catalog
  defaultTag: string;
  terminals: Terminal[]; // rear connector points
};

export const CATALOG: CatalogItem[] = [
  {
    type: "SEL-311L",
    category: "Relay",
    defaultRu: 4,
    defaultTag: "87L1P",
    terminals: [
      { id: "Z07", fn: "IAW" }, { id: "Z08", fn: "IBW" }, { id: "Z09", fn: "ICW" },
      { id: "Z10", fn: "IAX" }, { id: "Z11", fn: "IBX" }, { id: "Z12", fn: "ICX" },
      { id: "Z13", fn: "VA" }, { id: "Z14", fn: "VB" }, { id: "Z15", fn: "VC" },
      { id: "B01", fn: "TRIP" }, { id: "B03", fn: "CLOSE" }, { id: "B05", fn: "52A" },
      { id: "A01", fn: "PWR+" }, { id: "A02", fn: "PWR-" },
    ],
  },
  {
    type: "SEL-411L",
    category: "Relay",
    defaultRu: 5,
    defaultTag: "87L1P",
    terminals: [
      { id: "Z07", fn: "IAW" }, { id: "Z08", fn: "IBW" }, { id: "Z09", fn: "ICW" },
      { id: "Z10", fn: "IAX" }, { id: "Z11", fn: "IBX" }, { id: "Z12", fn: "ICX" },
      { id: "Z13", fn: "VA" }, { id: "Z14", fn: "VB" }, { id: "Z15", fn: "VC" },
      { id: "B01", fn: "TRIP" }, { id: "B03", fn: "CLOSE" },
      { id: "A01", fn: "PWR+" }, { id: "A02", fn: "PWR-" },
    ],
  },
  {
    type: "SEL-351S",
    category: "Relay",
    defaultRu: 3,
    defaultTag: "11H1",
    terminals: [
      { id: "Z01", fn: "IA" }, { id: "Z02", fn: "IB" }, { id: "Z03", fn: "IC" },
      { id: "Z09", fn: "VA" }, { id: "Z10", fn: "VB" }, { id: "Z11", fn: "VC" },
      { id: "OUT101", fn: "TRIP" }, { id: "OUT102", fn: "CLOSE" },
      { id: "IN101", fn: "52A" }, { id: "IN102", fn: "BFI" },
      { id: "Z25", fn: "PWR+" }, { id: "Z26", fn: "PWR-" },
    ],
  },
  {
    type: "SEL-735",
    category: "Meter",
    defaultRu: 5,
    defaultTag: "MTR1",
    terminals: [
      { id: "Z01", fn: "IAW" }, { id: "Z02", fn: "IBW" }, { id: "Z03", fn: "ICW" },
      { id: "Z09", fn: "VA" }, { id: "Z10", fn: "VB" }, { id: "Z11", fn: "VC" },
      { id: "A01", fn: "PWR+" }, { id: "A02", fn: "PWR-" },
    ],
  },
  {
    type: "FT-19R",
    category: "Test Switch",
    defaultRu: 3,
    defaultTag: "TS",
    terminals: Array.from({ length: 10 }, (_, i) => ({ id: String(i + 1) })),
  },
  {
    type: "78PB10D",
    category: "Lockout",
    defaultRu: 4,
    defaultTag: "86BF1",
    terminals: [
      { id: "11" }, { id: "12" }, { id: "21" }, { id: "22" },
      { id: "31" }, { id: "32" }, { id: "41" }, { id: "42" },
    ],
  },
  {
    type: "74PD202LT",
    category: "Control Switch",
    defaultRu: 4,
    defaultTag: "52CS",
    terminals: [
      { id: "A" }, { id: "B" }, { id: "C" }, { id: "D" },
      { id: "E" }, { id: "F" }, { id: "G" }, { id: "H" },
    ],
  },
  {
    type: "DFR Module",
    category: "DFR",
    defaultRu: 3,
    defaultTag: "DFR-VTL1",
    terminals: Array.from({ length: 8 }, (_, i) => ({ id: `V${i + 1}` })),
  },
  { type: "Power Strip", category: "Power", defaultRu: 1, defaultTag: "PWR", terminals: [] },
  { type: "Blank Panel", category: "Filler", defaultRu: 1, defaultTag: "BLANK PANEL", terminals: [] },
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
};

// ---- placed instances ----------------------------------------------------

export type Placed = {
  instanceId: string;
  type: string; // -> CatalogItem.type
  tag: string; // functional tag / section label
  desig?: string; // rear designator (AA, DA, GA, BC...)
  np?: string; // nameplate id (NP1, NP2...)
  topRU: number; // 0-indexed RU band from top
  ru: number; // vertical span
  xFrac: number; // 0..1 horizontal start within rack width
  wFrac: number; // 0..1 horizontal width
  data: { key: string; value: string }[];
};

export type Panel = {
  templateId: string;
  name: string;
  subtitle: string;
  widthIn: number;
  heightIn: number;
  marginTopIn: number; // dead space above the rack area
  marginBottomIn: number; // dead space below the rack area
  totalRU: number;
};

export function catalogByType(type: string): CatalogItem {
  const item = CATALOG.find((c) => c.type === type);
  if (!item) throw new Error(`Unknown catalog type: ${type}`);
  return item;
}

// Pixel rectangle of a placement inside the panel box (origin = panel box top-left).
export function placedRect(p: Placed, panel: Panel) {
  const innerW = panel.widthIn * PX_PER_IN - 2 * RACK_INSET;
  return {
    x: RACK_INSET + p.xFrac * innerW,
    y: panel.marginTopIn * PX_PER_IN + p.topRU * ruPx,
    w: p.wFrac * innerW,
    h: p.ru * ruPx,
  };
}

// 2D (RU band x horizontal fraction) overlap / bounds check.
export function canPlace(
  placed: Placed[],
  panel: Panel,
  topRU: number,
  ru: number,
  xFrac = 0,
  wFrac = 1,
  ignoreId?: string,
): boolean {
  if (topRU < 0 || topRU + ru > panel.totalRU) return false;
  for (const p of placed) {
    if (p.instanceId === ignoreId) continue;
    const vOverlap = topRU < p.topRU + p.ru && p.topRU < topRU + ru;
    const hOverlap = xFrac < p.xFrac + p.wFrac && p.xFrac < xFrac + wFrac;
    if (vOverlap && hOverlap) return false;
  }
  return true;
}
