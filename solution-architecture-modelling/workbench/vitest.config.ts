import { defineConfig } from "vitest/config";

// Headless smoke tests for the workbench. They need no DOM or browser: they run the real diagram
// layout pipeline (src/layout/computeLayout) over every bundled preset, which is exactly what turns
// a compiled model into the nodes/edges React Flow draws. A crash or a NaN position here is a
// diagram that would fail to render in the app.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
