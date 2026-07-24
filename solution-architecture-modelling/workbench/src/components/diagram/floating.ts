import { Position, type Node, internalsSymbol } from "reactflow";

// Floating-edge geometry (adapted from the React Flow floating-edges example). Computes the point
// where a straight line between two node centres crosses the border of a node, so edges leave and
// enter boxes cleanly from whichever side faces the other node — essential for lane/boundary
// layouts where edges run in every direction.

// The visible icon chip (64px glyph + 2px border) sits centred at the TOP of the icon node's larger
// layout footprint (which reserves room for the label beneath). Edges must attach to this chip, not
// the invisible footprint border, or they appear to stop in empty space beside the icon.
const ICON_CHIP = 68;

// The rectangle an edge should actually attach to: the centred chip for icon nodes, the full box for
// every other node type.
function connectRect(node: Node): { x: number; y: number; w: number; h: number } {
  const abs = (node as any)[internalsSymbol]?.positionAbsolute ?? node.positionAbsolute ?? node.position;
  const w = (node.width ?? 1) as number;
  const h = (node.height ?? 1) as number;
  if (node.type === "icon") {
    const side = Math.min(ICON_CHIP, w, h);
    return { x: abs.x + (w - side) / 2, y: abs.y + 1, w: side, h: side };
  }
  return { x: abs.x, y: abs.y, w, h };
}

function nodeCenter(node: Node): { x: number; y: number; w: number; h: number } {
  const r = connectRect(node);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h };
}

function getNodeIntersection(node: Node, other: Node): { x: number; y: number } {
  const { x: x2, y: y2, w, h } = nodeCenter(node);
  const { x: x1, y: y1 } = nodeCenter(other);
  const hw = w / 2;
  const hh = h / 2;
  const xx1 = (x1 - x2) / (2 * hw) - (y1 - y2) / (2 * hh);
  const yy1 = (x1 - x2) / (2 * hw) + (y1 - y2) / (2 * hh);
  const a = 1 / (Math.abs(xx1) + Math.abs(yy1) || 1);
  const xx3 = a * xx1;
  const yy3 = a * yy1;
  const x = hw * (xx3 + yy3) + x2;
  const y = hh * (-xx3 + yy3) + y2;
  return { x, y };
}

function edgePosition(node: Node, point: { x: number; y: number }): Position {
  const r = connectRect(node);
  const px = Math.round(point.x);
  const py = Math.round(point.y);
  const nx = Math.round(r.x);
  const ny = Math.round(r.y);
  if (px <= nx + 1) return Position.Left;
  if (px >= nx + r.w - 1) return Position.Right;
  if (py <= ny + 1) return Position.Top;
  if (py >= ny + r.h - 1) return Position.Bottom;
  return Position.Top;
}

export interface EdgeParams {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  sourcePos: Position;
  targetPos: Position;
}

export function getEdgeParams(source: Node, target: Node): EdgeParams {
  const sourceIntersection = getNodeIntersection(source, target);
  const targetIntersection = getNodeIntersection(target, source);
  return {
    sx: sourceIntersection.x,
    sy: sourceIntersection.y,
    tx: targetIntersection.x,
    ty: targetIntersection.y,
    sourcePos: edgePosition(source, sourceIntersection),
    targetPos: edgePosition(target, targetIntersection),
  };
}

// The point on a node's attach-rect border along the ray from its centre toward `toward`. Used to
// pull dagre's routed bend-points (which end on the invisible footprint border) in to the visible
// icon chip so routed connectors also touch the node.
export function clipToChip(node: Node, toward: { x: number; y: number }): { x: number; y: number } {
  const { x: cx, y: cy, w, h } = nodeCenter(node);
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const hw = w / 2;
  const hh = h / 2;
  const scale = 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh);
  return { x: cx + dx * scale, y: cy + dy * scale };
}
