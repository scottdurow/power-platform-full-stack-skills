import { useEffect, useMemo } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlowProvider,
  useReactFlow,
  useNodesInitialized,
  getNodesBounds,
  getViewportForBounds,
  type Node,
  type NodeMouseHandler,
  type NodeDragHandler,
} from "reactflow";
import "reactflow/dist/style.css";
import { toPng } from "html-to-image";
import { Box, Flex, Text, Button, Popover, PopoverTrigger, PopoverContent, PopoverBody, PopoverArrow, Portal } from "@chakra-ui/react";
import { KindIcon } from "../../lib/icons";
import { useWorkbench } from "../../store";
import { computeLayout, type WBNodeData } from "../../layout";
import { ENTITY_W, ENTITY_H, PAD_X, HEADER_H, PAD_BOTTOM } from "../../layout/containers";
import { applyHighlight } from "../../lib/highlight";
import { relatedRecordIds } from "../../lib/related";
import { nodeTypes } from "./nodes";
import { edgeTypes } from "./edges";
import { viewMeta, categoryOf, recordKind, kindLabel } from "../../lib/semantics";
import { shapeOf, type NodeShape } from "../../lib/presentation";
import type { ViewEntry } from "../../types";
import { MatrixView } from "../MatrixView";
import { PrototypeView } from "../PrototypeView";

function slugify(s: string): string {
  return (s || "model").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "model";
}

function downloadLayout(
  overrides: Record<string, Record<string, { x: number; y: number; w?: number; h?: number }>>,
  name: string,
): void {
  const blob = new Blob([JSON.stringify(overrides, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Per-type node presentation toggle. Lists every component type in the model with an icon/box
// choice; defaults to a large type icon for most types and a labelled box for systems/containers.
// The choice is saved with the model (persisted per model, and can be authored in the profile).
function NodeStyleControl() {
  const payload = useWorkbench((s) => s.payload)!;
  const presentation = useWorkbench((s) => s.presentation);
  const setNodeShape = useWorkbench((s) => s.setNodeShape);
  const resetNodeShapes = useWorkbench((s) => s.resetNodeShapes);
  const kinds = useMemo(() => {
    const map = new Map<string, string>();
    for (const rec of Object.values(payload.records)) {
      // Components plus decisions (ADRs) — both render as icon/box nodes in the diagrams.
      if (rec.type !== "components" && rec.type !== "decisions") continue;
      const k = recordKind(rec);
      if (k && !map.has(k)) map.set(k, kindLabel(k));
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [payload]);
  const custom = Object.keys(presentation).length > 0;
  return (
    <Popover placement="bottom-end" isLazy>
      <PopoverTrigger>
        <Button size="xs" variant="outline" leftIcon={<KindIcon name="grid" size={12} />}>
          Node style
        </Button>
      </PopoverTrigger>
      <Portal>
        <PopoverContent bg="panel-bg" borderColor="panel-border" w="290px" maxH="62vh" overflowY="auto" boxShadow="0 12px 32px rgba(0,0,0,0.5)">
          <PopoverArrow bg="panel-bg" />
          <PopoverBody p="8px">
            <Flex align="center" justify="space-between" mb="6px" px="4px">
              <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.08em" textTransform="uppercase" color="text-faint">
                Show each type as
              </Text>
              {custom ? (
                <Button size="xs" h="20px" variant="ghost" color="text-muted" onClick={resetNodeShapes}>
                  Reset
                </Button>
              ) : null}
            </Flex>
            {kinds.map(([kind, label]) => {
              const shape = shapeOf(kind, presentation);
              return (
                <Flex key={kind} align="center" gap="8px" px="4px" py="3px" borderRadius="6px" _hover={{ bg: "surface.1" }}>
                  <KindIcon kind={kind} size={14} color={categoryOf(kind).color} />
                  <Text fontSize="11.5px" color="text-strong" flex="1" noOfLines={1}>
                    {label}
                  </Text>
                  <Flex borderRadius="6px" overflow="hidden" border="1px solid" borderColor="panel-border" flexShrink={0}>
                    {(["icon", "box"] as NodeShape[]).map((opt) => (
                      <Box
                        as="button"
                        key={opt}
                        px="9px"
                        py="2px"
                        fontSize="10px"
                        fontWeight={700}
                        textTransform="capitalize"
                        bg={shape === opt ? "#20aecb" : "transparent"}
                        color={shape === opt ? "#08121c" : "text-muted"}
                        onClick={() => setNodeShape(kind, opt)}
                      >
                        {opt}
                      </Box>
                    ))}
                  </Flex>
                </Flex>
              );
            })}
          </PopoverBody>
        </PopoverContent>
      </Portal>
    </Popover>
  );
}

function DiagramHeader({ view }: { view: ViewEntry }) {
  const meta = viewMeta(view.kind);
  const isTrace = view.kind === "planTraceability";
  const title = isTrace ? "Traceability map" : view.name;
  const purpose = isTrace
    ? "Everything the selected element traces to, centred on it — click any node to re-centre the map."
    : view.purpose;
  const unlocked = useWorkbench((s) => s.layoutUnlocked);
  const setUnlocked = useWorkbench((s) => s.setLayoutUnlocked);
  const dirty = useWorkbench((s) => s.layoutDirty);
  const saveLayout = useWorkbench((s) => s.saveLayout);
  const rerollLayout = useWorkbench((s) => s.rerollLayout);
  const overrides = useWorkbench((s) => s.layoutOverrides);
  const modelName = useWorkbench((s) => s.modelName);
  const hasAnyOverride = Object.values(overrides).some((v) => v && Object.keys(v).length);
  return (
    <Flex align="center" justify="space-between" gap="8px" rowGap="6px" flexWrap="wrap" px="18px" py="8px" bg="panel-bg" borderBottom="1px solid" borderColor="panel-border" flexShrink={0}>
      <Box flex="1 1 auto" minW="130px">
        <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.09em" textTransform="uppercase" color="accent.300" noOfLines={1}>
          {meta.group} · {meta.short}
        </Text>
        <Text fontSize="15px" fontWeight={750} color="text-strong" lineHeight="1.2" noOfLines={1}>
          {title}
        </Text>
        {purpose ? (
          <Text fontSize="11px" color="text-muted" noOfLines={1}>
            {purpose}
          </Text>
        ) : null}
      </Box>
      <Flex align="center" gap="6px" flexShrink={0} ml="auto">
        <NodeStyleControl />
        <Button
          size="xs"
          variant="outline"
          onClick={() => rerollLayout(view.id)}
          title="Re-run the automatic layout — searches for a fresh best-fit arrangement (least overlap, fewest crossings)"
        >
          Auto layout
        </Button>
        {unlocked ? (
          <>
            {dirty ? (
              <Button size="xs" colorScheme="cyan" onClick={saveLayout}>
                Save
              </Button>
            ) : null}
            <Button
              size="xs"
              variant="outline"
              isDisabled={!hasAnyOverride}
              onClick={() => downloadLayout(overrides, `layout-${slugify(modelName)}.json`)}
            >
              Export
            </Button>
            <Button size="xs" colorScheme="cyan" leftIcon={<KindIcon name="lock" size={12} />} onClick={() => setUnlocked(false)}>
              Lock
            </Button>
          </>
        ) : (
          <Button size="xs" variant="ghost" color="text-muted" leftIcon={<KindIcon name="unlock" size={12} />} onClick={() => setUnlocked(true)}>
            Edit layout
          </Button>
        )}
      </Flex>
    </Flex>
  );
}

function LegendBar({ nodes }: { nodes: Node<WBNodeData>[] }) {
  const cats = useMemo(() => {
    const map = new Map<string, { label: string; color: string }>();
    for (const n of nodes) {
      if (n.type === "container") continue;
      const cat = categoryOf(n.data?.kind);
      if (!map.has(cat.id)) map.set(cat.id, { label: cat.label, color: cat.color });
    }
    return [...map.values()];
  }, [nodes]);
  if (cats.length <= 1) return null;
  return (
    <Flex
      align="center"
      gap="15px"
      px="16px"
      py="6px"
      bg="panel-bg"
      borderTop="1px solid"
      borderColor="panel-border"
      flexShrink={0}
      overflowX="auto"
      css={{ "&::-webkit-scrollbar": { height: "4px" } }}
    >
      <Text fontSize="9px" fontWeight={800} letterSpacing="0.09em" textTransform="uppercase" color="text-faint" flexShrink={0}>
        Legend
      </Text>
      {cats.map((c) => (
        <Flex key={c.label} align="center" gap="6px" flexShrink={0}>
          <Box w="9px" h="9px" borderRadius="2px" bg={c.color} flexShrink={0} />
          <Text fontSize="10px" color="text-muted" whiteSpace="nowrap">
            {c.label}
          </Text>
        </Flex>
      ))}
    </Flex>
  );
}

function Flow({ view }: { view: ViewEntry }) {
  const payload = useWorkbench((s) => s.payload)!;
  const selectedRecordId = useWorkbench((s) => s.selectedRecordId);
  const pinnedRecordId = useWorkbench((s) => s.pinnedRecordId);
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const selectRecord = useWorkbench((s) => s.selectRecord);
  const pinCurrent = useWorkbench((s) => s.pinCurrent);
  const layoutUnlocked = useWorkbench((s) => s.layoutUnlocked);
  const layoutOverrides = useWorkbench((s) => s.layoutOverrides);
  const setNodeLayout = useWorkbench((s) => s.setNodeLayout);
  const rf = useReactFlow();
  const nodesInitialized = useNodesInitialized();

  // For the on-demand traceability map, the subject to centre on is frozen when the map is opened
  // (traceSubjectId). Clicking a node updates the selection/info pane but NOT the subject, so the
  // map does not re-centre — it just shows the details on the right.
  const traceSubjectId = useWorkbench((s) => s.traceSubjectId);
  const subjectId =
    view.kind === "planTraceability"
      ? traceSubjectId ?? selectedRecordId ?? pinnedRecordId ?? focusSeeds[0] ?? null
      : null;
  const presentation = useWorkbench((s) => s.presentation);
  const layoutSeed = useWorkbench((s) => s.layoutSeeds[view.id] ?? 0);
  const base = useMemo(
    () => computeLayout(payload, view, subjectId, { presentation, seed: 1 + layoutSeed }),
    [payload, view, subjectId, presentation, layoutSeed],
  );

  // Apply manual layout overrides (dragged node positions, and container sizes) on top of the
  // auto-layout.
  const viewOverrides = layoutOverrides[view.id];
  const positioned = useMemo(() => {
    if (!viewOverrides || !Object.keys(viewOverrides).length) return base;
    // A node counts as "moved" only when its override differs from the auto-layout position. When a
    // saved auto-layout is loaded verbatim, nothing moved, so the pre-computed routing is preserved;
    // only edges touching a genuinely dragged box get re-routed live.
    const moved = new Set<string>();
    for (const n of base.nodes) {
      const ov = viewOverrides[n.id];
      if (ov && (Math.round(ov.x) !== Math.round(n.position.x) || Math.round(ov.y) !== Math.round(n.position.y))) {
        moved.add(n.id);
      }
    }
    return {
      ...base,
      nodes: base.nodes.map((n) => {
        const ov = viewOverrides[n.id];
        if (!ov) return n;
        const next: Node<WBNodeData> = { ...n, position: { x: ov.x, y: ov.y } };
        if (ov.w != null && ov.h != null) {
          next.width = ov.w;
          next.height = ov.h;
          next.style = { ...n.style, width: ov.w, height: ov.h };
        }
        return next;
      }),
      // Keep the routed bend-points unless an endpoint actually moved (then route live).
      edges: base.edges.map((e) =>
        e.data?.points && (moved.has(e.source) || moved.has(e.target))
          ? { ...e, data: { ...e.data, points: undefined } }
          : e,
      ),
    };
  }, [base, viewOverrides]);

  // While editing, containers become draggable and their children are freed from the parent extent
  // so they can be dragged past the current bounds (the container then grows to wrap them on drop).
  const editable = useMemo(() => {
    if (!layoutUnlocked) return positioned;
    return {
      ...positioned,
      nodes: positioned.nodes.map((n) => {
        if (n.type === "container") return { ...n, draggable: true };
        if (n.parentNode) return { ...n, extent: undefined };
        return n;
      }),
      // Dragging moves nodes freely, so drop stale routed points and let edges route live.
      edges: positioned.edges.map((e) => (e.data?.points ? { ...e, data: { ...e.data, points: undefined } } : e)),
    };
  }, [positioned, layoutUnlocked]);

  // Seeds = pinned focus items + the pinned record + the selected record; lit = everything related.
  const seeds = useMemo(() => {
    const list = [...focusSeeds];
    if (pinnedRecordId && !list.includes(pinnedRecordId)) list.push(pinnedRecordId);
    if (selectedRecordId && !list.includes(selectedRecordId)) list.push(selectedRecordId);
    return list;
  }, [focusSeeds, pinnedRecordId, selectedRecordId]);
  const seedSet = useMemo(() => new Set(seeds), [seeds]);
  const litSet = useMemo(() => relatedRecordIds(payload, seeds), [payload, seeds]);

  const decorated = useMemo(
    () => applyHighlight(editable.nodes, editable.edges, litSet, seedSet, selectedRecordId),
    [editable, litSet, seedSet, selectedRecordId],
  );

  // Fit once nodes have measured dimensions; if a record is selected in this view, centre on it.
  useEffect(() => {
    if (!nodesInitialized) return;
    if (layoutUnlocked) return; // keep the viewport still while editing the layout
    // The trace map always fits the whole ego graph rather than centring on the (central) subject.
    const targetNode =
      view.kind === "planTraceability"
        ? undefined
        : positioned.nodes.find((n) => n.type !== "container" && n.data?.recordId === selectedRecordId);
    const handle = requestAnimationFrame(() => {
      if (targetNode) {
        const rn = rf.getNode(targetNode.id);
        const w = (rn?.width ?? 240) as number;
        const h = (rn?.height ?? 90) as number;
        const pos = rn?.positionAbsolute ?? targetNode.position;
        rf.setCenter(pos.x + w / 2, pos.y + h / 2, { zoom: Math.min(Math.max(rf.getZoom(), 0.8), 1.1), duration: 420 });
      } else {
        rf.fitView({ padding: 0.18, duration: 320, maxZoom: 1.25 });
      }
    });
    return () => cancelAnimationFrame(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodesInitialized, view.id, view.kind === "planTraceability" ? subjectId : selectedRecordId, layoutUnlocked]);

  const onNodeClick: NodeMouseHandler = (evt, node: Node<WBNodeData>) => {
    if (node.type === "container") return;
    const id = node.data?.recordId;
    if (!id) return;
    // Ctrl/Cmd-click auto-pins the currently selected item before switching selection.
    if (evt.ctrlKey || evt.metaKey) pinCurrent();
    selectRecord(id);
  };

  // When unlocked, dragging pins positions. Moving a container relocates it (its children ride
  // along); moving a child re-wraps its container so the box grows/shrinks to contain the contents.
  const onNodeDragStop: NodeDragHandler = (_evt, node) => {
    const round = (v: number) => Math.round(v);
    if (node.type === "container") {
      const prev = viewOverrides?.[node.id];
      setNodeLayout(view.id, {
        [node.id]: {
          x: round(node.position.x),
          y: round(node.position.y),
          ...(prev?.w != null && prev?.h != null ? { w: prev.w, h: prev.h } : {}),
        },
      });
      return;
    }
    const parentId = node.parentNode;
    if (!parentId) {
      setNodeLayout(view.id, { [node.id]: { x: round(node.position.x), y: round(node.position.y) } });
      return;
    }
    // Child of a container: gather every sibling (parent-relative), normalise so the top-left child
    // keeps its header/padding, and size the container to wrap all of them. The container position
    // shifts opposite to the normalisation so no child appears to move except the dragged one.
    const kids = rf
      .getNodes()
      .filter((n) => n.parentNode === parentId)
      .map((n) => {
        const pos = n.id === node.id ? node.position : n.position;
        return {
          id: n.id,
          x: pos.x,
          y: pos.y,
          w: (n.width ?? ENTITY_W) as number,
          h: (n.height ?? ENTITY_H) as number,
        };
      });
    if (!kids.length) {
      setNodeLayout(view.id, { [node.id]: { x: round(node.position.x), y: round(node.position.y) } });
      return;
    }
    const minX = Math.min(...kids.map((k) => k.x));
    const minY = Math.min(...kids.map((k) => k.y));
    const shiftX = PAD_X - minX;
    const shiftY = HEADER_H - minY;
    const shifted = kids.map((k) => ({ ...k, x: k.x + shiftX, y: k.y + shiftY }));
    const width = round(Math.max(...shifted.map((k) => k.x + k.w)) + PAD_X);
    const height = round(Math.max(...shifted.map((k) => k.y + k.h)) + PAD_BOTTOM);
    const container = rf.getNode(parentId);
    const cAbs = container?.positionAbsolute ?? container?.position ?? { x: 0, y: 0 };
    const updates: Record<string, { x: number; y: number; w?: number; h?: number }> = {
      [parentId]: { x: round(cAbs.x - shiftX), y: round(cAbs.y - shiftY), w: width, h: height },
    };
    for (const k of shifted) updates[k.id] = { x: round(k.x), y: round(k.y) };
    setNodeLayout(view.id, updates);
  };

  const realNodeCount = decorated.nodes.filter((n) => n.type !== "container").length;

  // Export the whole diagram (fitted to all nodes, high-res) as a shareable PNG.
  const exportPng = () => {
    const shot = rf.getNodes();
    if (!shot.length) return;
    const bounds = getNodesBounds(shot);
    const pad = 80;
    const w = Math.min(4200, Math.round(bounds.width + pad * 2));
    const h = Math.min(4200, Math.round(bounds.height + pad * 2));
    const { x: tx, y: ty, zoom } = getViewportForBounds(bounds, w, h, 0.2, 2, 0.08);
    const viewport = document.querySelector<HTMLElement>(".react-flow__viewport");
    if (!viewport) return;
    void toPng(viewport, {
      backgroundColor: "#0b0f17",
      width: w,
      height: h,
      pixelRatio: 2,
      style: { width: `${w}px`, height: `${h}px`, transform: `translate(${tx}px, ${ty}px) scale(${zoom})` },
    })
      .then((dataUrl) => {
        const a = document.createElement("a");
        a.download = `${slugify(view.name)}.png`;
        a.href = dataUrl;
        a.click();
      })
      .catch(() => {
        /* export best-effort; ignore rasterisation failures */
      });
  };

  return (
    <Flex direction="column" w="100%" h="100%" minH={0}>
      <Box
        position="relative"
        flex="1"
        minH={0}
        // Edge (connector) labels default to the same stacking level as nodes and get painted
        // behind them. Lift the edge-label layer above nodes so connector labels are never hidden.
        sx={{ "& .react-flow__edgelabel-renderer": { zIndex: 6 } }}
      >
        <ReactFlow
          nodes={decorated.nodes}
          edges={decorated.edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={onNodeClick}
          onNodeDragStop={onNodeDragStop}
          onPaneClick={() => selectRecord(null)}
          nodesDraggable={layoutUnlocked}
          nodesConnectable={false}
          elementsSelectable
          minZoom={0.1}
          maxZoom={2.4}
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{ type: "wire" }}
        >
          <Background variant={BackgroundVariant.Dots} gap={26} size={1} color="#1c2532" />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
        <Box position="absolute" top="10px" right="10px" zIndex={5}>
          <Button
            size="xs"
            variant="outline"
            bg="panel-bg"
            onClick={exportPng}
            title="Download this diagram as a PNG image"
          >
            PNG
          </Button>
        </Box>
        {realNodeCount === 0 ? (
          <Flex position="absolute" inset={0} align="center" justify="center" p="24px" pointerEvents="none">
            <Text color="text-faint" textAlign="center" maxW="340px" fontSize="13px" lineHeight="1.6">
              {view.kind === "planTraceability"
                ? "Select any element \u2014 in another view, the list, or a details panel \u2014 then choose \u201cTrace map\u201d to centre this diagram on it and show everything it traces to."
                : "This view has no elements to display."}
            </Text>
          </Flex>
        ) : null}
      </Box>
      <LegendBar nodes={decorated.nodes} />
    </Flex>
  );
}

export function DiagramCanvas() {
  const payload = useWorkbench((s) => s.payload);
  const activeViewId = useWorkbench((s) => s.activeViewId);
  const view = useMemo(() => payload?.views.find((v) => v.id === activeViewId) ?? null, [payload, activeViewId]);

  if (!payload || !view) {
    return (
      <Flex w="100%" h="100%" align="center" justify="center">
        <Text color="text-faint">Select a view.</Text>
      </Flex>
    );
  }

  // The traceability matrix is a filterable table, not a node diagram.
  if (view.kind === "traceabilityMatrix") {
    return <MatrixView />;
  }

  // Each app's UI prototype renders its screens natively as its real surface.
  if (view.kind === "uiPrototype") {
    return <PrototypeView view={view} />;
  }

  return (
    <Flex direction="column" h="100%" minH={0}>
      <DiagramHeader view={view} />
      <Box flex="1" minH={0} position="relative">
        <ReactFlowProvider key={view.id}>
          <Flow view={view} />
        </ReactFlowProvider>
      </Box>
    </Flex>
  );
}
