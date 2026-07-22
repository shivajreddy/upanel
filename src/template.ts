import type { Panel, Placed } from "./model";

// FE-LINE.1MPT.CS enclosure — 28"W x 90"H, 48RU rack (48 x 1.75" = 84"),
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

export type PlacementSeed = Omit<Placed, "instanceId" | "data">;

// Horizontal thirds for test-switch / device triplets.
const L = { xFrac: 0.03, wFrac: 0.3 };
const C = { xFrac: 0.35, wFrac: 0.3 };
const R = { xFrac: 0.67, wFrac: 0.3 };
const FULL = { xFrac: 0, wFrac: 1 };

// Stack read top (RU 0) to bottom (RU 48) from the Image-1 elevation.
export const TEMPLATE: PlacementSeed[] = [
  { type: "Blank Panel", tag: "BLANK PANEL", topRU: 0, ru: 2, ...FULL },

  { type: "SEL-311L", tag: "87L1P", desig: "AA", np: "NP2", topRU: 2, ru: 4, ...FULL },
  { type: "FT-19R", tag: "87L1P TS", desig: "BC", np: "NP3", topRU: 6, ru: 3, ...L },
  { type: "FT-19R", tag: "87L1P TS", desig: "BB", np: "NP4", topRU: 6, ru: 3, ...C },
  { type: "FT-19R", tag: "87L1P TS", desig: "BA", np: "NP5", topRU: 6, ru: 3, ...R },

  { type: "Blank Panel", tag: "BLANK PANEL", topRU: 9, ru: 2, ...FULL },

  { type: "SEL-311L", tag: "87L1S", desig: "DA", np: "NP9", topRU: 11, ru: 4, ...FULL },
  { type: "FT-19R", tag: "87L1S TS", desig: "EC", np: "NP10", topRU: 15, ru: 3, ...L },
  { type: "FT-19R", tag: "87L1S TS", desig: "EB", np: "NP11", topRU: 15, ru: 3, ...C },
  { type: "FT-19R", tag: "87L1S TS", desig: "EA", np: "NP12", topRU: 15, ru: 3, ...R },

  { type: "74PD202LT", tag: "89L1CS", desig: "JC", np: "NP17", topRU: 18, ru: 4, xFrac: 0.1, wFrac: 0.24 },
  { type: "74PD202LT", tag: "89L1-43L/R", desig: "JB", np: "NP20", topRU: 18, ru: 4, xFrac: 0.42, wFrac: 0.24 },

  { type: "74PD202LT", tag: "52H1CS", desig: "MC", np: "NP30", topRU: 22, ru: 4, ...L },
  { type: "74PD202LT", tag: "52H1-43L/R", desig: "MB", np: "NP31", topRU: 22, ru: 4, ...C },
  { type: "78PB10D", tag: "86BF1", desig: "MA", np: "NP32", topRU: 22, ru: 4, ...R },

  { type: "FT-19R", tag: "LOR 86BF1 TS", desig: "PC", np: "NP36", topRU: 26, ru: 3, ...L },
  { type: "FT-19R", tag: "LOR 86BF1 TS", desig: "PB", np: "NP37", topRU: 26, ru: 3, ...C },
  { type: "FT-19R", tag: "LOR 86BF1 TS", desig: "PA", np: "NP38", topRU: 26, ru: 3, ...R },

  { type: "SEL-351S", tag: "11H1", desig: "GA", np: "NP22", topRU: 29, ru: 3, ...FULL },
  { type: "FT-19R", tag: "11H1 TS", desig: "HC", np: "NP23", topRU: 32, ru: 3, ...L },
  { type: "FT-19R", tag: "11H1 TS", desig: "HB", np: "NP24", topRU: 32, ru: 3, ...C },
  { type: "FT-19R", tag: "11H1 TS", desig: "HA", np: "NP25", topRU: 32, ru: 3, ...R },

  { type: "SEL-735", tag: "MTR1", desig: "QB", np: "NP42", topRU: 35, ru: 5, xFrac: 0.06, wFrac: 0.42 },
  { type: "FT-19R", tag: "MTR TS", desig: "QA", np: "NP43", topRU: 35, ru: 5, xFrac: 0.58, wFrac: 0.28 },

  { type: "Blank Panel", tag: "BLANK PANEL", topRU: 40, ru: 1, ...FULL },
  { type: "Blank Panel", tag: "BLANK PANEL", topRU: 41, ru: 3, ...FULL },

  { type: "FT-19R", tag: "DFR MODULE TS", desig: "VC", np: "NP44", topRU: 44, ru: 3, ...L },
  { type: "FT-19R", tag: "DFR MODULE TS", desig: "VB", np: "NP45", topRU: 44, ru: 3, ...C },
  { type: "FT-19R", tag: "DFR MODULE TS", desig: "VA", np: "NP46", topRU: 44, ru: 3, ...R },

  { type: "Power Strip", tag: "POWER STRIP", desig: "WA", topRU: 47, ru: 1, ...FULL },
];
