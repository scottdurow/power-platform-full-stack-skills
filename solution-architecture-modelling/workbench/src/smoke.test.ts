import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { computeLayout } from "./layout";
import type { ModelPayload } from "./types";

// Boot every bundled preset headlessly and lay out every view that the workbench renders as a
// diagram. DiagramCanvas routes `traceabilityMatrix` (a table) and `uiPrototype` (native screens)
// away from computeLayout, so those are skipped here — everything else goes through computeLayout,
// exactly as the app does. A view "renders" when its layout yields nodes with finite positions.
const modelsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "models");
const PRESETS = ["tenant-repairs", "community-grants", "pharmacovigilance", "trade-finance"];
const NON_DIAGRAM = new Set(["traceabilityMatrix", "uiPrototype"]);

function load(name: string): ModelPayload {
  return JSON.parse(readFileSync(path.join(modelsDir, `${name}.json`), "utf8")) as ModelPayload;
}

describe("workbench presets lay out", () => {
  for (const name of PRESETS) {
    it(`${name}: every diagram view produces nodes with finite positions`, () => {
      const payload = load(name);
      expect(payload.views.length, `${name} has views`).toBeGreaterThan(0);
      let totalNodes = 0;
      for (const view of payload.views) {
        if (NON_DIAGRAM.has(String(view.kind))) continue;
        const result = computeLayout(payload, view, null, { seed: 1, trials: 1 });
        for (const node of result.nodes) {
          const ok = Number.isFinite(node.position.x) && Number.isFinite(node.position.y);
          expect(ok, `${name} · ${view.id} · node ${node.id} has a non-finite position`).toBe(true);
        }
        totalNodes += result.nodes.length;
      }
      expect(totalNodes, `${name} produced no diagram nodes`).toBeGreaterThan(0);
    });

    it(`${name}: the solution context view renders nodes`, () => {
      const payload = load(name);
      const context = payload.views.find((v) => String(v.kind) === "solutionContext");
      expect(context, `${name} has a solution-context view`).toBeTruthy();
      const result = computeLayout(payload, context!, null, { seed: 1, trials: 1 });
      expect(result.nodes.length, `${name} context has nodes`).toBeGreaterThan(0);
    });
  }
});
