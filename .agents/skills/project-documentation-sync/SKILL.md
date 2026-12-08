---
name: project-documentation-sync
description: Automated workflow, trigger mapping, and verification checklist for keeping the PAC Digital Twin documentation suite (Documentations/) synchronized with all codebase, physics model, stream data, and equipment updates.
---

# Project Documentation Synchronization Skill

## 1. Purpose & Triggers
Activate this skill whenever any of the following files or systems are modified in the repository:
- **Physics Models (`js/models/*.js`):** Reaction kinetics, comminution formulas, heat transfer, or speciation.
- **Data Models (`js/data/*.js`):** Stream compositions/temperatures/pressures, equipment assets (EDT/PiP), or instruments/alarms.
- **Engine Logic (`js/engine/*.js`):** Soft sensors (EKF), HAZOP safety scenarios, economics, or ESG ledger.
- **UI / SCADA Components (`js/ui/*.js` or `index.html`):** Navigation routes, hotkeys, modals, or SVG flowsheet elements.
- **External Engineering Files:** Changes to `PAC_Aspen_Simulation.apw`, `PAC_Economics_Final.xlsx`, or `PAC_Report.docx`.

---

## 2. File Modification-to-Documentation Mapping Matrix

When a codebase file is edited, immediately update the corresponding documentation files in `Documentations/`:

| Modified Codebase / Source File | Target Documentation Files to Update | Specific Sections Impacted |
| :--- | :--- | :--- |
| `js/models/comminutionPhysics.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md` | Section 3.1 (Bond Work Index, cut size $d_{80}$, power draw) |
| `js/models/kilnPhysics.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md` | Section 3.2 (Dehydroxylation, roasting, heat duty) |
| `js/models/leachingPhysics.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md` | Section 3.3 (Shrinking Core kinetics, $120^\circ\text{C}$ digestion, filter press) |
| `js/models/speciationPhysics.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md` | Section 3.4 (Basicity $B\%$, Keggin $\text{Al}_{13}$ yield, Ferron speciation) |
| `js/data/streamsData.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md`, `PAC_DIGITAL_TWIN_USER_AND_PRESENTATION_GUIDE.md` | 64-Stream Drawer descriptions, Stream Verification Table 2.2, H&MB Table |
| `js/data/equipmentData.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md`, `PAC_DIGITAL_TWIN_USER_AND_PRESENTATION_GUIDE.md` | Dual-Twin Registry (EDT mechanical vs. PiP chemical parameters), Asset Tables |
| `js/data/instrumentsData.js` | `PAC_DIGITAL_TWIN_USER_AND_PRESENTATION_GUIDE.md` | SCADA Faceplates, PID Tuning constants, Controller hotkeys |
| `js/engine/hazopSimulator.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md`, `PAC_DIGITAL_TWIN_USER_AND_PRESENTATION_GUIDE.md` | Section 6 / Section 9.2 (8 HAZOP Fault Scenarios table), SIF interlocks |
| `js/engine/economicsEngine.js` or `ghanaEsgEngine.js` | `PAC_DIGITAL_TWIN_ENGINEERING_REPORT.md`, `PAC_DIGITAL_TWIN_USER_AND_PRESENTATION_GUIDE.md` | Section 7 / Section 9.3 (FCI, TCI, OPEX, NPV, IRR, Unit Cost, EPA Ghana metrics) |
| `js/ui/*.js` or `index.html` | `PAC_DIGITAL_TWIN_USER_AND_PRESENTATION_GUIDE.md` | Flowsheet navigation, Hotkeys, Modal layouts, Tutorials |

---

## 3. Four-Step Synchronization Workflow

Follow this procedure after executing any code change:

```
[1. Detect Change] ──> [2. Map Targets] ──> [3. Apply Diff to Docs] ──> [4. Verify Parity]
```

1. **Step 1: Detect Change:**
   Inspect the Git status and diffs of the files modified in `js/`, `styles/`, or root.
2. **Step 2: Map Targets:**
   Consult the Matrix in Section 2 to identify all impacted `.md` files in `Documentations/`.
3. **Step 3: Apply Diff to Docs:**
   Update the affected numbers, equations, tags, or operational instructions. Ensure Markdown tables, code snippets, and callouts reflect the new state.
4. **Step 4: Verify Parity & Formatting:**
   Check that:
   - Verification tables match actual running values within $\pm 0.25\%$.
   - The master engineering report and user guide remain synchronized with codebase state.
   - **Word / .docx Export Invariant:** Confirm ZERO ASCII box art code fences (`+----+`, `| |`) exist in active documentation; all tables and UI wireframes must use native GitHub-Flavored Markdown tables for seamless export to `.docx`.
