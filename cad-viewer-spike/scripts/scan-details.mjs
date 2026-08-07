// Generates public/details/index.json by scanning the folder for .dxf files.
//
// This IS the "source a new detail" workflow: a CAD user exports a block with
// DXFOUT, drops the .dxf into public/details/, and it appears in the UI. No
// manifest editing.
//
// Optional per-detail annotation (the generated from-to text beside terminals)
// lives in a sidecar file:  <name>.anno.json  ->  { "A1": "GND-2", ... }

import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "public", "details");
const out = path.join(dir, "index.json");

const entries = fs
  .readdirSync(dir)
  .filter((f) => f.toLowerCase().endsWith(".dxf"))
  .sort()
  .map((file) => {
    const base = path.basename(file, path.extname(file));
    const anno = path.join(dir, `${base}.anno.json`);
    const entry = { name: base, file };
    if (fs.existsSync(anno)) {
      try {
        entry.annotation = JSON.parse(fs.readFileSync(anno, "utf8"));
      } catch (e) {
        console.warn(`[details] bad annotation JSON for ${base}: ${e.message}`);
      }
    }
    return entry;
  });

fs.writeFileSync(out, JSON.stringify(entries, null, 2) + "\n");
console.log(`[details] indexed ${entries.length}: ${entries.map((e) => e.file).join(", ")}`);
