# Toolbar, Navigation & Toast Patterns

## Contents

- [Search & Filter Bar](#search--filter-bar)
- [Toolbar (Action Bar)](#toolbar-action-bar)
- [Toast Notifications](#toast-notifications)
- [Tab Navigation](#tab-navigation)
- [Breadcrumb Navigation](#breadcrumb-navigation)
- [Context-Aware Back Navigation](#context-aware-back-navigation)

## Search & Filter Bar

Combine `SearchBox` with filter dropdowns for list filtering. Use debounced search with React Query:

```tsx
import { useState, useMemo } from "react";
import {
  SearchBox,
  Select,
  Toolbar,
  ToolbarGroup,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { useProjects } from "../hooks/useProjects";

const useStyles = makeStyles({
  filterBar: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
    paddingBottom: tokens.spacingVerticalM,
    flexWrap: "wrap",
  },
  searchBox: {
    minWidth: "250px",
    flexGrow: 1,
    maxWidth: "400px",
  },
});

export const ProjectFilterBar = ({
  filters,
  onFiltersChange,
}: {
  filters: ProjectFilters;
  onFiltersChange: (filters: ProjectFilters) => void;
}) => {
  const styles = useStyles();

  return (
    <div className={styles.filterBar}>
      <SearchBox
        className={styles.searchBox}
        placeholder="Search projects..."
        value={filters.search ?? ""}
        onChange={(_, data) =>
          onFiltersChange({ ...filters, search: data.value || undefined })
        }
      />
      <Select
        value={filters.status ?? "all"}
        onChange={(_, data) =>
          onFiltersChange({
            ...filters,
            status: data.value === "all" ? undefined : data.value as ProjectStatus,
          })
        }
      >
        <option value="all">All Statuses</option>
        <option value="Active">Active</option>
        <option value="Completed">Completed</option>
        <option value="On Hold">On Hold</option>
      </Select>
    </div>
  );
};
```

### Debounced Search with React Query

```tsx
// src/hooks/useDebounce.ts
import { useState, useEffect } from "react";

export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// In the list page:
const [filters, setFilters] = useState<ProjectFilters>({});
const debouncedFilters = useDebounce(filters);
const { data, isLoading } = useProjects(debouncedFilters);
// React Query automatically refetches when debouncedFilters changes
```

**Filter bar rules:**

- Debounce search input (300ms default) to avoid excessive queries
- Include the filter state in the React Query key so cache is per-filter-combination
- Show a clear/reset button when any filters are active
- Preserve filter state in URL search params for shareable links (optional)

---

## Toolbar (Action Bar)

Use `Toolbar` for page-level or section-level actions.

```tsx
import {
  Toolbar,
  ToolbarButton,
  ToolbarDivider,
  ToolbarGroup,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
} from "@fluentui/react-components";
import {
  AddRegular,
  ArrowDownloadRegular,
  FilterRegular,
  MoreHorizontalRegular,
} from "@fluentui/react-icons";

export const PageToolbar = () => (
  <Toolbar>
    <ToolbarButton icon={<AddRegular />} appearance="primary">New Item</ToolbarButton>
    <ToolbarButton icon={<FilterRegular />}>Filter</ToolbarButton>
    <ToolbarDivider />
    <ToolbarButton icon={<ArrowDownloadRegular />}>Export</ToolbarButton>
    <Menu>
      <MenuTrigger>
        <ToolbarButton icon={<MoreHorizontalRegular />} aria-label="More actions" />
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuItem>Import</MenuItem>
          <MenuItem>Settings</MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  </Toolbar>
);
```

---

## Toast Notifications

Use `Toaster` + `useToastController` for transient notifications (success, error, info). Set up once at the app root.

### App Root Setup

```tsx
// App.tsx — register the toaster
import { FluentProvider, webLightTheme, Toaster, useId } from "@fluentui/react-components";

export const App = () => {
  const toasterId = useId("toaster");

  return (
    <FluentProvider theme={webLightTheme}>
      <Toaster toasterId={toasterId} position="top-end" />
      <AppContent toasterId={toasterId} />
    </FluentProvider>
  );
};
```

### Dispatching Toasts

```tsx
// In any component — dispatch toasts
import { useToastController, Toast, ToastTitle, ToastBody } from "@fluentui/react-components";

export const SaveButton = ({ toasterId }: { toasterId: string }) => {
  const { dispatchToast } = useToastController(toasterId);

  const handleSave = async () => {
    try {
      await saveData();
      dispatchToast(
        <Toast>
          <ToastTitle>Saved successfully</ToastTitle>
        </Toast>,
        { intent: "success" }
      );
    } catch {
      dispatchToast(
        <Toast>
          <ToastTitle>Failed to save</ToastTitle>
          <ToastBody>Please try again.</ToastBody>
        </Toast>,
        { intent: "error" }
      );
    }
  };

  return <Button appearance="primary" onClick={handleSave}>Save</Button>;
};
```

---

## Tab Navigation

Use `TabList` for in-page navigation between views or sections.

```tsx
import { TabList, Tab, SelectTabEvent, SelectTabData } from "@fluentui/react-components";
import { useState } from "react";

export const PageTabs = () => {
  const [selectedTab, setSelectedTab] = useState("overview");

  const onTabSelect = (_: SelectTabEvent, data: SelectTabData) => {
    setSelectedTab(data.value as string);
  };

  return (
    <>
      <TabList selectedValue={selectedTab} onTabSelect={onTabSelect}>
        <Tab value="overview">Overview</Tab>
        <Tab value="details">Details</Tab>
        <Tab value="history">History</Tab>
      </TabList>

      {selectedTab === "overview" && <OverviewPanel />}
      {selectedTab === "details" && <DetailsPanel />}
      {selectedTab === "history" && <HistoryPanel />}
    </>
  );
};
```

---

## Breadcrumb Navigation

```tsx
import { Breadcrumb, BreadcrumbItem, BreadcrumbDivider, BreadcrumbButton } from "@fluentui/react-components";

export const PageBreadcrumb = () => (
  <Breadcrumb>
    <BreadcrumbItem>
      <BreadcrumbButton onClick={() => navigate("/")}>Home</BreadcrumbButton>
    </BreadcrumbItem>
    <BreadcrumbDivider />
    <BreadcrumbItem>
      <BreadcrumbButton onClick={() => navigate("/projects")}>Projects</BreadcrumbButton>
    </BreadcrumbItem>
    <BreadcrumbDivider />
    <BreadcrumbItem>
      <BreadcrumbButton current>Website Redesign</BreadcrumbButton>
    </BreadcrumbItem>
  </Breadcrumb>
);
```

---

## Context-Aware Back Navigation

**Anti-pattern:** Hardcoding the back button destination (e.g. `navigate("/applications")`) breaks
when a record is reachable from multiple parent pages. The user always lands on the same list
regardless of where they came from.

**Pattern:** Pass `{ state: { from } }` via React Router location state when navigating to a detail
page, then read it in the detail page to determine the back destination. Always provide a sensible
fallback for direct URL access.

```tsx
// Parent page — pass origin when navigating to the detail page
navigate(`/applications/${item.id}`, { state: { from: `/jobs/${posting.id}` } });

// Detail page — read origin and fall back to the default list
import { useNavigate, useParams, useLocation } from "react-router-dom";

const location = useLocation();
const backTo = (location.state as { from?: string })?.from ?? "/applications";

<Button
  icon={<ArrowLeftRegular />}
  appearance="subtle"
  onClick={() => navigate(backTo)}
  aria-label="Go back"
/>
```

**Rules:**

- Every `navigate()` call to a detail page should include `{ state: { from: currentPath } }`
- Detail pages read `location.state.from` and fall back to their natural parent route
- Never use `navigate(-1)` — unreliable when users open links in new tabs or bookmark detail pages
