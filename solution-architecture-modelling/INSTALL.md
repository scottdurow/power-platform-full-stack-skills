# Install

## Requirements

- Node.js 18 or later

```bash
npm install
npm run build
npm test
```

`npm run build` compiles the TypeScript engine into the self-contained `bin/solution-architecture.mjs` CLI. Invoke it directly with `node bin/solution-architecture.mjs`.

## Register the skill

This project is the buildable **source**. The shipped skill lives at
`../skills/solution-architecture-modelling` and Copilot loads it from there in place — nothing is
installed to a separate location. Rebuild and re-ship the dist with:

```bash
npm run build:skill      # build + build:viewer + sync:skill
```

`sync:skill` refreshes the skill with the current CLI, schema, docs, examples (excluding generated
packs), and the prebuilt viewer packed as `viewer-dist.zip`. Never hand-edit files under
`../skills/solution-architecture-modelling` — they are regenerated from here.

Optional SVG and PNG rendering uses the pinned local Mermaid CLI dev dependency. Run `npm install` first; generation never downloads a renderer dynamically. Markdown and Mermaid source generation do not require it.

## Verify

Validate and lint the example:

```bash
npm test
npm run lint:example
```

Generate the example:

```bash
npm run generate:example
npm run generate:portfolio
npm run assess:portfolio
```

Review the compiled model in the workbench (a self-contained React app):

```bash
cd workbench
npm install
npm run build
npm run preview
```

The workbench ships the four examples as presets and compiles any model ZIP entirely in the browser.

To include a ready-to-open viewer in the shipped skill, run `npm run build:viewer` first — it stages `viewer-dist/`, which `sync:skill` packs into `viewer-dist.zip`. Locally, open `viewer-dist/index.html?model=<url>`, or drop a pack's `model.json` beside `index.html`.

GitHub renders the generated Mermaid Markdown directly. Image rendering is optional.
