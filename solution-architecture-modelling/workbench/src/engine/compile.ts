import type { ModelPayload } from "../types";

// The pre-built engine compiler (dist/studio-bundle.mjs, copied to public/engine by
// scripts/prepare-assets.mjs) attaches this global. It runs the real Node compile pipeline in the
// browser over an in-memory filesystem, so an uploaded model ZIP yields exactly the same payload
// contract as the bundled presets.
interface StudioCompileResult {
  payload: ModelPayload;
  payloadJson: string;
  warnings: string[];
  modelName: string;
}

interface StudioApi {
  version: string;
  compileZip: (data: ArrayBuffer | Uint8Array) => Promise<StudioCompileResult>;
}

let studioPromise: Promise<StudioApi> | null = null;

async function getStudio(): Promise<StudioApi> {
  if (!studioPromise) {
    studioPromise = (async () => {
      const url = new URL("engine/studio-bundle.mjs", document.baseURI).href;
      // Fetch the bundle as text and import it via a Blob URL rather than importing the .mjs URL
      // directly. Some static hosts serve .mjs with a non-JavaScript MIME type (e.g. text/plain),
      // which browsers reject for module scripts; fetch() has no such restriction, and the Blob is
      // given an explicit JavaScript type so the module import always succeeds.
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(
          `The engine compiler could not be loaded (${res.status}). Build it with \`npm run build:studio\` at the repo root.`,
        );
      }
      const code = await res.text();
      const blobUrl = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
      try {
        await import(/* @vite-ignore */ blobUrl);
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
      const api = (globalThis as any).__SA_STUDIO__ as StudioApi | undefined;
      if (!api || typeof api.compileZip !== "function") {
        throw new Error("The engine compiler loaded but did not initialise. Rebuild the engine bundle and try again.");
      }
      return api;
    })();
  }
  return studioPromise;
}

// Compile an uploaded model ZIP (the zipped model source folder) into a payload.
export async function compileModelZip(data: ArrayBuffer): Promise<{ payload: ModelPayload; warnings: string[]; modelName: string }> {
  const studio = await getStudio();
  const result = await studio.compileZip(data);
  return { payload: result.payload, warnings: result.warnings ?? [], modelName: result.modelName };
}
