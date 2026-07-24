import { extendTheme, type ThemeConfig } from "@chakra-ui/react";

const config: ThemeConfig = {
  initialColorMode: "dark",
  useSystemColorMode: false,
};

// A calm, high-contrast "architecture workbench" palette. Surfaces are layered slate; the accent
// is a confident teal/cyan used sparingly for selection and primary actions.
export const theme = extendTheme({
  config,
  fonts: {
    heading: `'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif`,
    body: `'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif`,
    mono: `'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, monospace`,
  },
  colors: {
    surface: {
      0: "#0c1016",
      1: "#11161f",
      2: "#161c27",
      3: "#1d2531",
      4: "#26303f",
      border: "#2c3644",
      borderStrong: "#3a4759",
    },
    accent: {
      50: "#e6fbff",
      100: "#c2f2fb",
      200: "#9be6f4",
      300: "#6fd8ec",
      400: "#3fc6e0",
      500: "#20aecb",
      600: "#1690a9",
      700: "#116f83",
      800: "#0d4f5d",
      900: "#083640",
    },
  },
  semanticTokens: {
    colors: {
      "app-bg": { default: "surface.0" },
      "panel-bg": { default: "surface.1" },
      "panel-bg-raised": { default: "surface.2" },
      "panel-border": { default: "surface.border" },
      "text-strong": { default: "gray.50" },
      "text-muted": { default: "gray.400" },
      "text-faint": { default: "gray.500" },
    },
  },
  styles: {
    global: {
      "html, body, #root": {
        height: "100%",
        margin: 0,
        background: "surface.0",
        color: "gray.100",
        overflow: "hidden",
      },
      "*::-webkit-scrollbar": { width: "10px", height: "10px" },
      "*::-webkit-scrollbar-thumb": {
        background: "surface.4",
        borderRadius: "8px",
        border: "2px solid transparent",
        backgroundClip: "padding-box",
      },
      "*::-webkit-scrollbar-thumb:hover": { background: "surface.borderStrong" },
      "*::-webkit-scrollbar-track": { background: "transparent" },
      ".react-flow__attribution": { display: "none" },
    },
  },
  components: {
    Tooltip: {
      baseStyle: {
        bg: "surface.4",
        color: "gray.50",
        borderRadius: "md",
        fontSize: "xs",
        px: 3,
        py: 2,
        maxW: "sm",
      },
    },
  },
});
