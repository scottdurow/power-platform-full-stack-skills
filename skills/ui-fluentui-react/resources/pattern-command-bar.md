````markdown
# MDA-Style Command Bar

## Contents

- [CommandBarButton — Base Button](#commandbarbutton--base-button)
- [CommandBarMenuButton — Dropdown Command](#commandbarmenubutton--dropdown-command)
- [Overflow Menu](#overflow-menu)
- [EntityCommandBar — Full Orchestrator](#entitycommandbar--full-orchestrator)
- [Usage in a Page](#usage-in-a-page)
- [Export Utilities](#export-utilities)
- [Record Detail Command Bar Layout](#record-detail-command-bar-layout)
- [Record New Command Bar Layout](#record-new-command-bar-layout)
- [Rules](#rules)
A context-aware command bar that changes available actions based on the current selection. This replicates the Model-Driven App (MDA) command bar experience in Code Apps.

## CommandBarButton — Base Button

A styled button for use inside command bars. Supports primary, danger, disabled, and active states.

```tsx
import { makeStyles, mergeClasses, tokens, Tooltip } from "@fluentui/react-components";
import { ChevronDownRegular } from "@fluentui/react-icons";

const useStyles = makeStyles({
  button: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingTop: tokens.spacingVerticalXS,
    paddingBottom: tokens.spacingVerticalXS,
    paddingLeft: tokens.spacingHorizontalS,
    paddingRight: tokens.spacingHorizontalS,
    border: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    borderRadius: tokens.borderRadiusMedium,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground1,
    whiteSpace: "nowrap",
    ":hover": { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
  primary: {
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  disabled: {
    opacity: 0.4,
    pointerEvents: "none" as const,
  },
  danger: {
    color: tokens.colorPaletteRedForeground1,
  },
  active: {
    backgroundColor: tokens.colorBrandBackground2,
  },
  icon: {
    fontSize: tokens.fontSizeBase400,
    display: "flex",
    alignItems: "center",
  },
  chevron: {
    fontSize: tokens.fontSizeBase100,
    marginLeft: tokens.spacingHorizontalXXS,
    color: tokens.colorNeutralForeground3,
  },
});

interface CommandBarButtonProps {
  icon?: React.ComponentType;
  label: string;
  onClick?: () => void;
  primary?: boolean;
  disabled?: boolean;
  danger?: boolean;
  active?: boolean;
  tooltip?: string;
  hasDropdown?: boolean;
}

export function CommandBarButton({
  icon: Icon,
  label,
  onClick,
  primary,
  disabled,
  danger,
  active,
  tooltip,
  hasDropdown,
}: CommandBarButtonProps) {
  const styles = useStyles();
  const btn = (
    <button
      className={mergeClasses(
        styles.button,
        primary && styles.primary,
        disabled && styles.disabled,
        danger && styles.danger,
        active && styles.active,
      )}
      onClick={onClick}
      disabled={disabled}
      aria-label={!label && Icon ? tooltip ?? "Action" : undefined}
    >
      {Icon && (
        <span className={styles.icon}>
          <Icon />
        </span>
      )}
      {label && <span>{label}</span>}
      {hasDropdown && <ChevronDownRegular className={styles.chevron} />}
    </button>
  );
  return tooltip ? (
    <Tooltip content={tooltip} relationship="description">
      {btn}
    </Tooltip>
  ) : (
    btn
  );
}
```

---

## CommandBarMenuButton — Dropdown Command

Wraps `CommandBarButton` with a Fluent `Menu` for dropdown options.

```tsx
import {
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
} from "@fluentui/react-components";
import { CommandBarButton } from "./CommandBarButton";

interface MenuAction {
  key: string;
  label: string;
  icon?: React.ComponentType;
  onClick: () => void;
  danger?: boolean;
}

interface CommandBarMenuButtonProps {
  icon?: React.ComponentType;
  label: string;
  items: MenuAction[];
  primary?: boolean;
  disabled?: boolean;
}

export function CommandBarMenuButton({
  icon,
  label,
  items,
  primary,
  disabled,
}: CommandBarMenuButtonProps) {
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <div>
          <CommandBarButton
            icon={icon}
            label={label}
            primary={primary}
            disabled={disabled}
            hasDropdown
          />
        </div>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {items.map((item) => (
            <MenuItem
              key={item.key}
              icon={item.icon ? <item.icon /> : undefined}
              onClick={item.onClick}
            >
              {item.label}
            </MenuItem>
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
```

---

## Overflow Menu

For actions that don't fit in the bar, use a "More" menu:

```tsx
import {
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
} from "@fluentui/react-components";
import {
  MoreHorizontalRegular,
  ClipboardTextRegular,
  ArrowDownloadRegular,
  DocumentRegular,
} from "@fluentui/react-icons";
import { CommandBarButton } from "./CommandBarButton";

interface OverflowMenuProps {
  onExportExcel?: () => void;
  onRunReport?: () => void;
}

export function CommandBarOverflowMenu({
  onExportExcel,
  onRunReport,
}: OverflowMenuProps) {
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <div>
          <CommandBarButton
            icon={MoreHorizontalRegular}
            label=""
            tooltip="More actions"
          />
        </div>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {onRunReport && (
            <MenuItem icon={<ClipboardTextRegular />} onClick={onRunReport}>
              Run Report
            </MenuItem>
          )}
          <MenuItem icon={<DocumentRegular />}>Excel Templates</MenuItem>
          {onExportExcel && (
            <MenuItem icon={<ArrowDownloadRegular />} onClick={onExportExcel}>
              Export to Excel
            </MenuItem>
          )}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
```

---

## EntityCommandBar — Full Orchestrator

The main command bar component. Shows different actions based on context:
- **No selection** → New, Show Chart, Refresh, overflow
- **Records selected** → Edit, Activate/Deactivate, Delete, Assign, Share, Email Link, Flow

```tsx
import { makeStyles, tokens } from "@fluentui/react-components";
import {
  ArrowLeftRegular,
  AddRegular,
  DeleteRegular,
  ArrowSyncRegular,
  MailRegular,
  ShareRegular,
  PlayRegular,
  EditRegular,
  CheckmarkCircleRegular,
  DismissCircleRegular,
  PeopleRegular,
  DocumentRegular,
  PanelRightRegular,
} from "@fluentui/react-icons";
import { CommandBarButton } from "./CommandBarButton";
import { CommandBarMenuButton } from "./CommandBarMenuButton";
import { CommandBarOverflowMenu } from "./CommandBarOverflowMenu";

const useStyles = makeStyles({
  bar: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXXS,
    paddingLeft: tokens.spacingHorizontalS,
    paddingRight: tokens.spacingHorizontalS,
    height: "40px",
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    flexShrink: 0,
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  divider: {
    width: "1px",
    height: "20px",
    backgroundColor: tokens.colorNeutralStroke2,
    marginLeft: tokens.spacingHorizontalXS,
    marginRight: tokens.spacingHorizontalXS,
    flexShrink: 0,
  },
  spacer: { flex: 1 },
  recordSet: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
});

interface EntityCommandBarProps {
  /** Primary action buttons (e.g., New) */
  primaryActions?: Array<{
    key: string;
    label: string;
    icon?: React.ComponentType;
    onClick?: () => void;
    primary?: boolean;
  }>;
  /** Number of selected rows in the grid */
  selectedCount?: number;
  onBack?: () => void;
  onRefresh?: () => void;
  onDelete?: () => void;
  onShowChart?: () => void;
  chartActive?: boolean;
  onEdit?: () => void;
  onActivate?: () => void;
  onDeactivate?: () => void;
  onAssign?: () => void;
  onEmailLink?: () => void;
  onExportExcel?: () => void;
  onRunReport?: () => void;
  /** Record set navigator toggle */
  onToggleRecordSet?: () => void;
  recordSetOpen?: boolean;
  recordSetInfo?: string;
}

export function EntityCommandBar({
  primaryActions,
  selectedCount = 0,
  onBack,
  onRefresh,
  onDelete,
  onShowChart,
  chartActive,
  onEdit,
  onActivate,
  onDeactivate,
  onAssign,
  onEmailLink,
  onExportExcel,
  onRunReport,
  onToggleRecordSet,
  recordSetOpen,
  recordSetInfo,
}: EntityCommandBarProps) {
  const styles = useStyles();

  return (
    <div className={styles.bar} role="toolbar" aria-label="Command bar">
      {/* Back button */}
      {onBack && (
        <>
          <CommandBarButton
            icon={ArrowLeftRegular}
            label="Back"
            onClick={onBack}
          />
          <div className={styles.divider} />
        </>
      )}

      {/* Primary actions (always visible) */}
      {primaryActions?.map((action) => (
        <CommandBarButton
          key={action.key}
          icon={action.icon}
          label={action.label}
          onClick={action.onClick}
          primary={action.primary}
        />
      ))}

      {/* Context: records selected → record actions */}
      {selectedCount > 0 && (
        <>
          <div className={styles.divider} />
          {onEdit && (
            <CommandBarButton
              icon={EditRegular}
              label="Edit"
              onClick={onEdit}
            />
          )}
          {onActivate && (
            <CommandBarButton
              icon={CheckmarkCircleRegular}
              label="Activate"
              onClick={onActivate}
            />
          )}
          {onDeactivate && (
            <CommandBarButton
              icon={DismissCircleRegular}
              label="Deactivate"
              onClick={onDeactivate}
            />
          )}
          {onDelete && (
            <CommandBarButton
              icon={DeleteRegular}
              label="Delete"
              onClick={onDelete}
              danger
            />
          )}
          {onAssign && (
            <CommandBarButton
              icon={PeopleRegular}
              label="Assign"
              onClick={onAssign}
            />
          )}
          {onEmailLink && (
            <CommandBarButton
              icon={MailRegular}
              label="Email a Link"
              onClick={onEmailLink}
            />
          )}
        </>
      )}

      {/* Context: no selection → grid-level actions */}
      {selectedCount === 0 && (
        <>
          <div className={styles.divider} />
          {onShowChart && (
            <CommandBarButton
              icon={DocumentRegular}
              label={chartActive ? "Hide Chart" : "Show Chart"}
              onClick={onShowChart}
            />
          )}
          {onRefresh && (
            <CommandBarButton
              icon={ArrowSyncRegular}
              label="Refresh"
              onClick={onRefresh}
            />
          )}
          <CommandBarOverflowMenu
            onRunReport={onRunReport}
            onExportExcel={onExportExcel}
          />
        </>
      )}

      <div className={styles.spacer} />

      {/* Record Set Navigator toggle */}
      {onToggleRecordSet && (
        <div className={styles.recordSet}>
          {recordSetInfo && <span>{recordSetInfo}</span>}
          <CommandBarButton
            icon={PanelRightRegular}
            label=""
            onClick={onToggleRecordSet}
            active={recordSetOpen}
            tooltip="Toggle record set navigator"
          />
        </div>
      )}
    </div>
  );
}
```

---

## Usage in a Page

```tsx
import { useNavigate } from "react-router-dom";
import { AddRegular } from "@fluentui/react-icons";
import { EntityCommandBar } from "@/components/common/EntityCommandBar";

export function ProjectListPage() {
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showChart, setShowChart] = useState(false);
  const { refetch } = useProjects();

  return (
    <>
      <EntityCommandBar
        primaryActions={[
          {
            key: "new",
            label: "New",
            icon: AddRegular,
            onClick: () => navigate("/projects/new"),
            primary: true,
          },
        ]}
        selectedCount={selectedIds.size}
        onRefresh={() => refetch()}
        onDelete={() => setShowDeleteDialog(true)}
        onShowChart={() => setShowChart((v) => !v)}
        chartActive={showChart}
        onActivate={() => handleBulkActivate()}
        onDeactivate={() => handleBulkDeactivate()}
        onAssign={() => setShowAssignDialog(true)}
        onExportExcel={() => exportToExcel(columns, data, "projects")}
      />
      {/* Grid content below */}
    </>
  );
}
```

---

## Export Utilities

Helper functions for CSV export and email-a-link, commonly triggered from the command bar:

```tsx
/** Export grid data to CSV and trigger browser download */
export function exportToExcel(
  columns: Array<{ key: string; header: string }>,
  data: Record<string, unknown>[],
  filename: string,
) {
  const headers = columns.map((c) => c.header);
  const rows = data.map((row) =>
    columns.map((c) => {
      // Prefer OData formatted value if available
      const formatted =
        row[`${c.key}@OData.Community.Display.V1.FormattedValue`];
      return String(formatted ?? row[c.key] ?? "").replace(/"/g, '""');
    }),
  );
  const csv = [
    headers.join(","),
    ...rows.map((r) => r.map((v) => `"${v}"`).join(",")),
  ].join("\n");
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Open mailto: with link to current entity view */
export function emailEntityLink(
  entityPath: string,
  viewName: string,
): void {
  const url = `${window.location.origin}${window.location.pathname}#${entityPath}`;
  const subject = `Link to ${viewName}`;
  window.open(
    `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(url)}`,
  );
}

/** Copy a deep link to a specific record */
export async function copyRecordLink(
  entityPath: string,
  recordId?: string,
): Promise<boolean> {
  try {
    const url = recordId
      ? `${window.location.origin}${window.location.pathname}#${entityPath}/${recordId}`
      : `${window.location.origin}${window.location.pathname}#${entityPath}`;
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}
```

---

## Record Detail Command Bar Layout

Detail screens use a simpler command bar with `Back` + title on the left, and status/actions on the right:

```tsx
const useStyles = makeStyles({
  commandBar: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalXL}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    flexShrink: 0,
    flexWrap: "wrap",
  },
  commandBarLeft: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
    flex: 1,
    minWidth: 0,
  },
  commandBarRight: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    flexShrink: 0,
  },
  commandBarTitle: {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});
```

```tsx
<div className={styles.commandBar}>
  <div className={styles.commandBarLeft}>
    <Button appearance="subtle" icon={<ArrowLeftRegular />}
      onClick={() => navigate("/projects")}
    >
      Back
    </Button>
    <Title2 className={styles.commandBarTitle}>
      {record.reference} — {record.name}
    </Title2>
  </div>
  <div className={styles.commandBarRight}>
    <StatusBadge status={record.status} />
    {/* Status transition buttons — driven by a transitions array */}
    {transitions.map((t) => (
      <Button key={t.action} appearance="primary" size="small"
        onClick={() => handleStatusChange(t.to)}
      >
        {t.action}
      </Button>
    ))}
    <Button appearance="subtle" size="small" icon={<DeleteRegular />}
      onClick={() => setShowDeleteDialog(true)}
    />
  </div>
</div>
```

**Rules:**
- `commandBarLeft` uses `flex: 1` + `minWidth: 0` so the title truncates with ellipsis instead of overflowing.
- `commandBarRight` uses `flexShrink: 0` so action buttons never compress.
- **Status transitions** should be driven by a data array (not hardcoded if/else), so the UI adapts to state machine changes.
- Delete should open a `Dialog` for confirmation — never delete on single click.

---

## Record New Command Bar Layout

"New record" screens share the same layout but omit status/transitions:

```tsx
<div className={styles.commandBar}>
  <div className={styles.commandBarLeft}>
    <Button appearance="subtle" icon={<ArrowLeftRegular />}
      onClick={() => navigate("/projects")}
    >
      Back
    </Button>
    <Title2>New Project</Title2>
  </div>
  <div className={styles.commandBarRight}>
    <Button appearance="primary" icon={<SaveRegular />}
      disabled={!canSubmit || isSaving}
      onClick={handleSubmit}
    >
      {isSaving ? "Saving…" : "Save"}
    </Button>
  </div>
</div>
```

**Rules:**
- Only one primary action: **Save**.
- `disabled` should reflect both validation (`canSubmit`) and mutation state (`isSaving`).
- Show "Saving…" label during mutation to prevent double-submit.

---

## Rules

- **Context-aware:** Show record-level actions (Edit, Delete, Assign) only when `selectedCount > 0`
- **One primary CTA:** Only the main action (usually "New") should be `primary`
- **Overflow wisely:** Put infrequently-used actions (Run Report, Excel Templates) into the overflow `Menu`
- **Sticky position:** The command bar should be `position: sticky; top: 0` so it stays visible while scrolling the grid
- **Accessibility:** Add `role="toolbar"` and `aria-label` on the bar container; add `aria-label` on icon-only buttons
- **Use `tokens.*`:** All colors and spacing from Fluent design tokens — never hardcode hex values

````
