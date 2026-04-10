# Dialog & Drawer Patterns

## Contents

- [Dialog (Modal)](#dialog-modal)
- [Drawer (Side Panel)](#drawer-side-panel)
- [Reusable Dialog Variants](#reusable-dialog-variants)

## Dialog (Modal)

Replaces v8 `Modal` and `Dialog`. Use for confirmations, create/edit forms, and important decisions.

### Uncontrolled (with Trigger)

```tsx
import {
  Dialog,
  DialogTrigger,
  DialogSurface,
  DialogTitle,
  DialogBody,
  DialogContent,
  DialogActions,
  Button,
} from "@fluentui/react-components";

export const ConfirmDeleteDialog = ({
  itemName,
  onConfirm,
}: {
  itemName: string;
  onConfirm: () => void;
}) => (
  <Dialog>
    <DialogTrigger disableButtonEnhancement>
      <Button appearance="subtle" icon={<DeleteRegular />}>Delete</Button>
    </DialogTrigger>
    <DialogSurface>
      <DialogBody>
        <DialogTitle>Delete {itemName}?</DialogTitle>
        <DialogContent>
          This action cannot be undone. The item will be permanently removed.
        </DialogContent>
        <DialogActions>
          <DialogTrigger disableButtonEnhancement>
            <Button appearance="secondary">Cancel</Button>
          </DialogTrigger>
          <Button appearance="primary" onClick={onConfirm}>Delete</Button>
        </DialogActions>
      </DialogBody>
    </DialogSurface>
  </Dialog>
);
```

### Controlled (Open/Close from Parent State)

```tsx
const [open, setOpen] = useState(false);

<Dialog open={open} onOpenChange={(_, data) => setOpen(data.open)}>
  <DialogSurface>
    <DialogBody>
      <DialogTitle>Edit Item</DialogTitle>
      <DialogContent>
        {/* Form content */}
      </DialogContent>
      <DialogActions>
        <Button appearance="secondary" onClick={() => setOpen(false)}>Cancel</Button>
        <Button appearance="primary" onClick={handleSave}>Save</Button>
      </DialogActions>
    </DialogBody>
  </DialogSurface>
</Dialog>
```

---

## Drawer (Side Panel)

Use `Drawer` for detail panels, filters, settings, or secondary forms that slide in from the side.

```tsx
import {
  Drawer,
  DrawerHeader,
  DrawerHeaderTitle,
  DrawerBody,
  Button,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { Dismiss24Regular } from "@fluentui/react-icons";

const useStyles = makeStyles({
  drawer: {
    width: "400px",
  },
});

export const DetailDrawer = ({
  open,
  onClose,
  children,
  title,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title: string;
}) => {
  const styles = useStyles();

  return (
    <Drawer
      open={open}
      onOpenChange={(_, data) => { if (!data.open) onClose(); }}
      position="end"
      className={styles.drawer}
    >
      <DrawerHeader>
        <DrawerHeaderTitle
          action={
            <Button
              appearance="subtle"
              aria-label="Close"
              icon={<Dismiss24Regular />}
              onClick={onClose}
            />
          }
        >
          {title}
        </DrawerHeaderTitle>
      </DrawerHeader>
      <DrawerBody>{children}</DrawerBody>
    </Drawer>
  );
};
```

**Drawer types:**

- `type="overlay"` (default) — slides over content with backdrop
- `type="inline"` — pushes content, no backdrop, for persistent panels

> **Component naming:** Fluent UI v9 exports `OverlayDrawer` and `InlineDrawer` (NOT
> `DrawerOverlay` / `DrawerInline`). The `Drawer` component with `type` prop shown above
> is the unified API. If you need the standalone components, import `OverlayDrawer` or
> `InlineDrawer` from `@fluentui/react-components`. The old names (`DrawerOverlay`,
> `DrawerInline`) were renamed and no longer exist as exports.

---

## Reusable Dialog Variants

### ConfirmDialog

A generic confirmation dialog with optional danger mode (red primary button) for destructive actions.

```tsx
import {
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { Warning24Regular } from "@fluentui/react-icons";

const useStyles = makeStyles({
  dangerButton: {
    backgroundColor: tokens.colorPaletteRedBackground3,
    color: tokens.colorNeutralForegroundOnBrand,
    ":hover": {
      backgroundColor: tokens.colorPaletteRedForeground2,
    },
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
});

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** When true, the confirm button uses a red/danger style */
  danger?: boolean;
  /** Called when user confirms */
  onConfirm: () => void | Promise<void>;
  /** Is the confirm action in progress? */
  isPending?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  onConfirm,
  isPending = false,
}) => {
  const styles = useStyles();

  return (
    <Dialog open={open} onOpenChange={(_, data) => onOpenChange(data.open)}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>
            <span className={styles.titleRow}>
              {danger && <Warning24Regular />}
              {title}
            </span>
          </DialogTitle>
          <DialogContent>{message}</DialogContent>
          <DialogActions>
            <Button
              appearance="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              {cancelLabel}
            </Button>
            <Button
              appearance="primary"
              className={danger ? styles.dangerButton : undefined}
              onClick={onConfirm}
              disabled={isPending}
            >
              {isPending ? "Processing..." : confirmLabel}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
};
```

**Usage:**

```tsx
<ConfirmDialog
  open={showDelete}
  onOpenChange={setShowDelete}
  title="Delete Record"
  message="This action cannot be undone. The record will be permanently deleted."
  confirmLabel="Delete"
  danger
  onConfirm={handleDelete}
  isPending={deleteMutation.isPending}
/>
```

### BulkEditDialog

Dialog for editing a field across multiple selected records. Shows a field selector and the appropriate editor for the selected field type.

```tsx
import { useState } from "react";
import {
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Field,
  Select,
  Input,
  Textarea,
  Badge,
  makeStyles,
  tokens,
} from "@fluentui/react-components";

const useStyles = makeStyles({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    marginTop: tokens.spacingVerticalM,
  },
  countBadge: {
    marginLeft: tokens.spacingHorizontalS,
  },
});

export interface BulkEditField {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "textarea";
  options?: { value: string; label: string }[];
}

export interface BulkEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Number of selected records */
  selectedCount: number;
  /** Available fields that can be bulk-edited */
  fields: BulkEditField[];
  /** Called with the selected field key and new value */
  onApply: (fieldKey: string, value: string) => void | Promise<void>;
  isPending?: boolean;
}

export const BulkEditDialog: React.FC<BulkEditDialogProps> = ({
  open,
  onOpenChange,
  selectedCount,
  fields,
  onApply,
  isPending = false,
}) => {
  const styles = useStyles();
  const [selectedField, setSelectedField] = useState("");
  const [value, setValue] = useState("");

  const field = fields.find((f) => f.key === selectedField);

  const handleApply = () => {
    if (selectedField && value) {
      onApply(selectedField, value);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(_, data) => onOpenChange(data.open)}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>
            Bulk Edit
            <Badge appearance="filled" color="brand" className={styles.countBadge}>
              {selectedCount} records
            </Badge>
          </DialogTitle>
          <DialogContent>
            <div className={styles.form}>
              <Field label="Field to update" required>
                <Select
                  value={selectedField}
                  onChange={(_, data) => {
                    setSelectedField(data.value);
                    setValue("");
                  }}
                >
                  <option value="">Select a field...</option>
                  {fields.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label}
                    </option>
                  ))}
                </Select>
              </Field>

              {field?.type === "text" && (
                <Field label="New value" required>
                  <Input value={value} onChange={(_, data) => setValue(data.value)} />
                </Field>
              )}
              {field?.type === "number" && (
                <Field label="New value" required>
                  <Input type="number" value={value} onChange={(_, data) => setValue(data.value)} />
                </Field>
              )}
              {field?.type === "textarea" && (
                <Field label="New value" required>
                  <Textarea value={value} onChange={(_, data) => setValue(data.value)} resize="vertical" />
                </Field>
              )}
              {field?.type === "select" && field.options && (
                <Field label="New value" required>
                  <Select value={value} onChange={(_, data) => setValue(data.value)}>
                    <option value="">Select...</option>
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              appearance="primary"
              onClick={handleApply}
              disabled={isPending || !selectedField || !value}
            >
              {isPending ? "Applying..." : "Apply to All"}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
};
```

### AssignDialog

Owner/team assignment dialog with a search input for looking up users or teams.

```tsx
import { useState } from "react";
import {
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Field,
  Input,
  RadioGroup,
  Radio,
  Spinner,
  Text,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { Search24Regular, Person24Regular, People24Regular } from "@fluentui/react-icons";

const useStyles = makeStyles({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    marginTop: tokens.spacingVerticalM,
  },
  resultList: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    maxHeight: "200px",
    overflow: "auto",
    marginTop: tokens.spacingVerticalS,
  },
  resultItem: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    padding: tokens.spacingVerticalXS,
    borderRadius: tokens.borderRadiusMedium,
    cursor: "pointer",
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
  },
  resultItemSelected: {
    backgroundColor: tokens.colorNeutralBackground1Selected,
    fontWeight: tokens.fontWeightSemibold,
  },
});

export interface AssignOption {
  id: string;
  name: string;
  type: "user" | "team";
}

export interface AssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Async search for users/teams */
  onSearch: (query: string) => Promise<AssignOption[]>;
  /** Called with the selected owner */
  onAssign: (owner: AssignOption) => void | Promise<void>;
  isPending?: boolean;
}

export const AssignDialog: React.FC<AssignDialogProps> = ({
  open,
  onOpenChange,
  onSearch,
  onAssign,
  isPending = false,
}) => {
  const styles = useStyles();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssignOption[]>([]);
  const [selected, setSelected] = useState<AssignOption | null>(null);
  const [searching, setSearching] = useState(false);

  const handleSearch = async () => {
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const data = await onSearch(query);
      setResults(data);
    } finally {
      setSearching(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(_, data) => onOpenChange(data.open)}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Assign To</DialogTitle>
          <DialogContent>
            <div className={styles.form}>
              <Field label="Search users or teams">
                <Input
                  contentBefore={<Search24Regular />}
                  value={query}
                  onChange={(_, data) => setQuery(data.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearch();
                    }
                  }}
                  contentAfter={
                    searching ? <Spinner size="tiny" /> : undefined
                  }
                  placeholder="Type a name and press Enter..."
                />
              </Field>

              {results.length > 0 && (
                <div className={styles.resultList} role="listbox">
                  {results.map((item) => (
                    <div
                      key={item.id}
                      role="option"
                      aria-selected={selected?.id === item.id}
                      className={`${styles.resultItem} ${
                        selected?.id === item.id ? styles.resultItemSelected : ""
                      }`}
                      onClick={() => setSelected(item)}
                    >
                      {item.type === "user" ? (
                        <Person24Regular />
                      ) : (
                        <People24Regular />
                      )}
                      <Text>{item.name}</Text>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
          <DialogActions>
            <Button
              appearance="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              appearance="primary"
              onClick={() => selected && onAssign(selected)}
              disabled={isPending || !selected}
            >
              {isPending ? "Assigning..." : "Assign"}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
};
```

**Usage:**

```tsx
<AssignDialog
  open={showAssign}
  onOpenChange={setShowAssign}
  onSearch={async (query) => searchUsersAndTeams(query)}
  onAssign={async (owner) => {
    await assignRecord(recordId, owner.id, owner.type);
    setShowAssign(false);
  }}
  isPending={assignMutation.isPending}
/>
```
