// Domain model + device catalog, grounded in the Ulteig P&C panel drawings.
// A panel is a 19" rack of RU rows; equipment occupies contiguous RU slots and
// has both a front face and a rear terminal layout (two views of one instance).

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
  ru: number; // rack-unit height
  defaultTag: string; // suggested functional tag
  terminals: Terminal[]; // rear connector points
};

export const CATALOG: CatalogItem[] = [
  {
    type: "SEL-411L",
    category: "Relay",
    ru: 4,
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
    type: "SEL-351S",
    category: "Relay",
    ru: 3,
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
    type: "SEL-387E",
    category: "Relay",
    ru: 6,
    defaultTag: "87T1P",
    terminals: [
      { id: "Z01", fn: "IAW" }, { id: "Z02", fn: "IBW" }, { id: "Z03", fn: "ICW" },
      { id: "Z07", fn: "IAX" }, { id: "Z08", fn: "IBX" }, { id: "Z09", fn: "ICX" },
      { id: "OUT101", fn: "86T1" }, { id: "OUT102", fn: "BFI" },
    ],
  },
  {
    type: "SEL-735",
    category: "Meter",
    ru: 3,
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
    ru: 3,
    defaultTag: "87L1P TS",
    terminals: Array.from({ length: 10 }, (_, i) => ({ id: String(i + 1) })),
  },
  {
    type: "78PB10D",
    category: "Lockout",
    ru: 1,
    defaultTag: "86BF1",
    terminals: [
      { id: "11" }, { id: "12" }, { id: "21" }, { id: "22" },
      { id: "31" }, { id: "32" }, { id: "41" }, { id: "42" },
    ],
  },
  {
    type: "74PD202LT",
    category: "Control Switch",
    ru: 1,
    defaultTag: "52L1-H1CS",
    terminals: [
      { id: "A" }, { id: "B" }, { id: "C" }, { id: "D" },
      { id: "E" }, { id: "F" }, { id: "G" }, { id: "H" },
    ],
  },
  {
    type: "DFR Module",
    category: "DFR",
    ru: 3,
    defaultTag: "DFR-VTL1",
    terminals: Array.from({ length: 8 }, (_, i) => ({ id: `V${i + 1}` })),
  },
  { type: "Power Strip", category: "Power", ru: 1, defaultTag: "PWR", terminals: [] },
  { type: "Blank Panel 1RU", category: "Filler", ru: 1, defaultTag: "BLANK", terminals: [] },
  { type: "Blank Panel 2RU", category: "Filler", ru: 2, defaultTag: "BLANK", terminals: [] },
  { type: "Blank Panel 3RU", category: "Filler", ru: 3, defaultTag: "BLANK", terminals: [] },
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

// A placed equipment instance in a panel.
export type Placed = {
  instanceId: string;
  type: string; // -> CatalogItem.type
  tag: string;
  startRU: number; // 1-based, from top
  data: { key: string; value: string }[];
};

export type Panel = {
  templateId: string;
  widthIn: number;
  heightIn: number;
  totalRU: number;
};

export function catalogByType(type: string): CatalogItem {
  const item = CATALOG.find((c) => c.type === type);
  if (!item) throw new Error(`Unknown catalog type: ${type}`);
  return item;
}

// Map of RU row -> occupying instanceId.
export function occupied(placed: Placed[]): Map<number, string> {
  const map = new Map<number, string>();
  for (const p of placed) {
    const item = catalogByType(p.type);
    for (let r = p.startRU; r < p.startRU + item.ru; r++) map.set(r, p.instanceId);
  }
  return map;
}

// Can a device of `ru` height sit at `startRU` without overlap / overflow?
export function canPlace(
  placed: Placed[],
  panel: Panel,
  startRU: number,
  ru: number,
  ignoreId?: string,
): boolean {
  if (startRU < 1 || startRU + ru - 1 > panel.totalRU) return false;
  const occ = occupied(placed.filter((p) => p.instanceId !== ignoreId));
  for (let r = startRU; r < startRU + ru; r++) {
    if (occ.has(r)) return false;
  }
  return true;
}
