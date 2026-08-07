# uPanel — Architecture & Domain Context

This document captures the mental model behind uPanel: **why** it is structured the
way it is, so anyone (human or agent) working on the code shares the same context.

## What this is

uPanel replaces hand-drafting substation Protection & Control (P&C) panel wiring in
AutoCAD with a model-driven workflow:

1. **Designer** (React) — author a panel: place equipment, wire terminals, set data.
2. **Contract** (JSON) — a neutral, CAD-agnostic export ("design intent").
3. **AutoCAD plugin** (.NET) — consumes the contract and drafts the whole drawing set.

The problem it solves: today the DWG is simultaneously *the design* and *the
deliverable*, with no model underneath — so changing one component doesn't propagate,
and QA/QC means two people checking every wire by hand.

## The core principle

> **The connectivity graph is the single source of truth. Every drawing is a
> projection of it.**

The spine is **not** "components that hold their drawings." It is a graph of
**devices-with-terminals** joined by **conductors**. The front elevation, rear view,
schematic, from-to list, terminal-block diagram, and BOM are all *views* — outputs —
of that one graph. The graph is the truth; the drawings are generated.

---

## The three sharpenings

These three refinements shaped the data model. They came from studying real Ulteig
drawings (the Panel 2 rear-view wiring diagram `WD-C21` and the AC schematic for
`87L1P/87L1S`).

### Sharpening 1 — representation belongs to the *type*, not the *instance*

Every `SEL-411L` on every project shares the same rear symbol and the same schematic
symbol. Only the tag, connectivity, and placement differ. So separate three levels:

| Level | Holds | Reused? |
|---|---|---|
| **Type** (catalog) | terminals (the electrical truth) + symbol templates (front/rear/schematic) | once, everywhere |
| **Instance** (project) | tag `87L1S`, designator `AA`, placement, which terminals are wired | per project |
| **Placement** (sheet) | where a symbol sits + wire routing on *that* drawing | per drawing |

An instance **references** a symbol; it does not contain geometry. Baking geometry
into each instance duplicates massively and loses the reuse that makes ECAD tractable.

*In code:* `CatalogItem` (type-level: terminals) in `designer/src/model.ts`; `Device`
(instance-level: tag/desig/placement) referencing a catalog `type`.

### Sharpening 2 — the schematic is a *circuit* view, not a *device* view

In the AC schematic, the wire from `CTA` to the relay winding passes **through** a CT
shorting block, **through** a test-switch pole, into the relay terminal. Those inline
elements — **fuses, test switches, CT/PT shorting blocks, terminal blocks** — are not
decorations. They are **first-class devices with their own terminals** in the graph.

- The **rear view** collapses the path to endpoints (`AA-Z01 → CT1-1`).
- The **from-to list** tabulates the edges.
- The **schematic** draws the full path through the inline devices.

Same graph, three projections. Therefore the connectivity model is a **graph of
devices-with-terminals joined by conductors**, where test switches / fuses / terminal
blocks are real nodes — not a simple "component A → wire → component B" netlist.

*In code:* inline devices are catalog items with `rackMounted: false` (`Terminal
Block`, `Fuse`, `CT Shorting Block`); `Device.placement` is optional; `Conductor`
joins two `Endpoint`s (`{ instanceId, terminalId }`). The from-to list, rear labels,
and schematic all derive from the same `Conductor[]`.

### Sharpening 3 — schematics come from *typical-circuit templates*, not auto-layout

In the AC schematic, `87L1P`, `87L1S`, `MTR1`, `MTR2` are the **same circuit drawn
four times** — CT-input-through-test-switch-to-winding, PT-input-through-fuse-and-
test-switch — with only tags, terminal numbers, and cross-refs changing. That is how
substation P&C schematics are actually produced: a **library of parameterized typical
circuits**, bound to specific devices/terminals/wire numbers.

The views are **not** symmetric in difficulty:

| View | Layout driver | Approach |
|---|---|---|
| Front / rear | **geometry** (RU slots, terminal grid) | direct placement |
| Schematic | **topology** (functional circuit) | **typical-circuit templates** — *not* netlist auto-routing |

Auto-laying-out an arbitrary schematic from a netlist is a research problem. Stamping
parameterized typical circuits is tractable and matches how drafters think.

*In code:* `plugin/UPanel.Contract/Schematic.cs` — `TypicalCircuits.CtCurrent3Phase`,
`PtPotential3Phase`, `DcTripClose`. `SchematicLayout.Build` binds them to a relay's
terminals pulled from the graph (and pulls wire numbers from the conductors).

---

## Views are projections

Everything the drawing set contains is a function of the graph:

| Deliverable | Derived from | Lives in |
|---|---|---|
| Front / rear / inside elevations | device placement | `SceneLayout` |
| AC schematic (CT / PT / DC) | terminals + conductors | `SchematicLayout` / `TypicalCircuits` |
| Terminal-block diagram | terminal blocks + conductors | `TerminalBlockLayout` |
| From-to / wiring list | conductors | `Schedules.FromTo` |
| BOM | device rollup | `Schedules.Bom` |
| Nameplate schedule | devices with a nameplate | `Schedules.Nameplates` |
| Cable schedule | cable list | `Schedules.Cables` |

## The three parts hold — they deepen, they don't add a fourth pillar

New capability lands in the same designer → contract → plugin spine:

- Multi-view component symbols → richer **type/catalog** (designer + contract).
- Wires + inline devices → **connectivity graph** (designer + contract).
- Schematic → typical-circuit **templates** + a renderer (plugin).

## Bidirectional CAD ↔ model — bootstrap, not live sync

"Convert existing CAD in / model out" is valuable, but scope it as **bootstrap
import** (parse existing Ulteig DWG blocks once to seed the symbol/typical-circuit
library), **not** continuous sync. Keep **one source of truth: the model.** A model
that continuously round-trips with hand-edited DWGs is the thing that kills these
projects. Reuse Ulteig's blocks by **reference**; don't recreate or pixel-parse them.

---

## Code map

| Concern | Location |
|---|---|
| Designer app (React) | `designer/` |
| Domain model + catalog | `designer/src/model.ts` (`Device`, `Conductor`, `Cable`, `CatalogItem`) |
| Panel template + seed graph | `designer/src/template.ts` (`FE-LINE.1MPT.CS`) |
| Neutral contract (interface) | `contract/panel.contract.json` (schema `0.4.x`) |
| Contract DTOs + loader | `plugin/UPanel.Contract` (`Contract.cs`, `ContractLoader.cs`) |
| Elevation geometry | `plugin/UPanel.Contract/Layout.cs` (`SceneLayout`) |
| Schematic templates | `plugin/UPanel.Contract/Schematic.cs` |
| Terminal-block diagram | `plugin/UPanel.Contract/TerminalBlocks.cs` |
| Schedules (BOM/NP/from-to/cable) | `plugin/UPanel.Contract/Schedules.cs` |
| AutoCAD renderer + command | `plugin/UPanel.AutoCAD` (`UPANELIMPORT`, `AcadDrawing.cs`) |
| Designer UI | `designer/src/` (`App.tsx`, `Rack.tsx`, `InsideView.tsx`) |
| Plugin bundle manifest | `plugin/UPanel.AutoCAD/PackageContents.xml` |
| Dev harness (no AutoCAD) | `plugin/UPanel.Cli` |
| CAD detail rendering spike | `cad-viewer-spike/` (DXF → SVG, terminal anchors) |

## Symbol / detail library (in progress)

A device "detail" (the rear-view symbol on a wiring diagram) is **three layers**, not
one picture:

| Layer | What | Source |
|---|---|---|
| **Geometry** | the linework | the DWG/DXF block — static |
| **Terminal anchors** | *named* points where `A1`, `C4`, `Z07`… physically land | authored in the block |
| **Annotation** | the from-to text beside each terminal | **generated** from the connectivity graph |

Terminal anchors are the load-bearing part: without them you cannot auto-place
annotation, and you cannot click a terminal to wire it. **Convention:** a terminal
anchor is a `TEXT`/`ATTDEF` entity whose value is the terminal id, placed *at* the
landing point, on a layer named `TERMINALS` (block `ATTDEF` tags also work).

**Browser reality:** DWG cannot be read in a browser (proprietary binary). The pipeline
uses **DXF** as the interchange format (`DXFOUT` / ODA converter). AutoCAD output is
unaffected — the plugin still `INSERT`s the original block for full fidelity, so the
same source drives an approximate interactive view (React) and an exact drawing (CAD).

## Running it

| Task | Command |
|---|---|
| Designer dev server | `npm start` (root, delegates to `designer/`) |
| Designer build | `npm run build` |
| Build plugin + CLI | `dotnet build plugin/UPanel.slnx` |
| Inspect a contract (no AutoCAD) | `dotnet run --project plugin/UPanel.Cli` |

**AutoCAD target:** 2026 (`R25.1`), which runs **.NET 8** — the plugin targets `net8.0-windows`
and references the install's managed assemblies. A post-build step deploys a
`UPanel.bundle` to `%APPDATA%\Autodesk\ApplicationPlugins\`, so AutoCAD **auto-loads**
it at startup (no `NETLOAD`). Restart AutoCAD to pick up a rebuild; disable with
`-p:DeployToAutoCAD=false`. Then run **`UPANELIMPORT`** and pick a contract JSON.

## Current status

> Keep this section updated as increments land — it is the part that drifts fastest.

**Contract schema:** `0.4.0` (panel · devices · conductors · cables)

| Deliverable | Status |
|---|---|
| Front / rear elevations | device boxes + labels |
| Inside left / right | panel outlines only |
| AC schematic — CT | typical circuit, bound to a relay |
| AC schematic — PT/fuse | typical circuit |
| DC schematic — trip | typical circuit |
| Terminal-block diagram | strips with landed refs |
| BOM / nameplate / from-to / cable schedules | native AutoCAD Tables |

**Known gaps (deliberate or next up):**

- **Symbol fidelity is intentionally low** — breadth of the set was prioritized over
  accurate symbology. Windings are circles, switches are blade strokes.
- Schematic binds **one relay only**; no multi-relay iteration or sheet pagination.
- Inside left/right are static outlines, not derived from the graph.
- Rear view draws boxes; **from-to destination labels not rendered** yet.
- **No regeneration/reconcile** — `instanceId` is written as Xdata, but re-import does
  not yet diff-and-update in place.
- No title blocks / sheet framing (out of scope for now).
- Cables are seeded in the template; no designer authoring UI.
- No net derivation or electrical rule checks (ERC).
- Paired CT/PT terminals (e.g. `Z01` *and* `Z02` per winding) not modeled.

## Working principles

- **Model-authoritative.** The DWG is a render target; regenerate, don't hand-sync.
- **Neutral contract.** No AutoCAD/Revit specifics leak into the JSON — a Revit
  renderer would be a second consumer of the same contract.
- **Pure geometry, testable.** Layout math lives in the no-AutoCAD `UPanel.Contract`
  library and is verified by `UPanel.Cli` without launching AutoCAD.
- **Traceability.** Each generated entity carries its model `instanceId` (Xdata) for
  future non-destructive regeneration.
