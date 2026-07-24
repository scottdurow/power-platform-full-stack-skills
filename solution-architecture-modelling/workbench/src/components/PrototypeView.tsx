import { useEffect, useMemo, useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { useWorkbench } from "../store";
import type { ViewEntry } from "../types";
import { categoryOf, kindLabel, recordKind, viewMeta } from "../lib/semantics";
import { KindIcon } from "../lib/icons";
import { AppSurface } from "./AppSurface";
import { appsWithScreens } from "../lib/apps";

// One app's UI prototype: renders that app's screens natively (via AppSurface). The selected screen
// is set as the workbench selection so its traceability shows in the info (right) pane.
export function PrototypeView({ view }: { view: ViewEntry }) {
  const payload = useWorkbench((s) => s.payload)!;
  const selectRecord = useWorkbench((s) => s.selectRecord);
  const meta = viewMeta("uiPrototype");

  // This view is scoped to a single app (its id carries the appId). Resolve the app and its screens.
  const appId = view.appId ?? "";
  const entry = useMemo(() => appsWithScreens(payload).find((a) => a.appId === appId), [payload, appId]);
  const app = entry?.app;
  const screens = entry?.screens ?? [];
  const kind = app ? recordKind(app) : "";
  const cat = categoryOf(kind);

  const [screenId, setScreenId] = useState<string>(() => screens[0]?.id ?? "");
  // Keep a valid screen selected as the app changes.
  useEffect(() => {
    if (screens.length && !screens.some((s) => s.id === screenId)) setScreenId(screens[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId, screens.length]);
  const screen = screens.find((s) => s.id === screenId) ?? screens[0];

  // Surface the current screen as the workbench selection so its traceability renders in the info
  // (right) pane. Clicking a chip there selects that component instead; picking a screen restores it.
  useEffect(() => {
    if (screen) selectRecord(screen.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen?.id]);

  if (!screens.length || !screen) {
    return (
      <Flex align="center" justify="center" h="100%" p="24px">
        <Text color="text-faint" fontSize="13px">This app has no UI screens to prototype.</Text>
      </Flex>
    );
  }

  return (
    <Flex direction="column" h="100%" minH={0}>
      {/* Header */}
      <Flex align="center" gap="10px" px="16px" py="7px" bg="panel-bg" borderBottom="1px solid" borderColor="panel-border" flexShrink={0}>
        <KindIcon kind={kind} size={18} color={cat.color} />
        <Box minW={0}>
          <Text fontSize="9.5px" fontWeight={800} letterSpacing="0.09em" textTransform="uppercase" color="accent.300">
            {meta.group} · {meta.short}
          </Text>
          <Text fontSize="14px" fontWeight={750} color="text-strong" lineHeight="1.15" noOfLines={1}>
            {app?.name ?? "App"}
          </Text>
        </Box>
        <Text ml="auto" fontSize="10px" color="text-faint" flexShrink={0}>
          {kind ? kindLabel(kind) : "App"} · {screens.length} screen{screens.length === 1 ? "" : "s"}
        </Text>
      </Flex>

      {/* Native app surface for this app (full height; the screen's traceability shows in the info pane) */}
      <Box flex="1" minH={0} p="10px" bg="app-bg">
        <Flex direction="column" h="100%" minH={0} borderRadius="10px" overflow="hidden" border="1px solid" borderColor="surface.border">
          <AppSurface
            key={`${appId}:${screen.id}`}
            payload={payload}
            app={app}
            screen={screen}
            screens={screens}
            activeId={screenId}
            onSelect={setScreenId}
          />
        </Flex>
      </Box>
    </Flex>
  );
}
