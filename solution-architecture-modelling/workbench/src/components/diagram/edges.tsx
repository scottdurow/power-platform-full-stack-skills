import { useMemo } from "react";
import {
  useStore,
  getBezierPath,
  getSmoothStepPath,
  EdgeLabelRenderer,
  BaseEdge,
  MarkerType,
  type EdgeProps,
} from "reactflow";
import { getEdgeParams, clipToChip } from "./floating";
import type { WBEdgeData } from "../../layout";

interface EdgeStyleSpec {
  color: string;
  dashed?: boolean;
  width?: number;
}

const EDGE_STYLES: Record<string, EdgeStyleSpec> = {
  wire: { color: "#7d8ba0" },
  identity: { color: "#ff6f91", dashed: true, width: 2 },
  undocumented: { color: "#ff8a5c", dashed: true, width: 2 },
  guard: { color: "#4fd3a5", width: 2.2 },
  evaluation: { color: "#c7d24f", dashed: true },
  then: { color: "#67c7d6", width: 2 },
  branch: { color: "#f2b45e", width: 2 },
  followon: { color: "#f2b45e", dashed: true, width: 2 },
  traceOut: { color: "#5fa8ff", width: 1.8 },
  traceIn: { color: "#f2b45e", width: 1.8 },
  erd: { color: "#4fd3a5", width: 1.8 },
};

// How an effective identity is presented across a trust boundary — shown as a coloured chip on the
// crossing so the data-flow view reads the security story at a glance.
const PRINCIPAL_META: Record<string, { label: string; color: string }> = {
  principal: { label: "Security principal", color: "#5fa8ff" },
  obo: { label: "On-behalf-of", color: "#f2b45e" },
  service: { label: "Service account", color: "#b98bff" },
};

// The finer auth type surfaced at a crossing (how the caller re-authenticates across the boundary).
const AUTH_META: Record<string, { label: string; color: string }> = {
  "user-code": { label: "Access code", color: "#5fa8ff" },
  "user-password": { label: "Password", color: "#5fa8ff" },
  obo: { label: "On-behalf-of", color: "#f2b45e" },
  "service-principal": { label: "Service principal", color: "#b98bff" },
  "service-account": { label: "Service account", color: "#8fd3c3" },
  user: { label: "User", color: "#5fa8ff" },
};

// Draw an SVG path through routed bend-points with softened corners so connectors read as clean
// channels rather than sharp zig-zags.
function roundedPolyline(pts: { x: number; y: number }[], r: number): string {
  if (pts.length < 2) return "";
  if (pts.length === 2) return `M${pts[0].x},${pts[0].y} L${pts[1].x},${pts[1].y}`;
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const l1 = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
    const l2 = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
    const r1 = Math.min(r, l1 / 2);
    const r2 = Math.min(r, l2 / 2);
    const a = { x: p1.x - ((p1.x - p0.x) / l1) * r1, y: p1.y - ((p1.y - p0.y) / l1) * r1 };
    const b = { x: p1.x + ((p2.x - p1.x) / l2) * r2, y: p1.y + ((p2.y - p1.y) / l2) * r2 };
    d += ` L${a.x},${a.y} Q${p1.x},${p1.y} ${b.x},${b.y}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${last.x},${last.y}`;
  return d;
}

export function FloatingEdge(props: EdgeProps<WBEdgeData> & { variant?: string }) {
  const { id, source, target, markerEnd, label, data, variant } = props;
  const sourceNode = useStore((s) => s.nodeInternals.get(source));
  const targetNode = useStore((s) => s.nodeInternals.get(target));

  const geometry = useMemo(() => {
    if (!sourceNode || !targetNode) return null;
    const { sx, sy, tx, ty, sourcePos, targetPos } = getEdgeParams(sourceNode, targetNode);
    // Prefer the routed bend-points computed by the layout (dagre) — they hug the channels between
    // boxes so the connector never cuts through an unrelated node. Fall back to orthogonal
    // smooth-step for banded/columnar views, and gentle curves for the radial trace map.
    const routed = data?.points && data.points.length >= 2 ? data.points : null;
    if (routed) {
      // dagre's routed bend-points end on the invisible footprint border; pull the two ends in to
      // the visible icon chip (no-op for box nodes) so the connector actually touches the node.
      const mids = routed.slice(1, -1);
      const src = clipToChip(sourceNode, routed[1] ?? routed[routed.length - 1]);
      const tgt = clipToChip(targetNode, routed[routed.length - 2] ?? routed[0]);
      const poly = [src, ...mids, tgt];
      const mid = poly[Math.floor(poly.length / 2)];
      return { path: roundedPolyline(poly, 12), labelX: data?.labelPos?.x ?? mid.x, labelY: data?.labelPos?.y ?? mid.y, sx: src.x, sy: src.y, tx: tgt.x, ty: tgt.y };
    }
    const curved = variant === "traceOut" || variant === "traceIn";
    const [path, labelX, labelY] = curved
      ? getBezierPath({
          sourceX: sx,
          sourceY: sy,
          targetX: tx,
          targetY: ty,
          sourcePosition: sourcePos,
          targetPosition: targetPos,
          curvature: 0.22,
        })
      : getSmoothStepPath({
          sourceX: sx,
          sourceY: sy,
          targetX: tx,
          targetY: ty,
          sourcePosition: sourcePos,
          targetPosition: targetPos,
          borderRadius: 10,
        });
    return { path, labelX: data?.labelPos?.x ?? labelX, labelY: data?.labelPos?.y ?? labelY, sx, sy, tx, ty };
  }, [sourceNode, targetNode, variant, data?.points, data?.labelPos]);

  if (!geometry) return null;

  const spec = EDGE_STYLES[variant ?? "wire"] ?? EDGE_STYLES.wire;
  const dim = data?.dim;
  const active = data?.active;
  const opacity = dim ? 0.12 : 1;
  const strokeWidth = (spec.width ?? 1.5) + (active ? 1 : 0);
  const idChange = data?.identityChange;
  const isCrossing = variant === "identity" || variant === "undocumented";
  const pMeta =
    idChange === "undocumented"
      ? { label: "Undocumented crossing", color: "#ff8a5c" }
      : AUTH_META[data?.authKind ?? ""] ?? PRINCIPAL_META[data?.principalKind ?? ""] ?? { label: "Boundary crossing", color: spec.color };

  // ERD cardinality badges (1 / ∞) rendered just inside each endpoint.
  const cardBadges: JSX.Element[] = [];
  if (variant === "erd" && !dim && (data?.sourceCard || data?.targetCard)) {
    const { sx, sy, tx, ty } = geometry;
    const dx = tx - sx;
    const dy = ty - sy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const off = 16;
    const badge = (key: string, x: number, y: number, sym?: string) => {
      if (!sym) return;
      cardBadges.push(
        <div
          key={key}
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
            pointerEvents: "none",
            width: 17,
            height: 17,
            borderRadius: "50%",
            background: "rgba(14,18,26,0.95)",
            border: `1.4px solid ${spec.color}`,
            color: spec.color,
            fontSize: sym === "\u221e" ? 12 : 10,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity,
          }}
        >
          {sym}
        </div>,
      );
    };
    badge("s", sx + ux * off, sy + uy * off, data?.sourceCard);
    badge("t", tx - ux * off, ty - uy * off, data?.targetCard);
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={geometry.path}
        markerEnd={markerEnd as any}
        style={{
          stroke: spec.color,
          strokeWidth,
          strokeDasharray: spec.dashed ? "6 5" : undefined,
          opacity,
          transition: "opacity 160ms ease, stroke-width 160ms ease",
        }}
      />
      {cardBadges.length ? <EdgeLabelRenderer>{cardBadges}</EdgeLabelRenderer> : null}
      {isCrossing && !dim ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${geometry.labelX}px, ${geometry.labelY}px)`,
              pointerEvents: "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
              padding: "3px 8px",
              borderRadius: 7,
              fontSize: 10,
              lineHeight: 1.25,
              maxWidth: 224,
              textAlign: "center",
              background: "rgba(14,18,26,0.94)",
              border: `1px solid ${pMeta.color}`,
              boxShadow: `0 0 0 1px ${pMeta.color}22`,
              opacity,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontWeight: 700, color: pMeta.color, flexWrap: "wrap", justifyContent: "center" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: pMeta.color, flexShrink: 0 }} />
              <span style={{ letterSpacing: "0.04em", textTransform: "uppercase", fontSize: 9 }}>{pMeta.label}</span>
              {data?.privileged ? (
                <span
                  title="Privileged access via an API"
                  style={{ color: "#ffb454", fontSize: 8.5, fontWeight: 800, letterSpacing: "0.03em", border: "1px solid #ffb45455", borderRadius: 4, padding: "0 3px" }}
                >
                  PRIV
                </span>
              ) : null}
              {data?.boundaryCrossed ? (
                <span style={{ color: "#9fb0c2", fontWeight: 500 }}>{"\u2192"} {data.boundaryCrossed}</span>
              ) : null}
            </div>
            {data?.identityLabel ? (
              <div
                style={{
                  color: "#cdd7e4",
                  fontWeight: 500,
                  maxWidth: 212,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {data.identityLabel}
              </div>
            ) : null}
            {data?.authMethod || data?.authzRole || data?.authzModel ? (
              <div
                style={{
                  color: "#8b9bb0",
                  fontWeight: 500,
                  fontSize: 9,
                  maxWidth: 212,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {[data.authMethod, data.authzRole || data.authzModel].filter(Boolean).join("  \u00b7  ")}
              </div>
            ) : null}
          </div>
        </EdgeLabelRenderer>
      ) : label && !dim ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${geometry.labelX}px, ${geometry.labelY}px)`,
              pointerEvents: "none",
              padding: "2px 7px",
              borderRadius: 6,
              fontSize: 10.5,
              lineHeight: 1.25,
              maxWidth: 170,
              textAlign: "center",
              background: "rgba(16,20,28,0.9)",
              color: active ? "#e7edf5" : "#aeb9c8",
              border: `1px solid ${spec.color}55`,
              fontWeight: active ? 600 : 500,
            }}
          >
            {String(label)}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
}

export const edgeTypes = {
  wire: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="wire" />,
  identity: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="identity" />,
  undocumented: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="undocumented" />,
  guard: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="guard" />,
  evaluation: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="evaluation" />,
  then: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="then" />,
  branch: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="branch" />,
  followon: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="followon" />,
  traceOut: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="traceOut" />,
  traceIn: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="traceIn" />,
  erd: (p: EdgeProps<WBEdgeData>) => <FloatingEdge {...p} variant="erd" />,
};

export const defaultMarker = { type: MarkerType.ArrowClosed, width: 16, height: 16 };
