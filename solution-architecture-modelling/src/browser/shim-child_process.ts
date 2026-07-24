// Browser shim for node:child_process. Only mermaid.ts imports spawnSync, and only for
// the mmdc image renderer, which is never reached by the compile pipeline. Guard anyway.
export function spawnSync(): never {
  throw new Error("child_process.spawnSync is not available in the browser build");
}

export default { spawnSync };
