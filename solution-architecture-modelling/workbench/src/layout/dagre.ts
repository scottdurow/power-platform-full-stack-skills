import dagre from "@dagrejs/dagre";
import type { Node, Edge } from "reactflow";
import { estimateLabelSize } from "./optimize";

export interface DagreOptions {
  rankdir?: "TB" | "LR" | "BT" | "RL";
  nodesep?: number;
  ranksep?: number;
  marginx?: number;
  marginy?: number;
  align?: "UL" | "UR" | "DL" | "DR";
  // Dagre's rank-assignment algorithm. Different rankers pack chains and trees differently, so the
  // Monte-Carlo layout search tries several and keeps the best-scoring result.
  ranker?: "network-simplex" | "tight-tree" | "longest-path";
  // When set, reserve space for each connector's label so dagre routes edges through a clear channel
  // for the label instead of letting labels land on top of the boxes.
  edgeLabels?: boolean;
}

// Layered graph layout. Every node must already carry an explicit width/height (measured or fixed)
// so positions are deterministic and never overlap. Returns nodes with top-left positions that
// React Flow expects (dagre centres nodes, so we subtract half the size).
export function layoutDagre(
  nodes: Node[],
  edges: Edge[],
  options: DagreOptions = {},
): { nodes: Node[]; points: Record<string, { x: number; y: number }[]> } {
  const g = new dagre.graphlib.Graph({ multigraph: true, compound: true });
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: options.rankdir ?? "TB",
    nodesep: options.nodesep ?? 60,
    ranksep: options.ranksep ?? 90,
    marginx: options.marginx ?? 24,
    marginy: options.marginy ?? 24,
    align: options.align,
    ranker: options.ranker ?? "network-simplex",
  });

  for (const node of nodes) {
    g.setNode(node.id, {
      width: (node.width as number) ?? (node.style?.width as number) ?? 240,
      height: (node.height as number) ?? (node.style?.height as number) ?? 90,
    });
  }
  for (const edge of edges) {
    // Skip edges whose endpoints are not in this graph slice.
    if (!nodes.some((n) => n.id === edge.source) || !nodes.some((n) => n.id === edge.target)) continue;
    // Optionally reserve space for the connector label so dagre keeps a clear channel for it (fewer
    // label-on-box collisions). The reserved box mirrors the actual rendered label — including the
    // large multi-line identity / boundary-crossing pills, which are estimated from the edge data,
    // not edge.label.
    let labelAttrs: Record<string, unknown> = {};
    if (options.edgeLabels) {
      const size = estimateLabelSize(edge);
      if (size) labelAttrs = { width: size.w, height: size.h, labelpos: "c" };
    }
    g.setEdge(edge.source, edge.target, labelAttrs, edge.id);
  }

  dagre.layout(g);

  // Dagre routes each edge with bend points that hug the channels between node boxes; capture them
  // so the edge renderer can draw a clean routed polyline instead of a straight line that cuts
  // through intervening boxes.
  const points: Record<string, { x: number; y: number }[]> = {};
  for (const edge of edges) {
    if (!nodes.some((n) => n.id === edge.source) || !nodes.some((n) => n.id === edge.target)) continue;
    const de = g.edge(edge.source, edge.target, edge.id) as { points?: { x: number; y: number }[] } | undefined;
    if (de?.points && de.points.length >= 2) points[edge.id] = de.points.map((p) => ({ x: p.x, y: p.y }));
  }

  const laidNodes = nodes.map((node) => {
    const laid = g.node(node.id);
    const width = (node.width as number) ?? 240;
    const height = (node.height as number) ?? 90;
    return {
      ...node,
      position: { x: (laid?.x ?? 0) - width / 2, y: (laid?.y ?? 0) - height / 2 },
    };
  });
  return { nodes: laidNodes, points };
}
