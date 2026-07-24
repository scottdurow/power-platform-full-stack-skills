import { useMemo } from "react";
import { Box, Flex, Text, Tooltip } from "@chakra-ui/react";
import { useWorkbench } from "../store";
import { categoryOf, recordKind } from "../lib/semantics";
import { KindIcon } from "../lib/icons";
import { relatedRecordIds, relatedItemCount } from "../lib/related";

function PillX() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}

function Pill({
  recordId,
  variant,
  onOpen,
  onRemove,
}: {
  recordId: string;
  variant: "pinned" | "viewing";
  onOpen: () => void;
  onRemove: () => void;
}) {
  const payload = useWorkbench((s) => s.payload)!;
  const rec = payload.records[recordId];
  if (!rec) return null;
  const cat = categoryOf(recordKind(rec));
  const pinned = variant === "pinned";
  return (
    <Flex
      align="center"
      gap="6px"
      pl="8px"
      pr="4px"
      py="3px"
      borderRadius="full"
      bg={pinned ? "surface.3" : "surface.2"}
      border="1px solid"
      borderColor={pinned ? cat.color + "77" : "surface.border"}
      _hover={{ borderColor: cat.color }}
      maxW="230px"
    >
      <KindIcon kind={recordKind(rec)} size={13} color={cat.color} />
      <Text
        as="button"
        onClick={onOpen}
        fontSize="11.5px"
        fontWeight={600}
        color="text-strong"
        noOfLines={1}
        title={`Show ${rec.name} on the traceability map`}
      >
        {rec.name}
      </Text>
      <Tooltip label={pinned ? "Remove from focus" : "Stop viewing"} hasArrow openDelay={300}>
        <Flex
          as="button"
          onClick={onRemove}
          align="center"
          justify="center"
          w="16px"
          h="16px"
          borderRadius="full"
          color="text-faint"
          _hover={{ bg: "surface.4", color: "text-strong" }}
        >
          <PillX />
        </Flex>
      </Tooltip>
    </Flex>
  );
}

export function FocusBar() {
  const payload = useWorkbench((s) => s.payload);
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const selectedRecordId = useWorkbench((s) => s.selectedRecordId);
  const removeSeed = useWorkbench((s) => s.removeSeed);
  const selectRecord = useWorkbench((s) => s.selectRecord);
  const clearFocus = useWorkbench((s) => s.clearFocus);
  const showTraceMap = useWorkbench((s) => s.showTraceMap);

  const viewingId = selectedRecordId && !focusSeeds.includes(selectedRecordId) ? selectedRecordId : null;

  const relatedCount = useMemo(() => {
    if (!payload) return 0;
    const seeds = [...focusSeeds, ...(viewingId ? [viewingId] : [])];
    if (!seeds.length) return 0;
    return relatedItemCount(payload, relatedRecordIds(payload, seeds), new Set(seeds));
  }, [payload, focusSeeds, viewingId]);

  if (!payload) return null;
  const hasFocus = focusSeeds.length > 0 || viewingId;
  if (!hasFocus) return null;

  return (
    <Flex
      align="center"
      gap="9px"
      minH="42px"
      px="14px"
      py="6px"
      bg="panel-bg"
      borderBottom="1px solid"
      borderColor="panel-border"
      flexShrink={0}
      flexWrap="wrap"
    >
      <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.08em" textTransform="uppercase" color="accent.300" flexShrink={0}>
        Focused on
      </Text>
      <Flex align="center" gap="7px" flexWrap="wrap" flex="1" minW={0}>
        {focusSeeds.map((id) => (
          <Pill key={id} recordId={id} variant="pinned" onOpen={() => showTraceMap(id)} onRemove={() => removeSeed(id)} />
        ))}
        {viewingId ? (
          <Pill key={viewingId} recordId={viewingId} variant="viewing" onOpen={() => showTraceMap(viewingId)} onRemove={() => selectRecord(null)} />
        ) : null}
      </Flex>
      {relatedCount > 0 ? (
        <Tooltip label="Related elements highlighted across all diagrams" hasArrow>
          <Flex align="center" justify="center" h="18px" px="8px" borderRadius="full" bg="accent.700" color="white" fontSize="10px" fontWeight={800} flexShrink={0}>
            {relatedCount} related
          </Flex>
        </Tooltip>
      ) : null}
      <Box
        as="button"
        onClick={() => clearFocus()}
        fontSize="10.5px"
        fontWeight={700}
        color="text-muted"
        px="9px"
        py="3px"
        borderRadius="full"
        bg="surface.2"
        border="1px solid"
        borderColor="surface.border"
        _hover={{ bg: "surface.3", color: "text-strong" }}
        flexShrink={0}
      >
        Clear all
      </Box>
    </Flex>
  );
}
