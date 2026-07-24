import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent } from "react";
import { Box, Flex, Text, Input } from "@chakra-ui/react";
import { useWorkbench } from "../store";
import { traceGroups } from "../lib/roles";
import { categoryOf, recordKind, typeLabel, viewMeta } from "../lib/semantics";
import { KindIcon } from "../lib/icons";
import { relatedRecordIds } from "../lib/related";
import type { ModelPayload } from "../types";

// Which record types can be chosen as the matrix ROWS (the "type of node" in column one).
const ROW_FACETS: { type: string; label: string }[] = [
  { type: "components", label: "Components" },
  { type: "requirements", label: "Requirements" },
  { type: "scenarios", label: "Scenarios" },
  { type: "capabilities", label: "Capabilities" },
  { type: "decisions", label: "Decisions" },
  { type: "dataSchemas", label: "Data" },
];

// The trace-target COLUMNS shown, in order. This is a curated whitelist of the traceability
// dimensions that matter — meta/artifact record types (references, realizations, views, …) are left
// out so the grid stays readable.
const COLUMN_TYPE_ORDER = [
  "requirements", "capabilities", "concerns", "objectives",
  "scenarios", "stages", "journeys", "triggers",
  "components", "dataSchemas", "choiceSets", "uiScreens",
  "decisions", "risks", "testCases", "qualityScenarios",
  "actors", "stakeholders", "boundaries",
];
// Connector records are resolved to their endpoints by traceGroups, so they never appear as columns.
const CONNECTOR_TYPES = new Set([
  "relationships", "dataFlows", "schemaRelationships", "crossings", "accessRules", "stateTransitions", "stateModels",
]);

// Everything a record traces to, bucketed by the traced record's type (the matrix columns).
function tracesByType(payload: ModelPayload, recordId: string): Map<string, { id: string; name: string }[]> {
  const byType = new Map<string, { id: string; name: string }[]>();
  for (const g of traceGroups(payload, recordId)) {
    for (const it of g.items) {
      if (CONNECTOR_TYPES.has(it.type)) continue;
      const arr = byType.get(it.type) ?? [];
      if (!arr.some((x) => x.id === it.id)) arr.push({ id: it.id, name: it.name });
      byType.set(it.type, arr);
    }
  }
  return byType;
}

function slugify(s: string): string {
  return (s || "matrix").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "matrix";
}

// Quote a CSV field only when it contains a comma, quote or newline; embedded quotes are doubled.
function csvField(v: string): string {
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function downloadCsv(filename: string, headerCells: string[], dataRows: string[][]): void {
  const lines = [headerCells, ...dataRows].map((cells) => cells.map(csvField).join(","));
  // Prepend a BOM so Excel opens the UTF-8 content correctly.
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function FacetChip({ label, active, count, onClick }: { label: string; active: boolean; count?: number | null; onClick: () => void }) {
  return (
    <Flex
      as="button"
      onClick={onClick}
      align="center"
      gap="5px"
      px="10px"
      py="4px"
      borderRadius="full"
      fontSize="11px"
      fontWeight={active ? 750 : 550}
      bg={active ? "accent.600" : "surface.2"}
      color={active ? "white" : "text-muted"}
      border="1px solid"
      borderColor={active ? "accent.500" : "surface.border"}
      _hover={{ borderColor: active ? "accent.400" : "surface.borderStrong" }}
      flexShrink={0}
    >
      {label}
      {typeof count === "number" ? (
        <Box
          as="span"
          minW="16px"
          px="4px"
          borderRadius="full"
          fontSize="9.5px"
          fontWeight={800}
          lineHeight="15px"
          textAlign="center"
          bg={active ? "rgba(255,255,255,0.22)" : count > 0 ? "accent.600" : "surface.3"}
          color={active ? "white" : count > 0 ? "white" : "text-faint"}
        >
          {count}
        </Box>
      ) : null}
    </Flex>
  );
}

export function MatrixView() {
  const payload = useWorkbench((s) => s.payload)!;
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const selectedRecordId = useWorkbench((s) => s.selectedRecordId);
  const pinnedRecordId = useWorkbench((s) => s.pinnedRecordId);
  const selectRecord = useWorkbench((s) => s.selectRecord);

  // Hand / grab panning so the (potentially wide) grid can be dragged around like the diagrams.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef({ down: false, moved: false, x: 0, y: 0, left: 0, top: 0 });
  const [panning, setPanning] = useState(false);
  const [scrollable, setScrollable] = useState(false);
  const onPanDown = (e: ReactPointerEvent) => {
    if (e.button !== 0 || e.pointerType === "touch" || !scrollable) return; // left mouse / pen only, and only when the grid overflows
    const el = scrollRef.current;
    if (!el) return;
    drag.current = { down: true, moved: false, x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
  };
  const onPanMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const el = scrollRef.current;
    if (!d.down || !el) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 5) return; // small threshold so a plain click still selects
      d.moved = true;
      setPanning(true);
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    el.scrollLeft = d.left - dx;
    el.scrollTop = d.top - dy;
  };
  const onPanUp = (e: ReactPointerEvent) => {
    const el = scrollRef.current;
    if (drag.current.moved) {
      setPanning(false);
      try { el?.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    drag.current.down = false;
  };
  // Swallow the click that terminates a drag so it doesn't also select a pill/row.
  const onPanClickCapture = (e: ReactMouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  const facets = useMemo(() => {
    const present = new Set(Object.values(payload.records).map((r) => r.type));
    return ROW_FACETS.filter((f) => present.has(f.type));
  }, [payload]);
  const [facet, setFacet] = useState(() => facets[0]?.type ?? "components");
  const [query, setQuery] = useState("");
  // When a focus is active, unrelated rows are HIDDEN by default. Toggle "Show all" to reveal them.
  const [showAll, setShowAll] = useState(false);

  const seeds = useMemo(() => {
    const s = [...focusSeeds];
    if (selectedRecordId && !s.includes(selectedRecordId)) s.push(selectedRecordId);
    if (pinnedRecordId && !s.includes(pinnedRecordId)) s.push(pinnedRecordId);
    return s;
  }, [focusSeeds, selectedRecordId, pinnedRecordId]);
  const litSet = useMemo(() => relatedRecordIds(payload, seeds), [payload, seeds]);
  const hasFocus = seeds.length > 0;

  // How many records of each row-facet are related to the current focus (for the chip badges).
  const facetRelatedCounts = useMemo(() => {
    if (!hasFocus) return null;
    const counts: Record<string, number> = {};
    for (const f of facets) counts[f.type] = 0;
    for (const r of Object.values(payload.records)) {
      if (counts[r.type] !== undefined && litSet.has(r.id)) counts[r.type] += 1;
    }
    return counts;
  }, [hasFocus, facets, payload, litSet]);

  // All rows for the current facet, each with its pre-computed trace buckets.
  const allRows = useMemo(() => {
    const recs = Object.values(payload.records).filter((r) => r.type === facet);
    recs.sort((a, b) => a.name.localeCompare(b.name));
    return recs.map((r) => ({ rec: r, traces: tracesByType(payload, r.id) }));
  }, [payload, facet]);

  const q = query.trim().toLowerCase();
  const rows = useMemo(() => {
    const filtered = allRows.filter(({ rec }) => {
      if (q && !rec.name.toLowerCase().includes(q)) return false;
      if (hasFocus && !showAll && !litSet.has(rec.id)) return false;
      return true;
    });
    // When revealing everything under a focus, lead with the related rows (alphabetical within groups).
    if (hasFocus && showAll) {
      filtered.sort((a, b) => {
        const la = litSet.has(a.rec.id) ? 0 : 1;
        const lb = litSet.has(b.rec.id) ? 0 : 1;
        return la - lb || a.rec.name.localeCompare(b.rec.name);
      });
    }
    return filtered;
  }, [allRows, q, hasFocus, showAll, litSet]);

  const columns = useMemo(() => {
    const present = new Set<string>();
    for (const { traces } of rows) for (const t of traces.keys()) present.add(t);
    return COLUMN_TYPE_ORDER.filter((t) => present.has(t));
  }, [rows]);

  // Fixed table layout: the first column is a stable width, the trace columns share the rest
  // proportionally. A min-width keeps each column legible; past it the grid scrolls (hand-pan).
  const FIRST_COL_W = 240;
  const DATA_COL_MIN = 172;
  const tableMinWidth = FIRST_COL_W + columns.length * DATA_COL_MIN;

  const meta = viewMeta("traceabilityMatrix");
  const facetLabel = ROW_FACETS.find((f) => f.type === facet)?.label ?? "Element";

  // Only show the grab/pan cursor when the grid actually overflows its container.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const check = () => setScrollable(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rows, columns, tableMinWidth]);

  // Export exactly what the grid currently shows (facet + search + focus filters, in the current order).
  const exportCsv = () => {
    const header = [typeLabel(facet), ...columns.map((t) => typeLabel(t))];
    const dataRows = rows.map(({ rec, traces }) => [
      rec.name,
      ...columns.map((t) => (traces.get(t) ?? []).map((x) => x.name).join("; ")),
    ]);
    downloadCsv(`traceability-${slugify(payload.model?.name ?? "model")}-${slugify(facetLabel)}.csv`, header, dataRows);
  };

  const HEAD_BG = "panel-bg";
  const cellPills = (items: { id: string; name: string }[]) => {
    if (!items.length) return <Text color="text-faint" fontSize="12px">·</Text>;
    return (
      <Flex wrap="wrap" gap="4px">
        {items.map((it) => {
          const rec = payload.records[it.id];
          const kind = rec ? recordKind(rec) : "";
          const cat = categoryOf(kind);
          const lit = hasFocus && litSet.has(it.id);
          return (
            <Flex
              as="button"
              key={it.id}
              onClick={() => selectRecord(it.id)}
              align="center"
              gap="4px"
              px="6px"
              py="2px"
              borderRadius="full"
              bg={lit ? cat.soft : "surface.2"}
              border="1px solid"
              borderColor={lit ? cat.color : "surface.border"}
              _hover={{ borderColor: cat.color }}
              maxW="100%"
              title={it.name}
            >
              <KindIcon kind={kind} size={11} color={cat.color} />
              <Text fontSize="10.5px" color="text-strong" noOfLines={1} minW={0}>
                {it.name}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    );
  };

  return (
    <Flex direction="column" h="100%" minH={0}>
      {/* Header */}
      <Box px="18px" py="8px" bg="panel-bg" borderBottom="1px solid" borderColor="panel-border" flexShrink={0}>
        <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.09em" textTransform="uppercase" color="accent.300">
          {meta.group} · {meta.short}
        </Text>
        <Text fontSize="15px" fontWeight={750} color="text-strong" lineHeight="1.2">
          Traceability matrix
        </Text>
        <Text fontSize="11px" color="text-muted" noOfLines={1}>
          {meta.blurb}
        </Text>
      </Box>

      {/* Controls */}
      <Flex align="center" gap="8px" px="16px" py="8px" bg="panel-bg" borderBottom="1px solid" borderColor="panel-border" flexShrink={0} flexWrap="wrap">
        <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.08em" textTransform="uppercase" color="text-faint" flexShrink={0}>
          Rows
        </Text>
        {facets.map((f) => (
          <FacetChip key={f.type} label={f.label} active={f.type === facet} count={facetRelatedCounts?.[f.type] ?? null} onClick={() => setFacet(f.type)} />
        ))}
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter rows…"
          size="xs"
          w="150px"
          ml="auto"
          borderRadius="full"
          bg="surface.2"
        />
        <Box
          as="button"
          onClick={exportCsv}
          px="10px"
          py="4px"
          borderRadius="full"
          fontSize="11px"
          fontWeight={700}
          bg="surface.2"
          color="text-muted"
          border="1px solid"
          borderColor="surface.border"
          _hover={{ borderColor: "surface.borderStrong", color: "text-strong" }}
          flexShrink={0}
          title="Download the rows currently shown as a CSV file"
        >
          Export CSV
        </Box>
        {hasFocus ? (
          <Box
            as="button"
            onClick={() => setShowAll((v) => !v)}
            px="10px"
            py="4px"
            borderRadius="full"
            fontSize="11px"
            fontWeight={700}
            bg={showAll ? "accent.700" : "surface.2"}
            color={showAll ? "white" : "text-muted"}
            border="1px solid"
            borderColor={showAll ? "accent.500" : "surface.border"}
            flexShrink={0}
            title="Show all rows, including those not related to the current focus"
          >
            Show all
          </Box>
        ) : null}
      </Flex>

      {/* Matrix */}
      <Box
        ref={scrollRef}
        flex="1"
        minH={0}
        overflow="auto"
        onPointerDown={onPanDown}
        onPointerMove={onPanMove}
        onPointerUp={onPanUp}
        onPointerLeave={onPanUp}
        onClickCapture={onPanClickCapture}
        cursor={scrollable ? (panning ? "grabbing" : "grab") : "default"}
        css={{ "&::-webkit-scrollbar": { width: "9px", height: "9px" } }}
      >
        {rows.length === 0 ? (
          <Flex align="center" justify="center" h="100%" p="24px" direction="column" gap="10px">
            <Text color="text-faint" fontSize="13px" textAlign="center">
              {hasFocus && !showAll
                ? `No ${facetLabel.toLowerCase()} are related to the current focus.`
                : `No ${facetLabel.toLowerCase()} match the current filter.`}
            </Text>
            {hasFocus && !showAll ? (
              <Box
                as="button"
                onClick={() => setShowAll(true)}
                px="12px"
                py="5px"
                borderRadius="full"
                fontSize="11px"
                fontWeight={700}
                bg="accent.700"
                color="white"
                border="1px solid"
                borderColor="accent.500"
              >
                Show all {facetLabel.toLowerCase()}
              </Box>
            ) : null}
          </Flex>
        ) : (
          <Box as="table" style={{ borderCollapse: "separate", borderSpacing: 0, tableLayout: "fixed", width: "100%", minWidth: `${tableMinWidth}px` }}>
            <Box as="thead">
              <Box as="tr">
                <Box
                  as="th"
                  style={{ position: "sticky", top: 0, left: 0, zIndex: 3, width: FIRST_COL_W }}
                  bg={HEAD_BG}
                  borderBottom="1px solid"
                  borderRight="1px solid"
                  borderColor="panel-border"
                  textAlign="left"
                  px="14px"
                  py="8px"
                >
                  <Text fontSize="10px" fontWeight={800} letterSpacing="0.06em" textTransform="uppercase" color="text-faint">
                    {typeLabel(facet)}
                  </Text>
                </Box>
                {columns.map((t) => (
                  <Box
                    as="th"
                    key={t}
                    style={{ position: "sticky", top: 0, zIndex: 2 }}
                    bg={HEAD_BG}
                    borderBottom="1px solid"
                    borderColor="panel-border"
                    textAlign="left"
                    px="12px"
                    py="8px"
                    verticalAlign="bottom"
                  >
                    <Text fontSize="10px" fontWeight={800} letterSpacing="0.06em" textTransform="uppercase" color="text-faint">
                      {typeLabel(t)}
                    </Text>
                  </Box>
                ))}
              </Box>
            </Box>
            <Box as="tbody">
              {rows.map(({ rec, traces }) => {
                const kind = recordKind(rec);
                const cat = categoryOf(kind);
                const selected = rec.id === selectedRecordId;
                // Mark related rows only when unrelated ones are also shown (Show all), so the sort reads clearly.
                const related = hasFocus && showAll && litSet.has(rec.id);
                return (
                  <Box as="tr" key={rec.id} _hover={{ bg: "surface.1" }}>
                    <Box
                      as="td"
                      style={{ position: "sticky", left: 0, zIndex: 1 }}
                      bg={selected ? "surface.3" : "app-bg"}
                      borderBottom="1px solid"
                      borderRight="1px solid"
                      borderColor="panel-border"
                      borderLeftWidth="3px"
                      borderLeftStyle="solid"
                      borderLeftColor={related ? "accent.400" : "transparent"}
                      px="14px"
                      py="8px"
                      verticalAlign="top"
                    >
                      <Flex
                        as="button"
                        onClick={() => selectRecord(rec.id)}
                        align="center"
                        gap="8px"
                        textAlign="left"
                        w="100%"
                      >
                        <KindIcon kind={kind} size={16} color={cat.color} />
                        <Box minW={0}>
                          <Text fontSize="12px" fontWeight={selected ? 750 : 600} color="text-strong" noOfLines={2} lineHeight="1.2">
                            {rec.name}
                          </Text>
                        </Box>
                      </Flex>
                    </Box>
                    {columns.map((t) => (
                      <Box
                        as="td"
                        key={t}
                        borderBottom="1px solid"
                        borderColor="panel-border"
                        px="12px"
                        py="7px"
                        verticalAlign="top"
                      >
                        {cellPills(traces.get(t) ?? [])}
                      </Box>
                    ))}
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Box>

      {/* Footer */}
      <Flex align="center" gap="10px" px="16px" py="5px" bg="panel-bg" borderTop="1px solid" borderColor="panel-border" flexShrink={0}>
        <Text fontSize="10.5px" color="text-muted">
          {rows.length === allRows.length
            ? `${rows.length} ${facetLabel.toLowerCase()}`
            : `${rows.length} of ${allRows.length} ${facetLabel.toLowerCase()}`}{" "}
          · {columns.length} trace column{columns.length === 1 ? "" : "s"}
        </Text>
      </Flex>
    </Flex>
  );
}
