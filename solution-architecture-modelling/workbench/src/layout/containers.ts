import type { Node } from "reactflow";

// Fixed sizing for the generic entity node so layout is deterministic and never overlaps.
export const ENTITY_W = 240;
export const ENTITY_H = 88;

// Compact footprint for icon-style nodes (large type glyph + label, no box) so the auto-layout can
// pack them much tighter than a wide labelled box.
export const ICON_W = 150;
export const ICON_H = 108;

export interface ContainerSpec {
  id: string;
  label: string;
  color: string;
  childIds: string[];
  subtitle?: string;
}

interface PackOptions {
  mode: "stack" | "grid"; // stack = full-width lanes top->bottom; grid = boundary boxes flowed L->R
  childW?: number;
  childH?: number;
  maxColsPerContainer?: number;
  containerGap?: number;
  gridColumns?: number; // for mode=grid: how many containers per row
}

export const PAD_X = 18;
export const HEADER_H = 40;
export const PAD_BOTTOM = 18;
const GAP_X = 40;
const GAP_Y = 36;

export interface PackedContainer {
  spec: ContainerSpec;
  x: number;
  y: number;
  width: number;
  height: number;
  childPositions: Record<string, { x: number; y: number }>; // relative to container
}

// Arrange containers and their children. Children flow into a grid inside each container; the
// containers themselves either stack vertically (lanes) or flow into a grid (boundaries).
export function packContainers(specs: ContainerSpec[], options: PackOptions): PackedContainer[] {
  const childW = options.childW ?? ENTITY_W;
  const childH = options.childH ?? ENTITY_H;
  const containerGap = options.containerGap ?? 40;

  const sized: PackedContainer[] = specs.map((spec) => {
    const count = Math.max(spec.childIds.length, 1);
    const maxCols =
      options.mode === "stack"
        ? Math.min(options.maxColsPerContainer ?? 5, Math.max(count, 1))
        : Math.min(options.maxColsPerContainer ?? 4, Math.max(Math.ceil(Math.sqrt(count)), 1));
    const cols = Math.max(1, Math.min(maxCols, count));
    const rows = Math.ceil(count / cols);
    const width = PAD_X * 2 + cols * childW + (cols - 1) * GAP_X;
    const height = HEADER_H + PAD_BOTTOM + rows * childH + (rows - 1) * GAP_Y;
    const childPositions: Record<string, { x: number; y: number }> = {};
    spec.childIds.forEach((childId, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      childPositions[childId] = {
        x: PAD_X + col * (childW + GAP_X),
        y: HEADER_H + row * (childH + GAP_Y),
      };
    });
    return { spec, x: 0, y: 0, width, height, childPositions };
  });

  if (options.mode === "stack") {
    const maxWidth = Math.max(...sized.map((c) => c.width), childW);
    let y = 0;
    for (const container of sized) {
      container.x = 0;
      container.y = y;
      container.width = maxWidth; // uniform lane width for a tidy stack
      y += container.height + containerGap;
    }
  } else {
    const columns = options.gridColumns ?? 3;
    const colWidths: number[] = [];
    const rowHeights: number[] = [];
    sized.forEach((container, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      colWidths[col] = Math.max(colWidths[col] ?? 0, container.width);
      rowHeights[row] = Math.max(rowHeights[row] ?? 0, container.height);
    });
    const colX: number[] = [];
    let x = 0;
    for (let c = 0; c < columns; c++) {
      colX[c] = x;
      x += (colWidths[c] ?? 0) + containerGap;
    }
    const rowY: number[] = [];
    let yy = 0;
    for (let r = 0; r < rowHeights.length; r++) {
      rowY[r] = yy;
      yy += (rowHeights[r] ?? 0) + containerGap;
    }
    sized.forEach((container, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      container.x = colX[col] ?? 0;
      container.y = rowY[row] ?? 0;
    });
  }

  return sized;
}

// Lay out containers as side-by-side columns, each holding a single vertical stack of children.
// Used for swimlane views (e.g. deterministic/probabilistic logic lanes).
export function packColumns(
  specs: ContainerSpec[],
  opts: { childW?: number; childH?: number; containerGap?: number } = {},
): PackedContainer[] {
  const childW = opts.childW ?? ENTITY_W;
  const childH = opts.childH ?? ENTITY_H;
  const gap = opts.containerGap ?? 48;
  const packed: PackedContainer[] = [];
  let x = 0;
  for (const spec of specs) {
    const count = Math.max(spec.childIds.length, 1);
    const width = PAD_X * 2 + childW;
    const height = HEADER_H + PAD_BOTTOM + count * childH + Math.max(0, count - 1) * GAP_Y;
    const childPositions: Record<string, { x: number; y: number }> = {};
    spec.childIds.forEach((childId, index) => {
      childPositions[childId] = { x: PAD_X, y: HEADER_H + index * (childH + GAP_Y) };
    });
    packed.push({ spec, x, y: 0, width, height, childPositions });
    x += width + gap;
  }
  return packed;
}

// Turn packed containers into React Flow nodes: one container (group) node + child nodes with
// parentNode set and positions relative to the container.
export function containersToNodes(
  packed: PackedContainer[],
  makeChild: (childId: string, parentId: string) => Node | null,
): Node[] {
  const nodes: Node[] = [];
  for (const container of packed) {
    nodes.push({
      id: container.spec.id,
      type: "container",
      position: { x: container.x, y: container.y },
      data: {
        label: container.spec.label,
        subtitle: container.spec.subtitle,
        color: container.spec.color,
      },
      width: container.width,
      height: container.height,
      style: { width: container.width, height: container.height },
      selectable: false,
      draggable: false,
      zIndex: 0,
    });
    for (const childId of container.spec.childIds) {
      const child = makeChild(childId, container.spec.id);
      if (!child) continue;
      const rel = container.childPositions[childId] ?? { x: PAD_X, y: HEADER_H };
      nodes.push({
        ...child,
        position: rel,
        parentNode: container.spec.id,
        extent: "parent",
        zIndex: 1,
      });
    }
  }
  return nodes;
}
