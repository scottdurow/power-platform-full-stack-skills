# App Shell & Navigation Patterns

## Contents

- [AppShell Layout](#appshell-layout)
- [Left Navigation](#left-navigation)
- [Navigation Zustand Store](#navigation-zustand-store)
- [Top Bar](#top-bar)
- [Global Search with Cross-Entity Results](#global-search-with-cross-entity-results)
- [Recent & Pinned Items Panel](#recent--pinned-items-panel)
- [Sitemap Configuration Example](#sitemap-configuration-example)
- [Router Integration](#router-integration)
- [Responsive Behavior](#responsive-behavior)
- [Design Rules](#design-rules)
Complete application shell layout with collapsible left navigation, top header bar, and content area — matching MDA-style sitemap navigation with Fluent UI v9 components.

---

## AppShell Layout

The root layout: a persistent left nav, a top header bar, and a scrollable content area.

```tsx
import { makeStyles, tokens, mergeClasses } from "@fluentui/react-components";
import { useState, type ReactNode } from "react";
import { LeftNav } from "./LeftNav";
import { TopBar } from "./TopBar";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "row",
    height: "100%",
    width: "100%",
    overflow: "hidden",
    // Use 100%/100% (not 100vh/100vw) for Code App iframe compatibility.
    // 100vh includes browser chrome height, causing double scrollbars in iframes.
    backgroundColor: tokens.colorNeutralBackground2,
  },
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
  },
  content: {
    flexGrow: 1,
    overflow: "auto",
    padding: tokens.spacingHorizontalXL,
  },
});

export interface AppShellProps {
  children: ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const styles = useStyles();
  const [navCollapsed, setNavCollapsed] = useState(false);

  return (
    <div className={styles.root}>
      <LeftNav
        collapsed={navCollapsed}
        onToggleCollapse={() => setNavCollapsed((prev) => !prev)}
      />
      <div className={styles.main}>
        <TopBar onToggleNav={() => setNavCollapsed((prev) => !prev)} />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
};
```

---

## Left Navigation

Collapsible left nav with area switching (equivalent to MDA sitemap areas/groups), grouped nav items, recent/pinned items, and tooltip mode when collapsed.

> **NON-NEGOTIABLE:** The LeftNav MUST support expanded/collapsed modes with smooth
> width transition. A static fixed-width sidebar is an incomplete scaffold.
> Collapsed mode shows icons with tooltips. See `pattern-mandatory-scaffold.md`.

### Navigation Types

```tsx
// src/types/navigation.ts

export interface NavArea {
  /** Unique key for this sitemap area */
  key: string;
  /** Display label */
  label: string;
  /** Fluent icon component */
  icon: React.ReactElement;
  /** Groups within this area */
  groups: NavGroup[];
}

export interface NavGroup {
  /** Display label for the group header */
  label: string;
  /** Nav items in this group */
  items: NavItem[];
}

export interface NavItem {
  /** Unique key — used as route path */
  key: string;
  /** Display label */
  label: string;
  /** Fluent icon component */
  icon: React.ReactElement;
  /** Route path */
  path: string;
}
```

### LeftNav Component

```tsx
import { useState } from "react";
import {
  makeStyles,
  tokens,
  mergeClasses,
  Button,
  Tooltip,
  Text,
  Divider,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
} from "@fluentui/react-components";
import {
  Navigation24Regular,
  ChevronLeft24Regular,
  ChevronRight24Regular,
  Pin24Regular,
  Pin24Filled,
  Clock24Regular,
} from "@fluentui/react-icons";
import { useLocation, useNavigate } from "react-router-dom";
import type { NavArea, NavItem } from "../types/navigation";
import { useNavStore } from "../stores/navStore";

const NAV_WIDTH_EXPANDED = "280px";
const NAV_WIDTH_COLLAPSED = "48px";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    backgroundColor: tokens.colorNeutralBackground1,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    transition: "width 200ms ease",
    overflow: "hidden",
    flexShrink: 0,
  },
  expanded: {
    width: NAV_WIDTH_EXPANDED,
  },
  collapsed: {
    width: NAV_WIDTH_COLLAPSED,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: tokens.spacingVerticalS,
    paddingLeft: tokens.spacingHorizontalM,
    paddingRight: tokens.spacingHorizontalS,
    minHeight: "48px",
    flexShrink: 0,
  },
  areaSelector: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingLeft: tokens.spacingHorizontalM,
    paddingRight: tokens.spacingHorizontalM,
    paddingTop: tokens.spacingVerticalS,
    paddingBottom: tokens.spacingVerticalS,
    flexShrink: 0,
  },
  scrollArea: {
    flexGrow: 1,
    overflow: "auto",
    paddingBottom: tokens.spacingVerticalM,
  },
  groupLabel: {
    paddingLeft: tokens.spacingHorizontalM,
    paddingTop: tokens.spacingVerticalM,
    paddingBottom: tokens.spacingVerticalXS,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground3,
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  navItem: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    cursor: "pointer",
    borderRadius: tokens.borderRadiusMedium,
    marginLeft: tokens.spacingHorizontalXS,
    marginRight: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground2,
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      color: tokens.colorNeutralForeground1,
    },
  },
  navItemActive: {
    backgroundColor: tokens.colorNeutralBackground1Selected,
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
    "::before": {
      content: '""',
      position: "absolute",
      left: "0",
      top: "25%",
      height: "50%",
      width: "3px",
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorBrandBackground,
    },
    position: "relative",
  },
  navItemLabel: {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    fontSize: tokens.fontSizeBase300,
  },
  navItemCollapsed: {
    justifyContent: "center",
    padding: tokens.spacingVerticalS,
  },
  pinButton: {
    opacity: 0,
    marginLeft: "auto",
    flexShrink: 0,
  },
  pinButtonVisible: {
    opacity: 1,
  },
  footer: {
    flexShrink: 0,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: tokens.spacingVerticalS,
  },
});

export interface LeftNavProps {
  areas: NavArea[];
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const LeftNav: React.FC<LeftNavProps> = ({
  areas,
  collapsed,
  onToggleCollapse,
}) => {
  const styles = useStyles();
  const location = useLocation();
  const navigate = useNavigate();

  const { currentArea, setCurrentArea, pinnedItems, togglePin } = useNavStore();

  const activeArea = areas.find((a) => a.key === currentArea) ?? areas[0];

  const handleItemClick = (item: NavItem) => {
    navigate(item.path);
    useNavStore.getState().addRecent(item.key);
  };

  const isActive = (item: NavItem) => location.pathname.startsWith(item.path);

  return (
    <nav
      className={mergeClasses(
        styles.root,
        collapsed ? styles.collapsed : styles.expanded
      )}
      aria-label="Main navigation"
    >
      {/* Collapse toggle */}
      <div className={styles.header}>
        {!collapsed && (
          <Text weight="semibold" size={400}>
            {activeArea.label}
          </Text>
        )}
        <Tooltip
          content={collapsed ? "Expand navigation" : "Collapse navigation"}
          relationship="label"
          positioning="after"
        >
          <Button
            appearance="subtle"
            icon={collapsed ? <ChevronRight24Regular /> : <ChevronLeft24Regular />}
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          />
        </Tooltip>
      </div>

      {/* Area selector — only shown when expanded */}
      {!collapsed && areas.length > 1 && (
        <div className={styles.areaSelector}>
          <Menu>
            <MenuTrigger disableButtonEnhancement>
              <Button appearance="subtle" size="small">
                Switch area
              </Button>
            </MenuTrigger>
            <MenuPopover>
              <MenuList>
                {areas.map((area) => (
                  <MenuItem
                    key={area.key}
                    icon={area.icon}
                    onClick={() => setCurrentArea(area.key)}
                  >
                    {area.label}
                  </MenuItem>
                ))}
              </MenuList>
            </MenuPopover>
          </Menu>
        </div>
      )}

      <Divider />

      {/* Scrollable nav items */}
      <div className={styles.scrollArea}>
        {activeArea.groups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className={styles.groupLabel}>{group.label}</div>
            )}
            {group.items.map((item) => {
              const active = isActive(item);
              const isPinned = pinnedItems.includes(item.key);

              if (collapsed) {
                return (
                  <Tooltip
                    key={item.key}
                    content={item.label}
                    relationship="label"
                    positioning="after"
                  >
                    <div
                      role="link"
                      tabIndex={0}
                      className={mergeClasses(
                        styles.navItem,
                        styles.navItemCollapsed,
                        active && styles.navItemActive
                      )}
                      onClick={() => handleItemClick(item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") handleItemClick(item);
                      }}
                    >
                      {item.icon}
                    </div>
                  </Tooltip>
                );
              }

              return (
                <div
                  key={item.key}
                  role="link"
                  tabIndex={0}
                  className={mergeClasses(
                    styles.navItem,
                    active && styles.navItemActive
                  )}
                  onClick={() => handleItemClick(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") handleItemClick(item);
                  }}
                >
                  {item.icon}
                  <span className={styles.navItemLabel}>{item.label}</span>
                  <Tooltip
                    content={isPinned ? "Unpin" : "Pin to top"}
                    relationship="label"
                  >
                    <Button
                      appearance="transparent"
                      size="small"
                      icon={isPinned ? <Pin24Filled /> : <Pin24Regular />}
                      className={mergeClasses(
                        styles.pinButton,
                        isPinned && styles.pinButtonVisible
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePin(item.key);
                      }}
                      aria-label={isPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
                    />
                  </Tooltip>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
};
```

---

## Navigation Zustand Store

Persists navigation state (current area, recent items, pinned items) to localStorage.

```tsx
// src/stores/navStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_RECENT = 10;

interface NavState {
  /** Currently selected sitemap area key */
  currentArea: string;
  /** Recently visited nav item keys (most recent first) */
  recentItems: string[];
  /** Pinned nav item keys */
  pinnedItems: string[];

  setCurrentArea: (area: string) => void;
  addRecent: (key: string) => void;
  togglePin: (key: string) => void;
}

export const useNavStore = create<NavState>()(
  persist(
    (set) => ({
      currentArea: "",
      recentItems: [],
      pinnedItems: [],

      setCurrentArea: (area) => set({ currentArea: area }),

      addRecent: (key) =>
        set((state) => {
          const filtered = state.recentItems.filter((k) => k !== key);
          return {
            recentItems: [key, ...filtered].slice(0, MAX_RECENT),
          };
        }),

      togglePin: (key) =>
        set((state) => ({
          pinnedItems: state.pinnedItems.includes(key)
            ? state.pinnedItems.filter((k) => k !== key)
            : [...state.pinnedItems, key],
        })),
    }),
    {
      name: "app-nav-state",
    }
  )
);
```

---

## Top Bar

A horizontal top bar with hamburger toggle, breadcrumb, global search, and user actions.

> **NON-NEGOTIABLE:** Every business app MUST have a TopBar with at minimum:
> (1) hamburger toggle button, (2) app title, (3) user profile display (avatar + name).
> A static nav with no TopBar is an incomplete scaffold. See `pattern-mandatory-scaffold.md`.

```tsx
import {
  makeStyles,
  tokens,
  Button,
  Input,
  Popover,
  PopoverTrigger,
  PopoverSurface,
  Text,
  Spinner,
  Divider,
} from "@fluentui/react-components";
import {
  Navigation24Regular,
  Search24Regular,
  Settings24Regular,
  PersonCircle24Regular,
} from "@fluentui/react-icons";
import { useState, useCallback, useRef, useEffect } from "react";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
    height: "48px",
    paddingLeft: tokens.spacingHorizontalM,
    paddingRight: tokens.spacingHorizontalM,
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    flexShrink: 0,
  },
  searchContainer: {
    position: "relative",
    flexGrow: 1,
    maxWidth: "480px",
  },
  searchInput: {
    width: "100%",
  },
  actions: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    marginLeft: "auto",
  },
});

export interface TopBarProps {
  onToggleNav: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onToggleNav }) => {
  const styles = useStyles();

  return (
    <header className={styles.root}>
      <Button
        appearance="subtle"
        icon={<Navigation24Regular />}
        onClick={onToggleNav}
        aria-label="Toggle navigation"
      />

      <div className={styles.searchContainer}>
        <GlobalSearch />
      </div>

      <div className={styles.actions}>
        <Button
          appearance="subtle"
          icon={<Settings24Regular />}
          aria-label="Settings"
        />
        <Button
          appearance="subtle"
          icon={<PersonCircle24Regular />}
          aria-label="User profile"
        />
      </div>
    </header>
  );
};
```

---

## Global Search with Cross-Entity Results

A search input in the top bar with a Popover dropdown showing cross-entity results grouped by type.

```tsx
import {
  makeStyles,
  tokens,
  Input,
  Popover,
  PopoverSurface,
  Text,
  Spinner,
  Divider,
  Badge,
  mergeClasses,
} from "@fluentui/react-components";
import { Search24Regular, Dismiss16Regular } from "@fluentui/react-icons";
import { useState, useCallback, useRef, useEffect } from "react";

const useStyles = makeStyles({
  searchWrapper: {
    position: "relative",
    width: "100%",
  },
  popoverSurface: {
    width: "480px",
    maxHeight: "400px",
    overflow: "auto",
    padding: tokens.spacingVerticalS,
  },
  groupHeader: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingTop: tokens.spacingVerticalS,
    paddingBottom: tokens.spacingVerticalXS,
    paddingLeft: tokens.spacingHorizontalS,
  },
  groupLabel: {
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground3,
    textTransform: "uppercase",
  },
  resultItem: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXXS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    cursor: "pointer",
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
  },
  resultItemActive: {
    backgroundColor: tokens.colorNeutralBackground1Selected,
  },
  resultTitle: {
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground1,
  },
  resultSubtitle: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  emptyState: {
    padding: tokens.spacingVerticalL,
    textAlign: "center",
    color: tokens.colorNeutralForeground3,
  },
});

export interface SearchResultGroup {
  /** Entity display name, e.g. "Accounts", "Contacts" */
  entityLabel: string;
  /** Number of total matches (may exceed items returned) */
  totalCount: number;
  /** Matched records */
  items: SearchResultItem[];
}

export interface SearchResultItem {
  id: string;
  /** Primary column value */
  title: string;
  /** Secondary info (e.g. email, status) */
  subtitle?: string;
  /** Route path to navigate to */
  path: string;
}

interface GlobalSearchProps {
  /** Async search function — returns grouped results */
  onSearch: (query: string) => Promise<SearchResultGroup[]>;
  /** Called when user selects a result */
  onSelect: (item: SearchResultItem) => void;
  /** Debounce delay in ms (default: 300) */
  debounceMs?: number;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  onSearch,
  onSelect,
  debounceMs = 300,
}) => {
  const styles = useStyles();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultGroup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const inputRef = useRef<HTMLInputElement>(null);

  // Flatten results for keyboard navigation
  const flatItems = results.flatMap((g) => g.items);

  const performSearch = useCallback(
    async (searchQuery: string) => {
      if (searchQuery.trim().length < 2) {
        setResults([]);
        setIsOpen(false);
        return;
      }
      setIsLoading(true);
      try {
        const data = await onSearch(searchQuery);
        setResults(data);
        setIsOpen(data.length > 0);
        setActiveIndex(-1);
      } finally {
        setIsLoading(false);
      }
    },
    [onSearch]
  );

  const handleChange = useCallback(
    (_: unknown, data: { value: string }) => {
      const value = data.value;
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => performSearch(value), debounceMs);
    },
    [performSearch, debounceMs]
  );

  const handleSelect = useCallback(
    (item: SearchResultItem) => {
      setQuery("");
      setResults([]);
      setIsOpen(false);
      onSelect(item);
    },
    [onSelect]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen || flatItems.length === 0) return;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev < flatItems.length - 1 ? prev + 1 : 0
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev > 0 ? prev - 1 : flatItems.length - 1
          );
          break;
        case "Enter":
          e.preventDefault();
          if (activeIndex >= 0 && activeIndex < flatItems.length) {
            handleSelect(flatItems[activeIndex]);
          }
          break;
        case "Escape":
          setIsOpen(false);
          setActiveIndex(-1);
          break;
      }
    },
    [isOpen, flatItems, activeIndex, handleSelect]
  );

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <div className={styles.searchWrapper}>
      <Popover
        open={isOpen}
        onOpenChange={(_, data) => {
          if (!data.open) setIsOpen(false);
        }}
        positioning="below-start"
        trapFocus={false}
      >
        <PopoverSurface className={styles.popoverSurface}>
          {results.map((group) => (
            <div key={group.entityLabel}>
              <div className={styles.groupHeader}>
                <Text className={styles.groupLabel}>{group.entityLabel}</Text>
                <Badge appearance="filled" color="informative" size="small">
                  {group.totalCount}
                </Badge>
              </div>
              {group.items.map((item) => {
                const flatIndex = flatItems.indexOf(item);
                return (
                  <div
                    key={item.id}
                    role="option"
                    aria-selected={flatIndex === activeIndex}
                    className={mergeClasses(
                      styles.resultItem,
                      flatIndex === activeIndex && styles.resultItemActive
                    )}
                    onClick={() => handleSelect(item)}
                  >
                    <Text className={styles.resultTitle}>{item.title}</Text>
                    {item.subtitle && (
                      <Text className={styles.resultSubtitle}>
                        {item.subtitle}
                      </Text>
                    )}
                  </div>
                );
              })}
              <Divider />
            </div>
          ))}
        </PopoverSurface>
      </Popover>

      <Input
        ref={inputRef}
        contentBefore={
          isLoading ? <Spinner size="tiny" /> : <Search24Regular />
        }
        placeholder="Search across all records..."
        value={query}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (results.length > 0) setIsOpen(true);
        }}
        className={styles.searchWrapper}
        aria-label="Global search"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-autocomplete="list"
      />
    </div>
  );
};
```

---

## Recent & Pinned Items Panel

Display recently visited and pinned items in the nav footer, using data from the Zustand store.

```tsx
import {
  makeStyles,
  tokens,
  Text,
  Button,
  Tooltip,
  Divider,
} from "@fluentui/react-components";
import {
  Clock24Regular,
  Pin24Filled,
  Dismiss16Regular,
} from "@fluentui/react-icons";
import { useNavStore } from "../stores/navStore";
import type { NavItem } from "../types/navigation";

const useStyles = makeStyles({
  section: {
    paddingLeft: tokens.spacingHorizontalM,
    paddingRight: tokens.spacingHorizontalM,
    paddingTop: tokens.spacingVerticalS,
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingBottom: tokens.spacingVerticalXS,
  },
  sectionLabel: {
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground3,
    textTransform: "uppercase",
  },
  item: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    cursor: "pointer",
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
  },
});

interface RecentPinnedPanelProps {
  /** All available nav items across all areas/groups (flat) */
  allItems: NavItem[];
  onNavigate: (item: NavItem) => void;
}

export const RecentPinnedPanel: React.FC<RecentPinnedPanelProps> = ({
  allItems,
  onNavigate,
}) => {
  const styles = useStyles();
  const { recentItems, pinnedItems, togglePin } = useNavStore();

  const resolveItems = (keys: string[]): NavItem[] =>
    keys
      .map((key) => allItems.find((i) => i.key === key))
      .filter((i): i is NavItem => i !== undefined);

  const pinned = resolveItems(pinnedItems);
  const recent = resolveItems(recentItems).filter(
    (r) => !pinnedItems.includes(r.key)
  );

  return (
    <>
      {pinned.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <Pin24Filled fontSize={14} />
            <Text className={styles.sectionLabel}>Pinned</Text>
          </div>
          {pinned.map((item) => (
            <div
              key={item.key}
              className={styles.item}
              role="link"
              tabIndex={0}
              onClick={() => onNavigate(item)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onNavigate(item);
              }}
            >
              {item.icon}
              <span>{item.label}</span>
              <Tooltip content="Unpin" relationship="label">
                <Button
                  appearance="transparent"
                  size="small"
                  icon={<Dismiss16Regular />}
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePin(item.key);
                  }}
                  aria-label={`Unpin ${item.label}`}
                />
              </Tooltip>
            </div>
          ))}
          <Divider />
        </div>
      )}

      {recent.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <Clock24Regular fontSize={14} />
            <Text className={styles.sectionLabel}>Recent</Text>
          </div>
          {recent.slice(0, 5).map((item) => (
            <div
              key={item.key}
              className={styles.item}
              role="link"
              tabIndex={0}
              onClick={() => onNavigate(item)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onNavigate(item);
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
};
```

---

## Sitemap Configuration Example

Define the navigation structure declaratively — maps to MDA sitemap areas, groups, and subareas.

```tsx
// src/config/sitemap.ts
import {
  Home24Regular,
  People24Regular,
  Building24Regular,
  TaskListLtr24Regular,
  Settings24Regular,
  Chart24Regular,
} from "@fluentui/react-icons";
import type { NavArea } from "../types/navigation";

export const sitemapAreas: NavArea[] = [
  {
    key: "sales",
    label: "Sales",
    icon: <Chart24Regular />,
    groups: [
      {
        label: "Customers",
        items: [
          {
            key: "accounts",
            label: "Accounts",
            icon: <Building24Regular />,
            path: "/sales/accounts",
          },
          {
            key: "contacts",
            label: "Contacts",
            icon: <People24Regular />,
            path: "/sales/contacts",
          },
        ],
      },
      {
        label: "Activities",
        items: [
          {
            key: "tasks",
            label: "Tasks",
            icon: <TaskListLtr24Regular />,
            path: "/sales/tasks",
          },
        ],
      },
    ],
  },
  {
    key: "settings",
    label: "Settings",
    icon: <Settings24Regular />,
    groups: [
      {
        label: "Administration",
        items: [
          {
            key: "general",
            label: "General",
            icon: <Settings24Regular />,
            path: "/settings/general",
          },
        ],
      },
    ],
  },
];
```

---

## Router Integration

Wire the app shell with React Router using `HashRouter` (required for Power Apps Code Apps).

```tsx
// src/App.tsx
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { AppShell } from "./components/AppShell";
import { lazy, Suspense } from "react";
import { Spinner } from "@fluentui/react-components";

// Lazy-load pages for code splitting
const AccountsListPage = lazy(() => import("./pages/AccountsListPage"));
const AccountDetailPage = lazy(() => import("./pages/AccountDetailPage"));
const ContactsListPage = lazy(() => import("./pages/ContactsListPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

const PageLoader = () => (
  <div style={{ display: "flex", justifyContent: "center", padding: "48px" }}>
    <Spinner label="Loading..." size="medium" />
  </div>
);

export const App = () => (
  <FluentProvider theme={webLightTheme}>
    <HashRouter>
      <AppShell>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Navigate to="/sales/accounts" replace />} />
            <Route path="/sales/accounts" element={<AccountsListPage />} />
            <Route path="/sales/accounts/:id" element={<AccountDetailPage />} />
            <Route path="/sales/contacts" element={<ContactsListPage />} />
            <Route path="/settings/general" element={<SettingsPage />} />
          </Routes>
        </Suspense>
      </AppShell>
    </HashRouter>
  </FluentProvider>
);
```

**Key rules:**

- Use `HashRouter` for Power Apps Code Apps — `BrowserRouter` will not work inside the Power Platform host
- Wrap lazy-loaded routes in `<Suspense>` with a `<Spinner>` fallback
- Keep `<AppShell>` outside `<Routes>` so the nav persists across page changes
- Use `<Navigate>` for default redirects

---

## Responsive Behavior

For narrow viewports, collapse the nav to icon-only mode automatically.

> **NON-NEGOTIABLE:** The LeftNav MUST auto-collapse at ≤768px. A fixed-width nav that
> doesn't respond to viewport size is an incomplete scaffold. The hamburger toggle in
> the TopBar provides manual control. See `pattern-mandatory-scaffold.md`.

```tsx
import { useEffect, useState } from "react";

const NARROW_BREAKPOINT = 768;

export function useAutoCollapseNav(): boolean {
  const [isNarrow, setIsNarrow] = useState(
    window.innerWidth < NARROW_BREAKPOINT
  );

  useEffect(() => {
    const handleResize = () => setIsNarrow(window.innerWidth < NARROW_BREAKPOINT);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return isNarrow;
}

// Usage in AppShell:
// const isNarrow = useAutoCollapseNav();
// useEffect(() => {
//   if (isNarrow) setNavCollapsed(true);
// }, [isNarrow]);
```

---

## Design Rules

| Rule | Details |
|---|---|
| Use `tokens.*` for all colors/spacing | Never hardcode `"#0078d4"` or `"16px"` |
| `makeStyles` for all styles | No inline `style={{...}}` |
| `aria-label` on icon-only buttons | Required for screen readers |
| Keyboard navigation | All nav items must be keyboard accessible |
| Tooltip on collapsed icons | Show label via `<Tooltip>` when nav is collapsed |
| `HashRouter` for Power Apps | `BrowserRouter` breaks inside Power Platform host |
| Lazy-load pages | Use `React.lazy()` + `<Suspense>` for route-level code splitting |
| Persist nav state | Use Zustand `persist` middleware → `localStorage` |
| Area switching | Use `<Menu>` for area selector, not a custom dropdown |

### Flex Layout NON-NEGOTIABLES for AppShell

- **LeftNav MUST have `flexShrink: 0`** — without it, wide content (DataGrid with many columns) compresses the nav to zero width
- **Main content area MUST have `minWidth: 0`** — prevents horizontal overflow from child content pushing past viewport
- **Scroll containers MUST have `minHeight: 0`** — enables vertical scrolling inside flex context
- **All fixed-height children (TopBar, pagination, command bars) MUST have `flexShrink: 0`**
- See `layout-patterns.md` → "Flex Container Overflow Rules" for the full pattern
