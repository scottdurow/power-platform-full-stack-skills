import { memo, type CSSProperties, type ReactNode } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { Box, Flex, Text } from "@chakra-ui/react";
import type { WBNodeData } from "../../layout";
import { useWorkbench } from "../../store";
import { KindIcon } from "../../lib/icons";

// Hidden connection ports. Floating edges recompute the real attachment point, so port position is
// nominal; we keep them invisible and non-interactive (the workbench is read-only for now).
function Ports() {
  const s: CSSProperties = { opacity: 0, width: 1, height: 1, minWidth: 1, minHeight: 1, border: "none", background: "transparent", pointerEvents: "none" };
  return (
    <>
      <Handle type="target" position={Position.Left} style={s} isConnectable={false} />
      <Handle type="source" position={Position.Right} style={s} isConnectable={false} />
    </>
  );
}

function shellStyle(data: WBNodeData): CSSProperties {
  const dim = data.dim;
  return {
    opacity: dim ? 0.32 : 1,
    filter: dim ? "grayscale(0.7)" : undefined,
    transition: "opacity 160ms ease, box-shadow 160ms ease, transform 120ms ease",
  };
}

function ringStyle(data: WBNodeData, base: string): string {
  if (data.selected) return `0 0 0 2px #20aecb, 0 8px 24px rgba(0,0,0,0.45)`;
  if (data.active) return `0 0 0 1.5px ${data.color}cc, 0 6px 18px rgba(0,0,0,0.4)`;
  return base;
}

const clamp = (lines: number): CSSProperties => ({
  display: "-webkit-box",
  WebkitLineClamp: lines,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
});

// ---- Generic entity node --------------------------------------------------------------------
export const EntityNode = memo(({ data }: NodeProps<WBNodeData>) => {
  const orphan = data.orphan;
  const bColor = data.boundaryColor;
  return (
    <Box
      style={{ ...shellStyle(data), width: "100%", height: "100%", boxShadow: ringStyle(data, "0 3px 10px rgba(0,0,0,0.3)") }}
      bg="surface.2"
      border="1px solid"
      borderStyle={orphan ? "dashed" : "solid"}
      borderColor={orphan ? "#ff8a5c" : data.selected ? "accent.400" : "surface.border"}
      borderRadius="10px"
      overflow="hidden"
      position="relative"
      cursor="pointer"
    >
      <Ports />
      <Box position="absolute" left={0} top={0} bottom={0} width="4px" bg={data.color} />
      {bColor ? <Box position="absolute" left={0} right={0} top={0} height="3px" bg={bColor} /> : null}
      <Flex direction="column" h="100%" pl="14px" pr="10px" py="9px" gap="2px">
        <Flex align="center" gap="5px" mb="1px">
          <KindIcon kind={data.kind} size={13} color={data.color} />
          <Text fontSize="10.5px" fontWeight={650} color={data.color} noOfLines={1}>
            {data.typeLabel ?? data.kind}
          </Text>
          {data.badges?.map((b, i) => (
            <Box key={i} px="6px" py="1px" borderRadius="full" fontSize="9px" fontWeight={700} textTransform="uppercase" bg={`${b.color ?? data.color}22`} color={b.color ?? data.color} border="1px solid" borderColor={`${b.color ?? data.color}55`}>
              {b.text}
            </Box>
          ))}
          {orphan ? (
            <Box ml="auto" px="6px" py="1px" borderRadius="full" fontSize="9px" fontWeight={700} textTransform="uppercase" bg="#ff8a5c22" color="#ff8a5c" border="1px solid" borderColor="#ff8a5c66" whiteSpace="nowrap">
              {"\u26A0"} untraced
            </Box>
          ) : bColor ? (
            <Flex ml="auto" align="center" gap="4px" px="6px" py="1px" borderRadius="full" bg={`${bColor}1f`} border="1px solid" borderColor={`${bColor}66`} whiteSpace="nowrap" maxW="130px">
              <Box w="6px" h="6px" borderRadius="full" bg={bColor} flexShrink={0} />
              <Text fontSize="9px" fontWeight={700} color={bColor} noOfLines={1}>
                {data.boundaryLabel}
              </Text>
            </Flex>
          ) : null}
        </Flex>
        <Text fontSize="13px" fontWeight={650} color="text-strong" lineHeight="1.2" style={clamp(2)}>
          {data.label}
        </Text>
        {data.subtitle ? (
          <Text fontSize="11px" color="text-muted" lineHeight="1.25" style={clamp(2)}>
            {data.subtitle}
          </Text>
        ) : null}
      </Flex>
    </Box>
  );
});
EntityNode.displayName = "EntityNode";

// ---- Icon node (large type glyph, no box) ---------------------------------------------------
// Compact node used for most component types: a big recognisable type icon with the label beneath,
// no surrounding box. Its small footprint lets the auto-layout pack the diagram much tighter.
export const IconNode = memo(({ data }: NodeProps<WBNodeData>) => {
  const orphan = data.orphan;
  const bColor = data.boundaryColor;
  const badge = data.badges?.[0];
  const chipBorder = orphan ? "#ff8a5c" : data.selected ? "#20aecb" : bColor ?? `${data.color}aa`;
  const chipShadow = data.selected
    ? "0 0 0 3px rgba(32,174,203,0.34), 0 6px 16px rgba(0,0,0,0.42)"
    : data.active
      ? `0 0 0 2px ${data.color}88, 0 4px 12px rgba(0,0,0,0.38)`
      : "0 3px 10px rgba(0,0,0,0.32)";
  return (
    <Flex
      direction="column"
      align="center"
      style={{ ...shellStyle(data), width: "100%", height: "100%" }}
      cursor="pointer"
      position="relative"
    >
      <Ports />
      <Flex
        align="center"
        justify="center"
        position="relative"
        w="64px"
        h="64px"
        borderRadius="18px"
        bg={data.soft}
        border="2px solid"
        borderStyle={orphan ? "dashed" : "solid"}
        borderColor={chipBorder}
        boxShadow={chipShadow}
        flexShrink={0}
        title={data.typeLabel ?? data.kind}
      >
        <KindIcon kind={data.kind} size={32} color={data.color} strokeWidth={1.8} />
        {bColor ? (
          <Box position="absolute" top="-4px" right="-4px" w="12px" h="12px" borderRadius="full" bg={bColor} border="2px solid" borderColor="surface.2" />
        ) : null}
        {badge ? (
          <Box
            position="absolute"
            bottom="-7px"
            left="50%"
            transform="translateX(-50%)"
            px="5px"
            py="0"
            borderRadius="full"
            fontSize="8px"
            fontWeight={800}
            textTransform="uppercase"
            whiteSpace="nowrap"
            bg="surface.2"
            color={badge.color ?? data.color}
            border="1px solid"
            borderColor={`${badge.color ?? data.color}66`}
          >
            {badge.text}
          </Box>
        ) : null}
      </Flex>
      <Text mt="7px" fontSize="11px" fontWeight={650} color="text-strong" textAlign="center" lineHeight="1.15" style={clamp(2)}>
        {data.label}
      </Text>
      {orphan ? (
        <Text fontSize="8px" fontWeight={800} textTransform="uppercase" color="#ff8a5c" mt="1px">
          {"\u26A0"} untraced
        </Text>
      ) : null}
    </Flex>
  );
});
IconNode.displayName = "IconNode";

// ---- Container (lane / boundary) ------------------------------------------------------------
export const ContainerNode = memo(({ data }: NodeProps<WBNodeData & { container?: any } & { label: string; color: string; subtitle?: string }>) => {
  const anyData = data as any;
  const color: string = anyData.color ?? "#8b98a8";
  return (
    <Box w="100%" h="100%" borderRadius="14px" border="1px dashed" borderColor={`${color}55`} bg={`${color}0e`} position="relative">
      <Flex position="absolute" top="10px" left="14px" align="center" gap="8px">
        <Box w="9px" h="9px" borderRadius="2px" bg={color} />
        <Text fontSize="11.5px" fontWeight={750} letterSpacing="0.05em" textTransform="uppercase" color={color}>
          {anyData.label}
        </Text>
        {anyData.subtitle ? (
          <Text fontSize="10px" color="text-faint" textTransform="uppercase" letterSpacing="0.04em">
            {anyData.subtitle}
          </Text>
        ) : null}
      </Flex>
    </Box>
  );
});
ContainerNode.displayName = "ContainerNode";

// ---- ERD schema (table with field rows) -----------------------------------------------------
function keyBadge(key?: string): ReactNode {
  if (!key) return null;
  const label = key === "primary" ? "PK" : key === "alternate" ? "AK" : key === "foreign" ? "FK" : key.slice(0, 2).toUpperCase();
  const color = key === "primary" ? "#f2b45e" : key === "alternate" ? "#67c7d6" : "#8b98a8";
  return (
    <Box as="span" px="4px" borderRadius="3px" fontSize="8.5px" fontWeight={800} bg={`${color}22`} color={color} border={`1px solid ${color}55`} minW="20px" textAlign="center">
      {label}
    </Box>
  );
}

export const SchemaNode = memo(({ data }: NodeProps<WBNodeData>) => {
  const schema = data.schema;
  const selectRecord = useWorkbench((s) => s.selectRecord);
  return (
    <Box
      style={{ ...shellStyle(data), width: "100%", height: "100%", boxShadow: ringStyle(data, "0 4px 14px rgba(0,0,0,0.35)") }}
      bg="surface.1"
      border="1px solid"
      borderColor={data.selected ? "accent.400" : "surface.borderStrong"}
      borderRadius="10px"
      overflow="hidden"
      opacity={data.context ? 0.62 : undefined}
      cursor="pointer"
      position="relative"
    >
      <Ports />
      <Box bg={`${data.color}1c`} borderBottom="1px solid" borderColor="surface.border" px="11px" py="7px">
        <Flex align="center" justify="space-between" gap="6px">
          <Flex align="center" gap="6px" minW={0}>
            <KindIcon kind="table" size={14} color={data.color} />
            <Text fontSize="13px" fontWeight={750} color="text-strong" noOfLines={1}>
              {data.label}
            </Text>
            {data.context ? (
              <Text fontSize="8px" fontWeight={800} textTransform="uppercase" letterSpacing="0.05em" color="text-faint" border="1px solid" borderColor="surface.border" borderRadius="4px" px="3px" whiteSpace="nowrap" flexShrink={0} title="Related table — shown for context; not part of this flow">
                related
              </Text>
            ) : null}
          </Flex>
          {schema?.ownership ? (
            <Text fontSize="9px" fontWeight={700} textTransform="uppercase" color={data.color} whiteSpace="nowrap">
              {schema.ownership}
            </Text>
          ) : null}
        </Flex>
        {schema?.logicalName ? (
          <Text fontSize="10px" fontFamily="mono" color="text-faint" noOfLines={1}>
            {schema.logicalName}
          </Text>
        ) : null}
      </Box>
      <Box>
        {schema?.fields.map((f) => (
          <Flex
            key={f.id}
            align="center"
            gap="6px"
            px="10px"
            h="24px"
            borderBottom="1px solid"
            borderColor="rgba(255,255,255,0.03)"
            _hover={{ bg: "surface.3" }}
            onClick={(e) => {
              e.stopPropagation();
              selectRecord(data.recordId);
            }}
          >
            {keyBadge(f.key)}
            <Text fontSize="11px" color={f.required ? "text-strong" : "text-muted"} fontWeight={f.key ? 650 : 400} noOfLines={1} flex="1">
              {f.displayName}
            </Text>
            {f.control ? (
              <Box as="span" display="inline-flex" alignItems="center" title={`PCF field control: ${f.control}`}>
                <KindIcon kind="pcfControl" size={11} color="#5fa8ff" />
              </Box>
            ) : null}
            <Text fontSize="9.5px" fontFamily="mono" color="text-faint" whiteSpace="nowrap">
              {f.type}
            </Text>
            {f.required ? <Box w="4px" h="4px" borderRadius="full" bg="#ff6f91" title="required" /> : <Box w="4px" />}
          </Flex>
        ))}
        {schema && schema.extraFieldCount ? (
          <Text px="10px" py="4px" fontSize="10px" color="text-faint" fontStyle="italic">
            +{schema.extraFieldCount} more field{schema.extraFieldCount > 1 ? "s" : ""}
          </Text>
        ) : null}
        {schema?.controls ? (
          <Box borderTop="1px solid" borderColor="surface.border" bg="rgba(95,168,255,0.06)" px="10px" pt="6px" pb="7px">
            <Flex align="center" gap="5px" mb="3px">
              <KindIcon kind="pcfControl" size={11} color="#5fa8ff" />
              <Text fontSize="8.5px" fontWeight={800} letterSpacing="0.06em" textTransform="uppercase" color="#5fa8ff">
                Code components
              </Text>
            </Flex>
            {[
              ...schema.controls.field.map((c) => ({ c, kind: "pcfControl", bind: "field" })),
              ...schema.controls.dataset.map((c) => ({ c, kind: "dataverseView", bind: "view" })),
            ].map(({ c, kind, bind }) => (
              <Flex
                key={c.recordId}
                align="center"
                gap="5px"
                py="1.5px"
                cursor="pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  selectRecord(c.recordId);
                }}
                _hover={{ opacity: 0.82 }}
              >
                <KindIcon kind={kind} size={11} color="#5fa8ff" />
                <Text fontSize="10.5px" color="text-strong" fontWeight={600} noOfLines={1}>
                  {c.name}
                </Text>
                {c.bindLabel ? (
                  <Text fontSize="9px" color="text-faint" noOfLines={1}>
                    · {bind}: {c.bindLabel}
                  </Text>
                ) : null}
              </Flex>
            ))}
          </Box>
        ) : null}
      </Box>
    </Box>
  );
});
SchemaNode.displayName = "SchemaNode";

// ---- Storyboard frame (rich card with traceable technical artifacts) ------------------------
function Chip({ label, value, color, recordId }: { label: string; value?: string; color: string; recordId?: string }) {
  const openRecordInBestView = useWorkbench((s) => s.openRecordInBestView);
  if (!value) return null;
  return (
    <Flex
      align="center"
      gap="4px"
      maxW="100%"
      onClick={(e) => {
        e.stopPropagation();
        if (recordId) openRecordInBestView(recordId);
      }}
      cursor={recordId ? "pointer" : "default"}
      _hover={recordId ? { bg: "surface.4" } : undefined}
      bg="surface.3"
      borderRadius="5px"
      px="6px"
      py="2px"
      border="1px solid"
      borderColor="surface.border"
    >
      <Text fontSize="8.5px" fontWeight={800} textTransform="uppercase" color={color} whiteSpace="nowrap">
        {label}
      </Text>
      <Text fontSize="10px" color="text-muted" noOfLines={1}>
        {value}
      </Text>
    </Flex>
  );
}

export const FrameNode = memo(({ data }: NodeProps<WBNodeData>) => {
  const frame = data.frame;
  if (!frame) return null;
  return (
    <Box
      style={{ ...shellStyle(data), width: "100%", height: "100%", boxShadow: ringStyle(data, "0 4px 14px rgba(0,0,0,0.35)") }}
      bg="surface.2"
      border="1px solid"
      borderColor={data.selected ? "accent.400" : "surface.border"}
      borderRadius="12px"
      overflow="hidden"
      cursor="pointer"
      position="relative"
      display="flex"
      flexDirection="column"
    >
      <Ports />
      <Flex align="center" gap="7px" px="11px" py="7px" bg={`${data.color}18`} borderBottom="1px solid" borderColor="surface.border">
        <Flex align="center" justify="center" minW="20px" h="20px" borderRadius="full" bg={data.color} color="#0b0f15" fontSize="11px" fontWeight={800}>
          {frame.sequence}
        </Flex>
        <Box flex="1" minW={0}>
          <Flex align="center" gap="5px">
            <KindIcon kind="screen" size={12} color={data.color} />
            <Text fontSize="12.5px" fontWeight={700} color="text-strong" noOfLines={1}>
              {frame.screenName}
            </Text>
          </Flex>
          {frame.route ? (
            <Text fontSize="9.5px" fontFamily="mono" color="text-faint" noOfLines={1}>
              {frame.route}
            </Text>
          ) : null}
        </Box>
      </Flex>
      <Box px="10px" py="7px" flex="1" overflow="hidden">
        {frame.narrative ? (
          <Text fontSize="10.5px" color="text-muted" lineHeight="1.3" mb="6px" style={clamp(2)}>
            {frame.narrative}
          </Text>
        ) : null}
        <Flex wrap="wrap" gap="4px">
          <Chip label="Stage" value={frame.stageName} color="#67c7d6" recordId={frame.stageId} />
          <Chip label="Action" value={frame.actionName} color="#5fa8ff" recordId={frame.actionId} />
          <Chip label="State" value={frame.stateName} color="#b989f0" recordId={frame.stateId} />
          {frame.schemas.map((sc) => (
            <Chip key={sc.id} label="Data" value={sc.name} color="#4fd3a5" recordId={sc.id} />
          ))}
        </Flex>
      </Box>
      {frame.expectedOutcome ? (
        <Flex align="center" gap="5px" px="10px" py="5px" borderTop="1px solid" borderColor="surface.border" bg="surface.1">
          <Text fontSize="8.5px" fontWeight={800} textTransform="uppercase" color="#4fd3a5">
            Outcome
          </Text>
          <Text fontSize="9.5px" color="text-muted" noOfLines={1}>
            {frame.expectedOutcome}
          </Text>
        </Flex>
      ) : null}
    </Box>
  );
});
FrameNode.displayName = "FrameNode";

// ---- Scenario journey (a scenario with its chronological stages) ----------------------------
export const JourneyNode = memo(({ data }: NodeProps<WBNodeData>) => {
  const j = data.journey;
  const selectRecord = useWorkbench((s) => s.selectRecord);
  if (!j) return null;
  return (
    <Box
      style={{ ...shellStyle(data), width: "100%", height: "100%", boxShadow: ringStyle(data, "0 4px 14px rgba(0,0,0,0.35)") }}
      bg="surface.2"
      border="1px solid"
      borderColor={data.selected ? "accent.400" : "surface.border"}
      borderRadius="12px"
      overflow="hidden"
      position="relative"
      display="flex"
      flexDirection="column"
      cursor="pointer"
    >
      <Ports />
      <Box position="absolute" left={0} top={0} bottom={0} width="4px" bg={data.color} />
      <Box pl="14px" pr="11px" pt="9px" pb="8px" borderBottom="1px solid" borderColor="surface.border">
        <Flex align="center" gap="6px" mb="2px">
          <KindIcon kind="scenario" size={13} color={data.color} />
          <Text fontSize="9.5px" fontWeight={700} color={data.color}>
            Scenario
          </Text>
          {j.capability ? (
            <Text fontSize="9px" color="text-faint" noOfLines={1}>
              · {j.capability}
            </Text>
          ) : null}
        </Flex>
        <Text fontSize="13.5px" fontWeight={700} color="text-strong" lineHeight="1.2" style={clamp(2)}>
          {data.label}
        </Text>
        {j.triggerName ? (
          <Flex align="center" gap="5px" mt="3px">
            <KindIcon kind="trigger" size={11} color="#f2b45e" />
            <Text fontSize="10px" color="text-muted" noOfLines={1}>
              {j.triggerName}
            </Text>
          </Flex>
        ) : null}
      </Box>
      <Box flex="1" pl="10px" pr="8px" py="6px" overflow="hidden">
        {j.stages.map((st, i) => (
          <Flex
            key={st.id}
            align="center"
            gap="7px"
            px="4px"
            py="3px"
            borderRadius="5px"
            _hover={{ bg: "surface.3" }}
            cursor="pointer"
            onClick={(e) => {
              e.stopPropagation();
              selectRecord(st.id);
            }}
          >
            <Flex align="center" justify="center" minW="16px" h="16px" borderRadius="full" bg={`${data.color}22`} color={data.color} fontSize="9px" fontWeight={800}>
              {i + 1}
            </Flex>
            <Text fontSize="11px" color="text-muted" noOfLines={1} flex="1">
              {st.name}
            </Text>
          </Flex>
        ))}
      </Box>
      {j.outcome ? (
        <Box px="14px" py="6px" borderTop="1px solid" borderColor="surface.border" bg="surface.1">
          <Text fontSize="8.5px" fontWeight={800} textTransform="uppercase" color="#4fd3a5" mb="1px">
            Outcome{j.followOnCount ? ` · leads to ${j.followOnCount}` : ""}
          </Text>
          <Text fontSize="10px" color="text-muted" noOfLines={2}>
            {j.outcome}
          </Text>
        </Box>
      ) : null}
    </Box>
  );
});
JourneyNode.displayName = "JourneyNode";

export const nodeTypes = {
  entity: EntityNode,
  icon: IconNode,
  container: ContainerNode,
  schema: SchemaNode,
  frame: FrameNode,
  journey: JourneyNode,
};
