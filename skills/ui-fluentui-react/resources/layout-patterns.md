# Layout Patterns (Replacing v8 Stack)

## Contents

- [Divider in Flex Containers](#divider-in-flex-containers)
- [Flex Container Overflow Rules](#flex-container-overflow-rules)
- [Vertical Stack → Flex Column](#vertical-stack--flex-column)
- [Horizontal Stack → Flex Row](#horizontal-stack--flex-row)
- [Responsive Grid](#responsive-grid)
- [Page Layout (Header + Scrollable Content)](#page-layout-header--scrollable-content)
- [Print Stylesheet](#print-stylesheet)
- [Custom Scrollbar Styling](#custom-scrollbar-styling)
- [Loading Skeleton Shimmer](#loading-skeleton-shimmer)
- [Responsive Grid Collapse](#responsive-grid-collapse)

> **No `Stack` component in v9.** Use CSS `display: flex` / `display: grid` with `gap` via `makeStyles`.

---

## Divider in Flex Containers

`<Divider />` has `flexGrow: 1` internally (designed to fill space in toolbars).
Inside a flex column (sidebar, nav, vertical stack), it expands and pushes siblings
to the center/bottom.

```tsx
// BAD — Divider expands, pushing footer to center
<div style={{ display: "flex", flexDirection: "column" }}>
  <NavItems />
  <Divider />
  <Footer />  {/* appears vertically centered */}
</div>

// GOOD — override flexGrow
<Divider style={{ flexGrow: 0 }} />
```

**Rule:** Every `<Divider />` inside a flex column MUST have `style={{ flexGrow: 0 }}`.
This is the one acceptable inline style (see `styling-griffel.md`).

---

## Flex Container Overflow Rules

Without these properties, flex children cannot shrink below their content size,
causing overflow instead of scrolling.

```tsx
const useStyles = makeStyles({
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,        // Prevents horizontal overflow from flex children
    overflow: "hidden",
  },
  scrollArea: {
    flexGrow: 1,
    minHeight: 0,       // Enables vertical scrolling in flex context
    overflow: "auto",
  },
  fixedElement: {
    flexShrink: 0,      // Headers, footers, toolbars, pagination
  },
});
```

**Rules:**

- `minWidth: 0` on horizontal flex children (main content area alongside LeftNav)
- `minHeight: 0` on vertical flex children that need to scroll
- `flexShrink: 0` on ALL fixed-height elements (headers, footers, toolbars, nav, pagination)
- When fixing this in one page, **grep for ALL pages** using the same layout and fix them all

---

## Vertical Stack → Flex Column

```tsx
const useStyles = makeStyles({
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
  },
});
```

## Horizontal Stack → Flex Row

```tsx
const useStyles = makeStyles({
  row: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
  },
});
```

## Responsive Grid

```tsx
const useStyles = makeStyles({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: tokens.spacingHorizontalL,
  },
});
```

## Page Layout (Header + Scrollable Content)

```tsx
const useStyles = makeStyles({
  page: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    overflow: "hidden",
  },
  header: {
    flexShrink: 0,
    padding: tokens.spacingHorizontalL,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  content: {
    flexGrow: 1,
    overflow: "auto",
    padding: tokens.spacingHorizontalL,
  },
});
```

---

## Print Stylesheet

Hide navigation, toolbars, and interactive elements when printing. Use `@media print` inside `makeStyles`.

```tsx
const useStyles = makeStyles({
  hideOnPrint: {
    "@media print": {
      display: "none",
    },
  },
  printOnly: {
    display: "none",
    "@media print": {
      display: "block",
    },
  },
  printPage: {
    "@media print": {
      padding: "0",
      margin: "0",
      overflow: "visible",
      height: "auto",
      backgroundColor: "white",
      color: "black",
      fontSize: "12pt",
    },
  },
});
```

**Usage:**

```tsx
<nav className={mergeClasses(styles.nav, styles.hideOnPrint)}>...</nav>
<div className={styles.printOnly}>Printed on {new Date().toLocaleDateString()}</div>
<main className={styles.printPage}>{children}</main>
```

**Rules:**

- Hide all nav, toolbars, command bars, floating buttons with `hideOnPrint`
- Force `overflow: "visible"` and `height: "auto"` on print so content isn't clipped
- Use `printOnly` class for timestamps, watermarks, or disclaimers only visible in print

---

## Custom Scrollbar Styling

Style scrollbars for data-heavy views while keeping the default look for most content areas.

```tsx
const useStyles = makeStyles({
  customScrollbar: {
    overflowY: "auto",
    // WebKit browsers (Chrome, Edge, Safari)
    "::-webkit-scrollbar": {
      width: "8px",
    },
    "::-webkit-scrollbar-track": {
      backgroundColor: tokens.colorNeutralBackground2,
      borderRadius: tokens.borderRadiusMedium,
    },
    "::-webkit-scrollbar-thumb": {
      backgroundColor: tokens.colorNeutralStroke1,
      borderRadius: tokens.borderRadiusMedium,
      ":hover": {
        backgroundColor: tokens.colorNeutralStroke1Hover,
      },
    },
    // Firefox
    scrollbarWidth: "thin" as const,
    scrollbarColor: `${tokens.colorNeutralStroke1} ${tokens.colorNeutralBackground2}`,
  },
});
```

**Rules:**

- Use tokens for scrollbar colors — never hardcode
- Apply only to specific containers (data grids, list panels) — not globally
- `scrollbar-width: thin` + `scrollbar-color` covers Firefox

---

## Loading Skeleton Shimmer

A pure-CSS shimmer animation for skeleton loading states using `makeStyles` and `@keyframes`.

```tsx
import { makeStyles, tokens, shorthands } from "@fluentui/react-components";

const useStyles = makeStyles({
  "@keyframes shimmer": {
    "0%": { backgroundPosition: "-200% 0" },
    "100%": { backgroundPosition: "200% 0" },
  },
  skeleton: {
    backgroundColor: tokens.colorNeutralBackground3,
    backgroundImage: `linear-gradient(90deg, ${tokens.colorNeutralBackground3} 25%, ${tokens.colorNeutralBackground4} 50%, ${tokens.colorNeutralBackground3} 75%)`,
    backgroundSize: "200% 100%",
    animationName: "shimmer",
    animationDuration: "1.5s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
    borderRadius: tokens.borderRadiusMedium,
  },
  skeletonLine: {
    height: "14px",
    marginBottom: tokens.spacingVerticalS,
  },
  skeletonTitle: {
    height: "24px",
    width: "60%",
    marginBottom: tokens.spacingVerticalM,
  },
  skeletonAvatar: {
    width: "40px",
    height: "40px",
    borderRadius: tokens.borderRadiusCircular,
  },
});

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className }) => {
  const styles = useStyles();
  return <div className={mergeClasses(styles.skeleton, className)} />;
};

/** Example: skeleton for a record form */
export const FormSkeleton: React.FC = () => {
  const styles = useStyles();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "16px" }}>
      <SkeletonBlock className={styles.skeletonTitle} />
      <SkeletonBlock className={styles.skeletonLine} />
      <SkeletonBlock className={styles.skeletonLine} />
      <SkeletonBlock className={styles.skeletonLine} />
      <SkeletonBlock className={mergeClasses(styles.skeletonLine, styles.skeleton)} style={{ width: "40%" }} />
    </div>
  );
};
```

> **Note:** Fluent UI v9 also provides a `<Skeleton>` component with `<SkeletonItem>`. Prefer the built-in component for simple cases. Use the custom shimmer approach above when you need precise control over the skeleton layout (e.g., matching an exact form layout).

---

## Responsive Grid Collapse

Collapse multi-column form layouts to a single column on narrow viewports.

```tsx
const useStyles = makeStyles({
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: tokens.spacingHorizontalL,
    "@media (max-width: 1024px)": {
      gridTemplateColumns: "repeat(2, 1fr)",
    },
    "@media (max-width: 640px)": {
      gridTemplateColumns: "1fr",
    },
  },
  fullWidth: {
    gridColumn: "1 / -1",
  },
});
```

**Usage:**

```tsx
<div className={styles.formGrid}>
  <Field label="First Name"><Input /></Field>
  <Field label="Last Name"><Input /></Field>
  <Field label="Email"><Input /></Field>
  {/* Full-width field spanning all columns */}
  <Field label="Description" className={styles.fullWidth}>
    <Textarea resize="vertical" />
  </Field>
</div>
```

**Breakpoint guidelines:**

| Breakpoint | Columns | Use Case |
|---|---|---|
| > 1024px | 3 columns | Desktop full-width forms |
| 641–1024px | 2 columns | Tablet / narrow desktop |
| ≤ 640px | 1 column | Mobile / side panel forms |
