````markdown
# Record Form Shell

## Contents

- [NON-NEGOTIABLE: Detail Screen Loading States](#non-negotiable-detail-screen-loading-states)
- [RecordForm — Wrapper Component](#recordform--wrapper-component)
- [FormSection — Collapsible Card](#formsection--collapsible-card)
- [Usage Example](#usage-example)
- [Rules](#rules)
A full MDA-style record form layout with entity header, status badge, tab bar with Related dropdown, form sections, loading skeleton, deactivated banner, and record info footer.

---

## NON-NEGOTIABLE: Detail Screen Loading States

The **screen that calls RecordForm** must handle three states before rendering the form.
Do NOT combine these into a single conditional or pass raw `data` when it could be `undefined`.

> See `ioc-development-pattern` skill → "Detail Screen Data Loading" for the full rule and rationale.

```tsx
// ✅ Correct — screen handles three states BEFORE rendering RecordForm
export function ProjectDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading, isError } = useProjectById(id!);

  // 1. Loading
  if (isLoading) return <Spinner label="Loading…" />;
  // 2. Error / Not Found
  if (isError || !project) return <NotFoundScreen entity="Project" />;
  // 3. Data guaranteed — safe to render
  return (
    <RecordForm
      title={project.name}
      isLoading={false}        /* RecordForm's own isLoading is for SAVE operations */
      /* ... */
    />
  );
}
```

**Rules:**
- `RecordForm.isLoading` controls the **skeleton inside the form** (for save/refresh), NOT the initial data fetch.
- The **screen** is responsible for loading/error/404 before RecordForm ever mounts.
- Never pass `data?.field ?? ""` defensively — if the screen gate is correct, `data` is always defined inside `RecordForm`.

---

## RecordForm — Wrapper Component

```tsx
import { useState, type ReactNode } from "react";
import {
  makeStyles,
  mergeClasses,
  tokens,
  Spinner,
  TabList,
  Tab,
  Select,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
  Button,
  Badge,
  MessageBar,
  MessageBarBody,
  Text,
} from "@fluentui/react-components";
import {
  DismissRegular,
  PrintRegular,
  InfoRegular,
} from "@fluentui/react-icons";
import { useNavigate } from "react-router-dom";

const useStyles = makeStyles({
  wrapper: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    overflow: "hidden",
  },
  headerCard: {
    backgroundColor: tokens.colorNeutralBackground1,
    padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalXL}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalL,
  },
  entityIcon: {
    width: "40px",
    height: "40px",
    borderRadius: tokens.borderRadiusMedium,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: tokens.colorNeutralForegroundOnBrand,
    fontWeight: tokens.fontWeightBold,
    fontSize: tokens.fontSizeBase400,
    flexShrink: 0,
  },
  titleArea: { flex: 1 },
  title: {
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  subtitle: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  saveStatus: {
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground4,
    marginLeft: tokens.spacingHorizontalS,
  },
  keyFields: {
    display: "flex",
    gap: tokens.spacingHorizontalXL,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  tabBar: {
    display: "flex",
    alignItems: "center",
    paddingLeft: tokens.spacingHorizontalXL,
    paddingRight: tokens.spacingHorizontalXL,
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `2px solid ${tokens.colorNeutralStroke1}`,
  },
  body: {
    padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalXL}`,
    flex: 1,
    overflowY: "auto",
  },
  deactivatedBanner: {
    paddingLeft: tokens.spacingHorizontalXL,
    paddingRight: tokens.spacingHorizontalXL,
    paddingTop: tokens.spacingVerticalS,
    paddingBottom: tokens.spacingVerticalS,
  },
  footer: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalL,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalXL}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground2,
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground4,
  },
  /* Loading skeleton */
  skeleton: { padding: tokens.spacingHorizontalXL },
  shimmer: {
    height: "16px",
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusMedium,
    marginBottom: tokens.spacingVerticalM,
    backgroundImage: `linear-gradient(90deg, ${tokens.colorNeutralBackground3} 25%, ${tokens.colorNeutralBackground1} 50%, ${tokens.colorNeutralBackground3} 75%)`,
    backgroundSize: "200% 100%",
    animationName: {
      "0%": { backgroundPosition: "200% 0" },
      "100%": { backgroundPosition: "-200% 0" },
    },
    animationDuration: "1.5s",
    animationIterationCount: "infinite",
  },
  /* Record set navigator */
  recordNav: {
    position: "fixed",
    right: 0,
    top: "88px",
    bottom: 0,
    width: "280px",
    backgroundColor: tokens.colorNeutralBackground1,
    borderLeft: `1px solid ${tokens.colorNeutralStroke1}`,
    boxShadow: tokens.shadow16,
    zIndex: 50,
    display: "flex",
    flexDirection: "column",
  },
  recordNavHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase200,
  },
  recordNavList: { flex: 1, overflowY: "auto" },
  recordNavItem: {
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    cursor: "pointer",
    fontSize: tokens.fontSizeBase200,
    ":hover": { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
  recordNavItemActive: {
    backgroundColor: tokens.colorBrandBackground2,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorBrandForeground1,
  },
});

interface TabDef {
  key: string;
  label: string;
  content: ReactNode;
  /** Mark as a "Related" tab — appears in the Related dropdown */
  isRelated?: boolean;
  icon?: ReactNode;
}

interface RecordNavItem {
  id: string;
  name: string;
}

interface RecordInfo {
  createdBy?: string;
  createdOn?: string;
  modifiedBy?: string;
  modifiedOn?: string;
}

interface RecordFormProps {
  title: string;
  subtitle?: string;
  /** Background color for the entity icon */
  entityColor?: string;
  tabs: TabDef[];
  isLoading?: boolean;
  isSaving?: boolean;
  isDirty?: boolean;
  /** Status badge (use tokens for colors in real usage) */
  statusBadge?: { label: string; color: "brand" | "success" | "warning" | "danger" | "informative" };
  isDeactivated?: boolean;
  /** Optional key fields shown in the header area */
  keyFields?: Array<{ label: string; value: string }>;
  /** Form variant selector (e.g., "Main Form", "Quick Create") */
  formOptions?: string[];
  activeForm?: string;
  /** Record set navigation */
  currentRecordId?: string;
  entityPath?: string;
  recordNavItems?: RecordNavItem[];
  recordSetOpen?: boolean;
  onToggleRecordSet?: () => void;
  lastSavedAt?: Date | null;
  recordInfo?: RecordInfo;
  /** Slot for command bar or other header content */
  headerContent?: ReactNode;
}

export function RecordForm(props: RecordFormProps) {
  const {
    title,
    subtitle,
    entityColor,
    tabs,
    isLoading,
    isSaving,
    isDirty,
    statusBadge,
    isDeactivated,
    keyFields,
    formOptions,
    activeForm,
    currentRecordId,
    entityPath,
    recordNavItems,
    recordSetOpen,
    onToggleRecordSet,
    lastSavedAt,
    recordInfo,
    headerContent,
  } = props;
  const styles = useStyles();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(tabs[0]?.key ?? "");

  const regularTabs = tabs.filter((t) => !t.isRelated);
  const relatedTabs = tabs.filter((t) => t.isRelated);
  const currentTab = tabs.find((t) => t.key === activeTab) ?? tabs[0];

  const initials = (subtitle ?? title)
    .split(" ")
    .map((w) => w[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  // Loading skeleton
  if (isLoading) {
    return (
      <div className={styles.skeleton}>
        <div className={styles.shimmer} style={{ width: "200px", height: "24px" }} />
        <div className={styles.shimmer} style={{ width: "300px" }} />
        <div className={styles.shimmer} style={{ width: "100%" }} />
        <div className={styles.shimmer} style={{ width: "100%", height: "200px" }} />
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      {/* Optional command bar or header slot */}
      {headerContent}

      {/* Deactivated banner */}
      {isDeactivated && (
        <div className={styles.deactivatedBanner}>
          <MessageBar intent="warning">
            <MessageBarBody>
              This record is deactivated. Reactivate it to make changes.
            </MessageBarBody>
          </MessageBar>
        </div>
      )}

      {/* Entity header card */}
      <div className={styles.headerCard}>
        <div
          className={styles.entityIcon}
          style={{ backgroundColor: entityColor ?? tokens.colorBrandBackground }}
        >
          {initials}
        </div>
        <div className={styles.titleArea}>
          <div className={styles.title}>
            <Text size={500} weight="semibold">{title}</Text>
            {statusBadge && (
              <Badge appearance="filled" color={statusBadge.color}>
                {statusBadge.label}
              </Badge>
            )}
            <span className={styles.saveStatus}>
              {isSaving
                ? "Saving..."
                : isDirty
                  ? "Unsaved changes"
                  : lastSavedAt
                    ? `Saved ${lastSavedAt.toLocaleTimeString()}`
                    : ""}
            </span>
          </div>
          {subtitle && (
            <Text className={styles.subtitle} size={200}>
              {subtitle}
            </Text>
          )}
        </div>
        {keyFields && (
          <div className={styles.keyFields}>
            {keyFields.map((kf) => (
              <div key={kf.label}>
                <strong>{kf.label}:</strong> {kf.value}
              </div>
            ))}
          </div>
        )}
        {formOptions && formOptions.length > 1 && (
          <Select size="small" value={activeForm}>
            {formOptions.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </Select>
        )}
        <Button
          size="small"
          icon={<PrintRegular />}
          appearance="subtle"
          onClick={() => window.print()}
          aria-label="Print"
        />
      </div>

      {/* Tab bar */}
      <div className={styles.tabBar}>
        <TabList
          selectedValue={activeTab}
          onTabSelect={(_, d) => setActiveTab(d.value as string)}
        >
          {regularTabs.map((t) => (
            <Tab key={t.key} value={t.key}>
              {t.label}
            </Tab>
          ))}
        </TabList>
        {relatedTabs.length > 0 && (
          <Menu>
            <MenuTrigger disableButtonEnhancement>
              <Button size="small" appearance="subtle">
                Related ▾
              </Button>
            </MenuTrigger>
            <MenuPopover>
              <MenuList>
                {relatedTabs.map((t) => (
                  <MenuItem
                    key={t.key}
                    icon={t.icon}
                    onClick={() => setActiveTab(t.key)}
                  >
                    {t.label}
                  </MenuItem>
                ))}
              </MenuList>
            </MenuPopover>
          </Menu>
        )}
      </div>

      {/* Tab content */}
      <div className={styles.body}>{currentTab?.content}</div>

      {/* Record info footer */}
      {recordInfo && (
        <div className={styles.footer}>
          <InfoRegular />
          {recordInfo.createdBy && (
            <span>
              Created by {recordInfo.createdBy}
              {recordInfo.createdOn && ` on ${recordInfo.createdOn}`}
            </span>
          )}
          {recordInfo.modifiedBy && (
            <span>
              · Modified by {recordInfo.modifiedBy}
              {recordInfo.modifiedOn && ` on ${recordInfo.modifiedOn}`}
            </span>
          )}
        </div>
      )}

      {/* Record set navigator (slide-in panel) */}
      {recordSetOpen && recordNavItems && (
        <div className={styles.recordNav}>
          <div className={styles.recordNavHeader}>
            <span>Record Set</span>
            <Button
              icon={<DismissRegular />}
              appearance="subtle"
              size="small"
              onClick={onToggleRecordSet}
              aria-label="Close record set"
            />
          </div>
          <div className={styles.recordNavList}>
            {recordNavItems.map((item) => (
              <div
                key={item.id}
                className={mergeClasses(
                  styles.recordNavItem,
                  item.id === currentRecordId && styles.recordNavItemActive,
                )}
                onClick={() => navigate(`${entityPath}/${item.id}`)}
              >
                {item.name}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```

---

## FormSection — Collapsible Card

Groups related fields into visual cards with configurable 1/2/3-column layouts.

```tsx
import { useState, type ReactNode } from "react";
import {
  makeStyles,
  tokens,
  Card,
  Text,
} from "@fluentui/react-components";
import {
  ChevronDownRegular,
  ChevronRightRegular,
} from "@fluentui/react-icons";

const useStyles = makeStyles({
  section: {
    marginBottom: tokens.spacingVerticalL,
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingTop: tokens.spacingVerticalM,
    paddingBottom: tokens.spacingVerticalM,
    paddingLeft: tokens.spacingHorizontalL,
    paddingRight: tokens.spacingHorizontalL,
    cursor: "pointer",
    userSelect: "none",
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    ":hover": { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
  body: {
    padding: tokens.spacingHorizontalL,
  },
  grid1: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: tokens.spacingVerticalM,
  },
  grid2: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: tokens.spacingVerticalM,
    "@media (max-width: 800px)": {
      gridTemplateColumns: "1fr",
    },
  },
  grid3: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    gap: tokens.spacingVerticalM,
    "@media (max-width: 1000px)": {
      gridTemplateColumns: "1fr 1fr",
    },
    "@media (max-width: 600px)": {
      gridTemplateColumns: "1fr",
    },
  },
});

interface FormSectionProps {
  title: string;
  children: ReactNode;
  /** Number of columns (defaults to 2) */
  columns?: 1 | 2 | 3;
  defaultCollapsed?: boolean;
}

export function FormSection({
  title,
  children,
  columns = 2,
  defaultCollapsed = false,
}: FormSectionProps) {
  const styles = useStyles();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const gridClass =
    columns === 1
      ? styles.grid1
      : columns === 3
        ? styles.grid3
        : styles.grid2;

  return (
    <Card className={styles.section}>
      <div
        className={styles.header}
        onClick={() => setCollapsed((v) => !v)}
        role="button"
        aria-expanded={!collapsed}
      >
        {collapsed ? <ChevronRightRegular /> : <ChevronDownRegular />}
        <Text weight="semibold" size={300}>
          {title}
        </Text>
      </div>
      {!collapsed && (
        <div className={styles.body}>
          <div className={gridClass}>{children}</div>
        </div>
      )}
    </Card>
  );
}
```

---

## Usage Example

```tsx
import { RecordForm } from "@/components/forms/RecordForm";
import { FormSection } from "@/components/forms/FormSection";
import { FormField } from "@/components/forms/FormField";
import { EntityCommandBar } from "@/components/common/EntityCommandBar";
import { BPFBar } from "@/components/common/BPFBar";
import { SubGrid } from "@/components/forms/SubGrid";
import { TimelineWall } from "@/components/common/TimelineWall";

export function ProjectForm() {
  // ... hooks, state, data fetching ...

  return (
    <RecordForm
      title={formData.name || "New Project"}
      subtitle="Project"
      entityColor={tokens.colorBrandBackground}
      isLoading={isLoading}
      isSaving={isSaving}
      isDirty={isDirty}
      statusBadge={
        formData.status
          ? { label: statusLabel, color: "success" }
          : undefined
      }
      isDeactivated={formData.stateCode === 1}
      lastSavedAt={lastSavedAt}
      recordInfo={{
        createdBy: record?.createdByName,
        createdOn: record?.createdOn,
        modifiedBy: record?.modifiedByName,
        modifiedOn: record?.modifiedOn,
      }}
      headerContent={
        <>
          <EntityCommandBar onBack={() => navigate("/projects")} /* ... */ />
          <BPFBar currentStage={formData.bpfStage} onStageClick={handleStageChange} />
        </>
      }
      tabs={[
        {
          key: "general",
          label: "General",
          content: (
            <>
              <FormSection title="Project Information" columns={2}>
                <FormField label="Name" value={formData.name} onChange={...} required />
                <FormField label="Status" value={formData.status} onChange={...} type="select" options={statusOptions} />
                <FormField label="Start Date" value={formData.startDate} onChange={...} type="date" />
                <FormField label="Budget" value={formData.budget} onChange={...} type="money" />
              </FormSection>
              <FormSection title="Timeline" columns={1}>
                <TimelineWall objectId={recordId} objectTypeCode="pic_project" />
              </FormSection>
            </>
          ),
        },
        {
          key: "tasks",
          label: "Tasks",
          isRelated: true,
          content: <SubGrid title="Tasks" /* ... */ />,
        },
      ]}
    />
  );
}
```

---

## Rules

- **Loading skeleton first:** Always show the shimmer skeleton while data loads — never render an empty form shell
- **Tab structure:** Use regular tabs for the main form sections; put related-entity tabs (SubGrids, Timeline) in the "Related" dropdown menu
- **Save status indicator:** Show "Unsaved changes" when `isDirty`, "Saving..." when `isSaving`, "Saved {time}" after successful save
- **Deactivated banner:** When `isDeactivated`, show a `MessageBar` warning and disable form inputs
- **Entity icon initials:** Extract initials from the entity type name (e.g., "PR" for Project)
- **Use Fluent `Badge`** for status badges — not custom styled spans
- **Use Fluent `Card`** for form sections — not raw divs with custom box-shadow
- Use `tokens.*` for all spacing, colors, typography, and shadows

````
