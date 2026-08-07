/**
 * Emits the machine-readable surface from the Zod schema:
 *
 *   public/schema.json     - the versioned JSON Schema (plugin + agents consume this)
 *   public/llms.txt        - markdown digest for LLM/agent consumption
 *   public/examples/*.json - canonical contract documents
 *
 * Run via `npm run gen` (also runs before dev/build), so the published artifacts
 * can never fall behind the schema.
 */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { GROUPS, SCHEMA_VERSION, UPanelContract, buildJsonSchema } from "../src/schema";
import { describeType } from "../src/introspect";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const publicDir = join(root, "public");
const examplesDir = join(publicDir, "examples");
const contractDir = join(root, "..", "contract");

mkdirSync(examplesDir, { recursive: true });

// ---- schema.json ---------------------------------------------------------
const schema = buildJsonSchema();
writeFileSync(join(publicDir, "schema.json"), JSON.stringify(schema, null, 2) + "\n");

// ---- examples (validated: these double as contract tests) ----------------
const examples = readdirSync(contractDir).filter((f) => f.endsWith(".json"));
let invalid = 0;
for (const f of examples) {
  const parsed = UPanelContract.safeParse(JSON.parse(readFileSync(join(contractDir, f), "utf8")));
  if (parsed.success) {
    console.log(`  valid   ${f}`);
  } else {
    invalid++;
    console.error(`  INVALID ${f}`);
    for (const issue of parsed.error.issues.slice(0, 8))
      console.error(`          ${issue.path.join(".")}: ${issue.message}`);
  }
  copyFileSync(join(contractDir, f), join(examplesDir, f));
}

// ---- llms.txt ------------------------------------------------------------
const lines: string[] = [];
lines.push("# uPanel Data Model");
lines.push("");
lines.push(
  "> Neutral, CAD-agnostic contract for substation Protection & Control panel design. " +
    "The model is a connectivity graph of devices-with-terminals joined by conductors; " +
    "every drawing (elevations, schematics, from-to list, schedules) is a projection of it. " +
    "Substation-layer vocabulary follows IEC 61850-6 (SCL).",
);
lines.push("");
lines.push(`Schema version: ${SCHEMA_VERSION}`);
lines.push("");
lines.push("## Machine-readable artifacts");
lines.push("");
lines.push("- [JSON Schema](/schema.json): authoritative structure and constraints.");
for (const f of examples) lines.push(`- [Example: ${f}](/examples/${f}): a valid contract document.`);
lines.push("");
lines.push("## Core principles");
lines.push("");
lines.push("- The connectivity graph is the single source of truth; drawings are generated projections.");
lines.push("- Symbols and terminal sets belong to the TYPE (CatalogItem), never to an instance.");
lines.push("- Inline devices (fuses, test switches, terminal blocks, CT blocks) are first-class devices with terminals; wires pass THROUGH them.");
lines.push("- The contract is declarative design intent. It never contains CAD geometry or drawing instructions.");
lines.push("- Every object carries a stable id so generated CAD entities can be traced back and regenerated.");
lines.push("");
lines.push("## Types");
lines.push("");

const groups = [
  { title: "Root", note: "The exchanged document.", types: ["UPanelContract"] },
  ...GROUPS,
];

for (const g of groups) {
  lines.push(`### ${g.title}`);
  lines.push("");
  lines.push(g.note);
  lines.push("");
  for (const name of g.types) {
    const t = describeType(schema, name);
    if (!t) continue;
    lines.push(`#### ${t.name}`);
    lines.push("");
    if (t.description) {
      lines.push(t.description);
      lines.push("");
    }
    for (const f of t.fields) {
      const req = f.required ? "required" : "optional";
      const desc = f.description ? ` - ${f.description}` : "";
      lines.push(`- \`${f.name}\` (${f.typeLabel}, ${req})${desc}`);
    }
    lines.push("");
  }
}

writeFileSync(join(publicDir, "llms.txt"), lines.join("\n"));

console.log(
  `gen-artifacts: schema.json (${Object.keys((schema as any).definitions ?? {}).length} types), ` +
    `llms.txt (${lines.length} lines), ${examples.length} examples`,
);

if (invalid > 0) {
  console.error(`gen-artifacts: ${invalid} example(s) do not satisfy the schema`);
  process.exit(1);
}
