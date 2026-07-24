import { useMemo, useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import type { ModelPayload, RecordEntry } from "../types";
import { recordKind } from "../lib/semantics";
import { KindIcon } from "../lib/icons";

// AppSurface renders a UI screen as a NATIVE product surface — a model-driven app (sitemap +
// command bar + business-process-flow + form/view), a Power Pages portal page, a canvas/code app
// frame, or a Copilot Studio agent chat. This is driven entirely by the screen's model data
// (dataBindings -> fields, actions -> commands/stages, states -> notifications) and the referenced
// data-schema field metadata, so the preview reads like the real app rather than a generic
// storyboard. It intentionally uses a light Fluent palette so it looks like a real screenshot
// embedded in the (dark) workbench.

export interface SurfaceProps {
  app?: RecordEntry;
  screen: RecordEntry;
  screens: RecordEntry[];
  activeId: string;
  onSelect: (screenId: string) => void;
}

// ---- field resolution ------------------------------------------------------

interface FieldMeta {
  id: string;
  displayName: string;
  type: string;
  required?: boolean;
  key?: string;
  choiceSet?: string;
  lookupTarget?: string;
  maxLength?: number;
  format?: string;
}

interface Binding {
  control: string;
  schema: string;
  field: string;
  direction?: string;
}

function fieldsOf(payload: ModelPayload, schemaId: string): FieldMeta[] {
  const rec = payload.records[schemaId];
  return (rec?.content?.fields as FieldMeta[] | undefined) ?? [];
}

function resolveField(payload: ModelPayload, schemaId: string, fieldId: string): FieldMeta | undefined {
  return fieldsOf(payload, schemaId).find((f) => f.id === fieldId);
}

function choiceLabels(payload: ModelPayload, choiceSetId?: string): string[] {
  if (!choiceSetId) return [];
  const rec = payload.records[choiceSetId];
  const values = (rec?.content?.values as Array<{ label?: string }> | undefined) ?? [];
  return values.map((v) => v.label ?? "").filter(Boolean);
}

// A small deterministic bank of realistic sample values keyed off the field's display name / type,
// so a rendered form/grid looks populated like a real record instead of empty boxes.
function sampleValue(payload: ModelPayload, f: FieldMeta, rowSeed = 0): string {
  const dn = (f.displayName || f.id || "").toLowerCase();
  const type = (f.type || "string").toLowerCase();
  const pick = <T,>(arr: T[]): T => arr[(rowSeed + arr.length) % arr.length];

  if (type === "choice" || type === "picklist" || type === "optionset" || type === "state" || type === "status") {
    const labels = choiceLabels(payload, f.choiceSet);
    if (labels.length) return pick(labels);
  }
  if (type === "lookup" || type === "owner" || type === "customer") {
    const target = f.lookupTarget ? payload.records[f.lookupTarget]?.name : undefined;
    if (dn.includes("assigned") || dn.includes("owner")) return pick(["Priya Shah", "Repair Coordinator", "Marcus Bell"]);
    return target ? `${target.replace(/^schema-/, "")} #${1042 + rowSeed}` : pick(["Priya Shah", "North Shore Housing", "Marcus Bell"]);
  }
  if (type === "boolean" || type === "twooptions") return pick(["Yes", "No"]);
  if (type === "datetime") return pick(["12 Aug 2026  4:00 PM", "09 Aug 2026  9:30 AM", "14 Aug 2026  2:15 PM"]);
  if (type === "date") return pick(["12 Aug 2026", "09 Aug 2026", "14 Aug 2026"]);
  if (type === "money" || type === "currency") return pick(["£1,250.00", "£480.00", "£3,900.00"]);
  if (type === "int" || type === "integer" || type === "decimal" || type === "float" || type === "number") return pick(["2", "5", "1", "8"]);
  if (type === "guid" || type === "uniqueidentifier") return "—";
  if ((f.format || "").startsWith("autonumber") || dn.includes("reference") || dn.includes("number")) {
    const prefix = (f.format || "").match(/autonumber:([A-Z]+)/)?.[1] ?? (dn.includes("work") ? "WO" : dn.includes("task") ? "RT" : "TR");
    return `${prefix}-${(10482 + rowSeed).toString().padStart(6, "0")}`;
  }
  if (dn.includes("property") || dn.includes("address")) return pick(["14 Harbour View", "3 Maple Court", "27 Dockside Way"]);
  if (dn.includes("tenant") || dn.includes("name")) return pick(["North Shore Housing", "A. Okafor", "L. Nowak"]);
  if (dn.includes("email")) return pick(["tenant@nshousing.example", "coord@nshousing.example"]);
  if (dn.includes("phone")) return pick(["0161 496 0148", "0161 496 0210"]);
  if (dn.includes("description") || dn.includes("detail") || dn.includes("scope") || dn.includes("rationale") || dn.includes("note"))
    return pick([
      "Water is leaking beneath the kitchen sink; tenant reports a nearby electrical socket.",
      "Attend active leak and assess electrical proximity before work begins.",
      "Escalated for emergency review due to water near an electrical socket.",
    ]);
  if (dn.includes("consent") || dn.includes("confirm")) return "Yes";
  if (dn.includes("evidence") || dn.includes("photo") || dn.includes("attachment")) return "2 photos";
  if (dn.includes("window") || dn.includes("appointment") || dn.includes("preferred")) return "Weekday morning";
  if (dn.includes("access")) return "Please call before entering";
  return pick(["Ready", "Confirmed", "In review"]);
}

// Canonical Power Platform semantic palette (mda-branding house style). Literal hex lives ONLY here
// so every state / status colour agrees across the MDA, portal, canvas and agent surfaces.
const BRAND = "#0f6cbd"; // Fluent v9 webLightTheme colorBrandBackground
const SEMANTIC = {
  danger: { bg: "#FDECEC", fg: "#D13438", bar: "#D13438" },
  warning: { bg: "#FDF3EC", fg: "#CA5010", bar: "#CA5010" },
  info: { bg: "#EFF4FC", fg: "#0078D4", bar: "#0078D4" },
  success: { bg: "#E6F4EA", fg: "#107C10", bar: "#107C10" },
  neutral: { bg: "#F3F2F1", fg: "#57534f", bar: "#8A8886" },
  hold: { bg: "#FFF4CE", fg: "#8A5300", bar: "#C08A2E" },
} as const;
const STATE_TINT: Record<string, { bg: string; fg: string; bar: string }> = {
  default: SEMANTIC.neutral,
  loading: SEMANTIC.info,
  empty: SEMANTIC.neutral,
  "validation-error": SEMANTIC.warning,
  "permission-denied": SEMANTIC.danger,
  "external-error": SEMANTIC.danger,
  success: SEMANTIC.success,
  recovery: SEMANTIC.hold,
};
const stateTint = (kind?: string) => STATE_TINT[kind ?? "default"] ?? SEMANTIC.neutral;

// Brand mark — a single-initial chip filled with the brand colour (the house lockup), reused in
// every surface header so the whole suite reads as one product.
function BrandMark({ name, size = 28, bg = BRAND, fg = "#fff" }: { name: string; size?: number; bg?: string; fg?: string }) {
  const initial = (name || "A").trim().charAt(0).toUpperCase();
  return (
    <Flex align="center" justify="center" w={`${size}px`} h={`${size}px`} borderRadius="6px" bg={bg} flexShrink={0}>
      <Text fontSize={`${Math.round(size * 0.48)}px`} fontWeight={800} color={fg}>{initial}</Text>
    </Flex>
  );
}

// A Fluent-style tint status badge (identity/status belongs in the record header).
function StatusBadge({ label, kind }: { label: string; kind?: string }) {
  const t = stateTint(kind);
  return (
    <Flex align="center" gap="5px" px="8px" py="1px" borderRadius="10px" bg={t.bg} border={`1px solid ${t.bar}55`} flexShrink={0}>
      <Box w="6px" h="6px" borderRadius="full" bg={t.bar} />
      <Text fontSize="11px" fontWeight={700} color={t.fg} noOfLines={1}>{label}</Text>
    </Flex>
  );
}

// Decide whether a screen reads as a list/grid surface vs a record form.
function isListScreen(screen: RecordEntry): boolean {
  const name = (screen.name || "").toLowerCase();
  const purpose = (screen.content?.purpose as string | undefined ?? "").toLowerCase();
  return /queue|list|board|dashboard|inbox|results|search/.test(name) || /\b(queue|list of|awaiting|all )\b/.test(purpose);
}

// ---- native MDA field control ----------------------------------------------

function ctrlGlyph(type: string): string | null {
  const t = type.toLowerCase();
  if (t === "choice" || t === "picklist" || t === "optionset" || t === "boolean" || t === "twooptions") return "chevronDown";
  if (t === "lookup" || t === "owner" || t === "customer") return "search";
  if (t === "datetime" || t === "date") return "calendar";
  return null;
}

function MdaField({ payload, binding, full }: { payload: ModelPayload; binding: Binding; full?: boolean }) {
  const f = resolveField(payload, binding.schema, binding.field);
  const label = f?.displayName ?? binding.field;
  const required = !!f?.required && binding.direction !== "output";
  const readOnly = binding.direction === "output";
  const type = f?.type ?? "string";
  const memo = type.toLowerCase() === "memo" || type.toLowerCase() === "multiline" || /description|detail|scope|rationale|note/.test(label.toLowerCase());
  const glyph = ctrlGlyph(type);
  const value = f ? sampleValue(payload, f) : "";

  return (
    <Box gridColumn={full || memo ? "1 / -1" : undefined} minW={0}>
      <Flex align="center" gap="4px" mb="3px">
        {required ? <Text as="span" color="#a4262c" fontSize="12px" lineHeight="1">*</Text> : null}
        <Text fontSize="11.5px" color="#605e5c" noOfLines={1}>{label}</Text>
      </Flex>
      {readOnly ? (
        <Text fontSize="13px" color="#242424" fontWeight={600} borderBottom="1px solid transparent" pb="3px" noOfLines={memo ? 3 : 1}>
          {value}
        </Text>
      ) : (
        <Flex
          align={memo ? "flex-start" : "center"}
          bg="#fff"
          border="1px solid #d1d1d1"
          borderBottomColor="#616161"
          borderRadius="3px"
          px="8px"
          py={memo ? "7px" : "0"}
          h={memo ? "auto" : "30px"}
          minH={memo ? "58px" : undefined}
        >
          <Text fontSize="13px" color="#242424" flex="1" noOfLines={memo ? 3 : 1}>{value}</Text>
          {glyph && !memo ? <KindIcon name={glyph} size={13} color="#605e5c" /> : null}
        </Flex>
      )}
    </Box>
  );
}

// ---- business process flow bar ---------------------------------------------

function BpfBar({ stages, activeStage }: { stages: { id: string; label: string }[]; activeStage?: string }) {
  if (stages.length < 2) return null;
  const activeIdx = Math.max(0, stages.findIndex((s) => s.id === activeStage));
  return (
    <Flex align="stretch" h="34px" bg="#f3f2f1" borderBottom="1px solid #e1dfdd" flexShrink={0} overflow="hidden">
      {stages.map((s, i) => {
        const active = i === activeIdx;
        const done = i < activeIdx;
        return (
          <Flex
            key={s.id}
            align="center"
            gap="7px"
            pl={i === 0 ? "12px" : "20px"}
            pr="14px"
            position="relative"
            bg={active ? "#0f6cbd" : done ? "#deecdb" : "transparent"}
            flexShrink={0}
            css={{
              clipPath: i === 0
                ? "polygon(0 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 0 100%)"
                : "polygon(0 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 0 100%, 11px 50%)",
              marginLeft: i === 0 ? 0 : "-6px",
            }}
          >
            <Flex align="center" justify="center" w="16px" h="16px" borderRadius="full" flexShrink={0}
              bg={active ? "#fff" : done ? "#3aa460" : "#c8c6c4"}>
              <Text fontSize="9px" fontWeight={800} color={active ? "#0f6cbd" : "#fff"}>{done ? "✓" : i + 1}</Text>
            </Flex>
            <Text fontSize="11px" fontWeight={active ? 700 : 600} color={active ? "#fff" : done ? "#245a34" : "#605e5c"} noOfLines={1}>
              {s.label}
            </Text>
          </Flex>
        );
      })}
    </Flex>
  );
}

// ---- states notification strip (interactive preview) -----------------------

function StatesStrip({ states, selected, onSelect }: {
  states: Array<{ id: string; name: string; kind?: string; description?: string }>;
  selected: string;
  onSelect: (id: string) => void;
}) {
  if (!states.length) return null;
  const active = states.find((s) => s.id === selected) ?? states[0];
  const tint = stateTint(active.kind);
  return (
    <Box flexShrink={0}>
      <Flex gap="6px" px="14px" pt="9px" pb="7px" flexWrap="wrap" bg="#faf9f8">
        <Text fontSize="10px" fontWeight={700} letterSpacing="0.04em" textTransform="uppercase" color="#8a8886" mr="2px" alignSelf="center">
          Preview state
        </Text>
        {states.map((s) => {
          const on = s.id === active.id;
          const t = stateTint(s.kind);
          return (
            <Flex
              key={s.id}
              as="button"
              onClick={() => onSelect(s.id)}
              align="center"
              gap="5px"
              px="8px"
              py="2px"
              borderRadius="12px"
              bg={on ? t.bg : "#fff"}
              border="1px solid"
              borderColor={on ? t.bar : "#e1dfdd"}
            >
              <Box w="7px" h="7px" borderRadius="full" bg={t.bar} />
              <Text fontSize="11px" fontWeight={on ? 700 : 500} color={on ? t.fg : "#605e5c"}>{s.name}</Text>
            </Flex>
          );
        })}
      </Flex>
      {active.description ? (
        <Flex align="flex-start" gap="8px" mx="14px" mb="10px" px="11px" py="8px" borderRadius="3px" bg={tint.bg} borderLeft={`3px solid ${tint.bar}`}>
          <Text fontSize="12.5px" color={tint.fg} lineHeight="1.4">{active.description}</Text>
        </Flex>
      ) : null}
    </Box>
  );
}

// ---- MODEL-DRIVEN APP surface ----------------------------------------------

function screenGlyph(screen: RecordEntry): string {
  return isListScreen(screen) ? "grid" : "form";
}

function ModelDrivenSurfaceInner({ payload, app, screen, screens, activeId, onSelect }: SurfaceProps & { payload: ModelPayload }) {
  const appName = app?.name ?? "Model-driven app";
  const bindings = (screen.content?.dataBindings as Binding[] | undefined) ?? [];
  const actions = (screen.content?.actions as Array<{ id: string; label: string; stage?: string }> | undefined) ?? [];
  const states = (screen.content?.states as Array<{ id: string; name: string; kind?: string; description?: string }> | undefined) ?? [];
  const [stateId, setStateId] = useState(() => (states.find((s) => s.kind === "default" || s.kind === "success")?.id) ?? states[0]?.id ?? "");

  // Distinct BPF stages across this app's screens, ordered by first appearance; the current screen's
  // stage marks the active segment.
  const stages = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of screens) {
      for (const a of ((s.content?.actions as Array<{ stage?: string }> | undefined) ?? [])) {
        if (a.stage && !seen.has(a.stage)) seen.set(a.stage, a.stage);
      }
    }
    return [...seen.keys()].map((id) => ({
      id,
      label: (payload.records[id]?.name) ?? id.replace(/^stage-/, "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    }));
  }, [screens, payload]);
  const activeStage = actions.find((a) => a.stage)?.stage;
  const headerState = states.find((s) => s.id === stateId) ?? states[0];

  const list = isListScreen(screen);
  const gridSchemaId = bindings[0]?.schema;
  const gridFields = gridSchemaId ? fieldsOf(payload, gridSchemaId).filter((f) => f.key !== "primary").slice(0, 5) : [];

  return (
    <Flex direction="column" h="100%" minH={0} bg="#f5f5f5" fontFamily="'Segoe UI', system-ui, sans-serif" color="#242424">
      {/* App header — app-launcher waffle + brand lockup + command icons + account */}
      <Flex align="center" gap="11px" px="12px" h="48px" bg="#fff" borderBottom="1px solid #e1dfdd" flexShrink={0}>
        <KindIcon name="blocks" size={18} color="#605e5c" />
        <BrandMark name={appName} size={26} />
        <Text fontSize="15px" fontWeight={700} color="#242424" noOfLines={1}>{appName}</Text>
        <Flex ml="auto" align="center" gap="16px" color="#605e5c">
          <KindIcon name="search" size={16} color="#605e5c" />
          <KindIcon name="settings" size={16} color="#605e5c" />
          <KindIcon name="help" size={16} color="#605e5c" />
          <Flex align="center" justify="center" w="26px" h="26px" borderRadius="full" bg={BRAND}>
            <Text fontSize="11px" fontWeight={700} color="#fff">NS</Text>
          </Flex>
        </Flex>
      </Flex>

      <Flex flex="1" minH={0}>
        {/* Sitemap */}
        <Flex direction="column" w="240px" flexShrink={0} bg="#f6f6f6" borderRight="1px solid #e1dfdd" overflowY="auto">
          <Flex align="center" gap="8px" px="12px" h="40px" flexShrink={0} color="#605e5c" _hover={{ bg: "#f0f0f0" }}>
            <KindIcon name="home" size={15} color="#605e5c" />
            <Text fontSize="12.5px" color="#242424">Home</Text>
          </Flex>
          <Text px="12px" pt="8px" pb="4px" fontSize="10px" fontWeight={700} letterSpacing="0.05em" textTransform="uppercase" color="#8a8886">
            {appName.replace(/\s*(app|application)$/i, "")}
          </Text>
          {screens.map((s) => {
            const on = s.id === activeId;
            return (
              <Flex
                key={s.id}
                as="button"
                onClick={() => onSelect(s.id)}
                align="center"
                gap="9px"
                pl="12px"
                pr="10px"
                h="36px"
                flexShrink={0}
                textAlign="left"
                bg={on ? "#fff" : "transparent"}
                borderLeft={on ? "3px solid #0f6cbd" : "3px solid transparent"}
                _hover={{ bg: on ? "#fff" : "#efefef" }}
              >
                <KindIcon name={screenGlyph(s)} size={15} color={on ? "#0f6cbd" : "#605e5c"} />
                <Text fontSize="12.5px" fontWeight={on ? 700 : 500} color={on ? "#0f6cbd" : "#242424"} noOfLines={1}>{s.name}</Text>
              </Flex>
            );
          })}
          <Box flex="1" />
          <Flex align="center" gap="7px" px="12px" h="42px" flexShrink={0} borderTop="1px solid #e1dfdd" bg="#f6f6f6">
            <Text fontSize="12px" fontWeight={600} color="#242424" noOfLines={1}>{appName.replace(/\s*(app|application)$/i, "")}</Text>
            <Box ml="auto"><KindIcon name="chevronDown" size={13} color="#605e5c" /></Box>
          </Flex>
        </Flex>

        {/* Content */}
        <Flex direction="column" flex="1" minW={0} minH={0}>
          {/* Command bar */}
          <Flex align="center" gap="2px" px="10px" h="40px" bg="#faf9f8" borderBottom="1px solid #edebe9" flexShrink={0} overflowX="auto" css={{ "&::-webkit-scrollbar": { height: "0px" } }}>
            <CmdBtn glyph="plus" label="New" primary />
            <CmdBtn glyph="refresh" label="Refresh" />
            {actions.slice(0, 3).map((a) => (
              <CmdBtn key={a.id} glyph="edit" label={a.label} />
            ))}
            <Box flex="1" minW="10px" />
            <Flex align="center" gap="6px" bg="#fff" border="1px solid #d1d1d1" borderRadius="3px" px="8px" h="26px" flexShrink={0} minW="150px">
              <KindIcon name="search" size={13} color="#8a8886" />
              <Text fontSize="11.5px" color="#8a8886">Filter by keyword</Text>
            </Flex>
          </Flex>

          {list ? (
            /* ---- View / grid ---- */
            <Box flex="1" minH={0} overflow="auto" bg="#fff">
              <Flex align="center" gap="8px" px="16px" pt="12px" pb="8px">
                <Text fontSize="18px" fontWeight={700} color="#242424">{screen.name}</Text>
                <KindIcon name="chevronDown" size={15} color="#605e5c" />
                <Flex ml="auto" align="center" gap="4px" color="#0f6cbd">
                  <KindIcon name="columns" size={13} color="#0f6cbd" />
                  <Text fontSize="11.5px" fontWeight={600}>Edit columns</Text>
                </Flex>
              </Flex>
              <Box mx="16px" mb="16px" border="1px solid #edebe9" borderRadius="4px" overflow="hidden">
                <Flex bg="#faf9f8" borderBottom="1px solid #edebe9" h="34px" align="center">
                  <Box w="34px" flexShrink={0} />
                  {gridFields.map((f) => (
                    <Box key={f.id} flex="1" minW="120px" px="8px">
                      <Text fontSize="11.5px" fontWeight={700} color="#323130" noOfLines={1}>{f.displayName}</Text>
                    </Box>
                  ))}
                </Flex>
                {[0, 1, 2, 3].map((r) => (
                  <Flex key={r} h="38px" align="center" borderBottom="1px solid #f3f2f1" bg={r === 0 ? "#eff6fc" : "#fff"} _hover={{ bg: "#f3f9fd" }}>
                    <Flex w="34px" flexShrink={0} align="center" justify="center">
                      <Box w="14px" h="14px" borderRadius="2px" border="1.5px solid #8a8886" bg={r === 0 ? "#0f6cbd" : "transparent"} />
                    </Flex>
                    {gridFields.map((f, ci) => (
                      <Box key={f.id} flex="1" minW="120px" px="8px">
                        <Text fontSize="12.5px" color={ci === 0 ? "#0f6cbd" : "#242424"} fontWeight={ci === 0 ? 600 : 400} noOfLines={1}>
                          {sampleValue(payload, f, r)}
                        </Text>
                      </Box>
                    ))}
                  </Flex>
                ))}
              </Box>
            </Box>
          ) : (
            /* ---- Record form ---- */
            <Box flex="1" minH={0} overflow="auto">
              <BpfBar stages={stages} activeStage={activeStage} />
              {/* Form header — entity icon + record title + status badge + subtitle */}
              <Flex align="center" gap="12px" px="16px" pt="13px" pb="11px">
                <Flex align="center" justify="center" w="38px" h="38px" borderRadius="6px" bg={BRAND} flexShrink={0}>
                  <KindIcon name={screenGlyph(screen)} size={20} color="#fff" />
                </Flex>
                <Box minW={0} flex="1">
                  <Flex align="center" gap="9px" flexWrap="wrap">
                    <Text fontSize="17px" fontWeight={700} color="#242424" noOfLines={1}>{screen.name}</Text>
                    {headerState ? <StatusBadge label={headerState.name} kind={headerState.kind} /> : null}
                  </Flex>
                  <Text fontSize="11px" color="#605e5c" noOfLines={1}>{(screen.content?.purpose as string) ?? "Record"}</Text>
                </Box>
              </Flex>
              {/* Tabs */}
              <Flex align="center" gap="18px" px="16px" borderBottom="1px solid #edebe9" flexShrink={0}>
                {["General", "Related"].map((t, i) => (
                  <Box key={t} py="7px" borderBottom={i === 0 ? "2px solid #0f6cbd" : "2px solid transparent"}>
                    <Text fontSize="12.5px" fontWeight={i === 0 ? 700 : 500} color={i === 0 ? "#0f6cbd" : "#605e5c"}>{t}</Text>
                  </Box>
                ))}
              </Flex>
              <StatesStrip states={states} selected={stateId} onSelect={setStateId} />
              {/* Section */}
              <Box mx="16px" mb="18px" mt="4px" bg="#fff" border="1px solid #edebe9" borderRadius="4px" p="16px">
                <Text fontSize="12px" fontWeight={700} color="#323130" mb="12px" pb="7px" borderBottom="1px solid #f3f2f1">General</Text>
                {bindings.length ? (
                  <Box display="grid" gridTemplateColumns={{ base: "1fr", md: "1fr 1fr" }} gap="14px 26px">
                    {bindings.map((b, i) => <MdaField key={i} payload={payload} binding={b} />)}
                  </Box>
                ) : (
                  <Text fontSize="12px" color="#8a8886">This screen has no data-bound fields.</Text>
                )}
              </Box>
            </Box>
          )}
        </Flex>
      </Flex>
    </Flex>
  );
}

function CmdBtn({ glyph, label, primary }: { glyph: string; label: string; primary?: boolean }) {
  return (
    <Flex align="center" gap="6px" px="9px" h="30px" borderRadius="3px" flexShrink={0} _hover={{ bg: "#f3f2f1" }} cursor="default">
      <KindIcon name={glyph} size={14} color={primary ? "#0f6cbd" : "#605e5c"} />
      <Text fontSize="12px" fontWeight={primary ? 700 : 500} color={primary ? "#0f6cbd" : "#242424"} noOfLines={1}>{label}</Text>
    </Flex>
  );
}

// ---- POWER PAGES portal surface --------------------------------------------

function slug(s: string): string {
  return (s || "site").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "site";
}

function PortalSurface({ payload, app, screen, screens, activeId, onSelect }: SurfaceProps & { payload: ModelPayload }) {
  const siteName = app?.name ?? "Portal";
  const bindings = (screen.content?.dataBindings as Binding[] | undefined) ?? [];
  const actions = (screen.content?.actions as Array<{ id: string; label: string }> | undefined) ?? [];
  const states = (screen.content?.states as Array<{ id: string; name: string; kind?: string; description?: string }> | undefined) ?? [];
  const path = (screen.content?.route as string | undefined)?.replace(/^#/, "") ?? slug(screen.name);
  const primaryState = states.find((s) => s.kind === "success" || s.kind === "default") ?? states[0];
  const tint = stateTint(primaryState?.kind);

  return (
    <Flex direction="column" h="100%" minH={0} bg="#eef1f4" fontFamily="'Segoe UI', system-ui, sans-serif">
      {/* Browser chrome */}
      <Flex align="center" gap="8px" px="10px" py="6px" bg="#dfe3e8" flexShrink={0}>
        <Flex gap="5px" flexShrink={0}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => <Box key={c} w="10px" h="10px" borderRadius="full" bg={c} />)}
        </Flex>
        <Flex align="center" gap="6px" flex="1" minW={0} bg="#fff" borderRadius="14px" px="10px" py="4px" border="1px solid #cdd5df">
          <KindIcon name="lock" size={11} color="#2e9e5b" />
          <Text fontSize="11px" color="#39424d" fontFamily="mono" noOfLines={1}>{`https://${slug(siteName)}.powerappsportals.com/${path}`}</Text>
        </Flex>
        <KindIcon name="refresh" size={14} color="#8a96a3" />
      </Flex>

      {/* Portal top nav (branded) */}
      <Flex align="center" gap="16px" px="26px" h="56px" bg="#0b3b66" flexShrink={0}>
        <Flex align="center" gap="9px">
          <BrandMark name={siteName} size={30} bg="#ffffff" fg="#0b3b66" />
          <Text fontSize="15px" fontWeight={700} color="#fff" noOfLines={1}>{siteName}</Text>
        </Flex>
        <Flex align="center" gap="20px" ml="14px" display={{ base: "none", md: "flex" }}>
          {["Home", "Repairs", "Help"].map((l) => (
            <Text key={l} fontSize="13px" color="#dce6f0" fontWeight={500}>{l}</Text>
          ))}
        </Flex>
        <Flex ml="auto" align="center" gap="14px">
          <KindIcon name="search" size={15} color="#dce6f0" />
          <Flex align="center" gap="7px" bg="#ffffff1f" borderRadius="16px" px="12px" py="5px">
            <KindIcon kind="user" size={14} color="#fff" />
            <Text fontSize="12.5px" color="#fff" fontWeight={600}>Sign in</Text>
          </Flex>
        </Flex>
      </Flex>

      {/* Page body */}
      <Box flex="1" minH={0} overflow="auto">
        <Box maxW="860px" mx="auto" px="26px" py="22px">
          {/* Breadcrumb + screen switcher */}
          <Flex align="center" gap="7px" mb="14px" flexWrap="wrap">
            <Text fontSize="11.5px" color="#5a6673">Home</Text>
            <KindIcon name="chevronRight" size={11} color="#98a4b0" />
            <Text fontSize="11.5px" color="#0b3b66" fontWeight={600}>{screen.name}</Text>
            <Flex gap="6px" ml="auto" flexWrap="wrap">
              {screens.filter((s) => s.id !== activeId).slice(0, 4).map((s) => (
                <Text key={s.id} as="button" onClick={() => onSelect(s.id)} fontSize="11px" color="#0b5cab" textDecoration="underline" _hover={{ color: "#08498a" }}>
                  {s.name}
                </Text>
              ))}
            </Flex>
          </Flex>

          <Text fontSize="26px" fontWeight={800} color="#1a2733" mb="4px" lineHeight="1.15">{screen.name}</Text>
          <Text fontSize="13.5px" color="#5a6673" mb="18px">{(screen.content?.purpose as string) ?? ""}</Text>

          {primaryState?.description ? (
            <Flex align="flex-start" gap="9px" mb="18px" px="14px" py="11px" borderRadius="6px" bg={tint.bg} borderLeft={`4px solid ${tint.bar}`}>
              <Text fontSize="13px" color={tint.fg} lineHeight="1.45">{primaryState.description}</Text>
            </Flex>
          ) : null}

          {/* Portal basic form */}
          <Box bg="#fff" border="1px solid #dbe1e8" borderRadius="10px" p="22px" boxShadow="0 1px 3px rgba(16,32,54,0.06)">
            {bindings.length ? (
              <Box display="grid" gridTemplateColumns={{ base: "1fr", md: "1fr 1fr" }} gap="16px 22px">
                {bindings.map((b, i) => <PortalField key={i} payload={payload} binding={b} />)}
              </Box>
            ) : (
              <Text fontSize="13px" color="#8a8886">This page has no form fields.</Text>
            )}
            <Flex gap="10px" mt="22px" pt="18px" borderTop="1px solid #eef1f4" flexWrap="wrap">
              {(actions.length ? actions : [{ id: "submit", label: "Submit" }]).slice(0, 3).map((a, i) => (
                <Flex key={a.id} align="center" px="18px" h="40px" borderRadius="6px"
                  bg={i === 0 ? "#0b5cab" : "#fff"} border="1px solid" borderColor={i === 0 ? "#0b5cab" : "#c3ccd6"}>
                  <Text fontSize="13px" fontWeight={700} color={i === 0 ? "#fff" : "#0b3b66"}>{a.label}</Text>
                </Flex>
              ))}
            </Flex>
          </Box>

          {states.length > 1 ? (
            <Flex gap="7px" mt="14px" flexWrap="wrap">
              <Text fontSize="10.5px" fontWeight={700} textTransform="uppercase" letterSpacing="0.05em" color="#8a96a3" alignSelf="center">States</Text>
              {states.map((s) => {
                const t = stateTint(s.kind);
                return (
                  <Flex key={s.id} align="center" gap="5px" px="9px" py="3px" borderRadius="13px" bg="#fff" border="1px solid #dbe1e8">
                    <Box w="7px" h="7px" borderRadius="full" bg={t.bar} />
                    <Text fontSize="11px" color="#5a6673">{s.name}</Text>
                  </Flex>
                );
              })}
            </Flex>
          ) : null}
        </Box>
      </Box>
    </Flex>
  );
}

function PortalField({ payload, binding }: { payload: ModelPayload; binding: Binding }) {
  const f = resolveField(payload, binding.schema, binding.field);
  const label = f?.displayName ?? binding.field;
  const required = !!f?.required && binding.direction !== "output";
  const readOnly = binding.direction === "output";
  const type = f?.type ?? "string";
  const memo = type.toLowerCase() === "memo" || /description|detail|scope|rationale|note/.test(label.toLowerCase());
  const glyph = ctrlGlyph(type);
  const value = f ? sampleValue(payload, f) : "";
  return (
    <Box gridColumn={memo ? "1 / -1" : undefined} minW={0}>
      <Flex align="center" gap="4px" mb="5px">
        <Text fontSize="12.5px" fontWeight={600} color="#39424d" noOfLines={1}>{label}</Text>
        {required ? <Text as="span" color="#c0392b" fontSize="13px" lineHeight="1">*</Text> : null}
      </Flex>
      {readOnly ? (
        <Text fontSize="14px" color="#1a2733" fontWeight={600}>{value}</Text>
      ) : (
        <Flex align={memo ? "flex-start" : "center"} bg={memo ? "#fff" : "#f7f9fb"} border="1px solid #c3ccd6" borderRadius="6px" px="11px"
          py={memo ? "9px" : "0"} h={memo ? "auto" : "40px"} minH={memo ? "72px" : undefined}>
          <Text fontSize="13.5px" color="#3a4653" flex="1" noOfLines={memo ? 3 : 1}>{value}</Text>
          {glyph && !memo ? <KindIcon name={glyph} size={15} color="#8a96a3" /> : null}
        </Flex>
      )}
    </Box>
  );
}

// ---- CANVAS / CODE app surface ---------------------------------------------

// Canvas apps are colourful/branded; code apps follow the Fluent webLightTheme brand look (house
// style says a companion code app shares the MDA's brand). One palette per kind.
const CANVAS_THEME = {
  canvasApp: { accent: "#742774", chipBg: "#f3eef3", chipBorder: "#e3d9e3", chipText: "#5c3a5c", title: "#2a1a2a", sub: "#6b586b", cardBorder: "#e6dee6", cardLabel: "#8a6f8a", cardValue: "#2a1a2a", cardGlyph: "#a888a8", btnBorder: "#d8c9d8" },
  codeApp: { accent: BRAND, chipBg: "#eef4fb", chipBorder: "#d6e4f5", chipText: "#1a4e7a", title: "#1a2733", sub: "#5a6673", cardBorder: "#dbe6f2", cardLabel: "#5a7391", cardValue: "#1a2733", cardGlyph: "#93b0cf", btnBorder: "#c3d4e8" },
} as const;
type CanvasTheme = (typeof CANVAS_THEME)[keyof typeof CANVAS_THEME];

function CanvasSurface({ payload, app, screen, screens, activeId, onSelect }: SurfaceProps & { payload: ModelPayload }) {
  const appName = app?.name ?? "App";
  const kind = app ? recordKind(app) : "canvasApp";
  const th = CANVAS_THEME[kind === "codeApp" ? "codeApp" : "canvasApp"];
  const bindings = (screen.content?.dataBindings as Binding[] | undefined) ?? [];
  const actions = (screen.content?.actions as Array<{ id: string; label: string }> | undefined) ?? [];
  const states = (screen.content?.states as Array<{ id: string; name: string; kind?: string; description?: string }> | undefined) ?? [];
  const primaryState = states.find((s) => s.kind === "success" || s.kind === "default") ?? states[0];
  const tint = stateTint(primaryState?.kind);
  return (
    <Flex direction="column" h="100%" minH={0} bg="#eef0f3" fontFamily="'Segoe UI', system-ui, sans-serif">
      {/* App bar */}
      <Flex align="center" gap="11px" px="14px" h="52px" bg={th.accent} flexShrink={0}>
        <BrandMark name={appName} size={28} bg="#ffffff" fg={th.accent} />
        <Text fontSize="15px" fontWeight={700} color="#fff" noOfLines={1}>{appName}</Text>
        <Box ml="auto"><KindIcon name="more" size={18} color="#ffffffcc" /></Box>
      </Flex>
      {/* Screen switcher */}
      <Flex gap="6px" px="12px" py="7px" bg="#fff" borderBottom="1px solid #e3e3e3" overflowX="auto" flexShrink={0}>
        {screens.map((s) => {
          const on = s.id === activeId;
          return (
            <Flex key={s.id} as="button" onClick={() => onSelect(s.id)} px="11px" py="4px" borderRadius="14px" flexShrink={0}
              bg={on ? th.accent : th.chipBg} border="1px solid" borderColor={on ? th.accent : th.chipBorder}>
              <Text fontSize="11.5px" fontWeight={on ? 700 : 500} color={on ? "#fff" : th.chipText} noOfLines={1}>{s.name}</Text>
            </Flex>
          );
        })}
      </Flex>
      {/* Body */}
      <Box flex="1" minH={0} overflow="auto">
        <Box maxW="620px" mx="auto" px="18px" py="18px">
          <Text fontSize="22px" fontWeight={800} color={th.title} mb="3px">{screen.name}</Text>
          <Text fontSize="13px" color={th.sub} mb="16px">{(screen.content?.purpose as string) ?? ""}</Text>
          {primaryState?.description ? (
            <Flex mb="16px" px="13px" py="10px" borderRadius="8px" bg={tint.bg} borderLeft={`4px solid ${tint.bar}`}>
              <Text fontSize="12.5px" color={tint.fg}>{primaryState.description}</Text>
            </Flex>
          ) : null}
          <Flex direction="column" gap="12px">
            {bindings.map((b, i) => <CanvasCard key={i} payload={payload} binding={b} th={th} />)}
          </Flex>
          <Flex gap="10px" mt="18px" flexWrap="wrap">
            {(actions.length ? actions : [{ id: "go", label: "Continue" }]).slice(0, 2).map((a, i) => (
              <Flex key={a.id} align="center" justify="center" px="20px" h="42px" borderRadius="8px" flex="1" minW="130px"
                bg={i === 0 ? th.accent : "#fff"} border="1px solid" borderColor={i === 0 ? th.accent : th.btnBorder}>
                <Text fontSize="13px" fontWeight={700} color={i === 0 ? "#fff" : th.accent}>{a.label}</Text>
              </Flex>
            ))}
          </Flex>
        </Box>
      </Box>
    </Flex>
  );
}

function CanvasCard({ payload, binding, th }: { payload: ModelPayload; binding: Binding; th: CanvasTheme }) {
  const f = resolveField(payload, binding.schema, binding.field);
  const label = f?.displayName ?? binding.field;
  const value = f ? sampleValue(payload, f) : "";
  const glyph = ctrlGlyph(f?.type ?? "string");
  return (
    <Box bg="#fff" border={`1px solid ${th.cardBorder}`} borderRadius="10px" px="14px" py="11px">
      <Text fontSize="11px" fontWeight={600} color={th.cardLabel} mb="3px" textTransform="uppercase" letterSpacing="0.03em">{label}</Text>
      <Flex align="center" gap="8px">
        <Text fontSize="14.5px" color={th.cardValue} fontWeight={600} flex="1" noOfLines={2}>{value}</Text>
        {glyph ? <KindIcon name={glyph} size={15} color={th.cardGlyph} /> : null}
      </Flex>
    </Box>
  );
}

// ---- COPILOT STUDIO agent surface ------------------------------------------

function AgentSurface({ payload, app, screen, screens, activeId, onSelect }: SurfaceProps & { payload: ModelPayload }) {
  const agentName = app?.name ?? "Agent";
  const purpose = (screen.content?.purpose as string) ?? "";
  const actions = (screen.content?.actions as Array<{ id: string; label: string }> | undefined) ?? [];
  const bindings = (screen.content?.dataBindings as Binding[] | undefined) ?? [];
  const facts = bindings.slice(0, 3).map((b) => {
    const f = resolveField(payload, b.schema, b.field);
    return { label: f?.displayName ?? b.field, value: f ? sampleValue(payload, f) : "" };
  });
  return (
    <Flex direction="column" h="100%" minH={0} bg="#f5f5f7" fontFamily="'Segoe UI', system-ui, sans-serif">
      {/* Agent header */}
      <Flex align="center" gap="10px" px="16px" h="52px" bg="#fff" borderBottom="1px solid #e6e6e6" flexShrink={0}>
        <Flex align="center" justify="center" w="30px" h="30px" borderRadius="full" bg="#e9e2fb">
          <KindIcon kind="bot" size={17} color="#6a3fc0" />
        </Flex>
        <Box>
          <Text fontSize="14px" fontWeight={700} color="#242424" noOfLines={1}>{agentName}</Text>
          <Text fontSize="11px" color="#6a6a6a">{screen.name}</Text>
        </Box>
      </Flex>
      {/* Topic switcher */}
      <Flex gap="6px" px="12px" py="7px" bg="#faf9fc" borderBottom="1px solid #eee" overflowX="auto" flexShrink={0}>
        {screens.map((s) => {
          const on = s.id === activeId;
          return (
            <Flex key={s.id} as="button" onClick={() => onSelect(s.id)} px="11px" py="4px" borderRadius="14px" flexShrink={0}
              bg={on ? "#6a3fc0" : "#efeaf9"} border="1px solid" borderColor={on ? "#6a3fc0" : "#ddd2f2"}>
              <Text fontSize="11.5px" fontWeight={on ? 700 : 500} color={on ? "#fff" : "#5232a0"} noOfLines={1}>{s.name}</Text>
            </Flex>
          );
        })}
      </Flex>
      {/* Conversation */}
      <Box flex="1" minH={0} overflow="auto">
        <Box maxW="640px" mx="auto" px="18px" py="18px">
          {/* user bubble */}
          <Flex justify="flex-end" mb="12px">
            <Box maxW="78%" bg="#6a3fc0" color="#fff" px="14px" py="9px" borderRadius="14px 14px 3px 14px">
              <Text fontSize="13px">{purpose || screen.name}</Text>
            </Box>
          </Flex>
          {/* agent bubble */}
          <Flex justify="flex-start" mb="14px" gap="8px">
            <Flex align="center" justify="center" w="26px" h="26px" borderRadius="full" bg="#e9e2fb" flexShrink={0} mt="2px">
              <KindIcon kind="bot" size={14} color="#6a3fc0" />
            </Flex>
            <Box maxW="78%" bg="#fff" border="1px solid #e6e6e6" px="14px" py="10px" borderRadius="14px 14px 14px 3px">
              <Text fontSize="13px" color="#242424" mb={facts.length ? "8px" : "0"}>
                Here is the current {screen.name.toLowerCase()}.
              </Text>
              {facts.map((f, i) => (
                <Flex key={i} gap="6px" mb="3px">
                  <Text fontSize="12.5px" fontWeight={700} color="#5232a0">{f.label}:</Text>
                  <Text fontSize="12.5px" color="#3a3a3a">{f.value}</Text>
                </Flex>
              ))}
            </Box>
          </Flex>
          {/* suggested actions */}
          {actions.length ? (
            <Flex gap="8px" flexWrap="wrap" justify="flex-start" ml="34px">
              {actions.slice(0, 3).map((a) => (
                <Flex key={a.id} align="center" px="13px" py="6px" borderRadius="16px" bg="#fff" border="1px solid #6a3fc0">
                  <Text fontSize="12.5px" fontWeight={600} color="#6a3fc0">{a.label}</Text>
                </Flex>
              ))}
            </Flex>
          ) : null}
        </Box>
      </Box>
      {/* composer */}
      <Flex align="center" gap="10px" px="16px" py="11px" bg="#fff" borderTop="1px solid #e6e6e6" flexShrink={0}>
        <Flex flex="1" align="center" bg="#f5f5f7" border="1px solid #e0e0e0" borderRadius="20px" px="14px" h="38px">
          <Text fontSize="13px" color="#9a9a9a">Ask a follow-up…</Text>
        </Flex>
        <Flex align="center" justify="center" w="38px" h="38px" borderRadius="full" bg="#6a3fc0">
          <KindIcon name="chevronRight" size={16} color="#fff" />
        </Flex>
      </Flex>
    </Flex>
  );
}

// ---- dispatcher ------------------------------------------------------------

export function AppSurface({ payload, app, screen, screens, activeId, onSelect }: SurfaceProps & { payload: ModelPayload }) {
  const kind = app ? recordKind(app) : "";
  if (kind === "powerPagesSpaSite" || kind === "powerPagesSite" || kind === "portal") {
    return <PortalSurface payload={payload} app={app} screen={screen} screens={screens} activeId={activeId} onSelect={onSelect} />;
  }
  if (kind === "copilotStudioAgent") {
    return <AgentSurface payload={payload} app={app} screen={screen} screens={screens} activeId={activeId} onSelect={onSelect} />;
  }
  if (kind === "canvasApp" || kind === "codeApp") {
    return <CanvasSurface payload={payload} app={app} screen={screen} screens={screens} activeId={activeId} onSelect={onSelect} />;
  }
  return <ModelDrivenSurfaceInner payload={payload} app={app} screen={screen} screens={screens} activeId={activeId} onSelect={onSelect} />;
}
