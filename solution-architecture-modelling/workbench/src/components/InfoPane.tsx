import { useMemo } from "react";
import { Box, Flex, Text, Button, Divider, Tooltip } from "@chakra-ui/react";
import { useWorkbench } from "../store";
import { typeLabel, categoryOf, viewMeta, recordKindLabel, recordKind } from "../lib/semantics";
import { KindIcon } from "../lib/icons";
import { traceGroups, type TraceGroup } from "../lib/roles";
import { computeLineage } from "../lib/lineage";
import { ScreenTracePanel } from "./ScreenTracePanel";
import type { ModelPayload, RecordEntry, ReferenceLink } from "../types";

interface PluginStepImage { name: string; type?: string; alias?: string; attributes?: string[] }
interface PluginStep {
  message: string;
  stage?: string;
  mode?: string;
  rank?: number;
  primaryTable?: string;
  filteringAttributes?: string[];
  description?: string;
  images?: PluginStepImage[];
}
const PLUGIN_STAGE_LABELS: Record<string, string> = {
  PreValidation: "Pre-validation",
  PreOperation: "Pre-operation",
  MainOperation: "Main operation",
  PostOperation: "Post-operation",
};

function humanizeKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

function RecordLink({ id, label }: { id: string; label?: string }) {
  const payload = useWorkbench((s) => s.payload)!;
  const open = useWorkbench((s) => s.openRecordInBestView);
  const pinCurrent = useWorkbench((s) => s.pinCurrent);
  const rec = payload.records[id];
  if (!rec) return <Text as="span" fontSize="12px" color="text-muted">{label ?? id}</Text>;
  const cat = categoryOf(recordKind(rec));
  return (
    <Flex
      as="button"
      onClick={(e) => {
        // Ctrl/Cmd-click keeps the current item pinned while navigating to this one.
        if ((e as unknown as MouseEvent).ctrlKey || (e as unknown as MouseEvent).metaKey) pinCurrent();
        open(id);
      }}
      align="center"
      gap="6px"
      px="7px"
      py="3px"
      borderRadius="6px"
      bg="surface.2"
      border="1px solid"
      borderColor="surface.border"
      _hover={{ bg: "surface.3", borderColor: "accent.600" }}
      maxW="100%"
    >
      <KindIcon kind={recordKind(rec)} size={13} color={cat.color} />
      <Text fontSize="11.5px" color="text-strong" noOfLines={1}>
        {label ?? rec.name}
      </Text>
    </Flex>
  );
}

function FactValue({ value }: { value: any }) {
  const payload = useWorkbench((s) => s.payload)!;
  if (value == null) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    const str = String(value);
    if (typeof value === "string" && payload.records[value]) return <RecordLink id={value} />;
    return <Text fontSize="12px" color="text-muted" whiteSpace="pre-wrap">{str}</Text>;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <Text fontSize="12px" color="text-faint">—</Text>;
    return (
      <Flex wrap="wrap" gap="5px">
        {value.map((item, i) =>
          typeof item === "string" && payload.records[item] ? (
            <RecordLink key={i} id={item} />
          ) : typeof item === "object" && item !== null ? (
            <Box key={i} px="7px" py="3px" bg="surface.2" borderRadius="6px" border="1px solid" borderColor="surface.border" fontSize="11px" color="text-muted">
              {Object.entries(item).slice(0, 4).map(([k, v]) => `${k}: ${typeof v === "object" ? "…" : v}`).join(" · ")}
            </Box>
          ) : (
            <Box key={i} px="7px" py="3px" bg="surface.2" borderRadius="6px" fontSize="11px" color="text-muted">
              {String(item)}
            </Box>
          ),
        )}
      </Flex>
    );
  }
  // object
  return (
    <Box pl="8px" borderLeft="2px solid" borderColor="surface.border">
      {Object.entries(value).slice(0, 10).map(([k, v]) => (
        <Flex key={k} gap="6px" mb="2px" wrap="wrap">
          <Text fontSize="11px" fontWeight={650} color="text-faint" minW="90px">
            {humanizeKey(k)}
          </Text>
          <Box flex="1" minW="120px">
            <FactValue value={v} />
          </Box>
        </Flex>
      ))}
    </Box>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box mb="14px">
      <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.08em" textTransform="uppercase" color="accent.300" mb="6px">
        {title}
      </Text>
      {children}
    </Box>
  );
}

function DirArrow({ dir }: { dir: "out" | "in" }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ transform: dir === "in" ? "rotate(180deg)" : undefined, flexShrink: 0 }}>
      <path d="M5 12h13M12 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LineageRow({ label, kind, ids }: { label: string; kind: string; ids: string[] }) {
  if (!ids.length) return null;
  const cat = categoryOf(kind);
  const MAX = 30;
  const shown = ids.slice(0, MAX);
  const extra = ids.length - shown.length;
  return (
    <Box mb="8px">
      <Flex align="center" gap="6px" mb="4px">
        <KindIcon kind={kind} size={13} color={cat.color} />
        <Text fontSize="11px" fontWeight={750} color="text-strong">
          {label}
        </Text>
        <Text fontSize="10px" color="text-faint">
          ({ids.length})
        </Text>
      </Flex>
      <Flex wrap="wrap" gap="5px" pl="18px">
        {shown.map((id) => (
          <RecordLink key={id} id={id} />
        ))}
        {extra > 0 ? (
          <Text fontSize="10px" color="text-faint" alignSelf="center">
            +{extra} more
          </Text>
        ) : null}
      </Flex>
    </Box>
  );
}

function RoleGroup({ group }: { group: TraceGroup }) {
  const MAX = 40;
  const shown = group.items.slice(0, MAX);
  const extra = group.items.length - shown.length;
  const color = group.dir === "out" ? "#5fa8ff" : "#f2b45e";
  return (
    <Box mb="9px">
      <Flex align="center" gap="6px" mb="4px">
        <Box color={color}>
          <DirArrow dir={group.dir} />
        </Box>
        <Text fontSize="11px" fontWeight={750} color="text-strong">
          {group.role}
        </Text>
        <Text fontSize="10px" color="text-faint">
          ({group.items.length})
        </Text>
      </Flex>
      <Flex wrap="wrap" gap="5px" pl="18px">
        {shown.map((it) => (
          <RecordLink key={it.id} id={it.id} label={it.name} />
        ))}
        {extra > 0 ? (
          <Text fontSize="10px" color="text-faint" alignSelf="center">
            +{extra} more
          </Text>
        ) : null}
      </Flex>
    </Box>
  );
}

function RecordDetail({ record, payload, compact = false }: { record: RecordEntry; payload: ModelPayload; compact?: boolean }) {
  const open = useWorkbench((s) => s.openRecordInBestView);
  const setActiveView = useWorkbench((s) => s.setActiveView);
  const activeViewId = useWorkbench((s) => s.activeViewId);
  const showTraceMap = useWorkbench((s) => s.showTraceMap);
  const cat = categoryOf(recordKind(record));
  const refs = payload.references[record.id] ?? { incoming: [], outgoing: [] };
  const views = payload.recordViews[record.id] ?? [];
  const preferred = payload.preferredViews[record.id];

  const factEntries = useMemo(() => Object.entries(record.facts ?? {}).filter(([k]) => k !== "pluginSteps"), [record]);
  const pluginSteps = useMemo(() => ((record.content as any)?.pluginSteps ?? []) as PluginStep[], [record]);
  const trace = useMemo(() => traceGroups(payload, record.id), [payload, record.id]);
  const lineage = useMemo(() => computeLineage(payload, record.id), [payload, record.id]);
  const hasLineage = lineage.scenarios.length + lineage.requirements.length + lineage.themes.length > 0;

  return (
    <Box>
      <Flex align="center" gap="7px" mb="3px">
        <KindIcon kind={recordKind(record)} size={15} color={cat.color} />
        <Text fontSize="10.5px" fontWeight={700} letterSpacing="0.03em" color={cat.color}>
          {recordKindLabel(record)}
        </Text>
      </Flex>
      <Text fontSize="17px" fontWeight={750} color="text-strong" lineHeight="1.2" mb="3px">
        {record.name}
      </Text>
      <Text fontSize="10px" fontFamily="mono" color="text-faint" mb="10px">
        {record.id}
      </Text>

      <Flex gap="6px" mb="12px" wrap="wrap">
        {preferred && preferred !== activeViewId ? (
          <Button size="xs" colorScheme="cyan" variant="solid" onClick={() => open(record.id)}>
            Show in {viewMeta(payload.views.find((v) => v.id === preferred)?.kind ?? ("solutionOverview" as any)).short} view →
          </Button>
        ) : null}
        {payload.views.some((v) => v.kind === "planTraceability") ? (
          <Button
            size="xs"
            colorScheme="cyan"
            variant="outline"
            leftIcon={<KindIcon name="compass" size={12} />}
            onClick={() => showTraceMap(record.id)}
          >
            Trace map →
          </Button>
        ) : null}
      </Flex>

      {views.length ? (
        <Section title={`Appears in ${views.length} view${views.length > 1 ? "s" : ""}`}>
          <Flex wrap="wrap" gap="5px">
            {views.map((viewId) => {
              const view = payload.views.find((v) => v.id === viewId);
              if (!view) return null;
              return (
                <Box
                  key={viewId}
                  as="button"
                  onClick={() => setActiveView(viewId)}
                  px="8px"
                  py="3px"
                  borderRadius="6px"
                  fontSize="11px"
                  bg={viewId === activeViewId ? "accent.700" : "surface.2"}
                  color={viewId === activeViewId ? "white" : "text-muted"}
                  border="1px solid"
                  borderColor={viewId === activeViewId ? "accent.500" : "surface.border"}
                  _hover={{ bg: "surface.3" }}
                >
                  {viewMeta(view.kind).label}
                </Box>
              );
            })}
          </Flex>
        </Section>
      ) : null}

      {hasLineage ? (
        <Section title="Lineage">
          <LineageRow label="Scenarios" kind="scenario" ids={lineage.scenarios} />
          <LineageRow label="Requirements" kind="requirement" ids={lineage.requirements} />
          <LineageRow label="Themes" kind="capability" ids={lineage.themes} />
        </Section>
      ) : null}

      {record.summary ? (
        <Section title="Summary">
          <Text fontSize="12.5px" color="gray.300" lineHeight="1.5">
            {record.summary}
          </Text>
        </Section>
      ) : null}

      {compact ? null : (
        <>
          {pluginSteps.length ? (
            <Section title={`Step registration${pluginSteps.length > 1 ? "s" : ""}`}>
              {pluginSteps.map((step, i) => {
                const pills = [
                  step.stage ? PLUGIN_STAGE_LABELS[step.stage] ?? step.stage : null,
                  step.mode === "Synchronous" ? "Sync" : step.mode === "Asynchronous" ? "Async" : step.mode || null,
                  step.rank ? `Rank ${step.rank}` : null,
                ].filter(Boolean) as string[];
                return (
                  <Box key={i} mb="8px" p="9px 10px" bg="surface.1" border="1px solid" borderColor="surface.border" borderRadius="9px">
                    <Flex align="center" gap="6px" wrap="wrap" mb="7px">
                      <Box px="9px" py="2px" borderRadius="full" bg={cat.soft} border="1px solid" borderColor={cat.color}>
                        <Text fontSize="11.5px" fontWeight={750} color="text-strong">{step.message}</Text>
                      </Box>
                      {pills.map((p) => (
                        <Box key={p} px="7px" py="2px" borderRadius="full" bg="surface.3" border="1px solid" borderColor="surface.border">
                          <Text fontSize="10.5px" fontWeight={650} color="text-muted">{p}</Text>
                        </Box>
                      ))}
                    </Flex>
                    {step.primaryTable ? (
                      <Flex align="center" gap="7px" mb="6px" wrap="wrap">
                        <Text fontSize="10px" fontWeight={650} color="text-faint" minW="88px">Primary table</Text>
                        <RecordLink id={step.primaryTable} />
                      </Flex>
                    ) : null}
                    {step.filteringAttributes?.length ? (
                      <Flex gap="7px" mb="6px" wrap="wrap" align="flex-start">
                        <Text fontSize="10px" fontWeight={650} color="text-faint" minW="88px" pt="2px">Filtering attrs</Text>
                        <Flex gap="4px" wrap="wrap">
                          {step.filteringAttributes.map((a) => (
                            <Box key={a} px="6px" py="1px" borderRadius="5px" bg="surface.2" border="1px solid" borderColor="surface.border">
                              <Text fontSize="10.5px" fontFamily="mono" color="text-muted">{a}</Text>
                            </Box>
                          ))}
                        </Flex>
                      </Flex>
                    ) : null}
                    {step.images?.length ? (
                      <Box mb="6px">
                        <Text fontSize="10px" fontWeight={650} color="text-faint" mb="4px">Entity images</Text>
                        {step.images.map((img, j) => (
                          <Flex key={j} align="center" gap="7px" mb="3px" wrap="wrap">
                            <Box px="7px" py="1px" borderRadius="full" bg="surface.3" border="1px solid" borderColor="surface.border">
                              <Text fontSize="10px" fontWeight={700} color="text-muted">
                                {img.type === "PreImage" ? "Pre" : img.type === "PostImage" ? "Post" : img.type ?? "Image"}
                              </Text>
                            </Box>
                            <Text fontSize="11.5px" fontWeight={600} color="text-strong">{img.name}</Text>
                            {img.attributes?.length ? (
                              <Text fontSize="10.5px" color="text-faint" noOfLines={1}>{img.attributes.join(", ")}</Text>
                            ) : null}
                          </Flex>
                        ))}
                      </Box>
                    ) : null}
                    {step.description ? (
                      <Text fontSize="11.5px" color="gray.300" lineHeight="1.45">{step.description}</Text>
                    ) : null}
                  </Box>
                );
              })}
            </Section>
          ) : null}

          {factEntries.length ? (
            <Section title="Details">
              <Box>
                {factEntries.map(([key, value]) => (
                  <Flex key={key} gap="8px" mb="6px" wrap="wrap" align="flex-start">
                    <Text fontSize="11px" fontWeight={650} color="text-faint" minW="104px" pt="1px">
                      {humanizeKey(key)}
                    </Text>
                    <Box flex="1" minW="140px">
                      <FactValue value={value} />
                    </Box>
                  </Flex>
                ))}
              </Box>
            </Section>
          ) : null}

          <Divider borderColor="surface.border" my="12px" />

          <Section title="Traceability">
            {trace.length ? (
              trace.map((g) => <RoleGroup key={`${g.role}|${g.dir}`} group={g} />)
            ) : (
              <Text fontSize="11px" color="text-faint">
                No traced references.
              </Text>
            )}
          </Section>

          {record.source?.file ? (
            <Text fontSize="10px" fontFamily="mono" color="text-faint" mt="6px">
              {record.source.file}
              {record.source.line ? `:${record.source.line}` : ""}
            </Text>
          ) : null}
        </>
      )}
    </Box>
  );
}

function ModelOverview({ payload }: { payload: ModelPayload }) {
  const counts = payload.model.counts ?? {};
  const items: { label: string; value: any }[] = [
    { label: "Components", value: counts.components },
    { label: "Scenarios", value: counts.scenarios },
    { label: "Requirements", value: counts.requirements },
    { label: "Data schemas", value: counts.schemas },
    { label: "Views", value: payload.views.length },
    { label: "Records", value: Object.keys(payload.records).length },
  ];
  return (
    <Box>
      <Text fontSize="10.5px" fontWeight={700} textTransform="uppercase" letterSpacing="0.05em" color="accent.300" mb="3px">
        Model
      </Text>
      <Text fontSize="18px" fontWeight={750} color="text-strong" lineHeight="1.2" mb="2px">
        {payload.model.name}
      </Text>
      {payload.model.reviewStatus ? (
        <Text fontSize="11px" color="text-muted" mb="12px">
          Review status: {payload.model.reviewStatus}
        </Text>
      ) : null}
      <Flex wrap="wrap" gap="8px" mb="16px">
        {items.filter((i) => i.value != null).map((i) => (
          <Box key={i.label} bg="surface.2" border="1px solid" borderColor="surface.border" borderRadius="9px" px="12px" py="8px" minW="88px">
            <Text fontSize="20px" fontWeight={750} color="text-strong" lineHeight="1">
              {i.value}
            </Text>
            <Text fontSize="10px" color="text-faint" textTransform="uppercase" letterSpacing="0.04em" mt="2px">
              {i.label}
            </Text>
          </Box>
        ))}
      </Flex>
      <Box bg="surface.1" border="1px solid" borderColor="surface.border" borderRadius="10px" p="12px">
        <Text fontSize="11.5px" color="text-muted" lineHeight="1.55">
          Select any element on the diagram to see its details and traceability here. Use{" "}
          <Text as="span" color="accent.300" fontWeight={650}>Filter &amp; trace</Text> in the left panel to focus the
          diagram on a component, scenario, requirement or theme — related elements stay lit and the rest dims.
        </Text>
      </Box>
    </Box>
  );
}

// Small header bar above a record panel carrying its pin/unpin action.
function PanelBar({
  tone,
  label,
  actionLabel,
  onAction,
}: {
  tone: "pin" | "sel";
  label: string;
  actionLabel: string;
  onAction: () => void;
}) {
  const color = tone === "pin" ? "#f2b45e" : "#5fa8ff";
  return (
    <Flex align="center" justify="space-between" px="14px" py="6px" bg="surface.1" borderBottom="1px solid" borderColor="surface.border">
      <Flex align="center" gap="6px">
        <KindIcon name="pin" size={12} color={color} />
        <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.08em" textTransform="uppercase" color={color}>
          {label}
        </Text>
      </Flex>
      <Button
        size="xs"
        variant="ghost"
        height="22px"
        px="8px"
        fontSize="11px"
        color={color}
        leftIcon={<KindIcon name="pin" size={11} color={color} />}
        onClick={onAction}
        _hover={{ bg: "surface.3" }}
      >
        {actionLabel}
      </Button>
    </Flex>
  );
}

export function InfoPane() {
  const payload = useWorkbench((s) => s.payload);
  const selectedRecordId = useWorkbench((s) => s.selectedRecordId);
  const pinnedRecordId = useWorkbench((s) => s.pinnedRecordId);
  const pinRecord = useWorkbench((s) => s.pinRecord);
  const swapPinned = useWorkbench((s) => s.swapPinned);
  const toggleInfo = useWorkbench((s) => s.toggleInfo);
  if (!payload) return null;
  const pinned = pinnedRecordId ? payload.records[pinnedRecordId] ?? null : null;
  const selected = selectedRecordId ? payload.records[selectedRecordId] ?? null : null;
  const secondary = pinned && selected && selected.id !== pinned.id ? selected : null;

  // A UI screen is shown as its traceability panel; everything else as the standard record detail.
  const detailFor = (record: RecordEntry, compact?: boolean) =>
    record.type === "uiScreens" ? (
      <ScreenTracePanel screen={record} payload={payload} />
    ) : (
      <RecordDetail record={record} payload={payload} compact={compact} />
    );

  return (
    <Flex direction="column" h="100%" bg="panel-bg" borderLeft="1px solid" borderColor="panel-border" minH={0}>
      <Flex align="center" gap="6px" h="28px" px="8px" borderBottom="1px solid" borderColor="panel-border" flexShrink={0}>
        <Tooltip label="Collapse panel" hasArrow openDelay={400}>
          <Box as="button" onClick={toggleInfo} display="flex" alignItems="center" justifyContent="center" w="20px" h="20px" borderRadius="5px" color="text-muted" _hover={{ bg: "surface.2", color: "text-strong" }} aria-label="Collapse panel">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Box>
        </Tooltip>
        <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.09em" textTransform="uppercase" color="text-faint">
          Details
        </Text>
      </Flex>
      <Box flex="1" minH={0} overflowY="auto">
        {pinned ? (
          <>
            <PanelBar tone="pin" label="Pinned" actionLabel="Unpin" onAction={() => pinRecord(null)} />
            <Box p="16px" pt="12px">
              {detailFor(pinned)}
            </Box>
            {secondary ? (
              <Box borderTop="4px solid" borderColor="panel-border" bg="app-bg">
                <PanelBar tone="sel" label="Selected" actionLabel="Pin this" onAction={swapPinned} />
                <Box p="16px" pt="10px">
                  {detailFor(secondary, true)}
                </Box>
              </Box>
            ) : (
              <Box px="16px" pb="16px">
                <Text fontSize="11px" color="text-faint" lineHeight="1.5">
                  Click another element to inspect it here without losing the pin.{" "}
                  <Text as="span" color="text-muted" fontWeight={650}>Ctrl-click</Text> auto-pins the current item.
                </Text>
              </Box>
            )}
          </>
        ) : selected ? (
          <>
            <PanelBar tone="sel" label="Selected" actionLabel="Pin" onAction={() => pinRecord(selected.id)} />
            <Box p="16px" pt="12px">
              {detailFor(selected)}
            </Box>
          </>
        ) : (
          <Box p="16px">
            <ModelOverview payload={payload} />
          </Box>
        )}
      </Box>
    </Flex>
  );
}
