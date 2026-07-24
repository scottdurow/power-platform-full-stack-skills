import type { Node, Edge } from "reactflow";
import type { WBNodeData, WBEdgeData } from "../layout";

// Decorate nodes/edges with dim/active/selected flags for a given "lit" record set (everything
// related to the current filter/selection) and the "seed" records (the filter/selection itself).
// Lit nodes stay fully visible; everything else dims. Seed nodes get extra emphasis and the
// selected record gets the accent ring. When there is no focus, nothing dims.
export function applyHighlight(
  nodes: Node<WBNodeData>[],
  edges: Edge<WBEdgeData>[],
  litSet: Set<string>,
  seedSet: Set<string>,
  selectedRecordId: string | null,
): { nodes: Node<WBNodeData>[]; edges: Edge<WBEdgeData>[] } {
  const hasFocus = litSet.size > 0;

  const traceSetOf = (node: Node<WBNodeData>): string[] => {
    const ids = node.data?.traceIds ?? [];
    const rec = node.data?.recordId;
    return rec ? [rec, ...ids] : ids;
  };
  const isContainer = (node: Node<WBNodeData>) => node.type === "container";

  const litNodeIds = new Set<string>();
  if (hasFocus) {
    for (const node of nodes) {
      if (isContainer(node)) continue;
      if (traceSetOf(node).some((id) => litSet.has(id))) litNodeIds.add(node.id);
    }
  }

  // If the current focus lights up nothing in THIS view, don't dim anything — a fully dimmed
  // diagram reads as broken. Show the view normally until the focus becomes relevant here.
  const focusInView = litNodeIds.size > 0;

  // Follow-on edges point to "possible next steps": keep the neighbour softly lit (not dimmed) and
  // the dotted edge visible whenever one end is focused, so selecting a scenario reveals what can
  // follow it even though the next scenario is not in the reference-related set.
  const softLit = new Set<string>();
  if (focusInView) {
    for (const edge of edges) {
      if (edge.type !== "followon") continue;
      if (litNodeIds.has(edge.source)) softLit.add(edge.target);
      if (litNodeIds.has(edge.target)) softLit.add(edge.source);
    }
  }

  const outNodes = nodes.map((node) => {
    if (isContainer(node)) {
      return { ...node, data: { ...node.data, dim: false, active: false, selected: false } };
    }
    const lit = litNodeIds.has(node.id);
    const soft = softLit.has(node.id);
    const seed = focusInView && traceSetOf(node).some((id) => seedSet.has(id));
    const selected = selectedRecordId != null && node.data?.recordId === selectedRecordId;
    return {
      ...node,
      data: {
        ...node.data,
        dim: focusInView && !lit && !soft,
        active: seed,
        selected,
      },
    };
  });

  const outEdges = edges.map((edge) => {
    const bothLit = litNodeIds.has(edge.source) && litNodeIds.has(edge.target);
    const followVisible = edge.type === "followon" && (litNodeIds.has(edge.source) || litNodeIds.has(edge.target));
    return { ...edge, data: { ...(edge.data ?? {}), dim: focusInView && !bothLit && !followVisible, active: focusInView && (bothLit || followVisible) } };
  });

  return { nodes: outNodes, edges: outEdges };
}
