# Styling with makeStyles (Griffel)

Fluent UI v9 uses **Griffel** (`makeStyles`) for CSS-in-JS. This replaces inline styles, CSS modules, and the v8 `mergeStyleSets`.

```tsx
import { makeStyles, tokens, mergeClasses } from "@fluentui/react-components";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalL,
  },
  danger: {
    color: tokens.colorPaletteRedForeground1,
  },
});

export const MyComponent = ({ className }: { className?: string }) => {
  const styles = useStyles();
  return (
    <div className={mergeClasses(styles.root, className)}>...</div>
  );
};
```

**Critical rules:**

- **Always use `tokens.*` for spacing, colors, typography, shadows, and border radii** — never hardcode `"8px"` or `"#333"`
- Use `mergeClasses()` to combine multiple style slots or accept external className props
- **Never concatenate Griffel classes with template strings or string joins** (for example: ```${styles.root} ${styles.active}```) — pass each class as its own `mergeClasses()` argument
- **Treat `mergeClasses()` warnings as build-breakers during development**; repeated `mergeClasses(): a passed string contains multiple identifiers of atomic classes` indicates incorrect class composition
- `makeStyles` is called at module level (outside the component) — it returns a hook
- **No `Stack` component in v9.** Use CSS `display: flex` / `display: grid` with `gap` — see `resources/layout-patterns.md`
- Styles are atomic CSS — they are de-duplicated and optimized at build time

## Safe Class Composition Checklist

- Prefer `className={mergeClasses(styles.base, condition && styles.conditional, className)}`
- Do not prebuild class strings before calling `mergeClasses()`
- Keep each style slot as a separate argument; let `mergeClasses()` resolve precedence
- If a component accepts `className`, merge it last so consumer overrides remain intentional

## Common Spacing Tokens

| Token | Approx. Value | Use For |
|---|---|---|
| `tokens.spacingVerticalXS` | 4px | Tight gaps within dense UI |
| `tokens.spacingVerticalS` | 8px | Small gaps between related elements |
| `tokens.spacingVerticalM` | 12px | Standard component spacing |
| `tokens.spacingVerticalL` | 16px | Section spacing |
| `tokens.spacingVerticalXL` | 20px | Page-level padding |
| `tokens.spacingVerticalXXL` | 24px | Large section breaks |

Horizontal equivalents: `tokens.spacingHorizontalXS` through `tokens.spacingHorizontalXXL`.

## Common Typography Tokens

```tsx
const useStyles = makeStyles({
  title: {
    fontSize: tokens.fontSizeBase600,    // ~24px — page titles
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase600,
  },
  subtitle: {
    fontSize: tokens.fontSizeBase400,    // ~16px — section headers
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase400,
  },
  body: {
    fontSize: tokens.fontSizeBase300,    // ~14px — body text
    fontWeight: tokens.fontWeightRegular,
    lineHeight: tokens.lineHeightBase300,
  },
  caption: {
    fontSize: tokens.fontSizeBase200,    // ~12px — captions, metadata
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground3,
  },
});
```

---

## NON-NEGOTIABLE: No Inline Styles

Use `makeStyles` for ALL styling. Inline `style={{ }}` props cause:

- Missed theme token usage (hardcoded colors/spacing that break in dark mode)
- Style specificity conflicts with Griffel-generated classes
- ESLint warnings in strict configs

```tsx
// BAD
<div style={{ marginTop: '16px', color: '#333' }}>

// GOOD
const useStyles = makeStyles({
  section: {
    marginTop: tokens.spacingVerticalL,
    color: tokens.colorNeutralForeground1,
  },
});
```

**The ONLY exception:** `style={{ flexGrow: 0 }}` on `<Divider />` — it overrides an
internal Fluent default that cannot be reached via `className`. See `layout-patterns.md`.

---

## Transition Properties — Use Longhand

Shorthand `transition: "width 200ms ease"` in `makeStyles` can cause Griffel to emit
unexpected CSS. In some builds, the transition doesn't animate.

```tsx
// BAD — shorthand may not work with Griffel
transition: "width 200ms ease",

// GOOD — longhand is reliable
root: {
  transitionProperty: "width",
  transitionDuration: "200ms",
  transitionTimingFunction: "ease",
},
```

**Rule:** Always use longhand CSS transition properties in `makeStyles`.
Griffel handles longhand properties more reliably than shorthand.

---

## CSS Grid — Never Return `null` for Covered Cells

When building CSS Grid layouts (e.g., schedule grids, calendar views), if a cell spans
multiple rows/columns, the cells it covers must still render a DOM element:

```tsx
// BAD — returning null removes the element, shifting all subsequent cells left
if (isCoveredBySpan) return null;

// GOOD — render an invisible placeholder to hold the grid position
if (isCoveredBySpan) return <div style={{ visibility: 'hidden' }} />;
```

CSS Grid positions children sequentially. Returning `null` removes the element from the
DOM entirely, so the grid has fewer children than expected for that row — columns collapse
and misalign. Using `visibility: 'hidden'` keeps the element in the DOM (maintaining grid
structure) while making it invisible so the spanning element above shows through.

---

## Griffel Border Shorthands

Griffel's `borderWidth`, `borderStyle`, and `borderColor` shorthands may not compile
in strict TypeScript configurations. Use longhand properties for guaranteed compatibility:

```tsx
// BAD — may fail in strict TS with Griffel
borderWidth: '1px',
borderStyle: 'solid',
borderColor: tokens.colorNeutralStroke1,

// GOOD — longhand properties always work
borderTopWidth: '1px',
borderRightWidth: '1px',
borderBottomWidth: '1px',
borderLeftWidth: '1px',
borderTopStyle: 'solid',
borderRightStyle: 'solid',
borderBottomStyle: 'solid',
borderLeftStyle: 'solid',
borderTopColor: tokens.colorNeutralStroke1,
borderRightColor: tokens.colorNeutralStroke1,
borderBottomColor: tokens.colorNeutralStroke1,
borderLeftColor: tokens.colorNeutralStroke1,
```
