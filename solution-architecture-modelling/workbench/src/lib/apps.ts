import type { ModelPayload, RecordEntry } from "../types";
import { recordKind } from "./semantics";

// The app "shells" a UI screen can belong to. A screen's `component` is resolved up its parent chain
// to the first of these — so a Power Pages client resolves to its site, a generative page to its app.
export const APP_KINDS = new Set([
  "modelDrivenApp", "canvasApp", "codeApp", "powerPagesSpaSite", "powerPagesSite", "portal", "copilotStudioAgent",
]);

// Walk a component up its parent chain to the app it belongs to (or itself if none is found).
export function appOf(payload: ModelPayload, componentId: string): string {
  const seen = new Set<string>();
  let cur: RecordEntry | undefined = payload.records[componentId];
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    if (APP_KINDS.has(recordKind(cur))) return cur.id;
    const parent = cur.content?.parent as string | undefined;
    cur = parent ? payload.records[parent] : undefined;
  }
  return componentId;
}

export interface AppScreens {
  appId: string;
  app?: RecordEntry;
  screens: RecordEntry[];
}

// Group every UI screen by its owning app, ordered app-by-app (by app name) then by screen name.
export function appsWithScreens(payload: ModelPayload): AppScreens[] {
  const byApp = new Map<string, RecordEntry[]>();
  for (const s of Object.values(payload.records)) {
    if (s.type !== "uiScreens") continue;
    const compId = (s.content?.component as string | undefined) ?? s.id;
    const appId = appOf(payload, compId);
    const arr = byApp.get(appId);
    if (arr) arr.push(s);
    else byApp.set(appId, [s]);
  }
  return [...byApp.entries()]
    .map(([appId, scr]) => ({
      appId,
      app: payload.records[appId],
      screens: [...scr].sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => (a.app?.name ?? a.appId).localeCompare(b.app?.name ?? b.appId));
}
