import type { ModelPayload, PresetMeta } from "../types";
import manifest from "./models/manifest.json";

// Lazily load each preset payload so only the default ships in the initial chunk; the rest are
// fetched on demand when the user switches presets.
const loaders = import.meta.glob("./models/*.json");

export const presets = manifest as PresetMeta[];

export const defaultPreset: PresetMeta = presets.find((p) => p.default) ?? presets[0];

export async function loadPreset(key: string): Promise<ModelPayload> {
  const loader = loaders[`./models/${key}.json`];
  if (!loader) throw new Error(`Unknown preset: ${key}`);
  const mod = (await loader()) as { default?: ModelPayload } & ModelPayload;
  return (mod.default ?? mod) as ModelPayload;
}
