# Solution Architecture Workbench

An in-browser workbench for exploring compiled solution-architecture models. It renders every
model view as an automatically laid-out, interactive diagram (React Flow), with filtering,
traceability and a details pane. Built with **React + TypeScript + Chakra UI + React Flow**.

It runs entirely in the browser:

- The **tenant-repairs** model loads by default (bundled, pre-compiled — instant).
- Three more example models ship as presets (community-grants, pharmacovigilance, trade-finance).
- **Open any model** by dropping a ZIP of its source folder onto the window, or using **Open ZIP**.
  The ZIP is compiled in the browser by the real engine pipeline — nothing is uploaded.

## What you get

| Area | Behaviour |
| --- | --- |
| **Views** | Grouped view switcher (Overview / Scenarios / Assurance / Data). Each view is auto-laid-out from the model — no manual positioning. |
| **Diagrams** | React Flow canvas with floating edges. Nodes are coloured by semantic category and carry badges (e.g. `probabilistic`). |
| **Filter & trace** | Pick a component, scenario, requirement or theme; the diagram lights related elements and greys the rest. The focus persists across views. |
| **Info pane** | Full record details, facts and two-way traceability. Every reference is a link that jumps to the record in the view that shows it best. |
| **Jump to best view** | Selecting an item moves to the diagram that surfaces it best and highlights it. |
| **Dataverse ERD** | Real table nodes with field rows, PK/AK/FK key badges, types, ownership, logical names, and lookup relationships. |
| **Security** | Trust-boundary containers with membership; identity crossings drawn as distinct dashed edges. |
| **Deterministic & AI logic** | Swimlanes for probabilistic / hybrid / deterministic guards / evaluations / accountable RACI stages. |
| **Scenario storyboards** | Scenario roots fan out into branch tracks of rich frame cards; each frame links its stage, action, state and data artifacts. |

## Prerequisites (build the engine once, at the repo root)

The workbench reuses the engine to (a) pre-compile the bundled presets and (b) compile uploaded
ZIPs in the browser. From the **repository root**:

```bash
npm install
npm run build          # builds dist/*.js (used to pre-compile presets)
npm run build:studio   # builds dist/studio-bundle.mjs (used for ZIP uploads)
```

## Run the workbench

```bash
cd workbench
npm install
npm run models   # compiles the example models -> src/data/models/*.json (needs repo-root dist/)
npm run dev      # http://localhost:5177
```

`predev`/`prebuild` copy `dist/studio-bundle.mjs` into `public/engine/` automatically.

## Build a static bundle

```bash
cd workbench
npm run build    # -> workbench/dist  (host on any static server)
npm run preview
```

Serve `workbench/dist` from any static host. The engine bundle is fetched and imported via a Blob
URL, so it works even on hosts that serve `.mjs` with a non-JavaScript MIME type.

## Test

```bash
cd workbench
npm test
```

`npm test` runs two checks, no browser needed:

1. **Typecheck** — `tsc -p tsconfig.json` over the whole app.
2. **Layout smoke tests** (`src/smoke.test.ts`, via Vitest) — boot every bundled preset and run the
   real `computeLayout` pipeline over every diagram view, asserting each yields nodes with finite
   positions (and that the solution-context view has nodes). A crash or a `NaN` position here is a
   diagram that would fail to render in the app. Run `npm run models` first if the presets are stale.

## How layout works

There is no stored x/y in the model. Layout is derived from model structure:

- **dagre** lays out hierarchical / traceability / flow views.
- **Category lanes** band the context and overview views (People, Experiences, Automation, Data,
  Integration).
- **Boundary containers** group the security view; **determinism columns** group the logic view.
- **ERD** uses left-to-right dagre with tall field-bearing table nodes.
- **Storyboards** place scenario roots on the left with parallel branch tracks of frame cards.

Nodes are not draggable yet — the layout pipeline is structured so manual positioning can be added
later without changing the payload contract.

## Project layout

```
workbench/
  scripts/
    build-default-model.mjs   # compile examples -> src/data/models/*.json
    prepare-assets.mjs        # copy dist/studio-bundle.mjs -> public/engine
  src/
    layout/                   # dagre + container/column packers + view dispatcher
    components/diagram/        # React Flow nodes, edges, canvas
    components/                # TopBar, Sidebar, InfoPane, App shell
    lib/                       # semantics (colours, categories), highlight
    data/                      # presets loader + compiled model JSON
    engine/compile.ts          # in-browser ZIP compile via the engine studio bundle
    store.ts                   # zustand state (selection, filter, active view)
    types.ts                   # model payload contract
```
