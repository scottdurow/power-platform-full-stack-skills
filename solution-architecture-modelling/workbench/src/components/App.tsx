import { useCallback, useEffect, useState } from "react";
import { Box, Flex, Spinner, Text, Tooltip } from "@chakra-ui/react";
import { useWorkbench } from "../store";
import { defaultPreset, loadPreset } from "../data/presets";
import { loadExternalModel } from "../data/externalModel";
import { compileModelZip } from "../engine/compile";
import { TopBar } from "./TopBar";
import { FocusBar } from "./FocusBar";
import { Sidebar } from "./Sidebar";
import { InfoPane } from "./InfoPane";
import { DiagramCanvas } from "./diagram/DiagramCanvas";

function LoadingScreen({ label }: { label: string }) {
  return (
    <Flex direction="column" align="center" justify="center" h="100vh" gap="14px" bg="app-bg">
      <Spinner thickness="3px" speed="0.7s" color="accent.400" size="lg" emptyColor="surface.3" />
      <Text color="text-muted" fontSize="13px">
        {label}
      </Text>
    </Flex>
  );
}

// A draggable divider that resizes the right info pane. Width is derived from the pointer position
// (the pane hugs the right edge, so width = viewport width - pointer X) and clamped in the store.
function ResizeHandle({ onResize }: { onResize: (px: number) => void }) {
  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const move = (ev: PointerEvent) => onResize(window.innerWidth - ev.clientX);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };
  return (
    <Box
      onPointerDown={onPointerDown}
      w="5px"
      flexShrink={0}
      cursor="col-resize"
      bg="transparent"
      _hover={{ bg: "accent.500" }}
      transition="background 0.12s"
      title="Drag to resize"
    />
  );
}

// A thin rail shown in place of a collapsed pane, with a button to expand it again.
function CollapsedRail({ side, label, onExpand }: { side: "left" | "right"; label: string; onExpand: () => void }) {
  return (
    <Flex
      direction="column"
      align="center"
      w="34px"
      flexShrink={0}
      bg="panel-bg"
      borderRight={side === "left" ? "1px solid" : undefined}
      borderLeft={side === "right" ? "1px solid" : undefined}
      borderColor="panel-border"
      pt="8px"
    >
      <Tooltip label={`Expand ${label.toLowerCase()}`} placement={side === "left" ? "right" : "left"} hasArrow openDelay={300}>
        <Box as="button" onClick={onExpand} display="flex" alignItems="center" justifyContent="center" w="24px" h="24px" borderRadius="6px" color="text-muted" _hover={{ bg: "surface.2", color: "text-strong" }} aria-label={`Expand ${label.toLowerCase()}`}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d={side === "left" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
          </svg>
        </Box>
      </Tooltip>
      <Text mt="12px" fontSize="9px" fontWeight={800} letterSpacing="0.12em" textTransform="uppercase" color="text-faint" sx={{ writingMode: "vertical-rl" }}>
        {label}
      </Text>
    </Flex>
  );
}

export function App() {
  const status = useWorkbench((s) => s.status);
  const payload = useWorkbench((s) => s.payload);
  const setPayload = useWorkbench((s) => s.setPayload);
  const setStatus = useWorkbench((s) => s.setStatus);
  const back = useWorkbench((s) => s.back);
  const forward = useWorkbench((s) => s.forward);
  const activeViewId = useWorkbench((s) => s.activeViewId);
  const selectedRecordId = useWorkbench((s) => s.selectedRecordId);
  const pinnedRecordId = useWorkbench((s) => s.pinnedRecordId);
  const focusSeeds = useWorkbench((s) => s.focusSeeds);
  const traceSubjectId = useWorkbench((s) => s.traceSubjectId);
  const goHome = useWorkbench((s) => s.goHome);
  const navCollapsed = useWorkbench((s) => s.navCollapsed);
  const infoCollapsed = useWorkbench((s) => s.infoCollapsed);
  const infoWidth = useWorkbench((s) => s.infoWidth);
  const toggleNav = useWorkbench((s) => s.toggleNav);
  const toggleInfo = useWorkbench((s) => s.toggleInfo);
  const setInfoWidth = useWorkbench((s) => s.setInfoWidth);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setStatus("loading");
        // A distributable build can be pointed at any generated pack via ?model=<url> or a
        // model.json beside index.html; otherwise fall back to the bundled default preset.
        const external = await loadExternalModel();
        if (cancelled) return;
        if (external) {
          setPayload(external.payload, null, []);
          return;
        }
        const model = await loadPreset(defaultPreset.key);
        if (!cancelled) setPayload(model, defaultPreset.key);
      } catch (err) {
        if (!cancelled) setStatus("error", String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setPayload, setStatus]);

  // Browser-style keyboard navigation over the click history.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      } else if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        forward();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, forward]);

  // The traceability map is on-demand and hidden from the nav when nothing is selected. If its
  // subject clears while it is the active view, leave it and return home.
  useEffect(() => {
    if (!payload) return;
    const view = payload.views.find((v) => v.id === activeViewId);
    const subject = traceSubjectId ?? selectedRecordId ?? pinnedRecordId ?? focusSeeds[0] ?? null;
    if (view?.kind === "planTraceability" && !subject) goHome();
  }, [payload, activeViewId, traceSubjectId, selectedRecordId, pinnedRecordId, focusSeeds, goHome]);

  const onDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = Array.from(e.dataTransfer.files).find((f) => f.name.toLowerCase().endsWith(".zip"));
      if (!file) return;
      try {
        setStatus("loading");
        const { payload: model, warnings } = await compileModelZip(await file.arrayBuffer());
        setPayload(model, null, warnings);
      } catch (err) {
        setStatus("error", String(err));
      }
    },
    [setPayload, setStatus],
  );

  if (!payload && status === "loading") {
    return <LoadingScreen label="Compiling the tenant-repairs model…" />;
  }
  if (!payload && status === "error") {
    return (
      <Flex direction="column" align="center" justify="center" h="100vh" gap="10px" bg="app-bg" px="24px">
        <Text color="#ff6f91" fontWeight={700}>
          Could not load the default model.
        </Text>
        <Text color="text-muted" fontSize="12px" textAlign="center" maxW="480px">
          {useWorkbench.getState().error}
        </Text>
      </Flex>
    );
  }
  if (!payload) return <LoadingScreen label="Starting workbench…" />;

  return (
    <Flex
      direction="column"
      h="100vh"
      bg="app-bg"
      position="relative"
      onDragOver={(e) => {
        e.preventDefault();
        if (!dragging) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <TopBar />
      <FocusBar />
      <Flex flex="1" minH={0}>
        {navCollapsed ? (
          <CollapsedRail side="left" label="Views" onExpand={toggleNav} />
        ) : (
          <Box w={{ base: "236px", xl: "270px", "2xl": "300px" }} flexShrink={0} minW={0}>
            <Sidebar />
          </Box>
        )}
        <Box flex="1" minW={0} position="relative" bg="app-bg">
          <DiagramCanvas />
        </Box>
        {infoCollapsed ? (
          <CollapsedRail side="right" label="Details" onExpand={toggleInfo} />
        ) : (
          <>
            <ResizeHandle onResize={setInfoWidth} />
            <Box w={`${infoWidth}px`} flexShrink={0} minW={0}>
              <InfoPane />
            </Box>
          </>
        )}
      </Flex>

      {status === "loading" ? (
        <Flex position="absolute" top="60px" right="20px" align="center" gap="8px" bg="surface.3" px="12px" py="7px" borderRadius="full" border="1px solid" borderColor="surface.border" zIndex={20}>
          <Spinner size="xs" color="accent.400" />
          <Text fontSize="11px" color="text-muted">
            Working…
          </Text>
        </Flex>
      ) : null}

      {dragging ? (
        <Flex position="absolute" inset={0} zIndex={50} align="center" justify="center" bg="rgba(8,11,16,0.82)" border="2px dashed" borderColor="accent.400" borderRadius="0">
          <Box textAlign="center">
            <Text fontSize="20px" fontWeight={750} color="text-strong">
              Drop a model ZIP to open it
            </Text>
            <Text fontSize="12px" color="text-muted" mt="4px">
              Compiled entirely in your browser — nothing is uploaded.
            </Text>
          </Box>
        </Flex>
      ) : null}
    </Flex>
  );
}
