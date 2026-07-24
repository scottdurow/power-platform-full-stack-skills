import { create } from "zustand";
import type { ModelPayload, ViewEntry, RecordEntry, ProjectionNode, ProjectionEdge } from "./types";
import type { PresentationConfig, NodeShape } from "./lib/presentation";
import { appsWithScreens } from "./lib/apps";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

// A point in the navigation history: which view is shown and which record is inspected.
interface NavState {
  activeViewId: string | null;
  selectedRecordId: string | null;
}

const HISTORY_MAX = 120;

// The on-demand traceability matrix is a workbench-native view (no engine projection); it is injected
// into every model's view list. The Capability & RACI view is dropped — the matrix supersedes it.
// The Assurance views are also dropped: the AI-determinism story is already shown as a badge on every
// node in the other diagrams, and the security-boundary crossings (identity change, auth type, RBAC,
// privileged API) are shown inline on the data-flow view — so neither dedicated view earns its place.
// The single engine ERD is also split into one scenario-scoped ERD per data-flow (showing just the
// tables that flow touches), so a reader can see each scenario's slice of the data model.
export const MATRIX_VIEW_ID = "__trace-matrix__";
const DROPPED_VIEW_KINDS = new Set(["capabilityResponsibility", "logicDeterminism", "securityBoundary"]);

// The UX map is another workbench-native view: how each app (model-driven, Power Pages, code app)
// surfaces its pages, forms, views and code components — and the Dataverse tables those experiences
// read and write. Built from component nesting (content.parent), PCF/form bindings (content.properties)
// and the app -> table relationships already in the model. No engine projection exists for it.
export const UX_MAP_VIEW_ID = "__ux-map__";
const UX_APP_KINDS = new Set(["modelDrivenApp", "canvasApp", "codeApp", "powerPagesSpaSite", "portal"]);
const UX_SURFACE_KINDS = new Set([
  "form", "dataverseView", "generativePage", "customPage", "page",
  "pcfControl", "powerPagesSpaClient", "powerPagesServerLogicApi", "powerPagesServerApi", "mcpAppWidget",
]);
const componentKind = (r: RecordEntry): string => (r.content?.type ?? r.facts?.type ?? "") as string;

function buildUxMapView(payload: ModelPayload): ViewEntry | null {
  const records = payload.records;
  const comps = Object.values(records).filter((r) => r.type === "components");
  const apps = comps.filter((r) => UX_APP_KINDS.has(componentKind(r)));
  const surfaces = comps.filter((r) => UX_SURFACE_KINDS.has(componentKind(r)));
  if (!apps.length && !surfaces.length) return null;

  const isTable = (id?: string): boolean => Boolean(id && records[id] && componentKind(records[id]) === "table");
  const ancestorTable = (r: RecordEntry): string | undefined => {
    const seen = new Set<string>();
    let cur: RecordEntry | undefined = r;
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      const parent = cur.content?.parent as string | undefined;
      if (!parent || !records[parent]) return undefined;
      if (isTable(parent)) return parent;
      cur = records[parent];
    }
    return undefined;
  };

  const nodeIds = new Set<string>();
  const nodes: ProjectionNode[] = [];
  const addNode = (r: RecordEntry): void => {
    if (nodeIds.has(r.id)) return;
    nodeIds.add(r.id);
    nodes.push({ id: r.id, recordId: r.id, label: r.name, kind: componentKind(r), traceIds: [r.id] });
  };
  const ensureNode = (id?: string): void => { if (id && records[id] && !nodeIds.has(id)) addNode(records[id]); };
  apps.forEach(addNode);
  surfaces.forEach(addNode);

  const edges: ProjectionEdge[] = [];
  const addEdge = (from: string, to: string, label: string): void => {
    if (from === to || !nodeIds.has(from) || !nodeIds.has(to)) return;
    const id = `ux-${from}--${to}`;
    if (edges.some((e) => e.id === id)) return;
    edges.push({ id, from, to, label, traceIds: [id, from, to] });
  };

  // Containment (parent -> child): table -> form/view, form/view -> control, app/site -> page/client/server.
  for (const r of [...apps, ...surfaces]) {
    const parent = r.content?.parent as string | undefined;
    if (!parent || !records[parent]) continue;
    if (isTable(parent)) ensureNode(parent);
    if (nodeIds.has(parent)) addEdge(parent, r.id, "contains");
  }

  // Explicit UI -> table binding, only when it differs from the containing table (else it's redundant).
  for (const s of surfaces) {
    const props = (s.content?.properties ?? {}) as Record<string, unknown>;
    const bound = (props.boundTable ?? props.table) as string | undefined;
    if (bound && isTable(bound) && bound !== ancestorTable(s)) { ensureNode(bound); addEdge(s.id, bound, "binds"); }
  }

  // App / surface -> table data references from the model's relationships (accesses / reads / writes).
  const uxIds = new Set([...apps, ...surfaces].map((r) => r.id));
  for (const rel of Object.values(records)) {
    if (rel.type !== "relationships") continue;
    const from = rel.content?.from as string | undefined;
    const to = rel.content?.to as string | undefined;
    if (from && to && uxIds.has(from) && isTable(to)) {
      ensureNode(to);
      addEdge(from, to, rel.name || (rel.content?.type as string) || "uses");
    }
  }

  if (nodes.length < 2) return null;
  return {
    id: UX_MAP_VIEW_ID,
    name: "UX map",
    kind: "uxMap",
    category: "ui",
    audiences: [],
    concerns: [],
    purpose: "How each app surfaces its pages, forms, views and code components — and the tables they read and write.",
    projection: { nodes, edges, layout: "graph" },
  };
}

// One UI prototype view PER app (model-driven app / Power Pages site / code app / canvas app /
// agent): each renders that app's screens natively as its real surface and traces every screen to
// its component, data and actions. They cluster under a "UI prototype" section in the nav. Present
// only for apps that own UI screens (already carried in the payload — no engine change).
export const UI_PROTOTYPE_VIEW_ID = "__ui-prototype__";
function buildUiPrototypeViews(payload: ModelPayload): ViewEntry[] {
  return appsWithScreens(payload)
    .filter((a) => a.screens.length > 0)
    .map(({ appId, app }) => ({
      id: `${UI_PROTOTYPE_VIEW_ID}:${appId}`,
      name: app?.name ?? "App",
      kind: "uiPrototype" as const,
      category: "ui" as const,
      audiences: [],
      concerns: [],
      appId,
      purpose: `Interactive UX prototype for ${app?.name ?? "the app"} — every screen traced to its component, data and actions.`,
      projection: { nodes: [], edges: [], layout: "graph" as const },
    }));
}

function withWorkbenchViews(payload: ModelPayload): ModelPayload {
  const base = payload.views.filter((v) => !DROPPED_VIEW_KINDS.has(v.kind));
  const vri = (payload as { viewRecordIds?: Record<string, string[]> }).viewRecordIds ?? {};
  const erd = base.find((v) => v.kind === "dataverseErd");
  const dataFlows = base.filter((v) => v.kind === "dataFlow");

  // One ERD per data flow, scoped to the tables that flow reads/writes (its record set ∩ the ERD).
  const scenarioErds: ViewEntry[] = [];
  if (erd && dataFlows.length) {
    const erdRecordIds = new Set(erd.projection.nodes.map((n) => n.recordId));
    const total = erd.projection.nodes.length;
    for (const df of dataFlows) {
      const core = new Set((vri[df.id] ?? []).filter((id) => erdRecordIds.has(id)));
      if (core.size < 2 || core.size >= total) continue; // skip trivial / whole-model slices
      // Expand to 1-hop related tables so a flow table whose only lookups point outside the flow
      // (e.g. Communication Log -> Repair Request) isn't shown orphaned with no links. Neighbours
      // are flagged `context` so they read as related-but-not-part-of-this-flow.
      const coreNodeIds = new Set(erd.projection.nodes.filter((n) => core.has(n.recordId)).map((n) => n.id));
      const keptNodeIds = new Set(coreNodeIds);
      for (const e of erd.projection.edges) {
        if (coreNodeIds.has(e.from)) keptNodeIds.add(e.to);
        if (coreNodeIds.has(e.to)) keptNodeIds.add(e.from);
      }
      const nodes = erd.projection.nodes
        .filter((n) => keptNodeIds.has(n.id))
        .map((n) => (coreNodeIds.has(n.id) ? n : { ...n, context: true }));
      const edges = erd.projection.edges.filter((e) => keptNodeIds.has(e.from) && keptNodeIds.has(e.to));
      const label = df.name.replace(/\s*data flow$/i, "").trim() || df.name;
      scenarioErds.push({
        id: `erd-${df.id}`,
        name: label,
        kind: "dataverseErd",
        category: "static",
        audiences: erd.audiences ?? [],
        concerns: erd.concerns ?? [],
        purpose: `The tables that participate in ${label}.`,
        projection: {
          nodes,
          edges,
          layout: erd.projection.layout,
          boundaries: erd.projection.boundaries,
        },
      });
    }
    if (scenarioErds.length) erd.name = "All tables";
  }

  const views: ViewEntry[] = [];
  for (const v of base) {
    views.push(v);
    if (erd && v.id === erd.id) views.push(...scenarioErds);
  }
  const uxMap = buildUxMapView(payload);
  if (uxMap) {
    const oIdx = views.findIndex((v) => v.kind === "solutionOverview");
    if (oIdx >= 0) views.splice(oIdx + 1, 0, uxMap);
    else views.push(uxMap);
  }
  const proto = buildUiPrototypeViews(payload);
  if (proto.length) {
    const anchor = views.findIndex((v) => v.kind === "uxMap");
    if (anchor >= 0) views.splice(anchor + 1, 0, ...proto);
    else views.push(...proto);
  }
  if (!views.some((v) => v.kind === "traceabilityMatrix")) {
    const matrix: ViewEntry = {
      id: MATRIX_VIEW_ID,
      name: "Traceability matrix",
      kind: "traceabilityMatrix",
      category: "static",
      audiences: [],
      concerns: [],
      projection: { nodes: [], edges: [], layout: "graph" },
    };
    views.push(matrix);
  }

  // Solution context (the C4 System Context — who and what surrounds the solution) is the natural
  // starting diagram: make it the first view in the nav and the home/default so the workbench opens
  // on it (and goHome / view fallbacks resolve to it too).
  const ctxIdx = views.findIndex((v) => v.kind === "solutionContext");
  if (ctxIdx > 0) views.unshift(views.splice(ctxIdx, 1)[0]);
  const homeViewId = ctxIdx >= 0 ? views[0].id : payload.homeViewId;

  return { ...payload, views, homeViewId };
}

// Manual layout overrides: viewId -> nodeId -> pinned position (and optional size for containers,
// which grow to wrap their children). Persisted to localStorage per model and exportable as a
// `layout.json` sidecar that lives beside the model (never in the model YAML).
export type NodeOverride = { x: number; y: number; w?: number; h?: number };
export type LayoutOverrides = Record<string, Record<string, NodeOverride>>;

// Bump when the auto-layout algorithm changes in a way that invalidates saved positions. A stored
// layout is keyed by this version, so anything saved by an older engine is ignored (and cleaned up)
// on load — the improved auto-layout runs instead of a stale layout that would scatter the diagram.
const LAYOUT_SCHEMA_VERSION = 2;

function layoutStorageKey(key: string): string {
  return `sa-workbench:layout:v${LAYOUT_SCHEMA_VERSION}:${key}`;
}
function loadStoredLayouts(key: string): LayoutOverrides | null {
  try {
    const current = layoutStorageKey(key);
    // Discard every stale-version layout for this model (the original unversioned key plus any
    // other version prefix) so a layout saved by an older engine can't override the fresh
    // auto-layout — this is what "always run the auto-layout when no valid layout is defined" means.
    const legacyExact = `sa-workbench:layout:${key}`;
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const versioned = new RegExp(`^sa-workbench:layout:v\\d+:${escaped}$`);
    for (const k of Object.keys(localStorage)) {
      if (k === current) continue;
      if (k === legacyExact || versioned.test(k)) localStorage.removeItem(k);
    }
    const raw = localStorage.getItem(current);
    return raw ? (JSON.parse(raw) as LayoutOverrides) : null;
  } catch {
    return null;
  }
}
function persistStoredLayouts(key: string, overrides: LayoutOverrides): void {
  try {
    localStorage.setItem(layoutStorageKey(key), JSON.stringify(overrides));
  } catch {
    /* ignore storage unavailability / quota */
  }
}

// Per-model node presentation config (icon vs box per type). Persisted per model like layouts, so
// the choice is "saved with the model" and survives reloads; the authored default can also ship in
// the model profile (payload.presentation).
const PRESENTATION_SCHEMA_VERSION = 1;
function presentationStorageKey(key: string): string {
  return `sa-workbench:present:v${PRESENTATION_SCHEMA_VERSION}:${key}`;
}
function loadStoredPresentation(key: string): PresentationConfig | null {
  try {
    const raw = localStorage.getItem(presentationStorageKey(key));
    return raw ? (JSON.parse(raw) as PresentationConfig) : null;
  } catch {
    return null;
  }
}
function persistStoredPresentation(key: string, config: PresentationConfig): void {
  try {
    localStorage.setItem(presentationStorageKey(key), JSON.stringify(config));
  } catch {
    /* ignore storage unavailability / quota */
  }
}

// Global (not per-model) chrome layout preferences: whether the left nav and right info pane are
// collapsed, and the info-pane width. Persisted so the workbench remembers the reader's chrome.
const LAYOUT_PREFS_KEY = "sa-workbench:layout:v1";
const INFO_WIDTH_MIN = 260;
const INFO_WIDTH_MAX = 760;
interface LayoutPrefs {
  navCollapsed: boolean;
  infoCollapsed: boolean;
  infoWidth: number;
}
const DEFAULT_LAYOUT_PREFS: LayoutPrefs = { navCollapsed: false, infoCollapsed: false, infoWidth: 340 };
function loadLayoutPrefs(): LayoutPrefs {
  try {
    const raw = localStorage.getItem(LAYOUT_PREFS_KEY);
    return raw ? { ...DEFAULT_LAYOUT_PREFS, ...(JSON.parse(raw) as Partial<LayoutPrefs>) } : { ...DEFAULT_LAYOUT_PREFS };
  } catch {
    return { ...DEFAULT_LAYOUT_PREFS };
  }
}
function persistLayoutPrefs(prefs: LayoutPrefs): void {
  try {
    localStorage.setItem(LAYOUT_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore storage unavailability / quota */
  }
}
export const INFO_WIDTH_BOUNDS = { min: INFO_WIDTH_MIN, max: INFO_WIDTH_MAX };

interface WorkbenchState {
  payload: ModelPayload | null;
  presetKey: string | null;
  modelName: string;
  status: LoadStatus;
  error: string | null;
  warnings: string[];

  activeViewId: string | null;
  // The record shown in the info pane (from a diagram click or reference navigation).
  selectedRecordId: string | null;
  // The record the traceability MAP is centred on. Frozen when the map is opened; selecting a node
  // in the map updates selectedRecordId (info pane) but NOT this, so the map does not re-centre.
  traceSubjectId: string | null;
  // A pinned record kept in the info pane while you click through others (shown above the current).
  pinnedRecordId: string | null;
  // Manual layout editing: whether the diagram is unlocked for dragging, the per-view position
  // overrides, and whether there are unsaved layout edits.
  layoutUnlocked: boolean;
  layoutOverrides: LayoutOverrides;
  layoutDirty: boolean;
  // Per-view layout re-roll counter. Bumping it feeds a fresh seed to the Monte-Carlo layout search
  // so "Auto layout" can try for a better arrangement. Kept in memory only (not persisted).
  layoutSeeds: Record<string, number>;
  // Per-type node presentation (icon vs box), configurable and saved per model.
  presentation: PresentationConfig;
  // Pinned focus items (shown as removable pills); drive the persistent cross-view highlight.
  focusSeeds: string[];
  searchQuery: string;
  infoOpen: boolean;
  // Chrome layout: whether the left nav / right info pane are collapsed, and the info-pane width.
  navCollapsed: boolean;
  infoCollapsed: boolean;
  infoWidth: number;

  // Navigation history (browser-style back/forward/home over view + selection).
  history: NavState[];
  historyIndex: number;

  setPayload: (payload: ModelPayload, presetKey: string | null, warnings?: string[]) => void;
  setStatus: (status: LoadStatus, error?: string | null) => void;
  setActiveView: (viewId: string) => void;
  selectRecord: (recordId: string | null) => void;
  pinRecord: (recordId: string | null) => void;
  pinCurrent: () => void;
  swapPinned: () => void;
  showTraceMap: (recordId: string) => void;
  setLayoutUnlocked: (unlocked: boolean) => void;
  setNodePosition: (viewId: string, nodeId: string, pos: { x: number; y: number }) => void;
  setNodeLayout: (viewId: string, updates: Record<string, NodeOverride>) => void;
  saveLayout: () => void;
  resetLayout: (viewId: string) => void;
  rerollLayout: (viewId: string) => void;
  setNodeShape: (kind: string, shape: NodeShape) => void;
  resetNodeShapes: () => void;
  addSeed: (recordId: string) => void;
  toggleSeed: (recordId: string) => void;
  focusAndTrace: (recordId: string) => void;
  removeSeed: (recordId: string) => void;
  setSearch: (query: string) => void;
  setInfoOpen: (open: boolean) => void;
  toggleNav: () => void;
  toggleInfo: () => void;
  setInfoWidth: (px: number) => void;
  clearFocus: () => void;
  openRecordInBestView: (recordId: string) => void;
  back: () => void;
  forward: () => void;
  goHome: () => void;
  seedList: () => string[];
}

// Choose the view that best surfaces a record: the engine's precomputed preferredViews, else the
// first view that references it, else the current/home view.
function bestViewFor(payload: ModelPayload, recordId: string, fallback: string | null): string | null {
  return payload.preferredViews[recordId] ?? payload.recordViews[recordId]?.[0] ?? fallback ?? payload.homeViewId;
}

export const useWorkbench = create<WorkbenchState>((set, get) => {
  // Apply a navigation target and, when recordHistory is true, push it onto the history stack
  // (truncating any forward entries and de-duplicating consecutive identical states).
  const applyNav = (activeViewId: string | null, selectedRecordId: string | null, recordHistory: boolean) => {
    set({ activeViewId, selectedRecordId, infoOpen: selectedRecordId ? true : get().infoOpen });
    if (!recordHistory) return;
    const { history, historyIndex } = get();
    const top = history[historyIndex];
    if (top && top.activeViewId === activeViewId && top.selectedRecordId === selectedRecordId) return;
    const next = history.slice(0, historyIndex + 1);
    next.push({ activeViewId, selectedRecordId });
    const trimmed = next.length > HISTORY_MAX ? next.slice(next.length - HISTORY_MAX) : next;
    set({ history: trimmed, historyIndex: trimmed.length - 1 });
  };

  // Move to an existing history entry without recording a new one.
  const restore = (index: number) => {
    const nav = get().history[index];
    if (!nav) return;
    set({
      historyIndex: index,
      activeViewId: nav.activeViewId,
      selectedRecordId: nav.selectedRecordId,
      infoOpen: nav.selectedRecordId ? true : get().infoOpen,
    });
  };

  const initialLayout = loadLayoutPrefs();

  return {
    payload: null,
    presetKey: null,
    modelName: "",
    status: "idle",
    error: null,
    warnings: [],

    activeViewId: null,
    selectedRecordId: null,
    traceSubjectId: null,
    pinnedRecordId: null,
    layoutUnlocked: false,
    layoutOverrides: {},
    layoutDirty: false,
    layoutSeeds: {},
    presentation: {},
    focusSeeds: [],
    searchQuery: "",
    infoOpen: true,
    navCollapsed: initialLayout.navCollapsed,
    infoCollapsed: initialLayout.infoCollapsed,
    infoWidth: initialLayout.infoWidth,

    history: [],
    historyIndex: -1,

    setPayload: (payload, presetKey, warnings = []) => {
      payload = withWorkbenchViews(payload);
      const home = payload.homeViewId ?? payload.views[0]?.id ?? null;
      set({
        payload,
        presetKey,
        warnings,
        modelName: payload.model?.name ?? "Model",
        status: "ready",
        error: null,
        activeViewId: home,
        selectedRecordId: null,
        traceSubjectId: null,
        pinnedRecordId: null,
        layoutUnlocked: false,
        layoutDirty: false,
        layoutSeeds: {},
        layoutOverrides:
          loadStoredLayouts(presetKey ?? payload.model?.name ?? "model") ?? ((payload as any).layouts ?? {}),
        presentation:
          loadStoredPresentation(presetKey ?? payload.model?.name ?? "model") ?? payload.presentation ?? {},
        focusSeeds: [],
        searchQuery: "",
        history: [{ activeViewId: home, selectedRecordId: null }],
        historyIndex: 0,
      });
    },

    setStatus: (status, error = null) => set({ status, error }),

    setActiveView: (viewId) => {
      // Entering the traceability map freezes its subject to the current selection/focus, so that
      // clicking nodes in the map inspects them (info pane) without re-centring the map.
      const target = get().payload?.views.find((v) => v.id === viewId);
      if (target?.kind === "planTraceability") {
        set({ traceSubjectId: get().selectedRecordId ?? get().pinnedRecordId ?? get().focusSeeds[0] ?? null });
      }
      applyNav(viewId, get().selectedRecordId, true);
    },

    selectRecord: (recordId) => applyNav(get().activeViewId, recordId, true),

    pinRecord: (recordId) => set({ pinnedRecordId: recordId }),

    // Pin whatever is currently selected (used by Ctrl/Cmd-click so the current item is kept while
    // the newly clicked one becomes the selection shown below it).
    pinCurrent: () => {
      const cur = get().selectedRecordId;
      if (cur) set({ pinnedRecordId: cur });
    },

    // Swap the pinned and selected records (promote the item below into the pinned slot).
    swapPinned: () => set((s) => ({ pinnedRecordId: s.selectedRecordId, selectedRecordId: s.pinnedRecordId })),

    // Focus the on-demand traceability map on a record: switch to the plan-traceability view with
    // that record as the centred subject.
    showTraceMap: (recordId) => {
      const traceView = get().payload?.views.find((v) => v.kind === "planTraceability");
      set({ traceSubjectId: recordId });
      if (traceView) applyNav(traceView.id, recordId, true);
    },

    setLayoutUnlocked: (unlocked) => set({ layoutUnlocked: unlocked }),

    setNodePosition: (viewId, nodeId, pos) => {
      const { layoutOverrides } = get();
      const forView = { ...(layoutOverrides[viewId] ?? {}), [nodeId]: pos };
      set({ layoutOverrides: { ...layoutOverrides, [viewId]: forView }, layoutDirty: true });
    },

    // Batch update several nodes at once (used when moving a child grows/repositions its container
    // and normalises its siblings in a single, atomic override write).
    setNodeLayout: (viewId, updates) => {
      const { layoutOverrides } = get();
      const forView = { ...(layoutOverrides[viewId] ?? {}) };
      for (const [id, pos] of Object.entries(updates)) forView[id] = pos;
      set({ layoutOverrides: { ...layoutOverrides, [viewId]: forView }, layoutDirty: true });
    },

    saveLayout: () => {
      const { presetKey, modelName, layoutOverrides } = get();
      persistStoredLayouts(presetKey ?? modelName ?? "model", layoutOverrides);
      set({ layoutDirty: false });
    },

    resetLayout: (viewId) => {
      const { layoutOverrides } = get();
      if (!layoutOverrides[viewId]) return;
      const next = { ...layoutOverrides };
      delete next[viewId];
      set({ layoutOverrides: next, layoutDirty: true });
    },

    // Re-run the automatic layout for a view, feeding a fresh seed to the Monte-Carlo search so it
    // explores a different set of arrangements and keeps the best. Clears any manual overrides first
    // so the recomputed layout is what shows.
    rerollLayout: (viewId) => {
      const { layoutSeeds, layoutOverrides } = get();
      const nextOverrides = { ...layoutOverrides };
      const hadOverride = Boolean(nextOverrides[viewId]);
      if (hadOverride) delete nextOverrides[viewId];
      set({
        layoutSeeds: { ...layoutSeeds, [viewId]: (layoutSeeds[viewId] ?? 0) + 1 },
        layoutOverrides: nextOverrides,
        layoutDirty: hadOverride ? true : get().layoutDirty,
      });
    },

    setNodeShape: (kind, shape) => {
      const { presentation, presetKey, modelName } = get();
      const next = { ...presentation, [kind]: shape };
      set({ presentation: next });
      persistStoredPresentation(presetKey ?? modelName ?? "model", next);
    },

    resetNodeShapes: () => {
      const { presetKey, modelName } = get();
      set({ presentation: {} });
      persistStoredPresentation(presetKey ?? modelName ?? "model", {});
    },

    addSeed: (recordId) => {
      const { focusSeeds } = get();
      if (!focusSeeds.includes(recordId)) set({ focusSeeds: [...focusSeeds, recordId] });
      get().openRecordInBestView(recordId);
    },

    // Pin a focus item, or unpin it if it is already pinned.
    toggleSeed: (recordId) => {
      const { focusSeeds } = get();
      if (focusSeeds.includes(recordId)) {
        set({ focusSeeds: focusSeeds.filter((id) => id !== recordId) });
      } else {
        set({ focusSeeds: [...focusSeeds, recordId] });
        get().openRecordInBestView(recordId);
      }
    },

    // Select a record from the filter/trace list: keep it as a focus pill (so its related items stay
    // lit across views) AND centre the on-demand traceability map on it — selecting always shows the
    // traceability diagram.
    focusAndTrace: (recordId) => {
      const { focusSeeds, payload, activeViewId } = get();
      if (!focusSeeds.includes(recordId)) set({ focusSeeds: [...focusSeeds, recordId] });
      const traceView = payload?.views.find((v) => v.kind === "planTraceability");
      set({ traceSubjectId: recordId });
      applyNav(traceView?.id ?? activeViewId, recordId, true);
    },

    removeSeed: (recordId) => set({ focusSeeds: get().focusSeeds.filter((id) => id !== recordId) }),

    setSearch: (query) => set({ searchQuery: query }),

    setInfoOpen: (open) => set({ infoOpen: open }),

    toggleNav: () =>
      set((s) => {
        const navCollapsed = !s.navCollapsed;
        persistLayoutPrefs({ navCollapsed, infoCollapsed: s.infoCollapsed, infoWidth: s.infoWidth });
        return { navCollapsed };
      }),
    toggleInfo: () =>
      set((s) => {
        const infoCollapsed = !s.infoCollapsed;
        persistLayoutPrefs({ navCollapsed: s.navCollapsed, infoCollapsed, infoWidth: s.infoWidth });
        return { infoCollapsed };
      }),
    setInfoWidth: (px) =>
      set((s) => {
        const infoWidth = Math.max(INFO_WIDTH_MIN, Math.min(INFO_WIDTH_MAX, Math.round(px)));
        persistLayoutPrefs({ navCollapsed: s.navCollapsed, infoCollapsed: s.infoCollapsed, infoWidth });
        return { infoWidth };
      }),

    clearFocus: () => set({ focusSeeds: [], selectedRecordId: null, traceSubjectId: null }),

    openRecordInBestView: (recordId) => {
      const { payload, activeViewId } = get();
      if (!payload) return;
      const viewId = bestViewFor(payload, recordId, activeViewId) ?? activeViewId;
      applyNav(viewId, recordId, true);
    },

    back: () => {
      const { historyIndex } = get();
      if (historyIndex > 0) restore(historyIndex - 1);
    },

    forward: () => {
      const { history, historyIndex } = get();
      if (historyIndex < history.length - 1) restore(historyIndex + 1);
    },

    goHome: () => {
      const { payload, activeViewId } = get();
      const home = payload?.homeViewId ?? payload?.views[0]?.id ?? activeViewId;
      set({ traceSubjectId: null });
      applyNav(home, null, true);
    },

    seedList: () => {
      const { focusSeeds, selectedRecordId } = get();
      const ids = [...focusSeeds];
      if (selectedRecordId && !ids.includes(selectedRecordId)) ids.push(selectedRecordId);
      return ids;
    },
  };
});
