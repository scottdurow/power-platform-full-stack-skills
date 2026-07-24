// Monte-Carlo layout search support: a deterministic PRNG, an in-place shuffle, and a headless
// layout scorer. computeLayout runs a strategy several times from different random restarts and
// keeps the arrangement with the lowest score — least box/icon overlap, fewest connectors through
// boxes, fewest line crossings, fewest connector-label collisions, and the shortest total connector
// length. The scorer mirrors the geometry of the layout-quality regression test so the search
// optimises exactly the metric the test guards.
import type { Node, Edge } from "reactflow";
import { ENTITY_W, ENTITY_H } from "./containers";

// mulberry32 — a tiny, fast, fully deterministic PRNG. Seeding it makes the Monte-Carlo search
// reproducible (same seed → same layout), which keeps the regression test stable.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher–Yates shuffle in place, driven by a seeded RNG.
export function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Pt {
  x: number;
  y: number;
}

function dir(a: Pt, b: Pt, c: Pt): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
function segCross(p1: Pt, p2: Pt, p3: Pt, p4: Pt): boolean {
  const d1 = dir(p3, p4, p1);
  const d2 = dir(p3, p4, p2);
  const d3 = dir(p1, p2, p3);
  const d4 = dir(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function segRect(p1: Pt, p2: Pt, r: Rect): boolean {
  const minX = r.x;
  const maxX = r.x + r.w;
  const minY = r.y;
  const maxY = r.y + r.h;
  const inside = (p: Pt) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
  if (inside(p1) || inside(p2)) return true;
  const c = [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
  ];
  for (let i = 0; i < 4; i++) if (segCross(p1, p2, c[i], c[(i + 1) % 4])) return true;
  return false;
}
function rectOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// Estimate the rendered size of a connector's label so the layout can reserve room for it and score
// its collisions. Two very different labels exist (see components/diagram/edges.tsx):
//   * IDENTITY / boundary-crossing PILL — a multi-line box (coloured principal label + "-> boundary"
//     header, optional effective-identity line), up to ~210px wide and 2-3 lines tall. This is by
//     far the biggest label and is built from data.principalKind/boundaryCrossed/identityLabel, so
//     it must NOT be estimated from edge.label (which is usually empty for these edges).
//   * PLAIN text label — a small pill (maxWidth 170), one or two wrapped lines.
// Returns null when the connector has no visible label.
export function estimateLabelSize(edge: Edge<any>): { w: number; h: number } | null {
  const type = edge.type as string | undefined;
  const d: any = edge.data ?? {};
  const isCrossing =
    type === "identity" ||
    type === "undocumented" ||
    Boolean(d.identityChange || d.principalKind || d.boundaryCrossed || d.identityLabel);
  if (isCrossing) {
    const AUTH_LABELS: Record<string, string> = {
      "user-code": "Access code", "user-password": "Password", obo: "On-behalf-of",
      "service-principal": "Service principal", "service-account": "Service account", user: "User",
    };
    const principal =
      d.identityChange === "undocumented"
        ? "Undocumented crossing"
        : AUTH_LABELS[d.authKind]
          ?? (d.principalKind === "principal"
            ? "Security principal"
            : d.principalKind === "obo"
              ? "On-behalf-of"
              : d.principalKind === "service"
                ? "Service account"
                : "Boundary crossing");
    const row1 = principal + (typeof d.boundaryCrossed === "string" ? " \u2192 " + d.boundaryCrossed : "") + (d.privileged ? " \u25cf priv" : "");
    const row2 = typeof d.identityLabel === "string" ? d.identityLabel : "";
    const row3 = [d.authMethod, d.authzRole || d.authzModel].filter((s: unknown) => typeof s === "string" && s).join(" \u00b7 ");
    const CONTENT_W = 208; // pill maxWidth 224 minus padding/border
    const CH = 5.3; // ~ fontSize 9-10 average glyph width
    const lines1 = Math.max(1, Math.ceil((row1.length * CH) / CONTENT_W));
    const lines2 = row2 ? 1 : 0; // the identity line is a single clipped line
    const lines3 = row3 ? 1 : 0; // the method / RBAC line is a single clipped line
    const h = Math.min(66, 10 + (lines1 + lines2 + lines3) * 13);
    const natW = Math.max(row1.length, row2.length, row3.length) * CH + 16;
    const w = Math.min(224, Math.max(80, natW));
    return { w, h };
  }
  const text = typeof edge.label === "string" ? edge.label : "";
  if (!text.trim()) return null;
  const CONTENT_W = 156; // plain label maxWidth 170 minus padding
  const CH = 5.6; // ~ fontSize 10.5 average glyph width
  const lines = Math.max(1, Math.ceil((text.length * CH) / CONTENT_W));
  const w = Math.min(170, Math.max(20, text.length * CH + 14));
  const h = 6 + lines * 13;
  return { w, h };
}

export interface LayoutScore {
  overlap: number;
  through: number;
  cross: number;
  labelHits: number;
  length: number;
  score: number;
}

// Weights ordered so node overlap (a hard invariant) dominates, then connectors running through
// boxes (they obscure box content — the worst readability sin), then line crossings, then
// connector-label collisions (the big identity/boundary-crossing pills matter a lot here), with
// total connector length as the final tiebreaker. The strong separation means the search never
// trades a crossing away for a shorter edge or a label nudge, so the regression budget is protected
// while labels and length are still minimised among otherwise-equal layouts.
const W_OVERLAP = 1e7;
const W_THROUGH = 9000;
const W_CROSS = 5000;
const W_LABEL = 700;
const W_LENGTH = 0.04;

// Score a laid-out view. Lower is better. Children of a container node are offset by the container's
// absolute position (matching how the diagram renders and how the regression test measures).
export function scoreLayout(nodes: Node<any>[], edges: Edge<any>[]): LayoutScore {
  const contPos = new Map<string, Pt>();
  for (const n of nodes) if (n.type === "container") contPos.set(n.id, n.position);
  const boxes = new Map<string, Rect>();
  for (const n of nodes) {
    if (n.type === "container") continue;
    const p = n.parentNode ? contPos.get(n.parentNode) : { x: 0, y: 0 };
    const w = ((n.width as number) ?? (n.style?.width as number) ?? ENTITY_W) as number;
    const h = ((n.height as number) ?? (n.style?.height as number) ?? ENTITY_H) as number;
    boxes.set(n.id, { x: (p?.x ?? 0) + n.position.x, y: (p?.y ?? 0) + n.position.y, w, h });
  }
  const ids = [...boxes.keys()];

  let overlap = 0;
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++)
      if (rectOverlap(boxes.get(ids[i])!, boxes.get(ids[j])!)) overlap++;

  const polys: { pts: Pt[]; s: string; t: string; label?: Rect }[] = [];
  for (const e of edges) {
    const a = boxes.get(e.source);
    const b = boxes.get(e.target);
    if (!a || !b) continue;
    const routed = (e.data?.points as Pt[] | undefined) ?? [];
    const pts =
      routed.length >= 2
        ? routed
        : [
            { x: a.x + a.w / 2, y: a.y + a.h / 2 },
            { x: b.x + b.w / 2, y: b.y + b.h / 2 },
          ];
    let label: Rect | undefined;
    const size = estimateLabelSize(e);
    if (size) {
      // Use the edge's explicit label anchor when the layout packed one (columnar views); otherwise
      // the path midpoint.
      const lp = (e.data as any)?.labelPos as { x: number; y: number } | undefined;
      let cx: number;
      let cy: number;
      if (lp) {
        cx = lp.x;
        cy = lp.y;
      } else {
        const mi = Math.floor((pts.length - 1) / 2);
        const m = pts[mi];
        const n2 = pts[mi + 1] ?? m;
        cx = (m.x + n2.x) / 2;
        cy = (m.y + n2.y) / 2;
      }
      label = { x: cx - size.w / 2, y: cy - size.h / 2, w: size.w, h: size.h };
    }
    polys.push({ pts, s: e.source, t: e.target, label });
  }

  let through = 0;
  let length = 0;
  for (const pl of polys) {
    for (let k = 0; k < pl.pts.length - 1; k++)
      length += Math.hypot(pl.pts[k + 1].x - pl.pts[k].x, pl.pts[k + 1].y - pl.pts[k].y);
    for (const id of ids) {
      if (id === pl.s || id === pl.t) continue;
      const r = boxes.get(id)!;
      for (let k = 0; k < pl.pts.length - 1; k++)
        if (segRect(pl.pts[k], pl.pts[k + 1], r)) {
          through++;
          break;
        }
    }
  }

  let cross = 0;
  for (let i = 0; i < polys.length; i++)
    for (let j = i + 1; j < polys.length; j++) {
      const s = polys[i];
      const t = polys[j];
      if (s.s === t.s || s.s === t.t || s.t === t.s || s.t === t.t) continue;
      let hit = false;
      for (let a = 0; a < s.pts.length - 1 && !hit; a++)
        for (let b = 0; b < t.pts.length - 1 && !hit; b++)
          if (segCross(s.pts[a], s.pts[a + 1], t.pts[b], t.pts[b + 1])) hit = true;
      if (hit) cross++;
    }

  let labelHits = 0;
  const labeled = polys.filter((p) => p.label);
  for (const pl of labeled) {
    for (const id of ids) {
      if (id === pl.s || id === pl.t) continue;
      if (rectOverlap(pl.label!, boxes.get(id)!)) labelHits++;
    }
  }
  for (let i = 0; i < labeled.length; i++)
    for (let j = i + 1; j < labeled.length; j++)
      if (rectOverlap(labeled[i].label!, labeled[j].label!)) labelHits++;

  const score =
    overlap * W_OVERLAP + through * W_THROUGH + cross * W_CROSS + labelHits * W_LABEL + length * W_LENGTH;
  return { overlap, through, cross, labelHits, length, score };
}
