import { useMemo, useState } from "react";
import { Box, Flex, Text, Input, Tooltip, useDisclosure } from "@chakra-ui/react";
import { useWorkbench } from "../store";
import { viewMeta, GROUP_ORDER, FACETS, recordKindLabel, recordKind, categoryOf } from "../lib/semantics";
import { relatedRecordIds, viewLitCount } from "../lib/related";
import { KindIcon } from "../lib/icons";
import { FilterExplorer } from "./FilterExplorer";
import type { ModelPayload, ViewEntry } from "../types";

function Chevron({ open }: { open: boolean }) {
  return (
    <Box
      as="span"
      display="inline-flex"
      flexShrink={0}
      color="text-faint"
      transform={open ? "rotate(90deg)" : "rotate(0deg)"}
      transition="transform 120ms ease"
    >
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
        <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Box>
  );
}

function ViewButton({ view, label, active, litCount, indent, onClick }: { view: ViewEntry; label: string; active: boolean; litCount: number; indent?: boolean; onClick: () => void }) {
  const meta = viewMeta(view.kind);
  return (
    <Tooltip label={meta.blurb} placement="right" openDelay={400} hasArrow>
      <Flex
        as="button"
        onClick={onClick}
        align="center"
        gap="9px"
        w="100%"
        textAlign="left"
        pl={indent ? "20px" : "10px"}
        pr="10px"
        py="7px"
        borderRadius="8px"
        bg={active ? "surface.3" : "transparent"}
        border="1px solid"
        borderColor={active ? "accent.700" : "transparent"}
        _hover={{ bg: active ? "surface.3" : "surface.2" }}
        transition="background 120ms ease"
      >
        <Box w="6px" h="6px" borderRadius="full" bg={active ? "accent.300" : "surface.borderStrong"} flexShrink={0} />
        <Text flex="1" minW={0} fontSize="12.5px" fontWeight={active ? 650 : 500} color={active ? "text-strong" : "text-muted"} noOfLines={1}>
          {label}
        </Text>
        {litCount > 0 ? (
          <Tooltip label={`${litCount} related element${litCount > 1 ? "s" : ""} in this view`} hasArrow openDelay={200}>
            <Flex
              align="center"
              justify="center"
              minW="20px"
              h="17px"
              px="5px"
              borderRadius="full"
              bg={active ? "accent.400" : "accent.600"}
              color="white"
              fontSize="10px"
              fontWeight={800}
              flexShrink={0}
            >
              {litCount}
            </Flex>
          </Tooltip>
        ) : null}
      </Flex>
    </Tooltip>
  );
}

function ViewList({ payload }: { payload: ModelPayload }) {
  const activeViewId = useWorkbench((s) => s.activeViewId);
  const setActiveView = useWorkbench((s) => s.setActiveView);
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const selectedRecordId = useWorkbench((s) => s.selectedRecordId);
  const pinnedRecordId = useWorkbench((s) => s.pinnedRecordId);
  const traceSubjectId = useWorkbench((s) => s.traceSubjectId);
  // The traceability map is on-demand: it is only meaningful (and only listed in the nav) when there
  // is a subject to centre it on.
  const hasSubject = Boolean(traceSubjectId ?? selectedRecordId ?? pinnedRecordId ?? focusSeeds[0]);

  const litSet = useMemo(() => {
    const seeds = [...focusSeeds];
    if (selectedRecordId && !seeds.includes(selectedRecordId)) seeds.push(selectedRecordId);
    return relatedRecordIds(payload, seeds);
  }, [payload, focusSeeds, selectedRecordId]);

  const grouped = useMemo(() => {
    const map = new Map<string, ViewEntry[]>();
    for (const view of payload.views) {
      if (view.kind === "planTraceability" && !hasSubject) continue;
      const group = viewMeta(view.kind).group;
      const list = map.get(group) ?? [];
      list.push(view);
      map.set(group, list);
    }
    return map;
  }, [payload, hasSubject]);
  const groups = [...GROUP_ORDER.filter((g) => grouped.has(g)), ...[...grouped.keys()].filter((g) => !GROUP_ORDER.includes(g))];

  // Within a group, cluster views of the SAME kind together. A kind with several views (e.g. a data
  // flow per scenario) is shown as a labelled sub-group listing each view by its own name; a kind
  // with a single view keeps the generic kind label.
  const clustersFor = (views: ViewEntry[]) => {
    const byKind = new Map<ViewEntry["kind"], ViewEntry[]>();
    const order: ViewEntry["kind"][] = [];
    for (const v of views) {
      if (!byKind.has(v.kind)) {
        byKind.set(v.kind, []);
        order.push(v.kind);
      }
      byKind.get(v.kind)!.push(v);
    }
    return order.map((kind) => ({ kind, views: byKind.get(kind)! }));
  };

  // Collapsible tree: groups and multi-view clusters can be folded. Everything starts expanded.
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Box>
      {groups.map((group) => {
        const groupOpen = !collapsed.has(group);
        return (
          <Box key={group} mb="7px">
            <Flex
              as="button"
              onClick={() => toggle(group)}
              align="center"
              gap="5px"
              w="100%"
              px="7px"
              py="3px"
              borderRadius="6px"
              _hover={{ bg: "surface.2" }}
            >
              <Chevron open={groupOpen} />
              <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.09em" textTransform="uppercase" color="text-faint">
                {group}
              </Text>
            </Flex>
            {groupOpen
              ? clustersFor(grouped.get(group)!).map(({ kind, views }) =>
                  views.length > 1 ? (
                    (() => {
                      const clusterKey = `${group}::${kind}`;
                      const clusterOpen = !collapsed.has(clusterKey);
                      return (
                        <Box key={kind} mb="1px">
                          <Flex
                            as="button"
                            onClick={() => toggle(clusterKey)}
                            align="center"
                            gap="5px"
                            w="100%"
                            pl="16px"
                            pr="8px"
                            py="4px"
                            borderRadius="6px"
                            _hover={{ bg: "surface.2" }}
                          >
                            <Chevron open={clusterOpen} />
                            <Text fontSize="10.5px" fontWeight={700} color="text-faint" noOfLines={1}>
                              {viewMeta(kind).label}
                            </Text>
                            <Box as="span" ml="auto" fontSize="9px" fontWeight={800} color="text-faint" flexShrink={0}>
                              {views.length}
                            </Box>
                          </Flex>
                          {clusterOpen
                            ? views.map((view) => (
                                <ViewButton
                                  key={view.id}
                                  view={view}
                                  label={view.name}
                                  indent
                                  active={view.id === activeViewId}
                                  litCount={viewLitCount(view, litSet)}
                                  onClick={() => setActiveView(view.id)}
                                />
                              ))
                            : null}
                        </Box>
                      );
                    })()
                  ) : (
                    <ViewButton
                      key={views[0].id}
                      view={views[0]}
                      label={viewMeta(views[0].kind).label}
                      active={views[0].id === activeViewId}
                      litCount={viewLitCount(views[0], litSet)}
                      onClick={() => setActiveView(views[0].id)}
                    />
                  ),
                )
              : null}
          </Box>
        );
      })}
    </Box>
  );
}

function ExplorePanel({ payload }: { payload: ModelPayload }) {
  const [facet, setFacet] = useState<string>("component");
  const [query, setQuery] = useState("");
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const removeSeed = useWorkbench((s) => s.removeSeed);
  const focusAndTrace = useWorkbench((s) => s.focusAndTrace);

  const activeFacet = FACETS.find((f) => f.id === facet) ?? FACETS[0];

  const records = useMemo(() => {
    const types = new Set(activeFacet.types);
    const q = query.trim().toLowerCase();
    return Object.values(payload.records)
      .filter((r) => types.has(r.type))
      .filter((r) => !q || r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || (r.summary ?? "").toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 200);
  }, [payload, activeFacet, query]);

  const pick = (id: string) => (focusSeeds.includes(id) ? removeSeed(id) : focusAndTrace(id));

  return (
    <Flex direction="column" h="100%" minH={0}>
      <Flex px="10px" gap="4px" mb="7px" wrap="wrap">
        {FACETS.map((f) => (
          <Box
            key={f.id}
            as="button"
            onClick={() => setFacet(f.id)}
            px="8px"
            py="3px"
            borderRadius="full"
            fontSize="10.5px"
            fontWeight={650}
            bg={facet === f.id ? "accent.600" : "surface.2"}
            color={facet === f.id ? "white" : "text-muted"}
            border="1px solid"
            borderColor={facet === f.id ? "accent.500" : "surface.border"}
            _hover={{ bg: facet === f.id ? "accent.600" : "surface.3" }}
          >
            {f.label}
          </Box>
        ))}
      </Flex>
      <Box px="10px" mb="7px">
        <Input
          size="sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${activeFacet.label.toLowerCase()}…`}
          bg="surface.0"
          borderColor="surface.border"
          borderRadius="8px"
          fontSize="12px"
          _focusVisible={{ borderColor: "accent.500", boxShadow: "none" }}
        />
      </Box>
      <Box flex="1" minH={0} overflowY="auto" px="6px">
        {records.length === 0 ? (
          <Text px="8px" py="6px" fontSize="11px" color="text-faint">
            No matching records.
          </Text>
        ) : (
          records.map((r) => {
            const selected = focusSeeds.includes(r.id);
            const cat = categoryOf(recordKind(r));
            return (
              <Flex
                key={r.id}
                as="button"
                onClick={() => pick(r.id)}
                align="flex-start"
                gap="8px"
                w="100%"
                textAlign="left"
                px="8px"
                py="6px"
                borderRadius="7px"
                bg={selected ? "surface.3" : "transparent"}
                border="1px solid"
                borderColor={selected ? "accent.600" : "transparent"}
                _hover={{ bg: "surface.2" }}
              >
                <Box mt="1px" color={cat.color} flexShrink={0}>
                  <KindIcon kind={recordKind(r)} size={15} color={cat.color} />
                </Box>
                <Box minW={0}>
                  <Text fontSize="12px" fontWeight={600} color="text-strong" noOfLines={1}>
                    {r.name}
                  </Text>
                  <Text fontSize="10px" color="text-faint" noOfLines={1}>
                    {recordKindLabel(r)}
                  </Text>
                </Box>
              </Flex>
            );
          })
        )}
      </Box>
    </Flex>
  );
}

export function Sidebar() {
  const payload = useWorkbench((s) => s.payload);
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const selectedRecordId = useWorkbench((s) => s.selectedRecordId);
  const clearFocus = useWorkbench((s) => s.clearFocus);
  const toggleNav = useWorkbench((s) => s.toggleNav);
  const explorer = useDisclosure();
  if (!payload) return null;
  const hasFocus = focusSeeds.length > 0 || Boolean(selectedRecordId);
  return (
    <Flex direction="column" h="100%" bg="panel-bg" borderRight="1px solid" borderColor="panel-border" minH={0}>
      <Box flex="1.1" minH={0} overflowY="auto" py="10px">
        <Flex px="12px" mb="6px" align="center" justify="space-between" gap="6px">
          <Text fontSize="10px" fontWeight={800} letterSpacing="0.1em" textTransform="uppercase" color="accent.300">
            Views
          </Text>
          <Tooltip label="Collapse navigation" hasArrow openDelay={400}>
            <Box as="button" onClick={() => toggleNav()} display="flex" alignItems="center" justifyContent="center" w="20px" h="20px" borderRadius="5px" color="text-muted" _hover={{ bg: "surface.2", color: "text-strong" }} aria-label="Collapse navigation">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </Box>
          </Tooltip>
        </Flex>
        <ViewList payload={payload} />
      </Box>
      <Box borderTop="1px solid" borderColor="panel-border" flex="1" minH={0} display="flex" flexDirection="column" py="10px">
        <Flex px="12px" mb="6px" align="center" justify="space-between" gap="6px">
          <Text fontSize="10px" fontWeight={800} letterSpacing="0.1em" textTransform="uppercase" color="accent.300">
            Filter &amp; trace
          </Text>
          <Flex gap="4px" align="center">
            {hasFocus ? (
              <Box as="button" onClick={() => clearFocus()} fontSize="10px" fontWeight={700} color="accent.200" px="7px" py="2px" borderRadius="full" bg="accent.900" border="1px solid" borderColor="accent.700" _hover={{ bg: "accent.800" }}>
                Clear
              </Box>
            ) : null}
            <Tooltip label="Open the full hierarchy explorer" hasArrow>
              <Flex as="button" onClick={explorer.onOpen} align="center" gap="4px" fontSize="10px" fontWeight={700} color="text-muted" px="7px" py="2px" borderRadius="full" bg="surface.2" border="1px solid" borderColor="surface.border" _hover={{ bg: "surface.3", color: "text-strong" }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" strokeLinejoin="round" />
                </svg>
                Expand
              </Flex>
            </Tooltip>
          </Flex>
        </Flex>
        <Box flex="1" minH={0}>
          <ExplorePanel payload={payload} />
        </Box>
      </Box>
      <FilterExplorer isOpen={explorer.isOpen} onClose={explorer.onClose} />
    </Flex>
  );
}
