# Business Impact Statement

**Initiative:** Panel Wiring Diagramming Automation — "Generation from Scratch"
**Related work item:** [#35455](https://dev.azure.com/UlteigDevOps/_workitems/edit/35455) — [Research] Panel Wiring Diagramming Creation (Parent Feature #32858)
**Area:** Ulteig Agile Projects\Digital\UCrush
**Owner:** Shiva Reddy
**Status:** Draft — quantitative figures pending SME interviews
**Last updated:** 2026-07-24

> **Note on numbers:** All quantitative values in Sections 6 and 7 are **ILLUSTRATIVE placeholders** that demonstrate the estimation model. They must be replaced with actuals gathered during the SME interviews in #35455. Placeholders are marked `<TBD>`.

---

## 1. Executive Summary

Ulteig produces Protection & Control (P&C) panel wiring drawing sets for renewable substations directly in AutoCAD. Because the drawings carry no underlying model, a change to one component does not propagate to the other sheets and details where it appears, and quality assurance is performed manually — two reviewers checking every wire, terminal, and detail line-by-line before a set is issued. This is slow, costly, and error-prone, and it caps how many projects the team can deliver.

This initiative proposes a **"generation from scratch"** approach: engineers author a connectivity-rich schematic in a dedicated tool that acts as the single source of truth, export a neutral data contract, and **generate** the AutoCAD drawing set via an add-in. One change propagates everywhere automatically, and consistency checks that reviewers do by hand become automated. The result is a large reduction in drafting and QA/QC labor, faster revision turnaround, fewer escaped errors, and higher throughput without added headcount.

## 2. Problem Statement (Current State)

- Panel wiring is drafted manually in AutoCAD; the DWG is simultaneously the design and the deliverable, with no model beneath it.
- **No propagation:** changing one component (e.g., a relay, terminal, or wire) requires manually locating and editing every place it appears across the set.
- **Manual QA/QC:** two engineers review every wire, terminal, and detail one-by-one before a set is released.
- **Revision churn:** each design change repeats the manual propagation and re-review effort.
- **Inconsistency:** output quality and conventions vary by drafter.

## 3. Business Impact of the Problem

| Dimension | Impact today |
|---|---|
| Labor cost | High drafting hours per panel, multiplied by manual revisions |
| QA/QC cost | Two reviewers, line-by-line, per set |
| Rework | Errors that escape review drive downstream rework and RFIs |
| Schedule risk | Manual propagation lengthens revision cycles |
| Capacity ceiling | Throughput is bounded by drafting + review hours, limiting project intake |
| Quality/consistency | Standardization depends on individual drafters |

## 4. Proposed Solution

A tightly-scoped toolchain:

1. **Authoring tool** (single source of truth) — drag components from a catalog, wire terminals, set data fields per component.
2. **Neutral data contract** — a versioned export (JSON) describing components, terminals, wires, and data.
3. **AutoCAD add-in** — reads the contract and generates the panel drawing set; AutoCAD becomes the render/print target, not the design surface.

Because the model owns the design, a single change updates every generated view, and automated validation replaces most manual, line-by-line checking.

## 5. Expected Benefits

| Benefit | Description | Primary metric |
|---|---|---|
| Lower drafting effort | Generation replaces manual placement/wiring | Hours/panel (draft) |
| Lower QA/QC effort | Automated consistency + rule checks | Hours/panel (QA/QC) |
| Faster revisions | Change once, regenerate everywhere | Revision turnaround time |
| Fewer escaped errors | Model-level validation before drawings | Defect escape rate |
| Higher throughput | Same team delivers more panels | Panels/FTE/period |
| Consistency | Standardized symbols, numbering, layout | Rework rate / audit findings |
| Traceability | Every entity traces back to a model object | QA audit time |

## 6. Quantified Impact — Model and Illustrative Estimate

> **ILLUSTRATIVE — replace with SME data from #35455.**

### 6.1 Inputs to gather (SME interviews)

| Input | Symbol | Value |
|---|---|---|
| Draft hours per panel | H_d | `<TBD>` (example: 40) |
| QA/QC hours per panel (both reviewers) | H_q | `<TBD>` (example: 16) |
| Revisions per panel | R | `<TBD>` (example: 3) |
| Hours per revision | H_r | `<TBD>` (example: 6) |
| Panels per year | N | `<TBD>` (example: 200) |
| Blended labor rate ($/h) | r | `<TBD>` (example: 95) |

### 6.2 Baseline annual cost

`Baseline = N × (H_d + H_q + R × H_r) × r`

Illustrative: `200 × (40 + 16 + 18) × $95 = 200 × 74h × $95 ≈ $1.41M/yr`

### 6.3 Target reductions (assumptions to validate)

| Activity | Reduction | Rationale |
|---|---|---|
| Drafting | `<TBD>` (example: -40%) | Generation vs. manual placement/wiring |
| QA/QC | `<TBD>` (example: -70%) | Automated consistency/rule checks |
| Revisions | `<TBD>` (example: -60%) | One change propagates everywhere |

Illustrative post-tool per-panel effort: draft 24h + QA/QC 4.8h + revisions 7.2h ≈ **36h** (vs. 74h).

### 6.4 Projected savings

`Savings = N × (baseline_hours − target_hours) × r`

Illustrative: `200 × (74 − 36)h × $95 ≈ $722K/yr` labor, plus avoided rework and added delivery capacity (not monetized here).

## 7. Success Metrics / KPIs

| KPI | Baseline | Target | Source |
|---|---|---|---|
| Draft hours per panel | `<TBD>` | `<TBD>` | Time tracking |
| QA/QC hours per panel | `<TBD>` | `<TBD>` | Time tracking |
| Revision turnaround (days) | `<TBD>` | `<TBD>` | Project logs |
| Defect escape rate | `<TBD>` | `<TBD>` | QA records / RFIs |
| Panels delivered per FTE | `<TBD>` | `<TBD>` | Delivery reports |
| Tool adoption rate | 0% | `<TBD>` | Usage logs |

## 8. Scope (MVP)

Deliberately narrow: **end-to-end for a single panel** — author a schematic in the tool, export the contract, and generate that panel's DWG in AutoCAD (schematic + from-to list). Broader drawing types, multi-panel projects, and library breadth are explicitly out of scope for the MVP.

**Prototype status (2026-07-24):** a working end-to-end prototype exists and already
covers more drawing types than the MVP bar — front/rear/inside elevations, AC (CT and
PT) and DC typical-circuit schematics, terminal-block diagram, and BOM / nameplate /
from-to / cable schedules — all generated from one neutral contract. Symbol fidelity is
deliberately low at this stage; breadth of the set was prioritized to validate the
architecture. See `docs/architecture.md` for current status and known gaps.

## 9. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| User adoption resistance | Low ROI if unused | Involve SMEs early; keep authoring intuitive; target their biggest pain (QA/QC) first |
| Symbol library / standards fidelity | Output not "issue-ready" | Reuse existing AutoCAD blocks and title blocks; iterate on generated output with drafters |
| Regeneration vs. manual touch-ups | Lost edits on re-export | Generated content on locked layers; touch-ups on separate layers; drive touch-ups toward zero |
| Scope creep | MVP slips | Hard boundary: single panel, two output types |
| Data contract drift (TS ↔ C#) | Integration breakage | Schema-first with codegen; version the contract |

## 10. Cost of Inaction

- Sustained high drafting and QA/QC labor cost per project.
- Throughput ceiling limits ability to scale renewable substation delivery.
- Continued error/rework exposure and reviewer fatigue.
- Competitive disadvantage vs. firms using intelligent electrical design toolchains.

## 11. Strategic Alignment

- Advances the UCrush / Digital automation agenda.
- Scales P&C delivery capacity for the growing renewable substation pipeline.
- Establishes a reusable model + contract foundation for future drawing-type automation.

## 12. Stakeholders

| Role | Name / Group | Interest |
|---|---|---|
| Sponsor | `<TBD>` | Funding, prioritization |
| P&C Engineers (SME) | `<TBD>` | Process accuracy, adoption |
| Panel Wiring Drafters (SME) | `<TBD>` | Daily tool usage, output quality |
| QA/QC Reviewers | `<TBD>` | Review effort, defect reduction |
| Product / Dev | Shiva Reddy | Delivery |

## 13. Assumptions and Open Questions

- Values in Sections 6–7 are placeholders pending SME interviews (#35455).
- ~~AutoCAD version(s) in use determine the add-in's .NET target — confirm.~~
  **Resolved (2026-07-24):** AutoCAD **2026** (`R25.1`) runs **.NET 8**; the add-in
  targets `net8.0-windows` and auto-loads via an ApplicationPlugins bundle.
- Existing standard symbol-block and title-block libraries are available for reuse — confirm.
- Panel volume and revision frequency to be sourced from project records.
