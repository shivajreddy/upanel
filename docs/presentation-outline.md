# uPanel — Presentation Outline

**Scope:** present the research, the work in progress, and the direction of the
software — the problem it addresses, the philosophy, the roadblocks, and how it
expands in future releases.

**Audience:** engineering leadership + P&C engineers/drafters.

**Throughline (repeat it):** *AutoCAD should be a printer, not the place you design.*

**Narrative arc:** Problem → Insight → Work → Direction → Roadblocks → Future.

---

## ACT 1 — THE PROBLEM

### Slide 1 — Title
- uPanel: Model-Driven P&C Panel Design
- *Substation Protection & Control wiring, from data model to AutoCAD drawing set*
- Name · Ulteig · date

*Visual:* the `FE-LINE.1MPT.CS` panel elevation beside a dense WD wiring-diagram sheet.

### Slide 2 — How panel wiring is drafted today
- The DWG *is* the design **and** the deliverable — nothing underneath it
- Change one component → no propagation → manual edits everywhere it appears
- QA/QC = two people, wire-by-wire, terminal-by-terminal, before every set

*Say:* This is the current state at Ulteig. Drafters walked me through it; the pain is
real and repeatable.

### Slide 3 — Why it matters
- Panel wiring is a large share of P&C project hours
- Renewable buildout = many near-identical substations → manual cost multiplies
- Errors are expensive and land in the field

*Say:* The opportunity isn't a nicer editor — it's removing a whole class of manual work.

### Slide 4 — Why not just buy a tool (honest framing)
- EPLAN / AutoCAD Electrical / Bentley Substation already do this — at a cost and a
  workflow fit
- Reasons to build: licensing, renewable-specific workflow, integration with Ulteig's
  own catalog and standards, IP ownership
- The hard part isn't the canvas — it's the **model + library + generation**

*Say:* I evaluated make-vs-buy honestly. This is a deliberate build, eyes open.

---

## ACT 2 — THE INSIGHT & PHILOSOPHY

### Slide 5 — The root cause, in one line
- Today the drawing is the source of truth — and drawings can't propagate or check
  themselves
- **The fix: separate _the design_ (a data model) from _the deliverable_ (the DWG)**

*Visual:* "design = DWG" (tangled) → "design = model → DWG" (clean).

### Slide 6 — The philosophy
- One **connectivity graph** = the single source of truth
- Every drawing — front, rear, schematic, from-to, BOM — is a **projection** of it
- **AutoCAD becomes a printer.** Change once → every view is correct by construction

*Say:* This is the whole bet. It's how ECAD tools work under the hood; I arrived at it
independently by studying our own drawings.

### Slide 7 — Three sharpenings from the real drawings
1. **Representation belongs to the _type_, not the instance** — every SEL-411L shares
   one symbol; instances differ only in tag / wiring / placement
2. **The schematic is a _circuit_ view** — fuses, test switches, terminal blocks are
   **first-class devices with terminals**; wires are paths *through* them
3. **Schematics come from _typical-circuit templates_**, not netlist auto-layout

*Visual:* the AC schematic's four near-identical quadrants (87L1P / 87L1S / MTR1 /
MTR2) = one template, four bindings.

### Slide 8 — Architecture: three parts, one contract
- **Designer** (React) → **Neutral contract** (JSON) → **AutoCAD plugin** (.NET)
- The contract is CAD-agnostic "design intent" — no AutoCAD specifics leak in
- Payoff: a Revit renderer later is just a *second consumer* of the same contract

*Visual:* pipeline diagram — designer → `panel.contract.json` → plugin → drawing set.

---

## ACT 3 — THE RESEARCH & THE WORKING PROTOTYPE

### Slide 9 — What's built (working end-to-end today)
- **Designer:** dimension-accurate rack (FE-LINE.1MPT.CS, 28"W × 90"H, 48RU @ 1.75"),
  drag-drop placement, terminal wiring, inline devices
- **Contract:** versioned JSON (schema 0.4.x) — the designer↔plugin interface
- **Plugin:** AutoCAD 2026 / .NET 8. `UPANELIMPORT` generates the set; auto-deploys as
  a bundle

*Visual:* side-by-side — designer screenshot + generated AutoCAD output.

### Slide 10 — The full drawing set, generated from one graph
- Front / rear / inside elevations
- AC schematic (CT / PT / DC) · terminal-block diagram
- BOM · nameplate schedule · from-to (wiring) list · cable schedule

*Visual:* grid of sheet types with a "generated" stamp.

### Slide 11 — How it works: one wire, three views (the money slide)
- In the model: `CTA → CT shorting block → test switch → relay Z07` — devices plus one
  conductor
- That single conductor becomes:
  - a line in the **schematic**
  - a label in the **rear view**
  - a row in the **from-to list**
- The typical CT circuit **binds to the relay's real terminals** and pulls the wire
  number automatically

*Say:* This is the payoff made concrete — author once, project everywhere.
*If you can live-demo the designer→plugin round-trip, do it here.*

### Slide 12 — The QA/QC collapse (near-term ROI)
- The from-to list is **derived**, not authored
- "Two people checking every wire" becomes an **automated consistency check**
- Highest-value, lowest-complexity win — lands before the polished schematics

*Say:* If we shipped nothing but a validated from-to list, we've already dented the
biggest cost.

---

## ACT 4 — DIRECTION

### Slide 13 — Where it's headed
- **Deepen:** accurate symbols · multi-relay schematic iteration · non-destructive
  regeneration · click-on-terminal wiring UX
- **Broaden:** bootstrap import (seed the library from Ulteig's existing DWG blocks) ·
  cross-panel / project scope · validation (ERC) engine
- **Keep neutral:** the contract stays CAD-agnostic so renderers can multiply

*Visual:* near / mid / long roadmap swimlane.

---

## ACT 5 — ROADBLOCKS (be candid)

### Slide 14 — What could get in the way
- **The library is the real cost** — symbols, typical circuits, and the device catalog
  are *content*: a long tail, not just code
- **Regeneration vs. manual touch-ups** — the classic trap. Generated and hand-edited
  content must stay separated or the model-authoritative win is lost
- **Adoption** — drafters trust what they can see; an abstract capture layer must earn
  that trust
- **Standards coverage** — every panel variant, device, and typical circuit must be
  modeled to be construction-grade
- **Discipline** — resist hand-editing the DWG and re-breaking the single source of truth

*Say:* I'm naming these now so they're managed, not discovered late. The first two are
the ones that sink projects like this.

---

## ACT 6 — FUTURE RELEASES

### Slide 15 — How it expands
- **Near:** symbol-accuracy pass · regeneration / reconcile · richer wiring UX
- **Mid:** DWG bootstrap import · project & multi-panel scope with real inter-panel
  cables · ERC validation · relay-settings data
- **Long:** **Revit** as a second renderer (the neutral-contract payoff) ·
  **IEC 61850 (SCL)** for digital substations · cloud / multi-user collaboration ·
  a reusable **typical-circuit library** across projects

*Say:* Each is additive on the same spine — depth and breadth, not rewrites.

### Slide 16 — The bet, and the ask
- The design lives in a model; AutoCAD prints it → propagation and QA/QC become
  automatic
- Validated by domain study **and** a working end-to-end prototype
- **Ask:** [pilot on a real panel / dedicated time for the library / reviewer sign-off]

*Close on the refrain:* the drawing is a projection, not the source.

---

## Delivery notes

- **Lead with pain (slides 2–3), not architecture.** Win the room on the problem first.
- **Slide 11 is the money slide.** Demo it live if at all possible.
- **Don't hide the roadblocks** — naming them is what makes the research credible.
- Keep "single source of truth / AutoCAD is a printer" as the repeated refrain.
- Status framing: *research + working prototype*, not a finished product. That's a
  strength — it invites direction-setting input rather than acceptance testing.

## Cut-down versions

- **10-slide exec cut:** 1, 2, 3, 5, 6, 8, 10, 11, 14, 16
- **5-minute lightning:** 2 (problem), 6 (philosophy), 11 (one wire → three views),
  14 (roadblocks), 16 (ask)

## Supporting material in this repo

- `docs/architecture.md` — the domain model and the three sharpenings, with code map
- `docs/business-impact-statement.md` — impact framing
- `contract/panel.contract.json` — the neutral contract (live artifact to show)
