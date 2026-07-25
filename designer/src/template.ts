import type { Cable, Conductor, Device, Panel } from "./model";

// FE-LINE.1MPT.CS enclosure - 28"W x 90"H, 48RU rack (48 x 1.75" = 84"),
// with 3" dead space top and bottom (3 + 84 + 3 = 90).
export const PANEL: Panel = {
  templateId: "FE-LINE.1MPT.CS",
  name: "FE-LINE.1MPT.CS",
  subtitle: "LINE (1 XFMR DESIGN)",
  widthIn: 28,
  heightIn: 90,
  marginTopIn: 3,
  marginBottomIn: 3,
  totalRU: 48,
};

const L = { xFrac: 0.03, wFrac: 0.3 };
const C = { xFrac: 0.35, wFrac: 0.3 };
const R = { xFrac: 0.67, wFrac: 0.3 };
const FULL = { xFrac: 0, wFrac: 1 };

// The Image-1 elevation stack (top RU 0 -> bottom RU 48). Stable instanceIds
// (= rear designator, or a slug for blanks) so conductors can reference them.
export const DEVICES: Device[] = [
  { instanceId: "blk-1", type: "Blank Panel", tag: "BLANK PANEL", topRU: 0, ru: 2, ...FULL, data: [] },

  { instanceId: "AA", type: "SEL-311L", tag: "87L1P", desig: "AA", np: "NP2", topRU: 2, ru: 4, ...FULL, data: [] },
  { instanceId: "BC", type: "FT-19R", tag: "87L1P TS", desig: "BC", np: "NP3", topRU: 6, ru: 3, ...L, data: [] },
  { instanceId: "BB", type: "FT-19R", tag: "87L1P TS", desig: "BB", np: "NP4", topRU: 6, ru: 3, ...C, data: [] },
  { instanceId: "BA", type: "FT-19R", tag: "87L1P TS", desig: "BA", np: "NP5", topRU: 6, ru: 3, ...R, data: [] },

  { instanceId: "blk-2", type: "Blank Panel", tag: "BLANK PANEL", topRU: 9, ru: 2, ...FULL, data: [] },

  { instanceId: "DA", type: "SEL-311L", tag: "87L1S", desig: "DA", np: "NP9", topRU: 11, ru: 4, ...FULL, data: [] },
  { instanceId: "EC", type: "FT-19R", tag: "87L1S TS", desig: "EC", np: "NP10", topRU: 15, ru: 3, ...L, data: [] },
  { instanceId: "EB", type: "FT-19R", tag: "87L1S TS", desig: "EB", np: "NP11", topRU: 15, ru: 3, ...C, data: [] },
  { instanceId: "EA", type: "FT-19R", tag: "87L1S TS", desig: "EA", np: "NP12", topRU: 15, ru: 3, ...R, data: [] },

  { instanceId: "JC", type: "74PD202LT", tag: "89L1CS", desig: "JC", np: "NP17", topRU: 18, ru: 4, xFrac: 0.1, wFrac: 0.24, data: [] },
  { instanceId: "JB", type: "74PD202LT", tag: "89L1-43L/R", desig: "JB", np: "NP20", topRU: 18, ru: 4, xFrac: 0.42, wFrac: 0.24, data: [] },

  { instanceId: "MC", type: "74PD202LT", tag: "52H1CS", desig: "MC", np: "NP30", topRU: 22, ru: 4, ...L, data: [] },
  { instanceId: "MB", type: "74PD202LT", tag: "52H1-43L/R", desig: "MB", np: "NP31", topRU: 22, ru: 4, ...C, data: [] },
  { instanceId: "MA", type: "78PB10D", tag: "86BF1", desig: "MA", np: "NP32", topRU: 22, ru: 4, ...R, data: [] },

  { instanceId: "PC", type: "FT-19R", tag: "LOR 86BF1 TS", desig: "PC", np: "NP36", topRU: 26, ru: 3, ...L, data: [] },
  { instanceId: "PB", type: "FT-19R", tag: "LOR 86BF1 TS", desig: "PB", np: "NP37", topRU: 26, ru: 3, ...C, data: [] },
  { instanceId: "PA", type: "FT-19R", tag: "LOR 86BF1 TS", desig: "PA", np: "NP38", topRU: 26, ru: 3, ...R, data: [] },

  { instanceId: "GA", type: "SEL-351S", tag: "11H1", desig: "GA", np: "NP22", topRU: 29, ru: 3, ...FULL, data: [] },
  { instanceId: "HC", type: "FT-19R", tag: "11H1 TS", desig: "HC", np: "NP23", topRU: 32, ru: 3, ...L, data: [] },
  { instanceId: "HB", type: "FT-19R", tag: "11H1 TS", desig: "HB", np: "NP24", topRU: 32, ru: 3, ...C, data: [] },
  { instanceId: "HA", type: "FT-19R", tag: "11H1 TS", desig: "HA", np: "NP25", topRU: 32, ru: 3, ...R, data: [] },

  { instanceId: "QB", type: "SEL-735", tag: "MTR1", desig: "QB", np: "NP42", topRU: 35, ru: 5, xFrac: 0.06, wFrac: 0.42, data: [] },
  { instanceId: "QA", type: "FT-19R", tag: "MTR TS", desig: "QA", np: "NP43", topRU: 35, ru: 5, xFrac: 0.58, wFrac: 0.28, data: [] },

  { instanceId: "blk-3", type: "Blank Panel", tag: "BLANK PANEL", topRU: 40, ru: 1, ...FULL, data: [] },
  { instanceId: "blk-4", type: "Blank Panel", tag: "BLANK PANEL", topRU: 41, ru: 3, ...FULL, data: [] },

  { instanceId: "VC", type: "FT-19R", tag: "DFR MODULE TS", desig: "VC", np: "NP44", topRU: 44, ru: 3, ...L, data: [] },
  { instanceId: "VB", type: "FT-19R", tag: "DFR MODULE TS", desig: "VB", np: "NP45", topRU: 44, ru: 3, ...C, data: [] },
  { instanceId: "VA", type: "FT-19R", tag: "DFR MODULE TS", desig: "VA", np: "NP46", topRU: 44, ru: 3, ...R, data: [] },

  { instanceId: "WA", type: "Power Strip", tag: "POWER STRIP", desig: "WA", topRU: 47, ru: 1, ...FULL, data: [] },

  // ---- inline / internal devices (no rack placement) ----
  { instanceId: "MC1D8", type: "CT Shorting Block", tag: "MC1D8", data: [] },
  { instanceId: "TS201", type: "Terminal Block", tag: "TS201", data: [] },
  { instanceId: "XFU1", type: "Fuse", tag: "XFU1", data: [] },
];

// A slice of the AC schematic CT/PT circuit for 87L1P (AA): the current path
// runs CT block -> terminal block -> relay winding; the potential path runs
// through a fuse. This is the "wire passes through inline devices" reality.
export const CONDUCTORS: Conductor[] = [
  { id: "W001", from: { instanceId: "MC1D8", terminalId: "1" }, to: { instanceId: "TS201", terminalId: "1" }, gauge: "#10", color: "GRAY SIS", circuit: "CT" },
  { id: "W002", from: { instanceId: "TS201", terminalId: "2" }, to: { instanceId: "AA", terminalId: "Z07" }, gauge: "#10", color: "GRAY SIS", circuit: "CT" },
  { id: "W003", from: { instanceId: "XFU1", terminalId: "1" }, to: { instanceId: "TS201", terminalId: "3" }, gauge: "#12", color: "GRAY SIS", circuit: "PT" },
  { id: "W004", from: { instanceId: "XFU1", terminalId: "2" }, to: { instanceId: "AA", terminalId: "Z13" }, gauge: "#12", color: "GRAY SIS", circuit: "PT" },
];

// Inter-panel cables (from the WD cable schedule).
export const CABLES: Cable[] = [
  { id: "PNL1-2A", from: "PANEL 2", to: "PANEL 1", cores: 12, gauge: "#12", destDrawing: "WD-C14" },
  { id: "52H1CON1A", from: "PANEL 2", to: "MC1", cores: 12, gauge: "#10", destDrawing: "WD-C01" },
  { id: "DCP1-13", from: "PANEL 2", to: "DC PANEL #1", cores: 2, gauge: "#10", destDrawing: "PNL-DC" },
];
