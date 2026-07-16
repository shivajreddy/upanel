export type PanelTemplate = {
  id: string;
  name: string;
  description: string;
  rows: number;
  rowHeight: number;
  width: number;
};

// Placeholder specs — replace with real Ulteig panel definitions.
export const PANEL_TEMPLATES: PanelTemplate[] = [
  {
    id: "protection-relay",
    name: "Protection Relay Panel",
    description: '19" rack — 8 mounting rows',
    rows: 8,
    rowHeight: 96,
    width: 560,
  },
  {
    id: "control-rtu",
    name: "Control / RTU Panel",
    description: "12 mounting rows",
    rows: 12,
    rowHeight: 72,
    width: 560,
  },
];
