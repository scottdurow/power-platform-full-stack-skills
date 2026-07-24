import type { ModelPayload } from "../types";

// A model loaded from outside the built-in presets (a generated pack's model.json), with a display
// label and the source it came from.
export interface ExternalModel {
  payload: ModelPayload;
  label: string;
  source: string;
}

// Validate that a parsed JSON value is a compiled architecture payload — the shape `generate` writes
// to `model.json` and the engine's compileBrowserModel returns. Unwraps an ESM `{ default: ... }`
// wrapper. Throws a clear error otherwise. Pure, so it is unit tested directly.
export function parseModelPayload(raw: unknown): ModelPayload {
  const value =
    raw && typeof raw === "object" && "default" in (raw as Record<string, unknown>)
      ? (raw as { default: unknown }).default
      : raw;
  const model = (value as { model?: unknown } | null)?.model;
  if (
    !value ||
    typeof value !== "object" ||
    !model ||
    typeof model !== "object" ||
    !Array.isArray((value as { views?: unknown }).views)
  ) {
    throw new Error("Not a compiled architecture model payload (expected a model object and a views array).");
  }
  return value as ModelPayload;
}

async function fetchPayload(url: string): Promise<ModelPayload> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not load model from ${url} (HTTP ${res.status}).`);
  return parseModelPayload(await res.json());
}

// The distributable workbench renders any generated pack without a rebuild. On boot it looks for a
// model in this order and returns the first it finds, else null so the app falls back to presets:
//   1. ?model=<url>  — an explicit payload URL (relative or absolute). Errors here surface to the UI.
//   2. ./model.json  — a payload dropped next to index.html (the app base path). Missing/invalid is
//                      silent so a normal preset launch is unaffected.
export async function loadExternalModel(): Promise<ExternalModel | null> {
  const explicit = new URLSearchParams(window.location.search).get("model");
  if (explicit) {
    const payload = await fetchPayload(explicit);
    return { payload, label: payload.model?.name ?? "Model", source: explicit };
  }

  const base = (import.meta.env.BASE_URL || "/").replace(/\/*$/, "/");
  const sidecar = `${base}model.json`;
  try {
    const res = await fetch(sidecar, { cache: "no-store" });
    if (!res.ok) return null;
    // A single-page host answers unknown paths with index.html; only parse a real JSON body.
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("json") && contentType !== "") return null;
    const payload = parseModelPayload(await res.json());
    return { payload, label: payload.model?.name ?? "Model", source: sidecar };
  } catch {
    return null; // no sidecar, or it was not a valid payload — use the built-in presets
  }
}
