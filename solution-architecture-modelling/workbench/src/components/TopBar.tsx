import { useRef, type ReactNode } from "react";
import {
  Box,
  Flex,
  Text,
  Button,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Tooltip,
  useToast,
} from "@chakra-ui/react";
import { useWorkbench } from "../store";
import { presets, loadPreset } from "../data/presets";
import { compileModelZip } from "../engine/compile";

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function UploadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 16V4M12 4l-5 5M12 4l5 5M4 20h16" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function HomeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 11l9-8 9 8M5 9.5V20h14V9.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function FwdIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NavBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Tooltip label={label} hasArrow openDelay={300}>
      <Flex
        as="button"
        onClick={onClick}
        align="center"
        justify="center"
        w="30px"
        h="30px"
        borderRadius="8px"
        color={disabled ? "surface.borderStrong" : "text-muted"}
        bg="transparent"
        opacity={disabled ? 0.5 : 1}
        pointerEvents={disabled ? "none" : "auto"}
        _hover={{ bg: "surface.2", color: "text-strong" }}
      >
        {children}
      </Flex>
    </Tooltip>
  );
}

export function TopBar() {
  const payload = useWorkbench((s) => s.payload);
  const presetKey = useWorkbench((s) => s.presetKey);
  const setPayload = useWorkbench((s) => s.setPayload);
  const setStatus = useWorkbench((s) => s.setStatus);
  const back = useWorkbench((s) => s.back);
  const forward = useWorkbench((s) => s.forward);
  const goHome = useWorkbench((s) => s.goHome);
  const historyIndex = useWorkbench((s) => s.historyIndex);
  const historyLen = useWorkbench((s) => s.history.length);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const canBack = historyIndex > 0;
  const canForward = historyIndex < historyLen - 1;

  async function switchPreset(key: string) {
    try {
      setStatus("loading");
      const model = await loadPreset(key);
      setPayload(model, key);
    } catch (err) {
      setStatus("error", String(err));
      toast({ title: "Could not load model", description: String(err), status: "error", duration: 6000 });
    }
  }

  async function onFile(file: File) {
    try {
      setStatus("loading");
      const buffer = await file.arrayBuffer();
      const { payload: model, warnings, modelName } = await compileModelZip(buffer);
      setPayload(model, null, warnings);
      toast({
        title: `Loaded ${modelName}`,
        description: warnings.length ? `${warnings.length} warning(s) from validation.` : "Compiled in the browser.",
        status: warnings.length ? "warning" : "success",
        duration: 5000,
      });
    } catch (err) {
      setStatus("error", String(err));
      toast({ title: "Could not open model", description: String(err), status: "error", duration: 9000, isClosable: true });
    }
  }

  return (
    <Flex
      align="center"
      gap="12px"
      h="52px"
      px="14px"
      bg="panel-bg-raised"
      borderBottom="1px solid"
      borderColor="panel-border"
      flexShrink={0}
    >
      <Flex align="center" gap="9px" minW={0}>
        <Box w="22px" h="22px" borderRadius="6px" bgGradient="linear(135deg, accent.300, accent.600)" flexShrink={0} />
        <Box minW={0}>
          <Text fontSize="9px" fontWeight={800} letterSpacing="0.14em" textTransform="uppercase" color="text-faint" lineHeight="1">
            Architecture Workbench
          </Text>
          <Text fontSize="14px" fontWeight={700} color="text-strong" lineHeight="1.15" noOfLines={1}>
            {payload?.model.name ?? "Loading…"}
          </Text>
        </Box>
      </Flex>
      <Flex align="center" gap="1px" ml="6px" pl="8px" borderLeft="1px solid" borderColor="surface.border">
        <NavBtn label="Home view" onClick={goHome}>
          <HomeIcon />
        </NavBtn>
        <NavBtn label="Back (Alt+\u2190)" onClick={back} disabled={!canBack}>
          <BackIcon />
        </NavBtn>
        <NavBtn label="Forward (Alt+\u2192)" onClick={forward} disabled={!canForward}>
          <FwdIcon />
        </NavBtn>
      </Flex>
      <Box flex="1" />

      <Menu>
        <MenuButton
          as={Button}
          size="sm"
          variant="outline"
          rightIcon={<Chevron />}
          borderColor="surface.border"
          bg="surface.1"
          fontWeight={600}
          _hover={{ bg: "surface.2" }}
          _active={{ bg: "surface.2" }}
        >
          {presets.find((p) => p.key === presetKey)?.label ?? "Uploaded model"}
        </MenuButton>
        <MenuList bg="surface.2" borderColor="surface.border" minW="240px">
          {presets.map((p) => (
            <MenuItem
              key={p.key}
              bg="transparent"
              _hover={{ bg: "surface.3" }}
              onClick={() => switchPreset(p.key)}
            >
              <Box>
                <Text fontSize="13px" color="text-strong">
                  {p.label}
                </Text>
                <Text fontSize="10.5px" color="text-faint">
                  {p.name} · {p.views} views
                </Text>
              </Box>
            </MenuItem>
          ))}
        </MenuList>
      </Menu>

      <input
        ref={fileRef}
        type="file"
        accept=".zip"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
      <Tooltip label="Open a model ZIP (the zipped model source folder)" hasArrow>
        <Button size="sm" colorScheme="cyan" leftIcon={<UploadIcon />} onClick={() => fileRef.current?.click()}>
          Open ZIP
        </Button>
      </Tooltip>
    </Flex>
  );
}
