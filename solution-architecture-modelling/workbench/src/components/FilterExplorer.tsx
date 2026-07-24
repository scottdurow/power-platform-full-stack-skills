import { useMemo, useState } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  ModalCloseButton,
  Box,
  Flex,
  Text,
  Input,
  Badge,
} from "@chakra-ui/react";
import { useWorkbench } from "../store";
import type { ModelPayload, RecordEntry } from "../types";
import { categoryOf, kindLabel, recordKind } from "../lib/semantics";
import { KindIcon } from "../lib/icons";

interface TreeItem {
  id: string;
  recordId?: string;
  name: string;
  kind: string;
  children: TreeItem[];
}

const CAT_ORDER = ["person", "experience", "automation", "data", "integration", "governance", "scenario", "evaluation", "security", "neutral"];
function catRank(kind: string): number {
  const i = CAT_ORDER.indexOf(categoryOf(kind).id);
  return i < 0 ? 99 : i;
}

function recordsOfType(payload: ModelPayload, type: string): RecordEntry[] {
  return Object.values(payload.records).filter((r) => r.type === type);
}

const PLUGIN_STAGE_SHORT: Record<string, string> = {
  PreValidation: "Pre-validation",
  PreOperation: "Pre-operation",
  MainOperation: "Main op",
  PostOperation: "Post-op",
};

function toItem(rec: RecordEntry, kind?: string, children: TreeItem[] = []): TreeItem {
  return { id: rec.id, recordId: rec.id, name: rec.name, kind: kind ?? recordKind(rec), children };
}

// Component parent/child forest (via content.parent), roots ordered by category then name. A table's
// server-side extensions — plug-in step registrations (by the step's primary table) and BOUND custom
// APIs (content.properties.boundTable) — are surfaced as children of the table they relate to. Unbound
// custom APIs and the plug-in assemblies themselves stay under the Dataverse node.
function componentForest(payload: ModelPayload): TreeItem[] {
  const comps = recordsOfType(payload, "components");
  const ids = new Set(comps.map((c) => c.id));
  const isTable = (id?: string): boolean => Boolean(id && payload.records[id] && recordKind(payload.records[id]) === "table");
  const pushTo = <T,>(m: Map<string, T[]>, k: string, v: T): void => {
    const arr = m.get(k);
    if (arr) arr.push(v);
    else m.set(k, [v]);
  };

  const stepsByTable = new Map<string, { plugin: RecordEntry; step: Record<string, any>; index: number }[]>();
  const boundApiByTable = new Map<string, RecordEntry[]>();
  const boundApiIds = new Set<string>();
  for (const c of comps) {
    if (recordKind(c) === "customApi") {
      const bt = (c.content?.properties?.boundTable ?? c.content?.boundTable) as string | undefined;
      if (isTable(bt)) {
        pushTo(boundApiByTable, bt!, c);
        boundApiIds.add(c.id);
      }
    }
    for (const [index, step] of ((c.content?.pluginSteps ?? []) as Array<Record<string, any>>).entries()) {
      if (isTable(step.primaryTable as string)) pushTo(stepsByTable, step.primaryTable as string, { plugin: c, step, index });
    }
  }

  const byParent = new Map<string, RecordEntry[]>();
  const roots: RecordEntry[] = [];
  for (const c of comps) {
    if (boundApiIds.has(c.id)) continue; // re-parented under the table it is bound to
    const parent = c.content?.parent as string | undefined;
    if (parent && ids.has(parent)) pushTo(byParent, parent, c);
    else roots.push(c);
  }

  const sortRecs = (a: RecordEntry, b: RecordEntry) => catRank(recordKind(a)) - catRank(recordKind(b)) || a.name.localeCompare(b.name);
  const build = (c: RecordEntry): TreeItem => {
    const extras: TreeItem[] = [];
    if (recordKind(c) === "table") {
      for (const api of (boundApiByTable.get(c.id) ?? []).sort(sortRecs)) extras.push(build(api));
      for (const { plugin, step, index } of stepsByTable.get(c.id) ?? []) {
        const stage = PLUGIN_STAGE_SHORT[step.stage as string] ?? (step.stage as string) ?? "";
        const pluginShort = plugin.name.replace(/\s*plug-?in$/i, "").trim() || plugin.name;
        extras.push({
          id: `${plugin.id}::step-${index}@${c.id}`,
          recordId: plugin.id,
          name: `${step.message}${stage ? " \u00b7 " + stage : ""} \u00b7 ${pluginShort}`,
          kind: "pluginStep",
          children: [],
        });
      }
    }
    return toItem(c, recordKind(c), [...extras, ...(byParent.get(c.id) ?? []).sort(sortRecs).map(build)]);
  };
  return roots.sort(sortRecs).map(build);
}

function scenarioTree(payload: ModelPayload): TreeItem[] {
  return recordsOfType(payload, "scenarios")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((sc) => {
      const stageIds = (sc.content?.stages ?? []) as string[];
      const children = stageIds
        .map((sid) => payload.records[sid])
        .filter(Boolean)
        .map((st) => toItem(st, "scenario stage"));
      return toItem(sc, "scenario", children);
    });
}

function requirementList(payload: ModelPayload): TreeItem[] {
  return recordsOfType(payload, "requirements")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((r) => toItem(r, "requirement"));
}

function themeTree(payload: ModelPayload): TreeItem[] {
  const reqs = recordsOfType(payload, "requirements");
  const scens = recordsOfType(payload, "scenarios");
  const caps = recordsOfType(payload, "capabilities")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((cap) => {
      const children = [
        ...reqs.filter((r) => (r.content?.capabilities ?? []).includes(cap.id)).map((r) => toItem(r, "requirement")),
        ...scens.filter((s) => s.content?.capability === cap.id).map((s) => toItem(s, "scenario")),
      ];
      return toItem(cap, "capability", children);
    });
  const concerns = recordsOfType(payload, "concerns")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => toItem(c, "concern"));
  return [...caps, ...concerns];
}

const FACET_TABS = [
  { id: "all", label: "All" },
  { id: "component", label: "Components" },
  { id: "scenario", label: "Scenarios" },
  { id: "requirement", label: "Requirements" },
  { id: "theme", label: "Themes" },
];

function buildTree(payload: ModelPayload, facet: string): TreeItem[] {
  switch (facet) {
    case "component":
      return componentForest(payload);
    case "scenario":
      return scenarioTree(payload);
    case "requirement":
      return requirementList(payload);
    case "theme":
      return themeTree(payload);
    default:
      return [
        { id: "grp-components", name: "Components", kind: "group", children: componentForest(payload) },
        { id: "grp-scenarios", name: "Scenarios", kind: "group", children: scenarioTree(payload) },
        { id: "grp-requirements", name: "Requirements", kind: "group", children: requirementList(payload) },
        { id: "grp-themes", name: "Themes", kind: "group", children: themeTree(payload) },
      ];
  }
}

function filterTree(items: TreeItem[], q: string): TreeItem[] {
  if (!q) return items;
  const out: TreeItem[] = [];
  for (const item of items) {
    const kids = filterTree(item.children, q);
    const self = item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q);
    if (self || kids.length) out.push({ ...item, children: kids.length ? kids : item.children });
  }
  return out;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 120ms" }}>
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TreeRow({
  item,
  depth,
  expanded,
  toggle,
  onPick,
  seededIds,
}: {
  item: TreeItem;
  depth: number;
  expanded: Set<string>;
  toggle: (id: string) => void;
  onPick: (id: string) => void;
  seededIds: Set<string>;
}) {
  const isGroup = item.kind === "group";
  const hasChildren = item.children.length > 0;
  const open = expanded.has(item.id);
  const cat = categoryOf(item.kind);
  const active = item.recordId ? seededIds.has(item.recordId) : false;

  return (
    <Box>
      <Flex
        align="center"
        gap="7px"
        pl={`${8 + depth * 18}px`}
        pr="10px"
        py="5px"
        borderRadius="7px"
        bg={active ? "accent.900" : "transparent"}
        border="1px solid"
        borderColor={active ? "accent.600" : "transparent"}
        _hover={{ bg: active ? "accent.900" : "surface.2" }}
        cursor="pointer"
        onClick={() => {
          if (item.recordId) onPick(item.recordId);
          else if (hasChildren) toggle(item.id);
        }}
      >
        <Box
          as="span"
          w="14px"
          color="text-faint"
          onClick={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            if (hasChildren) toggle(item.id);
          }}
        >
          {hasChildren ? <Chevron open={open} /> : null}
        </Box>
        {isGroup ? (
          <KindIcon name="layers" size={15} color="#8b98a8" />
        ) : (
          <KindIcon kind={item.kind} size={15} color={cat.color} />
        )}
        <Text fontSize={isGroup ? "13px" : "12.5px"} fontWeight={isGroup ? 750 : active ? 650 : 500} color={isGroup ? "text-strong" : active ? "text-strong" : "gray.300"} noOfLines={1}>
          {item.name}
        </Text>
        {!isGroup ? (
          <Text fontSize="10px" color="text-faint" noOfLines={1}>
            {kindLabel(item.kind)}
          </Text>
        ) : null}
        {hasChildren ? (
          <Badge ml="auto" fontSize="9px" bg="surface.3" color="text-faint" borderRadius="full" px="7px">
            {item.children.length}
          </Badge>
        ) : null}
      </Flex>
      {hasChildren && open ? (
        <Box>
          {item.children.map((c) => (
            <TreeRow key={c.id} item={c} depth={depth + 1} expanded={expanded} toggle={toggle} onPick={onPick} seededIds={seededIds} />
          ))}
        </Box>
      ) : null}
    </Box>
  );
}

export function FilterExplorer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const payload = useWorkbench((s) => s.payload);
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const toggleSeed = useWorkbench((s) => s.toggleSeed);
  const clearFocus = useWorkbench((s) => s.clearFocus);
  const [facet, setFacet] = useState("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["grp-components", "grp-scenarios", "grp-requirements", "grp-themes"]));

  const seededIds = useMemo(() => new Set(focusSeeds), [focusSeeds]);

  const q = query.trim().toLowerCase();
  const tree = useMemo(() => (payload ? filterTree(buildTree(payload, facet), q) : []), [payload, facet, q]);

  // Every node that has children (for Expand all).
  const allExpandableIds = useMemo(() => {
    const ids: string[] = [];
    const walk = (items: TreeItem[]) => items.forEach((i) => { if (i.children.length) { ids.push(i.id); walk(i.children); } });
    walk(tree);
    return ids;
  }, [tree]);

  // When searching, expand everything so matches are visible.
  const effectiveExpanded = useMemo(() => {
    if (!q) return expanded;
    const all = new Set<string>();
    const walk = (items: TreeItem[]) => items.forEach((i) => (all.add(i.id), walk(i.children)));
    walk(tree);
    return all;
  }, [q, expanded, tree]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const pick = (id: string) => {
    // Multi-select: pin/unpin the item and keep the explorer open.
    toggleSeed(id);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full" scrollBehavior="inside" isCentered>
      <ModalOverlay bg="rgba(6,9,13,0.6)" />
      <ModalContent bg="app-bg" m={{ base: 0, md: "3vh 4vw" }} maxW={{ base: "100%", md: "1000px" }} borderRadius={{ base: 0, md: "16px" }} border="1px solid" borderColor="surface.border" overflow="hidden">
        <Flex direction="column" px="22px" py="16px" borderBottom="1px solid" borderColor="surface.border" gap="12px">
          <Flex align="center" justify="space-between">
            <Box>
              <Text fontSize="10px" fontWeight={800} letterSpacing="0.1em" textTransform="uppercase" color="accent.300">
                Explore &amp; filter
              </Text>
              <Text fontSize="19px" fontWeight={750} color="text-strong">
                {payload?.model.name}
              </Text>
            </Box>
            <ModalCloseButton position="static" size="lg" />
          </Flex>
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search every component, scenario, stage, requirement and theme…"
            bg="surface.1"
            borderColor="surface.border"
            _focusVisible={{ borderColor: "accent.500", boxShadow: "none" }}
          />
          <Flex gap="6px" wrap="wrap" align="center">
            {FACET_TABS.map((t) => (
              <Box
                key={t.id}
                as="button"
                onClick={() => setFacet(t.id)}
                px="12px"
                py="5px"
                borderRadius="full"
                fontSize="12px"
                fontWeight={650}
                bg={facet === t.id ? "accent.600" : "surface.2"}
                color={facet === t.id ? "white" : "text-muted"}
                border="1px solid"
                borderColor={facet === t.id ? "accent.500" : "surface.border"}
                _hover={{ bg: facet === t.id ? "accent.600" : "surface.3" }}
              >
                {t.label}
              </Box>
            ))}
            <Flex ml="auto" gap="6px">
              <Box
                as="button"
                onClick={() => setExpanded(new Set(allExpandableIds))}
                px="10px"
                py="5px"
                borderRadius="full"
                fontSize="12px"
                fontWeight={650}
                bg="surface.2"
                color="text-muted"
                border="1px solid"
                borderColor="surface.border"
                _hover={{ bg: "surface.3", color: "text-strong" }}
                title="Expand every node"
              >
                Expand all
              </Box>
              <Box
                as="button"
                onClick={() => setExpanded(new Set())}
                px="10px"
                py="5px"
                borderRadius="full"
                fontSize="12px"
                fontWeight={650}
                bg="surface.2"
                color="text-muted"
                border="1px solid"
                borderColor="surface.border"
                _hover={{ bg: "surface.3", color: "text-strong" }}
                title="Collapse every node"
              >
                Collapse all
              </Box>
            </Flex>
          </Flex>
        </Flex>
        <ModalBody p="14px 16px">
          {tree.length === 0 ? (
            <Flex align="center" justify="center" py="60px">
              <Text color="text-faint">No matching elements.</Text>
            </Flex>
          ) : (
            tree.map((item) => (
              <TreeRow key={item.id} item={item} depth={0} expanded={effectiveExpanded} toggle={toggle} onPick={pick} seededIds={seededIds} />
            ))
          )}
        </ModalBody>
        <Flex align="center" justify="space-between" px="20px" py="12px" borderTop="1px solid" borderColor="surface.border" gap="10px">
          <Text fontSize="12px" color="text-muted">
            {focusSeeds.length ? `${focusSeeds.length} item${focusSeeds.length > 1 ? "s" : ""} focused` : "Click an element to focus it — related items light up across every diagram."}
          </Text>
          <Flex gap="8px">
            {focusSeeds.length ? (
              <Box as="button" onClick={() => clearFocus()} fontSize="12px" fontWeight={650} color="text-muted" px="12px" py="6px" borderRadius="8px" bg="surface.2" border="1px solid" borderColor="surface.border" _hover={{ bg: "surface.3" }}>
                Clear all
              </Box>
            ) : null}
            <Box as="button" onClick={onClose} fontSize="12px" fontWeight={700} color="white" px="16px" py="6px" borderRadius="8px" bg="accent.600" _hover={{ bg: "accent.500" }}>
              Done
            </Box>
          </Flex>
        </Flex>
      </ModalContent>
    </Modal>
  );
}
