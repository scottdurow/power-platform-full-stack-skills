import { Box, Flex, Text } from "@chakra-ui/react";
import { useWorkbench } from "../store";
import type { ModelPayload, RecordEntry } from "../types";
import { categoryOf, recordKind } from "../lib/semantics";
import { KindIcon } from "../lib/icons";

// State-kind colours (shared with the prototype surfaces) for the states list.
const STATE_COLOR: Record<string, string> = {
  default: "#8b98a8",
  loading: "#5fa8ff",
  empty: "#8b98a8",
  "validation-error": "#f2b45e",
  "permission-denied": "#ff6f91",
  "external-error": "#ff6f91",
  success: "#6ccb5f",
  recovery: "#b98bff",
};

// A clickable chip that focuses a record across the workbench (shown in the info pane).
function Chip({ id, label }: { id: string; label?: string }) {
  const payload = useWorkbench((s) => s.payload)!;
  const selectRecord = useWorkbench((s) => s.selectRecord);
  const rec = payload.records[id];
  const kind = rec ? recordKind(rec) : "";
  const cat = categoryOf(kind);
  return (
    <Flex
      as="button"
      onClick={() => rec && selectRecord(id)}
      align="center"
      gap="5px"
      px="8px"
      py="3px"
      borderRadius="6px"
      bg="surface.2"
      border="1px solid"
      borderColor="surface.border"
      _hover={{ borderColor: cat.color, bg: "surface.3" }}
      maxW="100%"
      textAlign="left"
    >
      <KindIcon kind={kind} size={12} color={cat.color} />
      <Text fontSize="11.5px" color="text-strong" noOfLines={2}>
        {label ?? rec?.name ?? id}
      </Text>
    </Flex>
  );
}

function Section({ label, count, children }: { label: string; count?: number; children: React.ReactNode }) {
  return (
    <Box>
      <Flex align="center" gap="6px" mb="6px">
        <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.07em" textTransform="uppercase" color="text-faint">
          {label}
        </Text>
        {count != null ? (
          <Text fontSize="9px" fontWeight={800} color="text-faint">
            {count}
          </Text>
        ) : null}
      </Flex>
      {children}
    </Box>
  );
}

// The traceability panel for a single UI screen — shown in the info (right) pane while the prototype
// view is active. Traces the screen to its realizing component, actors, actions, data and states.
export function ScreenTracePanel({ screen, payload }: { screen: RecordEntry; payload: ModelPayload }) {
  const purpose = screen.content?.purpose as string | undefined;
  const component = screen.content?.component as string | undefined;
  const actors = (screen.content?.actors ?? []) as string[];
  const actions = (screen.content?.actions ?? []) as Array<Record<string, any>>;
  const bindings = (screen.content?.dataBindings ?? []) as Array<Record<string, any>>;
  const states = (screen.content?.states ?? []) as Array<Record<string, any>>;

  return (
    <Flex direction="column" gap="16px">
      <Box>
        <Flex align="center" gap="8px" mb="3px">
          <KindIcon kind="form" size={16} color={categoryOf("uiScreen").color} />
          <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.09em" textTransform="uppercase" color="accent.300">
            Screen
          </Text>
        </Flex>
        <Text fontSize="16px" fontWeight={750} color="text-strong" lineHeight="1.2">
          {screen.name}
        </Text>
        {purpose ? (
          <Text fontSize="12px" color="text-muted" mt="4px" lineHeight="1.5">
            {purpose}
          </Text>
        ) : null}
      </Box>

      {component ? (
        <Section label="Realized by">
          <Chip id={component} />
        </Section>
      ) : null}

      {actors.length ? (
        <Section label="Actors" count={actors.length}>
          <Flex gap="6px" wrap="wrap">
            {actors.map((a) => (
              <Chip key={a} id={a} />
            ))}
          </Flex>
        </Section>
      ) : null}

      {actions.length ? (
        <Section label="Actions" count={actions.length}>
          <Flex direction="column" gap="7px">
            {actions.map((a, i) => (
              <Flex key={i} align="center" gap="7px" wrap="wrap">
                <Text fontSize="12px" fontWeight={600} color="text-strong">
                  {a.label}
                </Text>
                {a.invokes ? (
                  <>
                    <Text fontSize="10px" color="text-faint">
                      →
                    </Text>
                    <Chip id={a.invokes as string} />
                  </>
                ) : null}
              </Flex>
            ))}
          </Flex>
        </Section>
      ) : null}

      {bindings.length ? (
        <Section label="Data" count={bindings.length}>
          <Flex direction="column" gap="6px">
            {bindings.map((b, i) => {
              const schema = payload.records[b.schema as string];
              if (!schema) return null;
              const arrow = b.direction === "output" ? "←" : b.direction === "input-output" ? "↔" : "→";
              return <Chip key={i} id={b.schema as string} label={`${b.control} ${arrow} ${schema.name}.${b.field}`} />;
            })}
          </Flex>
        </Section>
      ) : null}

      {states.length ? (
        <Section label="States" count={states.length}>
          <Flex direction="column" gap="8px">
            {states.map((s, i) => (
              <Flex key={i} gap="7px" align="flex-start">
                <Box w="8px" h="8px" borderRadius="full" flexShrink={0} mt="4px" bg={STATE_COLOR[s.kind] ?? "#8b98a8"} />
                <Box minW={0}>
                  <Text fontSize="12px" fontWeight={650} color="text-strong">
                    {s.name}
                  </Text>
                  {s.description ? (
                    <Text fontSize="11px" color="text-muted" lineHeight="1.45">
                      {s.description}
                    </Text>
                  ) : null}
                </Box>
              </Flex>
            ))}
          </Flex>
        </Section>
      ) : null}
    </Flex>
  );
}
