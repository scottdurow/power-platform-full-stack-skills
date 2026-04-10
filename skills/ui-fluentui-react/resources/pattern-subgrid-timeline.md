````markdown
# SubGrid & Timeline Wall

## Contents

- [SubGrid — Related Records Grid](#subgrid--related-records-grid)
- [Timeline Wall](#timeline-wall)
- [Usage Example](#usage-example)
- [Rules](#rules)
MDA-style embedded SubGrid (related records) built on Fluent DataGrid, plus a Timeline wall for notes, activities, and file attachments.

## SubGrid — Related Records Grid

```tsx
import { useState, type ReactNode } from "react";
import {
  makeStyles,
  tokens,
  Card,
  Text,
  Button,
  Input,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
  Spinner,
  DataGrid,
  DataGridHeader,
  DataGridRow,
  DataGridHeaderCell,
  DataGridBody,
  DataGridCell,
  createTableColumn,
  type TableColumnDefinition,
  type DataGridProps,
  Badge,
} from "@fluentui/react-components";
import {
  AddRegular,
  SearchRegular,
  ArrowExportRegular,
  MoreHorizontalRegular,
  OpenRegular,
  DeleteRegular,
  EditRegular,
  ChevronDownRegular,
  ChevronRightRegular,
} from "@fluentui/react-icons";

const useStyles = makeStyles({
  root: { marginBottom: tokens.spacingVerticalL },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    cursor: "pointer",
    userSelect: "none",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  count: {
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusCircular,
    paddingLeft: tokens.spacingHorizontalXS,
    paddingRight: tokens.spacingHorizontalXS,
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
    minWidth: "20px",
    textAlign: "center",
  },
  search: { width: "200px" },
  body: { padding: tokens.spacingHorizontalL },
  empty: {
    padding: tokens.spacingVerticalXXL,
    textAlign: "center",
    color: tokens.colorNeutralForeground3,
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalL}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground4,
  },
});

interface SubGridColumn<T> {
  key: string;
  label: string;
  render?: (item: T) => ReactNode;
  sortable?: boolean;
  /** Column width (CSS value) */
  width?: string;
}

interface SubGridProps<T extends { id: string }> {
  title: string;
  items: T[];
  columns: SubGridColumn<T>[];
  isLoading?: boolean;
  totalCount?: number;
  onAdd?: () => void;
  onExport?: () => void;
  onRowOpen?: (item: T) => void;
  onRowDelete?: (item: T) => void;
  onRowEdit?: (item: T) => void;
  onSearch?: (query: string) => void;
  /** View selector options */
  views?: Array<{ key: string; label: string }>;
  activeView?: string;
  onViewChange?: (viewKey: string) => void;
  defaultCollapsed?: boolean;
  selectionMode?: DataGridProps["selectionMode"];
}

export function SubGrid<T extends { id: string }>(props: SubGridProps<T>) {
  const {
    title,
    items,
    columns,
    isLoading,
    totalCount,
    onAdd,
    onExport,
    onRowOpen,
    onRowDelete,
    onRowEdit,
    onSearch,
    views,
    activeView,
    onViewChange,
    defaultCollapsed = false,
    selectionMode,
  } = props;
  const styles = useStyles();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [searchQuery, setSearchQuery] = useState("");

  const hasRowActions = onRowOpen || onRowDelete || onRowEdit;

  const gridColumns: TableColumnDefinition<T>[] = [
    ...columns.map((col) =>
      createTableColumn<T>({
        columnId: col.key,
        renderHeaderCell: () => col.label,
        renderCell: (item) =>
          col.render ? col.render(item) : String((item as Record<string, unknown>)[col.key] ?? ""),
        compare: col.sortable
          ? (a, b) => {
              const aVal = String((a as Record<string, unknown>)[col.key] ?? "");
              const bVal = String((b as Record<string, unknown>)[col.key] ?? "");
              return aVal.localeCompare(bVal);
            }
          : undefined,
      }),
    ),
    ...(hasRowActions
      ? [
          createTableColumn<T>({
            columnId: "_actions",
            renderHeaderCell: () => "",
            renderCell: (item) => (
              <Menu>
                <MenuTrigger disableButtonEnhancement>
                  <Button
                    icon={<MoreHorizontalRegular />}
                    appearance="subtle"
                    size="small"
                    aria-label="Row actions"
                  />
                </MenuTrigger>
                <MenuPopover>
                  <MenuList>
                    {onRowOpen && (
                      <MenuItem icon={<OpenRegular />} onClick={() => onRowOpen(item)}>
                        Open
                      </MenuItem>
                    )}
                    {onRowEdit && (
                      <MenuItem icon={<EditRegular />} onClick={() => onRowEdit(item)}>
                        Edit
                      </MenuItem>
                    )}
                    {onRowDelete && (
                      <MenuItem icon={<DeleteRegular />} onClick={() => onRowDelete(item)}>
                        Delete
                      </MenuItem>
                    )}
                  </MenuList>
                </MenuPopover>
              </Menu>
            ),
          }),
        ]
      : []),
  ];

  return (
    <Card className={styles.root}>
      <div className={styles.header}>
        <div
          className={styles.headerLeft}
          onClick={() => setCollapsed((v) => !v)}
          role="button"
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRightRegular /> : <ChevronDownRegular />}
          <Text weight="semibold" size={300}>
            {title}
          </Text>
          <span className={styles.count}>
            {totalCount ?? items.length}
          </span>
        </div>
        {!collapsed && (
          <div className={styles.headerRight}>
            {views && views.length > 1 && (
              <Menu>
                <MenuTrigger disableButtonEnhancement>
                  <Button size="small" appearance="subtle">
                    {views.find((v) => v.key === activeView)?.label ?? "Views"} ▾
                  </Button>
                </MenuTrigger>
                <MenuPopover>
                  <MenuList>
                    {views.map((v) => (
                      <MenuItem key={v.key} onClick={() => onViewChange?.(v.key)}>
                        {v.label}
                      </MenuItem>
                    ))}
                  </MenuList>
                </MenuPopover>
              </Menu>
            )}
            {onSearch && (
              <Input
                className={styles.search}
                size="small"
                value={searchQuery}
                onChange={(_, d) => {
                  setSearchQuery(d.value);
                  onSearch(d.value);
                }}
                placeholder="Search"
                contentAfter={<SearchRegular />}
              />
            )}
            {onAdd && (
              <Button
                size="small"
                icon={<AddRegular />}
                appearance="subtle"
                onClick={onAdd}
                aria-label={`Add ${title}`}
              >
                New
              </Button>
            )}
            {onExport && (
              <Button
                size="small"
                icon={<ArrowExportRegular />}
                appearance="subtle"
                onClick={onExport}
                aria-label="Export"
              />
            )}
          </div>
        )}
      </div>

      {!collapsed && (
        <div className={styles.body}>
          {isLoading ? (
            <Spinner label={`Loading ${title}...`} />
          ) : items.length === 0 ? (
            <div className={styles.empty}>
              <Text>No {title.toLowerCase()} found</Text>
            </div>
          ) : (
            <DataGrid
              items={items}
              columns={gridColumns}
              getRowId={(item) => item.id}
              sortable
              selectionMode={selectionMode}
            >
              <DataGridHeader>
                <DataGridRow>
                  {({ renderHeaderCell }) => (
                    <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>
                  )}
                </DataGridRow>
              </DataGridHeader>
              <DataGridBody<T>>
                {({ item, rowId }) => (
                  <DataGridRow<T>
                    key={rowId}
                    onClick={() => onRowOpen?.(item)}
                    style={{ cursor: onRowOpen ? "pointer" : undefined }}
                  >
                    {({ renderCell }) => (
                      <DataGridCell>{renderCell(item)}</DataGridCell>
                    )}
                  </DataGridRow>
                )}
              </DataGridBody>
            </DataGrid>
          )}
        </div>
      )}

      {!collapsed && totalCount != null && totalCount > items.length && (
        <div className={styles.footer}>
          <span>
            Showing {items.length} of {totalCount}
          </span>
        </div>
      )}
    </Card>
  );
}
```

---

## Timeline Wall

A chronological activity feed with compose area, date grouping, and file upload — like the MDA Timeline control.

```tsx
import { useState, useRef, type ReactNode } from "react";
import {
  makeStyles,
  tokens,
  Card,
  Text,
  Button,
  Textarea,
  Avatar,
  Badge,
  Divider,
  Tooltip,
} from "@fluentui/react-components";
import {
  SendRegular,
  AttachRegular,
  NoteRegular,
  CalendarRegular,
  MailRegular,
  CallRegular,
  TaskListSquareRegular,
  ChevronDownRegular,
  ChevronRightRegular,
} from "@fluentui/react-icons";

const useStyles = makeStyles({
  root: { marginBottom: tokens.spacingVerticalL },
  header: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    cursor: "pointer",
    userSelect: "none",
  },
  compose: {
    padding: tokens.spacingHorizontalL,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  composeActions: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  feed: {
    padding: tokens.spacingHorizontalL,
    maxHeight: "500px",
    overflowY: "auto",
  },
  dateGroup: { marginBottom: tokens.spacingVerticalL },
  dateLabel: {
    fontSize: tokens.fontSizeBase100,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground3,
    textTransform: "uppercase",
    marginBottom: tokens.spacingVerticalS,
  },
  entry: {
    display: "flex",
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} 0`,
  },
  entryIcon: {
    width: "32px",
    height: "32px",
    borderRadius: tokens.borderRadiusCircular,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    fontSize: tokens.fontSizeBase200,
  },
  entryContent: { flex: 1 },
  entryHeader: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    marginBottom: tokens.spacingVerticalXXS,
  },
  entryBody: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  entryTime: {
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground4,
  },
  attachment: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorBrandForeground1,
    cursor: "pointer",
    marginTop: tokens.spacingVerticalXS,
    ":hover": { backgroundColor: tokens.colorNeutralBackground3Hover },
  },
});

type ActivityType = "note" | "email" | "appointment" | "phonecall" | "task";

const activityIcons: Record<ActivityType, ReactNode> = {
  note: <NoteRegular />,
  email: <MailRegular />,
  appointment: <CalendarRegular />,
  phonecall: <CallRegular />,
  task: <TaskListSquareRegular />,
};

const activityColors: Record<ActivityType, string> = {
  note: tokens.colorPaletteYellowBackground2,
  email: tokens.colorPaletteBlueBorderActive,
  appointment: tokens.colorPaletteGreenBackground2,
  phonecall: tokens.colorPalettePurpleBackground2,
  task: tokens.colorPaletteBerryBackground2,
};

interface TimelineEntry {
  id: string;
  type: ActivityType;
  subject: string;
  body?: string;
  createdBy: string;
  createdByInitials?: string;
  createdOn: string; // ISO date
  attachments?: Array<{ name: string; url: string }>;
}

interface TimelineWallProps {
  entries: TimelineEntry[];
  isLoading?: boolean;
  onAddNote?: (text: string, files?: File[]) => Promise<void>;
  onEntryClick?: (entry: TimelineEntry) => void;
}

function groupByDate(entries: TimelineEntry[]): Map<string, TimelineEntry[]> {
  const groups = new Map<string, TimelineEntry[]>();
  const sorted = [...entries].sort(
    (a, b) => new Date(b.createdOn).getTime() - new Date(a.createdOn).getTime(),
  );
  for (const entry of sorted) {
    const dateKey = new Date(entry.createdOn).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    if (!groups.has(dateKey)) groups.set(dateKey, []);
    groups.get(dateKey)!.push(entry);
  }
  return groups;
}

export function TimelineWall({
  entries,
  isLoading,
  onAddNote,
  onEntryClick,
}: TimelineWallProps) {
  const styles = useStyles();
  const [collapsed, setCollapsed] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const grouped = groupByDate(entries);

  const handleSubmit = async () => {
    if (!noteText.trim() || !onAddNote) return;
    setSubmitting(true);
    try {
      await onAddNote(noteText, files.length > 0 ? files : undefined);
      setNoteText("");
      setFiles([]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className={styles.root}>
      <div
        className={styles.header}
        onClick={() => setCollapsed((v) => !v)}
        role="button"
        aria-expanded={!collapsed}
      >
        {collapsed ? <ChevronRightRegular /> : <ChevronDownRegular />}
        <Text weight="semibold" size={300}>
          Timeline
        </Text>
        <Badge appearance="filled" color="informative" size="small">
          {entries.length}
        </Badge>
      </div>

      {!collapsed && (
        <>
          {/* Compose area */}
          {onAddNote && (
            <div className={styles.compose}>
              <Textarea
                placeholder="Add a note..."
                value={noteText}
                onChange={(_, d) => setNoteText(d.value)}
                resize="vertical"
              />
              <div className={styles.composeActions}>
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    hidden
                    onChange={(e) =>
                      setFiles(Array.from(e.target.files ?? []))
                    }
                  />
                  <Button
                    icon={<AttachRegular />}
                    appearance="subtle"
                    size="small"
                    onClick={() => fileRef.current?.click()}
                  >
                    {files.length > 0 ? `${files.length} file(s)` : "Attach"}
                  </Button>
                </div>
                <Button
                  icon={<SendRegular />}
                  appearance="primary"
                  size="small"
                  disabled={!noteText.trim() || submitting}
                  onClick={handleSubmit}
                >
                  {submitting ? "Posting..." : "Add Note"}
                </Button>
              </div>
            </div>
          )}

          {/* Feed */}
          <div className={styles.feed}>
            {[...grouped.entries()].map(([date, items]) => (
              <div key={date} className={styles.dateGroup}>
                <div className={styles.dateLabel}>{date}</div>
                {items.map((entry) => (
                  <div
                    key={entry.id}
                    className={styles.entry}
                    onClick={() => onEntryClick?.(entry)}
                    style={{ cursor: onEntryClick ? "pointer" : undefined }}
                  >
                    <div
                      className={styles.entryIcon}
                      style={{ backgroundColor: activityColors[entry.type] }}
                    >
                      {activityIcons[entry.type]}
                    </div>
                    <div className={styles.entryContent}>
                      <div className={styles.entryHeader}>
                        <Text weight="semibold" size={200}>
                          {entry.subject}
                        </Text>
                        <Badge
                          appearance="outline"
                          size="small"
                          color="informative"
                        >
                          {entry.type}
                        </Badge>
                      </div>
                      {entry.body && (
                        <div className={styles.entryBody}>{entry.body}</div>
                      )}
                      <div className={styles.entryTime}>
                        {entry.createdBy} ·{" "}
                        {new Date(entry.createdOn).toLocaleTimeString()}
                      </div>
                      {entry.attachments?.map((att) => (
                        <a
                          key={att.name}
                          href={att.url}
                          className={styles.attachment}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <AttachRegular fontSize={12} />
                          {att.name}
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
```

---

## Usage Example

```tsx
import { SubGrid } from "@/components/forms/SubGrid";
import { TimelineWall } from "@/components/common/TimelineWall";

// SubGrid for related tasks
<SubGrid
  title="Tasks"
  items={tasks}
  columns={[
    { key: "subject", label: "Subject", sortable: true },
    { key: "dueDate", label: "Due Date", sortable: true },
    {
      key: "status",
      label: "Status",
      render: (item) => (
        <Badge color={item.status === "Completed" ? "success" : "warning"}>
          {item.status}
        </Badge>
      ),
    },
  ]}
  isLoading={tasksLoading}
  totalCount={taskCount}
  onAdd={() => setCreateTaskOpen(true)}
  onRowOpen={(item) => navigate(`/tasks/${item.id}`)}
  onRowDelete={(item) => deleteTask(item.id)}
  views={[
    { key: "active", label: "Active Tasks" },
    { key: "completed", label: "Completed Tasks" },
    { key: "all", label: "All Tasks" },
  ]}
  activeView={taskView}
  onViewChange={setTaskView}
/>

// Timeline wall for activities
<TimelineWall
  entries={activities}
  onAddNote={async (text, files) => {
    await noteService.create({
      subject: "Note",
      notetext: text,
      objectId: recordId,
      objectTypeCode: "pic_project",
    });
    if (files) {
      for (const file of files) {
        await attachmentService.upload(recordId, file);
      }
    }
    refetchActivities();
  }}
  onEntryClick={(entry) => navigate(`/activities/${entry.type}/${entry.id}`)}
/>
```

---

## Rules

- **Use Fluent `DataGrid`** for SubGrid — never use raw `<table>` elements
- **Use Fluent `Card`** for containers — not custom styled divs
- **Use Fluent `Menu`** for row actions — not custom context menus
- **Collapsible header** — SubGrid and Timeline sections collapse with chevron toggle
- **Record count badge** — always show the count in the header
- **View selector** — use `Menu` dropdown for switching views in SubGrids
- **Date grouping** — Timeline entries are grouped by date (most recent first)
- **Activity type icons** — use distinct icons and background colors (via tokens) for each activity type
- **File upload** — use a hidden `<input type="file">` triggered by button click
- Use `tokens.*` for all colors, spacing, typography — never hardcode hex values

````
