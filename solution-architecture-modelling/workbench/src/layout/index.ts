import type { Node, Edge, MarkerType as RFMarkerType } from "reactflow";

// Local stand-in for reactflow's MarkerType enum so this module carries no reactflow *runtime*
// dependency and can run headless — the CLI offline layout pass bundles it for Node.
// reactflow's MarkerType.ArrowClosed === the string "arrowclosed".
const MarkerType = { ArrowClosed: "arrowclosed" as unknown as RFMarkerType };
import type { ModelPayload, ViewEntry, ProjectionNode, ProjectionEdge, Storyboard, RecordEntry } from "../types";
import { categoryOf, determinismColor, kindLabel, recordKind } from "../lib/semantics";
import { traceGroups } from "../lib/roles";
import { layoutDagre, type DagreOptions } from "./dagre";
import {
  packContainers,
  packColumns,
  containersToNodes,
  ENTITY_W,
  ENTITY_H,
  ICON_W,
  ICON_H,
  type ContainerSpec,
} from "./containers";
import { shapeOf, type PresentationConfig } from "../lib/presentation";
import { mulberry32, shuffleInPlace, scoreLayout, estimateLabelSize } from "./optimize";
export { scoreLayout, estimateLabelSize } from "./optimize";

// ---- Node / edge data contracts shared with the custom React Flow components ----------------

export interface SchemaField {
  id: string;
  displayName: string;
  type: string;
  key?: string;
  required?: boolean;
  logicalName?: string;
  classification?: string;
  control?: string; // name of a PCF field control bound to this column (traceability flag)
}

// A PCF code component bound to a table's field (field control) or view (dataset control).
export interface ErdControl {
  recordId: string;
  name: string;
  fieldId?: string;
  bindLabel?: string;
}

export interface WBNodeData {
  recordId: string;
  label: string;
  subtitle?: string;
  detail?: string;
  kind: string;
  typeLabel?: string;
  color: string;
  soft: string;
  determinism?: string;
  role?: string;
  traceIds?: string[];
  badges?: { text: string; color?: string }[];
  boundaryId?: string;
  boundaryLabel?: string;
  boundaryColor?: string;
  orphan?: boolean;
  schema?: {
    logicalName?: string;
    ownership?: string;
    primaryName?: string;
    classification?: string;
    fields: SchemaField[];
    extraFieldCount?: number;
    controls?: { field: ErdControl[]; dataset: ErdControl[] };
  };
  frame?: {
    sequence: number;
    screenName: string;
    route?: string;
    stageName?: string;
    stageId?: string;
    actionName?: string;
    actionId?: string;
    stateName?: string;
    stateId?: string;
    narrative?: string;
    expectedOutcome?: string;
    schemas: { id: string; name: string }[];
  };
  container?: { label: string; color: string; subtitle?: string };
  journey?: {
    triggerName?: string;
    triggerActor?: string;
    capability?: string;
    outcome?: string;
    stages: { id: string; name: string; accountable?: string }[];
    followOnCount: number;
  };
  // set from the projection: a table shown only for relationship context in a scoped ERD.
  context?: boolean;
  // runtime display flags (set by the canvas, not the layout)
  dim?: boolean;
  active?: boolean;
  selected?: boolean;
}

export interface WBEdgeData {
  kind?: string;
  identityChange?: string;
  crossingId?: string;
  principalKind?: "principal" | "obo" | "service";
  authKind?: "user-code" | "user-password" | "obo" | "service-principal" | "service-account" | "user";
  identityLabel?: string;
  authMethod?: string;
  authProvider?: string;
  authzModel?: string;
  authzRole?: string;
  privileged?: boolean;
  boundaryCrossed?: string;
  sourceCard?: string;
  targetCard?: string;
  dim?: boolean;
  active?: boolean;
  points?: { x: number; y: number }[];
  // Explicit label anchor (flow coords). When set, the edge renderer places the label here instead
  // of at the path midpoint — used to pack columnar-view labels into non-overlapping slots.
  labelPos?: { x: number; y: number };
}

export interface LayoutResult {
  nodes: Node<WBNodeData>[];
  edges: Edge<WBEdgeData>[];
  fit: boolean;
}

// ---- Helpers --------------------------------------------------------------------------------

function recordName(payload: ModelPayload, id: string, fallback?: string): string {
  return payload.records[id]?.name ?? fallback ?? id;
}

function uniq(items: string[]): string[] {
  return [...new Set(items)];
}

// Per-view node presentation config (icon vs box per kind). Set at the start of computeLayout so
// entityNode can pick the node type + footprint without threading it through every layout function.
let PRESENTATION: PresentationConfig | undefined;

// Monte-Carlo search state. During exploration (EXPLORE=true) the layout strategies shuffle their
// input order using the seeded RNG so each trial starts from a different arrangement; the trial with
// the best score is kept. Trial 0 always runs with EXPLORE=false, reproducing the deterministic
// baseline layout so the search can never do worse than the previous behaviour.
let RNG: () => number = Math.random;
let EXPLORE = false;

// Return a shuffled COPY of the array while exploring, or the array unchanged for the deterministic
// baseline trial. Strategies call this on their node/child ordering so the barycentric sweeps and
// dagre tie-breaks start from a fresh permutation each Monte-Carlo restart.
function explore<T>(arr: T[]): T[] {
  return EXPLORE ? shuffleInPlace([...arr], RNG) : arr;
}

function entityNode(payload: ModelPayload, pnode: ProjectionNode): Node<WBNodeData> {
  const cat = categoryOf(pnode.kind);
  const badges: { text: string; color?: string }[] = [];
  if (pnode.logicDeterminism) {
    badges.push({ text: pnode.logicDeterminism, color: determinismColor(pnode.logicDeterminism) });
  }
  const icon = shapeOf(pnode.kind, PRESENTATION) === "icon";
  const w = icon ? ICON_W : ENTITY_W;
  const h = icon ? ICON_H : ENTITY_H;
  return {
    id: pnode.id,
    type: icon ? "icon" : "entity",
    position: { x: 0, y: 0 },
    width: w,
    height: h,
    style: { width: w, height: h },
    data: {
      recordId: pnode.recordId,
      label: pnode.label,
      subtitle: pnode.subtitle,
      detail: pnode.detail,
      kind: pnode.kind,
      typeLabel: kindLabel(pnode.kind),
      color: cat.color,
      soft: cat.soft,
      determinism: pnode.logicDeterminism,
      traceIds: pnode.traceIds,
      badges,
      boundaryId: pnode.boundaryId,
    },
  };
}

function baseEdge(pedge: ProjectionEdge): Edge<WBEdgeData> {
  return {
    id: pedge.id,
    source: pedge.from,
    target: pedge.to,
    label: pedge.label,
    type: "wire",
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
    data: {
      identityChange: pedge.identityChange,
      crossingId: pedge.crossingId,
      principalKind: pedge.principalKind,
      authKind: pedge.authKind,
      identityLabel: pedge.identityLabel,
      authMethod: pedge.authMethod,
      authProvider: pedge.authProvider,
      authzModel: pedge.authzModel,
      authzRole: pedge.authzRole,
      privileged: pedge.privileged,
      boundaryCrossed: pedge.boundaryCrossed,
    },
  };
}

// Attach dagre's per-edge routed bend-points to the matching edges so the renderer can draw a
// polyline that avoids the boxes. Coordinates are already in flow space (same origin as nodes).
function attachPoints(
  edges: Edge<WBEdgeData>[],
  points: Record<string, { x: number; y: number }[]>,
): Edge<WBEdgeData>[] {
  return edges.map((e) =>
    points[e.id]?.length ? { ...e, data: { ...(e.data ?? {}), points: points[e.id] } } : e,
  );
}

// ---- Layout strategies ----------------------------------------------------------------------

// Dagre configurations tried during Monte-Carlo exploration of the general graph views. Different
// rank directions, rankers, separations and label-space reservation produce meaningfully different
// graphs; the search keeps whichever scores best. The deterministic baseline trial does not use
// these (it picks the preferred orientation directly).
const DAGRE_TRIAL_CONFIGS: DagreOptions[] = [
  { rankdir: "TB", ranker: "network-simplex", nodesep: 80, ranksep: 160 },
  { rankdir: "LR", ranker: "network-simplex", nodesep: 80, ranksep: 160 },
  { rankdir: "TB", ranker: "tight-tree", nodesep: 70, ranksep: 150 },
  { rankdir: "LR", ranker: "tight-tree", nodesep: 70, ranksep: 150 },
  { rankdir: "TB", ranker: "longest-path", nodesep: 90, ranksep: 175 },
  { rankdir: "TB", ranker: "network-simplex", nodesep: 100, ranksep: 205, edgeLabels: true },
  { rankdir: "LR", ranker: "network-simplex", nodesep: 100, ranksep: 205, edgeLabels: true },
  // Label-aware, generously spaced variants — dagre reserves room for the large identity/crossing
  // pills so they don't land on the boxes or each other.
  { rankdir: "TB", ranker: "network-simplex", nodesep: 130, ranksep: 250, edgeLabels: true },
  { rankdir: "LR", ranker: "network-simplex", nodesep: 130, ranksep: 250, edgeLabels: true },
  { rankdir: "TB", ranker: "tight-tree", nodesep: 120, ranksep: 230, edgeLabels: true },
];

// The ERD is always left-to-right (tall table nodes), so its trials only vary the ranker, spacing
// and label reservation.
const ERD_TRIAL_CONFIGS: DagreOptions[] = [
  { rankdir: "LR", ranker: "network-simplex", nodesep: 50, ranksep: 160 },
  { rankdir: "LR", ranker: "tight-tree", nodesep: 44, ranksep: 150 },
  { rankdir: "LR", ranker: "network-simplex", nodesep: 60, ranksep: 195, edgeLabels: true },
  { rankdir: "LR", ranker: "longest-path", nodesep: 50, ranksep: 170 },
];

// Pick a random configuration from the list (used only while exploring).
function pickConfig(configs: DagreOptions[]): DagreOptions {
  return configs[Math.floor(RNG() * configs.length)] ?? configs[0];
}

// Distinct-but-muted colours for trust boundaries overlaid on the data-flow view.
const BOUNDARY_PALETTE = ["#ff6f91", "#5fa8ff", "#f2b45e", "#b98bff", "#2dd4bf", "#f472b6", "#fb923c", "#22c55e", "#a3b3c2"];

// Tint nodes by the trust boundary they belong to (data-flow security overlay). Boundary list order
// gives each zone a stable colour; nodes outside any declared boundary stay untinted.
function applyBoundaries(nodes: Node<WBNodeData>[], boundaries?: { id: string; name: string }[]): void {
  if (!boundaries?.length) return;
  const color = new Map<string, string>();
  const name = new Map<string, string>();
  boundaries.forEach((b, i) => {
    color.set(b.id, BOUNDARY_PALETTE[i % BOUNDARY_PALETTE.length]);
    name.set(b.id, b.name);
  });
  for (const n of nodes) {
    const bId = n.data?.boundaryId;
    if (bId && color.has(bId)) {
      n.data.boundaryColor = color.get(bId);
      n.data.boundaryLabel = name.get(bId);
    }
  }
}

// A hop that crosses a trust boundary is drawn as a distinct animated identity edge (red dotted for
// an actual identity change or an undocumented crossing) so the security story reads straight off
// the data-flow diagram.
function styleIdentityEdges(edges: Edge<WBEdgeData>[]): void {
  for (const e of edges) {
    const change = e.data?.identityChange;
    if (!change) continue;
    e.type = change === "undocumented" ? "undocumented" : "identity";
    e.animated = change === "changes" || change === "undocumented";
  }
}

// Flag a node that is NOT traced to any parent/related item anywhere in the model (its reference
// graph has no incoming and no outgoing links) — a modelling gap the reviewer should fix. Using the
// whole-model reference graph (not just this view's edges) avoids false-flagging a node that simply
// has no crossing in the security view or no follow-on in the storyboard.
function markOrphans(nodes: Node<WBNodeData>[], references?: ModelPayload["references"]): void {
  if (!references) return;
  for (const n of nodes) {
    if (n.type === "container") continue;
    const rid = n.data?.recordId;
    const ref = rid ? references[rid] : undefined;
    if (ref && ref.incoming.length === 0 && ref.outgoing.length === 0) n.data.orphan = true;
  }
}

// Overview / context: lane the graph by semantic category (People, Experiences, Automation, ...).
const LANE_ORDER = [
  "person",
  "experience",
  "automation",
  "data",
  "integration",
  "governance",
  "scenario",
  "evaluation",
  "security",
  "neutral",
];

// System context: the classic C4 arrangement — the system in the centre, human actors on the left,
// external systems on the right — so intent reads clearly and connector labels sit in the gaps
// between columns instead of overlapping the boxes (the old category-lane stack did the latter).
function layoutContext(payload: ModelPayload, view: ViewEntry): LayoutResult {
  const proj = view.projection;
  const nodes = proj.nodes.map((pnode) => entityNode(payload, pnode));
  const left: Node<WBNodeData>[] = [];
  const centre: Node<WBNodeData>[] = [];
  const right: Node<WBNodeData>[] = [];
  for (const n of nodes) {
    const cat = categoryOf(n.data.kind).id;
    if (cat === "person") left.push(n);
    else if (cat === "integration") right.push(n);
    else centre.push(n);
  }
  // Monte-Carlo restart: begin each column from a fresh permutation so the barycentric sweep below
  // can settle into a different (possibly better) ordering.
  if (EXPLORE) {
    shuffleInPlace(left, RNG);
    shuffleInPlace(centre, RNG);
    shuffleInPlace(right, RNG);
  }

  // Barycentric ordering: order each column so cross-column connectors line up. This pulls, e.g., an
  // external system that a left-hand actor talks to down next to that actor, instead of leaving a
  // long diagonal connector running across the whole diagram.
  const adj = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    const list = adj.get(a);
    if (list) list.push(b);
    else adj.set(a, [b]);
  };
  for (const e of proj.edges) {
    link(e.from, e.to);
    link(e.to, e.from);
  }
  const rowIndex = new Map<string, number>();
  const setRows = (col: Node<WBNodeData>[]) => col.forEach((n, i) => rowIndex.set(n.id, i));
  setRows(left);
  setRows(centre);
  setRows(right);
  const barycentre = (n: Node<WBNodeData>): number => {
    const vals = (adj.get(n.id) ?? []).map((id) => rowIndex.get(id)).filter((v): v is number => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : rowIndex.get(n.id) ?? 0;
  };
  const reorder = (col: Node<WBNodeData>[]) => {
    col.sort((a, b) => barycentre(a) - barycentre(b));
    setRows(col);
  };
  for (let pass = 0; pass < 4; pass++) {
    reorder(centre);
    reorder(left);
    reorder(right);
  }

  const V_GAP = 64;
  const COL_DX = ENTITY_W + 280; // centre-to-centre column distance leaves room for edge labels
  const placeColumn = (arr: Node<WBNodeData>[], cx: number) => {
    const totalH = arr.length * ENTITY_H + Math.max(0, arr.length - 1) * V_GAP;
    let y = -totalH / 2;
    for (const n of arr) {
      n.position = { x: cx - ENTITY_W / 2, y };
      y += ENTITY_H + V_GAP;
    }
  };
  placeColumn(left, -COL_DX);
  placeColumn(centre, 0);
  placeColumn(right, COL_DX);
  markOrphans(nodes, payload.references);
  const edges = proj.edges.map(baseEdge);
  return { nodes, edges, fit: true };
}

// Order the children within each container band by the barycentre of the nodes they connect to, so
// connected boxes line up near the same horizontal position across bands — the classic layered-graph
// crossing-reduction sweep. Only child order changes; the band order (which is semantically
// meaningful, e.g. the determinism spectrum) is preserved.
function orderChildrenBarycentric(specs: ContainerSpec[], edges: ProjectionEdge[]): void {
  // Monte-Carlo restart: start each band from a fresh child permutation so the sweep can converge to
  // a different (possibly lower-crossing) arrangement. The deterministic baseline trial keeps the
  // projection order.
  if (EXPLORE) for (const s of specs) shuffleInPlace(s.childIds, RNG);
  const inBand = new Set<string>();
  for (const s of specs) for (const id of s.childIds) inBand.add(id);
  const adj = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    if (!inBand.has(a) || !inBand.has(b)) return;
    const l = adj.get(a);
    if (l) l.push(b);
    else adj.set(a, [b]);
  };
  for (const e of edges) {
    link(e.from, e.to);
    link(e.to, e.from);
  }
  if (!adj.size) return;
  // Normalised position (0..1) within a band so bands of different sizes compare fairly.
  const pos = new Map<string, number>();
  const setPos = (s: ContainerSpec) => {
    const n = Math.max(1, s.childIds.length - 1);
    s.childIds.forEach((id, i) => pos.set(id, i / n));
  };
  specs.forEach(setPos);
  const bary = (id: string): number => {
    const nb = adj.get(id);
    if (!nb || !nb.length) return pos.get(id) ?? 0;
    let sum = 0;
    let c = 0;
    for (const x of nb) {
      const p = pos.get(x);
      if (p != null) {
        sum += p;
        c++;
      }
    }
    return c ? sum / c : pos.get(id) ?? 0;
  };
  for (let pass = 0; pass < 6; pass++) {
    const bands = pass % 2 === 0 ? specs : [...specs].reverse();
    for (const s of bands) {
      s.childIds = s.childIds
        .map((id, i) => ({ id, k: bary(id), i }))
        .sort((a, b) => a.k - b.k || a.i - b.i)
        .map((o) => o.id);
      setPos(s);
    }
  }
}

// For stacked-band views (security zones, determinism lanes, category lanes, RACI), a connector
// between boxes in DIFFERENT bands is otherwise a straight diagonal that ploughs through every box
// in between. Reroute every cross-band connector orthogonally so it only ever runs through the CLEAR
// inter-band gaps, never across a box:
//   * NEAR connectors (same band or adjacent bands) drop into the clear gap between the two bands,
//     run horizontally along it to the target's column, then back in. Connectors sharing a gap ride
//     the same rail (collinear), so they don't cross one another.
//   * FAR connectors (skip >=1 band) run out to a SIDE channel. DOWN connectors use the RIGHT
//     channel and UP connectors the LEFT, so opposing flows never share a corridor. Within a channel
//     lanes are assigned by INTERVAL NESTING (widest vertical span -> outermost lane) so a narrower
//     connector nested inside a wider one never crosses it; only genuinely interleaved spans cross.
function routeBandedEdges(nodes: Node<WBNodeData>[], edges: Edge<WBEdgeData>[]): void {
  const band = new Map<string, number>();
  const cont = new Map<string, { x: number; y: number; h: number }>();
  let bi = 0;
  for (const n of nodes) {
    if (n.type === "container") {
      band.set(n.id, bi++);
      cont.set(n.id, { x: n.position.x, y: n.position.y, h: (n.height ?? (n.style?.height as number) ?? 0) as number });
    }
  }
  if (bi < 2) return;
  const box = new Map<string, { cx: number; top: number; bottom: number; band: number; parent: string }>();
  let right = -Infinity;
  let left = Infinity;
  for (const n of nodes) {
    if (n.type === "container" || !n.parentNode) continue;
    const cp = cont.get(n.parentNode);
    const bnd = band.get(n.parentNode);
    if (!cp || bnd == null) continue;
    const w = (n.width ?? ENTITY_W) as number;
    const h = (n.height ?? ENTITY_H) as number;
    const x = cp.x + n.position.x;
    const y = cp.y + n.position.y;
    box.set(n.id, { cx: x + w / 2, top: y, bottom: y + h, band: bnd, parent: n.parentNode });
    right = Math.max(right, x + w);
    left = Math.min(left, x);
  }
  if (!isFinite(right)) return;
  const G = 26;
  // Band rectangles indexed by band number, to locate the clear corridor between two bands.
  const bandRect: { y: number; h: number }[] = [];
  for (const [id, r] of cont) {
    const bnd = band.get(id);
    if (bnd != null) bandRect[bnd] = { y: r.y, h: r.h };
  }
  const gapBetween = (lo: number): number => {
    const a = bandRect[lo];
    const b = bandRect[lo + 1];
    if (a && b) return (a.y + a.h + b.y) / 2;
    return (a ?? b)?.y ?? 0;
  };
  type Box = { cx: number; top: number; bottom: number; band: number };
  type Near = { e: Edge<WBEdgeData>; a: Box; b: Box; y: number };
  type Far = { e: Edge<WBEdgeData>; a: Box; b: Box; down: boolean; exitY: number; entryY: number; span: number };
  const near: Near[] = [];
  const far: Far[] = [];
  for (const e of edges) {
    const a = box.get(e.source);
    const b = box.get(e.target);
    if (!a || !b) continue;
    const d = Math.abs(a.band - b.band);
    if (d <= 1) {
      // Same band -> ride the gap just below (or above for the last band); adjacent -> the gap
      // between the two bands.
      const y =
        d === 0
          ? a.band < bandRect.length - 1
            ? gapBetween(a.band)
            : gapBetween(a.band - 1)
          : gapBetween(Math.min(a.band, b.band));
      near.push({ e, a, b, y });
    } else {
      const down = b.band > a.band;
      const ac = bandRect[a.band];
      const bc = bandRect[b.band];
      const exitY = down ? ac.y + ac.h + G : ac.y - G;
      const entryY = down ? bc.y - G : bc.y + bc.h + G;
      far.push({ e, a, b, down, exitY, entryY, span: Math.abs(entryY - exitY) });
    }
  }
  for (const s of near) {
    const sameBand = s.a.band === s.b.band;
    const down = s.b.band > s.a.band;
    const ay = sameBand ? s.a.bottom : down ? s.a.bottom : s.a.top;
    const by = sameBand ? s.b.bottom : down ? s.b.top : s.b.bottom;
    s.e.data = {
      ...(s.e.data ?? {}),
      points: [
        { x: s.a.cx, y: ay },
        { x: s.a.cx, y: s.y },
        { x: s.b.cx, y: s.y },
        { x: s.b.cx, y: by },
      ],
    };
  }
  const assign = (group: Far[], side: "left" | "right"): void => {
    // Widest span first -> outermost lane (nesting minimises stub/vertical crossings).
    group.sort((s1, s2) => s2.span - s1.span);
    const n = group.length;
    group.forEach((s, i) => {
      const off = 46 + (n - 1 - i) * 22;
      const gx = side === "right" ? right + off : left - off;
      s.e.data = {
        ...(s.e.data ?? {}),
        points: [
          { x: s.a.cx, y: s.down ? s.a.bottom : s.a.top },
          { x: s.a.cx, y: s.exitY },
          { x: gx, y: s.exitY },
          { x: gx, y: s.entryY },
          { x: s.b.cx, y: s.entryY },
          { x: s.b.cx, y: s.down ? s.b.top : s.b.bottom },
        ],
      };
    });
  };
  assign(far.filter((s) => s.down), "right");
  assign(far.filter((s) => !s.down), "left");
}

// Nudge overlapping connector labels apart so dense banded views (logic / security / RACI / overview)
// don't stack their edge labels on the shared routing rails. Each labelled edge starts anchored at
// its routed-path midpoint; overlapping labels are pushed down into the next free slot and pinned
// there via data.labelPos (honoured by the edge renderer and the layout scorer).
function packBandedLabels(nodes: Node<WBNodeData>[], edges: Edge<WBEdgeData>[]): void {
  const cont = new Map<string, { x: number; y: number }>();
  for (const n of nodes) if (n.type === "container") cont.set(n.id, n.position);
  const center = new Map<string, { x: number; y: number }>();
  for (const n of nodes) {
    if (n.type === "container") continue;
    const p = n.parentNode ? cont.get(n.parentNode) : { x: 0, y: 0 };
    if (n.parentNode && !p) continue;
    const w = (n.width ?? ICON_W) as number;
    const h = (n.height ?? ENTITY_H) as number;
    const x = (p?.x ?? 0) + n.position.x;
    const y = (p?.y ?? 0) + n.position.y;
    const cy = n.type === "icon" ? y + 1 + Math.min(68, w, h) / 2 : y + h / 2;
    center.set(n.id, { x: x + w / 2, y: cy });
  }
  type L = { e: Edge<WBEdgeData>; x: number; y: number; w: number; h: number };
  const labels: L[] = [];
  for (const e of edges) {
    const size = estimateLabelSize(e);
    if (!size) continue;
    const pts = e.data?.points;
    let ax: number;
    let ay: number;
    if (pts && pts.length >= 2) {
      const m = pts[Math.floor(pts.length / 2)];
      ax = m.x;
      ay = m.y;
    } else {
      const s = center.get(e.source);
      const t = center.get(e.target);
      if (!s || !t) continue;
      ax = (s.x + t.x) / 2;
      ay = (s.y + t.y) / 2;
    }
    labels.push({ e, x: ax, y: ay, w: size.w, h: size.h });
  }
  if (labels.length < 2) return;
  // Greedy vertical de-overlap: place labels top-to-bottom, pushing each down until it clears every
  // already-placed label it would collide with horizontally.
  labels.sort((a, b) => a.y - b.y);
  const placed: L[] = [];
  for (const l of labels) {
    let y = l.y;
    for (let guard = 0; guard < 400; guard++) {
      let moved = false;
      for (const u of placed) {
        if (Math.abs(l.x - u.x) < (l.w + u.w) / 2 && Math.abs(y - u.y) < (l.h + u.h) / 2 + 5) {
          y = u.y + (u.h + l.h) / 2 + 5;
          moved = true;
        }
      }
      if (!moved) break;
    }
    l.y = y;
    placed.push(l);
    l.e.data = { ...(l.e.data ?? {}), labelPos: { x: l.x, y } };
  }
}

function layoutCategoryLanes(payload: ModelPayload, view: ViewEntry): LayoutResult {
  const proj = view.projection;
  const byCategory = new Map<string, ProjectionNode[]>();
  for (const pnode of proj.nodes) {
    const cat = categoryOf(pnode.kind);
    const list = byCategory.get(cat.id) ?? [];
    list.push(pnode);
    byCategory.set(cat.id, list);
  }
  const specs: ContainerSpec[] = LANE_ORDER.filter((id) => byCategory.get(id)?.length).map((id) => {
    const nodes = byCategory.get(id)!;
    const cat = categoryOf(nodes[0].kind);
    return { id: `lane-${id}`, label: cat.label, color: cat.color, childIds: nodes.map((n) => n.id) };
  });
  orderChildrenBarycentric(specs, proj.edges);
  const packed = packContainers(specs, { mode: "stack", maxColsPerContainer: 6, childW: ENTITY_W, childH: ENTITY_H, containerGap: 52 });
  const nodeById = new Map(proj.nodes.map((n) => [n.id, n]));
  const nodes = containersToNodes(packed, (childId) => {
    const pnode = nodeById.get(childId);
    return pnode ? entityNode(payload, pnode) : null;
  });
  markOrphans(nodes, payload.references);
  const edges = proj.edges.map(baseEdge);
  routeBandedEdges(nodes, edges);
  packBandedLabels(nodes, edges);
  return { nodes, edges, fit: true };
}

// Security: one group box per trust boundary; identity crossings drawn as distinct edges.
function layoutBoundaries(payload: ModelPayload, view: ViewEntry): LayoutResult {
  const proj = view.projection;
  const boundaries = proj.boundaries ?? [];
  const order = boundaries.map((b) => b.id);
  const byBoundary = new Map<string, ProjectionNode[]>();
  for (const pnode of proj.nodes) {
    const key = pnode.boundaryId || "__none__";
    const list = byBoundary.get(key) ?? [];
    list.push(pnode);
    byBoundary.set(key, list);
  }
  const specs: ContainerSpec[] = [];
  for (const b of boundaries) {
    const nodes = byBoundary.get(b.id) ?? [];
    if (!nodes.length) continue;
    specs.push({ id: `bnd-${b.id}`, label: b.name, color: "#ff6f91", childIds: nodes.map((n) => n.id), subtitle: "Trust boundary" });
  }
  const loose = byBoundary.get("__none__");
  if (loose?.length) {
    specs.push({ id: "bnd-none", label: "Outside declared boundaries", color: "#8b98a8", childIds: loose.map((n) => n.id) });
  }
  // Stack trust zones as full-width horizontal bands (top to bottom) so the narrow canvas can show
  // them at a readable size and identity crossings between zones read vertically.
  orderChildrenBarycentric(specs, proj.edges);
  const packed = packContainers(specs, { mode: "stack", maxColsPerContainer: 8, containerGap: 52 });
  const nodeById = new Map(proj.nodes.map((n) => [n.id, n]));
  const nodes = containersToNodes(packed, (childId) => {
    const pnode = nodeById.get(childId);
    return pnode ? entityNode(payload, pnode) : null;
  });
  const edges = proj.edges.map((pedge) => {
    const edge = baseEdge(pedge);
    if (pedge.identityChange) {
      edge.type = "identity";
      edge.animated = true;
    }
    return edge;
  });
  void order;
  routeBandedEdges(nodes, edges);
  packBandedLabels(nodes, edges);
  return { nodes, edges, fit: true };
}

// Deterministic / probabilistic logic: swimlane columns by determinism + role.
function layoutLogic(payload: ModelPayload, view: ViewEntry): LayoutResult {
  const proj = view.projection;
  const laneOf = (pnode: ProjectionNode): string => {
    if (pnode.kind === "evaluation") return "evaluation";
    if (pnode.kind === "scenario stage" || pnode.kind === "stage") return "stage";
    if (pnode.logicDeterminism === "probabilistic") return "probabilistic";
    if (pnode.logicDeterminism === "hybrid") return "hybrid";
    if (pnode.logicDeterminism === "deterministic") return "deterministic";
    return "deterministic";
  };
  const laneDefs: { id: string; label: string; color: string }[] = [
    { id: "probabilistic", label: "Probabilistic (AI)", color: determinismColor("probabilistic") },
    { id: "hybrid", label: "Hybrid", color: determinismColor("hybrid") },
    { id: "deterministic", label: "Deterministic guards", color: determinismColor("deterministic") },
    { id: "evaluation", label: "Evaluations", color: "#c7d24f" },
    { id: "stage", label: "Accountable stages (RACI)", color: "#67c7d6" },
  ];
  const byLane = new Map<string, ProjectionNode[]>();
  for (const pnode of proj.nodes) {
    const lane = laneOf(pnode);
    const list = byLane.get(lane) ?? [];
    list.push(pnode);
    byLane.set(lane, list);
  }
  const specs: ContainerSpec[] = laneDefs
    .filter((l) => byLane.get(l.id)?.length)
    .map((l) => ({ id: `logiclane-${l.id}`, label: l.label, color: l.color, childIds: byLane.get(l.id)!.map((n) => n.id) }));
  // Stack the determinism lanes as full-width horizontal bands top-to-bottom (probabilistic →
  // hybrid → deterministic guards → evaluations → accountable stages) so the spectrum reads as a
  // vertical narrative and each node stays large on the narrow canvas.
  orderChildrenBarycentric(specs, proj.edges);
  const packed = packContainers(specs, {
    mode: "stack",
    maxColsPerContainer: 8,
    childW: ENTITY_W,
    childH: ENTITY_H + 8,
    containerGap: 52,
  });
  const nodeById = new Map(proj.nodes.map((n) => [n.id, n]));
  const nodes = containersToNodes(packed, (childId) => {
    const pnode = nodeById.get(childId);
    if (!pnode) return null;
    const node = entityNode(payload, pnode);
    node.data.role = laneOf(pnode);
    return node;
  });
  const edges = proj.edges.map((pedge) => {
    const edge = baseEdge(pedge);
    const label = (pedge.label ?? "").toLowerCase();
    if (label.includes("guard")) {
      edge.type = "guard";
      edge.animated = true;
    } else if (label.includes("evaluat")) {
      edge.type = "evaluation";
    }
    return edge;
  });
  routeBandedEdges(nodes, edges);
  packBandedLabels(nodes, edges);
  return { nodes, edges, fit: true };
}

// Dataverse ERD: table nodes with field rows, laid out left-to-right by dependency.
function layoutErd(payload: ModelPayload, view: ViewEntry): LayoutResult {
  const proj = view.projection;
  const SCHEMA_W = 300;

  // Index PCF code components by the table component they bind, so the ERD can flag which columns
  // have a field control and which tables have a dataset/view control. This is the PCF traceability
  // surfaced directly on the data model.
  const pcfByTable = new Map<string, { field: any[]; dataset: any[] }>();
  for (const rec of Object.values(payload.records)) {
    if (rec.type !== "components" || (rec.content as any)?.type !== "pcfControl") continue;
    const props = (rec.content as any)?.properties ?? {};
    const tableId = props.boundTable as string | undefined;
    if (!tableId) continue;
    let bucket = pcfByTable.get(tableId);
    if (!bucket) pcfByTable.set(tableId, (bucket = { field: [], dataset: [] }));
    const entry = {
      recordId: rec.id,
      name: rec.name,
      fieldId: props.boundField as string | undefined,
      boundColumn: props.boundColumn as string | undefined,
      viewName: props.boundView ? payload.records[props.boundView]?.name : undefined,
    };
    if (props.controlKind === "dataset") bucket.dataset.push(entry);
    else bucket.field.push(entry);
  }

  const nodes: Node<WBNodeData>[] = proj.nodes.map((pnode) => {
    const record = payload.records[pnode.recordId];
    const content = record?.content ?? {};
    const allFields = (content.fields ?? []) as any[];
    const tableId = (content as any).component as string | undefined;
    const pcf = (tableId && pcfByTable.get(tableId)) || { field: [], dataset: [] };
    const fieldControls: ErdControl[] = pcf.field.map((c: any) => {
      const bf = allFields.find((f) => f.id === c.fieldId || f.logicalName === c.boundColumn);
      return { recordId: c.recordId, name: c.name, fieldId: bf?.id ?? c.fieldId, bindLabel: bf?.displayName ?? c.fieldId };
    });
    const datasetControls: ErdControl[] = pcf.dataset.map((c: any) => ({ recordId: c.recordId, name: c.name, bindLabel: c.viewName }));
    const controlledFieldIds = new Set(fieldControls.map((c) => c.fieldId));
    const controlName = new Map(fieldControls.map((c) => [c.fieldId, c.name] as const));
    const fields: SchemaField[] = allFields.slice(0, 14).map((f) => ({
      id: f.id,
      displayName: f.displayName ?? f.id,
      type: f.type ?? "string",
      key: f.key,
      required: f.required,
      logicalName: f.logicalName,
      classification: f.classification,
      control: controlledFieldIds.has(f.id) ? controlName.get(f.id) : undefined,
    }));
    const dv = content.dataverse ?? {};
    const controlCount = fieldControls.length + datasetControls.length;
    const height =
      60 + fields.length * 24 + (allFields.length > fields.length ? 20 : 0) + (controlCount ? 26 + controlCount * 22 : 0) + 12;
    const cat = categoryOf("table");
    return {
      id: pnode.id,
      type: "schema",
      position: { x: 0, y: 0 },
      width: SCHEMA_W,
      height,
      style: { width: SCHEMA_W, height },
      data: {
        recordId: pnode.recordId,
        label: pnode.label,
        kind: pnode.kind,
        typeLabel: "Dataverse table",
        color: cat.color,
        soft: cat.soft,
        traceIds: [pnode.recordId],
        context: pnode.context,
        schema: {
          logicalName: dv.logicalName ?? content.dataverse?.logicalName,
          ownership: dv.ownership ?? content.ownershipType,
          primaryName: dv.primaryNameField,
          classification: content.classification,
          fields,
          extraFieldCount: Math.max(0, allFields.length - fields.length),
          controls: controlCount ? { field: fieldControls, dataset: datasetControls } : undefined,
        },
      },
    };
  });
  // Cardinality per schema-relationship id (= ERD edge id), read from every table's declared
  // relationships, so the ERD renders crow's-foot 1/∞ notation at each endpoint.
  const cardById = new Map<string, { from: string; cardinality: string }>();
  for (const rec of Object.values(payload.records)) {
    if (rec.type !== "dataSchemas") continue;
    for (const rel of (((rec.content as any)?.relationships ?? []) as any[])) {
      if (rel?.id && rel?.cardinality) cardById.set(rel.id, { from: rec.id, cardinality: rel.cardinality });
    }
  }
  const cardSym = (part: string) => (part === "many" ? "\u221e" : "1");
  const edges: Edge<WBEdgeData>[] = proj.edges.map((pedge) => {
    const edge = baseEdge(pedge);
    edge.type = "erd";
    edge.markerEnd = undefined;
    const cm = cardById.get(pedge.id);
    if (cm) {
      const [a, b] = cm.cardinality.split("-to-");
      const forward = pedge.from === cm.from;
      edge.data = {
        ...(edge.data ?? {}),
        sourceCard: cardSym(forward ? a : b),
        targetCard: cardSym(forward ? b : a),
      };
    }
    return edge;
  });
  const laid =
    EXPLORE
      ? layoutDagre(explore(nodes), edges, pickConfig(ERD_TRIAL_CONFIGS))
      : layoutDagre(nodes, edges, { rankdir: "LR", nodesep: 50, ranksep: 160 });
  return { nodes: laid.nodes, edges: attachPoints(edges, laid.points), fit: true };
}

// Scenario journeys: each scenario is a card showing its chronological stages; scenarios connect
// by inferred follow-on branches (dotted) derived from what each scenario's outcome enables — so
// the whole set reads chronologically with alternative outcomes branching out.
function scenarioReach2(payload: ModelPayload, id: string): Set<string> {
  const res = new Set<string>([id]);
  let frontier = [id];
  for (let depth = 0; depth < 2; depth++) {
    const next: string[] = [];
    for (const x of frontier) {
      const refs = payload.references[x];
      if (!refs) continue;
      for (const link of [...refs.incoming, ...refs.outgoing]) if (!res.has(link.id)) (res.add(link.id), next.push(link.id));
    }
    frontier = next;
  }
  return res;
}

function layoutJourney(payload: ModelPayload, view: ViewEntry): LayoutResult {
  const storyboards = view.storyboards ?? [];
  let scenarioIds = uniq(storyboards.map((sb) => sb.scenario).filter(Boolean));
  if (!scenarioIds.length) {
    scenarioIds = Object.values(payload.records).filter((r) => r.type === "scenarios").map((r) => r.id);
  }
  const scenarioSet = new Set(scenarioIds);
  const scenarios = scenarioIds.map((id) => payload.records[id]).filter(Boolean);

  const journeyOrder = new Map<string, number>();
  Object.values(payload.records).filter((r) => r.type === "journeys").forEach((j, i) => journeyOrder.set(j.id, i));
  const scJourneyIdx = (sc: any) => journeyOrder.get(sc?.content?.journey) ?? 99;

  const W = 306;
  const nodes: Node<WBNodeData>[] = [];
  const edges: Edge<WBEdgeData>[] = [];
  const followCount = new Map<string, number>();

  // Follow-on edges: B <- A where A is in an earlier journey and reaches (produces) the source
  // component of B's root trigger. Pick the single earliest producer for a clean branch structure.
  const reachCache = new Map<string, Set<string>>();
  const reachOf = (id: string) => {
    let r = reachCache.get(id);
    if (!r) {
      r = scenarioReach2(payload, id);
      reachCache.set(id, r);
    }
    return r;
  };
  for (const b of scenarios) {
    const trig = b.content?.rootTrigger ? payload.records[b.content.rootTrigger] : null;
    const source = trig?.content?.source as string | undefined;
    if (!source) continue;
    const candidates = scenarios.filter(
      (a) => a.id !== b.id && scJourneyIdx(a) < scJourneyIdx(b) && reachOf(a.id).has(source),
    );
    candidates.sort((x, y) => scJourneyIdx(x) - scJourneyIdx(y) || x.name.localeCompare(y.name));
    const a = candidates[0];
    if (!a || !scenarioSet.has(a.id)) continue;
    edges.push({
      id: `follow-${a.id}--${b.id}`,
      source: `scn-${a.id}`,
      target: `scn-${b.id}`,
      type: "followon",
      label: trig?.name,
      markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15 },
      data: {},
    });
    followCount.set(a.id, (followCount.get(a.id) ?? 0) + 1);
  }

  for (const sc of scenarios) {
    const c = sc.content ?? {};
    // Stages are embedded objects on the scenario (id, name, accountable, ...).
    const stageObjs = (c.stages ?? []) as any[];
    const stages = stageObjs.map((st) => ({
      id: st.id,
      name: st.name ?? recordName(payload, st.id, st.id),
      accountable: st.accountable ? recordName(payload, st.accountable, undefined) : undefined,
    }));
    const trig = c.rootTrigger ? payload.records[c.rootTrigger] : null;
    const cat = categoryOf("scenario");
    const height = 66 + stages.length * 26 + 46;
    nodes.push({
      id: `scn-${sc.id}`,
      type: "journey",
      position: { x: 0, y: 0 },
      width: W,
      height,
      style: { width: W, height },
      data: {
        recordId: sc.id,
        label: sc.name,
        kind: "scenario",
        typeLabel: "Scenario",
        color: cat.color,
        soft: cat.soft,
        traceIds: [
          sc.id,
          ...stageObjs.map((st) => st.id).filter(Boolean),
          ...(c.rootTrigger ? [c.rootTrigger] : []),
        ],
        journey: {
          triggerName: trig?.name,
          triggerActor: trig?.content?.actor ? recordName(payload, trig.content.actor, "") : undefined,
          capability: c.capability ? recordName(payload, c.capability, "") : undefined,
          outcome: c.outcome,
          stages,
          followOnCount: followCount.get(sc.id) ?? 0,
        },
      },
    });
  }

  const laid = layoutDagre(EXPLORE ? explore(nodes) : nodes, edges, { rankdir: "LR", nodesep: 60, ranksep: 200 });
  return { nodes: laid.nodes, edges: attachPoints(edges, laid.points), fit: true };
}

// Capability & RACI: group each scenario's trigger and ordered stages into its own labelled band
// so responsible/accountable assignments read per scenario instead of as an undifferentiated grid.
function layoutRaci(payload: ModelPayload, view: ViewEntry): LayoutResult {
  const proj = view.projection;
  const nodeById = new Map(proj.nodes.map((n) => [n.id, n]));
  const nextOf = new Map<string, string>();
  for (const e of proj.edges) if (!nextOf.has(e.from)) nextOf.set(e.from, e.to);
  const scenarioByTrigger = new Map<string, string>();
  for (const r of Object.values(payload.records)) {
    if (r.type === "scenarios" && (r.content as any)?.rootTrigger) scenarioByTrigger.set((r.content as any).rootTrigger, r.name);
  }
  const cat = categoryOf("scenario");
  const roots = proj.nodes.filter((n) => n.kind === "trigger");
  // Monte-Carlo restart: vary the band (scenario) stacking order so cross-band connectors can settle
  // with fewer crossings. The baseline trial keeps the projection order.
  if (EXPLORE) shuffleInPlace(roots, RNG);
  const specs: ContainerSpec[] = [];
  const grouped = new Set<string>();
  for (const root of roots) {
    const chain: string[] = [];
    let cur: string | undefined = root.id;
    const seen = new Set<string>();
    while (cur && !seen.has(cur) && nodeById.has(cur)) {
      seen.add(cur);
      chain.push(cur);
      grouped.add(cur);
      cur = nextOf.get(cur);
    }
    specs.push({
      id: `raci-${root.id}`,
      label: scenarioByTrigger.get(root.id) ?? root.label,
      color: cat.color,
      childIds: chain,
      subtitle: "Trigger \u2192 accountable stages",
    });
  }
  const strays = proj.nodes.filter((n) => !grouped.has(n.id)).map((n) => n.id);
  if (strays.length) specs.push({ id: "raci-other", label: "Other", color: "#8b98a8", childIds: strays });

  const packed = packContainers(specs, { mode: "stack", maxColsPerContainer: 5, childW: ENTITY_W, childH: ENTITY_H, containerGap: 40 });
  const nodes = containersToNodes(packed, (childId) => {
    const p = nodeById.get(childId);
    return p ? entityNode(payload, p) : null;
  });
  const edges = proj.edges.map((pedge) => {
    const e = baseEdge(pedge);
    e.type = "then";
    return e;
  });
  routeBandedEdges(nodes, edges);
  packBandedLabels(nodes, edges);
  return { nodes, edges, fit: true };
}

// Generic left-to-right columnar layout: assign each projection node to the first matching column,
// order each column by the barycentre of the previous column, and centre shorter columns. Used by
// the traceability views so they read as clean flows instead of dense dagre hairballs.
interface ColumnDef {
  id: string;
  label: string;
  subtitle?: string;
  color: string;
  match: (n: ProjectionNode) => boolean;
}

// Route the connectors for a columnar view (technology traceability) so their long role labels do
// not pile up. Each connector runs orthogonally through the inter-column gap in its own lane, and
// the labels are packed into non-overlapping vertical slots (honoured by the edge renderer via
// data.labelPos) so they read as a tidy fan instead of overlapping.
function routeColumnEdges(nodes: Node<WBNodeData>[], edges: Edge<WBEdgeData>[]): void {
  const cont = new Map<string, { x: number; y: number }>();
  for (const n of nodes) if (n.type === "container") cont.set(n.id, n.position);
  type Box = { left: number; right: number; cy: number };
  const box = new Map<string, Box>();
  for (const n of nodes) {
    if (n.type === "container" || !n.parentNode) continue;
    const p = cont.get(n.parentNode);
    if (!p) continue;
    const w = (n.width ?? ICON_W) as number;
    const h = (n.height ?? ENTITY_H) as number;
    const x = p.x + n.position.x;
    const y = p.y + n.position.y;
    // Icon chips sit at the top of the footprint; box nodes are centred.
    const cy = n.type === "icon" ? y + 1 + Math.min(68, w, h) / 2 : y + h / 2;
    box.set(n.id, { left: x, right: x + w, cy });
  }
  type Item = { e: Edge<WBEdgeData>; sExit: number; tEntry: number; sy: number; ty: number };
  const byGap = new Map<number, Item[]>();
  for (const e of edges) {
    const s = box.get(e.source);
    const t = box.get(e.target);
    if (!s || !t) continue;
    const sLeftOfT = s.right <= t.left;
    const sExit = sLeftOfT ? s.right : s.left;
    const tEntry = sLeftOfT ? t.left : t.right;
    const key = Math.round((sExit + tEntry) / 2);
    const arr = byGap.get(key) ?? [];
    arr.push({ e, sExit, tEntry, sy: s.cy, ty: t.cy });
    byGap.set(key, arr);
  }
  for (const arr of byGap.values()) {
    arr.sort((a, b) => (a.sy + a.ty) / 2 - (b.sy + b.ty) / 2);
    const n = arr.length;
    const gapL = Math.max(...arr.map((it) => it.sExit));
    const gapR = Math.min(...arr.map((it) => it.tEntry));
    const span = Math.max(1, gapR - gapL);
    const gapCenter = (gapL + gapR) / 2;
    let lastBottom = -Infinity;
    arr.forEach((it, i) => {
      // Each connector gets its own vertical lane in the clear corridor so edges stay distinct.
      const laneX = n === 1 ? gapCenter : gapL + ((i + 1) / (n + 1)) * span;
      // Pack the label into the next free vertical slot, centred in the corridor so it never lands on
      // a column node and never overlaps another label.
      const size = estimateLabelSize(it.e);
      const lh = size ? size.h : 0;
      let labelY = (it.sy + it.ty) / 2;
      if (lh) {
        if (labelY - lh / 2 < lastBottom + 8) labelY = lastBottom + 8 + lh / 2;
        lastBottom = labelY + lh / 2;
      }
      it.e.data = {
        ...(it.e.data ?? {}),
        points: [
          { x: it.sExit, y: it.sy },
          { x: laneX, y: it.sy },
          { x: laneX, y: it.ty },
          { x: it.tEntry, y: it.ty },
        ],
        labelPos: lh ? { x: gapCenter, y: labelY } : undefined,
      };
    });
  }
}

function layoutColumns(payload: ModelPayload, view: ViewEntry, cols: ColumnDef[]): LayoutResult {
  const proj = view.projection;
  const nodeById = new Map(proj.nodes.map((n) => [n.id, n]));
  const buckets: ProjectionNode[][] = cols.map(() => []);
  for (const n of proj.nodes) {
    const idx = cols.findIndex((c) => c.match(n));
    if (idx >= 0) buckets[idx].push(n);
  }
  // Monte-Carlo restart: shuffle each column's starting order so the barycentre sweeps below can
  // settle differently. The baseline trial keeps the projection order.
  if (EXPLORE) for (const b of buckets) shuffleInPlace(b, RNG);
  // Undirected adjacency: a node's barycentre must reflect EVERY column it links to, regardless of
  // edge direction. (Decisions point INTO components and stages point INTO components too, so a
  // source-only barycentre left the decisions column with no ordering signal — it piled up unsorted
  // and produced a tangle.)
  const adj = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    const l = adj.get(a);
    if (l) l.push(b);
    else adj.set(a, [b]);
  };
  for (const e of proj.edges) {
    link(e.from, e.to);
    link(e.to, e.from);
  }
  const colOf = new Map<string, number>();
  buckets.forEach((b, ci) => b.forEach((n) => colOf.set(n.id, ci)));
  const order = new Map<string, number>();
  const reindex = (ci: number) => buckets[ci].forEach((n, i) => order.set(n.id, i));
  buckets.forEach((_, ci) => reindex(ci));
  const bary = (id: string, refCol: number): number | null => {
    const vals = (adj.get(id) ?? [])
      .filter((x) => colOf.get(x) === refCol)
      .map((x) => order.get(x))
      .filter((v): v is number => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };
  const sortCol = (ci: number, refCol: number) => {
    // Nodes with no neighbour in the reference column keep their current slot (fall back to their
    // own order index) so they don't stampede to one end.
    const keyed = buckets[ci].map((n, i) => ({ n, i, k: bary(n.id, refCol) ?? order.get(n.id) ?? i }));
    keyed.sort((a, b) => a.k - b.k || a.i - b.i);
    buckets[ci] = keyed.map((o) => o.n);
    reindex(ci);
  };
  // Alternating forward/backward barycentre sweeps (classic layered crossing reduction).
  for (let pass = 0; pass < 4; pass++) {
    for (let ci = 1; ci < buckets.length; ci++) sortCol(ci, ci - 1);
    for (let ci = buckets.length - 2; ci >= 0; ci--) sortCol(ci, ci + 1);
  }
  const specs: ContainerSpec[] = cols.map((c, i) => ({
    id: c.id,
    label: c.label,
    subtitle: c.subtitle,
    color: c.color,
    childIds: buckets[i].map((n) => n.id),
  }));
  // Tall row pitch + a wide inter-column gap so the long role labels that sit in the gaps have room
  // and their vertical midpoints separate instead of piling up.
  const packed = packColumns(specs, { childW: ENTITY_W, childH: ENTITY_H + 52, containerGap: 300 });
  // Centre the shorter columns against the tallest so cross-column edges read horizontally.
  const maxH = Math.max(...packed.map((c) => c.height), 1);
  for (const c of packed) c.y = (maxH - c.height) / 2;
  const nodes = containersToNodes(packed, (childId) => {
    const p = nodeById.get(childId);
    return p ? entityNode(payload, p) : null;
  });
  const edges = proj.edges.map(baseEdge);
  routeColumnEdges(nodes, edges);
  return { nodes, edges, fit: true };
}

// Traceability map: an on-demand ego graph centred on ONE record, with everything it directly
// traces to (its role-grouped references) radiating around it. Replaces the dense plan-traceability
// overview so the view focuses on the selected item instead of showing the whole model at once.
function egoProjNode(payload: ModelPayload, rec: RecordEntry): ProjectionNode {
  void payload;
  const summary = (rec.summary ?? "").trim();
  return {
    id: rec.id,
    recordId: rec.id,
    label: rec.name,
    kind: recordKind(rec),
    subtitle: summary ? summary.slice(0, 120) : undefined,
    traceIds: [rec.id],
  };
}

function layoutTraceMap(payload: ModelPayload, view: ViewEntry, subjectId?: string | null): LayoutResult {
  void view;
  const subject = subjectId ? payload.records[subjectId] : null;
  if (!subject) return { nodes: [], edges: [], fit: true };

  const groups = traceGroups(payload, subject.id);
  const seen = new Set<string>([subject.id]);
  const neighbors: { id: string; role: string; dir: "in" | "out" }[] = [];
  const spans: { role: string; start: number; end: number }[] = [];
  for (const g of groups) {
    const start = neighbors.length;
    for (const it of g.items) {
      if (seen.has(it.id) || !payload.records[it.id]) continue;
      seen.add(it.id);
      neighbors.push({ id: it.id, role: g.role, dir: g.dir });
    }
    if (neighbors.length > start) spans.push({ role: g.role, start, end: neighbors.length - 1 });
  }
  // Label only the middle edge of each role group so the spokes stay legible.
  const labelAt = new Map<number, string>();
  for (const s of spans) labelAt.set(Math.floor((s.start + s.end) / 2), s.role);

  const nodes: Node<WBNodeData>[] = [];
  const subjectNode = entityNode(payload, egoProjNode(payload, subject));
  subjectNode.position = { x: -ENTITY_W / 2, y: -ENTITY_H / 2 };
  nodes.push(subjectNode);

  const N = neighbors.length;
  const R = Math.max(250, Math.round((N * 155) / (2 * Math.PI)));
  const edges: Edge<WBEdgeData>[] = [];
  neighbors.forEach((nb, i) => {
    const rec = payload.records[nb.id];
    const node = entityNode(payload, egoProjNode(payload, rec));
    const angle = -Math.PI / 2 + (i / Math.max(1, N)) * Math.PI * 2;
    node.position = { x: Math.cos(angle) * R - ENTITY_W / 2, y: Math.sin(angle) * R - ENTITY_H / 2 };
    nodes.push(node);
    edges.push({
      id: `trace-${subject.id}--${nb.id}`,
      source: nb.dir === "out" ? subject.id : nb.id,
      target: nb.dir === "out" ? nb.id : subject.id,
      type: nb.dir === "out" ? "traceOut" : "traceIn",
      label: labelAt.get(i),
      markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15 },
      data: {},
    });
  });
  return { nodes, edges, fit: true };
}

// Technology traceability: Scenario stages -> Realizing components -> Decisions.
function layoutTechTrace(payload: ModelPayload, view: ViewEntry): LayoutResult {
  return layoutColumns(payload, view, [
    { id: "col-stage", label: "Scenario stages", subtitle: "What", color: categoryOf("scenario").color, match: (n) => n.kind === "scenario stage" || n.kind === "stage" },
    { id: "col-comp", label: "Realizing components", subtitle: "How", color: "#8b98a8", match: (n) => n.kind !== "decision" && n.kind !== "scenario stage" && n.kind !== "stage" },
    { id: "col-dec", label: "Decisions", subtitle: "Why", color: categoryOf("decision").color, match: (n) => n.kind === "decision" },
  ]);
}

// Estimated usable canvas size (the diagram sits between the sidebar and the info pane, so it is
// taller than it is wide). Used to auto-pick the graph orientation that renders largest.
const CANVAS_W = 380;
const CANVAS_H = 480;

function boundsOf(nodes: Node[]): { w: number; h: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    const w = (n.width as number) ?? ENTITY_W;
    const h = (n.height as number) ?? ENTITY_H;
    minX = Math.min(minX, n.position.x);
    minY = Math.min(minY, n.position.y);
    maxX = Math.max(maxX, n.position.x + w);
    maxY = Math.max(maxY, n.position.y + h);
  }
  if (!isFinite(minX)) return { w: 1, h: 1 };
  return { w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

// Scale at which a laid-out graph would fit the canvas — larger means bigger, more legible nodes.
function fitScaleOf(nodes: Node[]): number {
  const b = boundsOf(nodes);
  return Math.min(CANVAS_W / b.w, CANVAS_H / b.h);
}

// Generic layered graph. Lays the graph out in the preferred orientation but flips to the other
// orientation when that renders the diagram substantially larger on the narrow canvas — this keeps
// linear chains tall (readable) while letting wide/parallel flows use the orientation that fits.
function layoutGraph(payload: ModelPayload, view: ViewEntry, prefer: "TB" | "LR"): LayoutResult {
  const proj = view.projection;
  const nodes = proj.nodes.map((pnode) => entityNode(payload, pnode));
  const edges = proj.edges.map(baseEdge);
  applyBoundaries(nodes, proj.boundaries);
  styleIdentityEdges(edges);
  markOrphans(nodes, payload.references);
  let laid: { nodes: Node<WBNodeData>[]; points: Record<string, { x: number; y: number }[]> };
  if (EXPLORE) {
    // Monte-Carlo trial: a random configuration + shuffled node order (which changes dagre's
    // within-rank tie-breaking). The best-scoring trial across restarts is kept by computeLayout.
    laid = layoutDagre(explore(nodes), edges, pickConfig(DAGRE_TRIAL_CONFIGS)) as typeof laid;
  } else {
    // Deterministic baseline: lay out in the preferred orientation, flipping to the other only when
    // it renders the diagram substantially larger on the narrow canvas.
    const tb = layoutDagre(nodes, edges, { rankdir: "TB", nodesep: 80, ranksep: 160 });
    const lr = layoutDagre(nodes, edges, { rankdir: "LR", nodesep: 80, ranksep: 160 });
    const preferred = prefer === "TB" ? tb : lr;
    const alternate = prefer === "TB" ? lr : tb;
    laid = (fitScaleOf(alternate.nodes) > fitScaleOf(preferred.nodes) * 1.35 ? alternate : preferred) as typeof laid;
  }
  const outEdges = attachPoints(edges, laid.points);
  // De-overlap the connector labels (identity pills etc.) so they never stack on this graph view.
  packBandedLabels(laid.nodes, outEdges);
  return { nodes: laid.nodes, edges: outEdges, fit: true };
}

const PREFER: Partial<Record<string, "TB" | "LR">> = {
  planTraceability: "LR",
  capabilityResponsibility: "LR",
  technologyTraceability: "LR",
  uxMap: "LR",
  // Flows and sequences read top-to-bottom by default; layoutGraph flips to LR only if a given
  // flow is much wider-than-tall friendly (e.g. a heavily branched dispatch flow).
  dataFlow: "TB",
  runtimeSequence: "TB",
  dataModel: "LR",
  focusedComponentDetail: "TB",
  deployment: "TB",
};

export function computeLayout(
  payload: ModelPayload,
  view: ViewEntry,
  subjectId?: string | null,
  options?: { presentation?: PresentationConfig; trials?: number; seed?: number },
): LayoutResult {
  PRESENTATION = options?.presentation;
  const trials = Math.max(1, options?.trials ?? trialsFor(view.kind));
  const seed = (options?.seed ?? 1) >>> 0;

  const run = (): LayoutResult => {
    switch (view.kind) {
      case "solutionContext":
        return layoutContext(payload, view);
      case "solutionOverview":
        return layoutCategoryLanes(payload, view);
      case "planTraceability":
        return layoutTraceMap(payload, view, subjectId);
      case "technologyTraceability":
        return layoutTechTrace(payload, view);
      case "securityBoundary":
        return layoutBoundaries(payload, view);
      case "logicDeterminism":
        return layoutLogic(payload, view);
      case "capabilityResponsibility":
        return layoutRaci(payload, view);
      case "dataverseErd":
      case "dataModel":
        return view.kind === "dataverseErd" ? layoutErd(payload, view) : layoutGraph(payload, view, "LR");
      case "scenarioStoryboard":
        return layoutJourney(payload, view);
      default:
        return layoutGraph(payload, view, PREFER[view.kind] ?? "TB");
    }
  };

  // Monte-Carlo search: trial 0 is the deterministic baseline (so the result is never worse than the
  // previous behaviour); trials 1..N-1 are random restarts. Keep the lowest-scoring arrangement —
  // least node overlap, fewest connectors through boxes, fewest crossings and label collisions, and
  // the shortest total connector length.
  let best: LayoutResult | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < trials; i++) {
    EXPLORE = i > 0;
    RNG = mulberry32((Math.imul(seed, 0x9e3779b1) ^ (i + 1)) >>> 0);
    const result = run();
    const s = scoreLayout(result.nodes, result.edges).score;
    if (s < bestScore) {
      bestScore = s;
      best = result;
    }
  }
  EXPLORE = false;
  return best!;
}

// How many Monte-Carlo restarts to try per view kind. Subject-driven or structurally-fixed layouts
// (the radial trace map) gain nothing from restarts, so they run once; the graph, banded and column
// views benefit from exploring alternative orderings and dagre configurations.
function trialsFor(kind: string): number {
  switch (kind) {
    case "planTraceability":
      return 1;
    case "solutionContext":
      return 8;
    case "scenarioStoryboard":
      return 8;
    default:
      return 12;
  }
}
