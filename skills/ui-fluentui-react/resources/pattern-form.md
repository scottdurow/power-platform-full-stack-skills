# Form Patterns

## Contents

- [Form Component (Create / Edit)](#form-component-create--edit)
- [Form Validation Hook](#form-validation-hook)
- [Production Form Hooks](#production-form-hooks)

## Form Component (Create / Edit)

Use `<Field>` to wrap every form control. `Field` provides labels, validation messages, required indicators, and accessible markup.

```tsx
import { useState } from "react";
import {
  Button,
  Field,
  Input,
  Textarea,
  Select,
  Checkbox,
  makeStyles,
  tokens,
} from "@fluentui/react-components";

const useStyles = makeStyles({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    maxWidth: "600px",
  },
  actions: {
    display: "flex",
    flexDirection: "row",
    gap: tokens.spacingHorizontalS,
    justifyContent: "flex-end",
    marginTop: tokens.spacingVerticalL,
  },
});

export const TodoForm = ({
  id,
  onSaved,
  onCancel,
}: {
  id?: string;
  onSaved?: () => void;
  onCancel?: () => void;
}) => {
  const styles = useStyles();
  const [formData, setFormData] = useState<CreateTodoDto>({
    title: "",
    description: "",
  });

  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const isPending = createTodo.isPending || updateTodo.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (id) {
      await updateTodo.mutateAsync({ id, dto: formData });
    } else {
      await createTodo.mutateAsync(formData);
    }
    onSaved?.();
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <Field label="Title" required validationMessage={formData.title ? "" : "Title is required"}>
        <Input
          value={formData.title}
          onChange={(_, data) => setFormData((prev) => ({ ...prev, title: data.value }))}
        />
      </Field>
      <Field label="Description">
        <Textarea
          value={formData.description ?? ""}
          onChange={(_, data) => setFormData((prev) => ({ ...prev, description: data.value }))}
          resize="vertical"
        />
      </Field>
      <div className={styles.actions}>
        <Button appearance="secondary" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" appearance="primary" disabled={isPending}>
          {isPending ? "Saving..." : id ? "Update" : "Create"}
        </Button>
      </div>
    </form>
  );
};
```

**Form control rules:**

- **Always wrap in `<Field>`** — provides label, required asterisk, validation message, hint text
- `onChange` uses `(event, data)` pattern — read value from `data.value`, NOT from `event.target.value`
- Use `validationMessage` and `validationState` props on `Field` to show inline errors
- Use `appearance="outline"` (default) for most inputs, `appearance="filled-darker"` for dense forms
- **Controlled Fluent `Dropdown` / `Combobox` are driven by `selectedOptions`, NOT `value`.** When you use the Fluent v9 `<Dropdown>` or `<Combobox>` (rather than the native `<Select>` shown above) as a *controlled* input, set the current selection via `selectedOptions={[key]}` and use `value` only for the free-text display string. Driving the selection through `value` alone triggers Fluent's `useControllable` console warning ("changing an uncontrolled input to be controlled") and the highlighted/selected option drifts from what's displayed. Read the new key from the `onOptionSelect` callback's `data.optionValue`.

---

## NON-NEGOTIABLE: Dirty Form Protection

Every form (create and edit) MUST warn users before losing unsaved changes.
Two protection layers are required:

### Layer 1: Browser Close/Refresh (`beforeunload`)

```tsx
const [dirty, setDirty] = useState(false);

useEffect(() => {
  if (!dirty) return;
  const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
  window.addEventListener("beforeunload", handler);
  return () => window.removeEventListener("beforeunload", handler);
}, [dirty]);
```

### Layer 2: In-App Navigation (React Router)

`beforeunload` only fires on browser close/refresh. It does NOT fire when the user
clicks a React Router link (e.g., nav items, back buttons). Use the `useBlocker` hook:

```tsx
import { useBlocker } from "react-router-dom";

const blocker = useBlocker(dirty);

// Show a confirmation dialog when blocker is active
{blocker.state === "blocked" && (
  <Dialog open>
    <DialogSurface>
      <DialogBody>
        <DialogTitle>Unsaved Changes</DialogTitle>
        <DialogContent>You have unsaved changes. Discard them?</DialogContent>
        <DialogActions>
          <Button appearance="secondary" onClick={() => blocker.reset?.()}>
            Stay
          </Button>
          <Button appearance="primary" onClick={() => blocker.proceed?.()}>
            Discard & Leave
          </Button>
        </DialogActions>
      </DialogBody>
    </DialogSurface>
  </Dialog>
)}
```

**Rule:** Both layers are MANDATORY. The `dirty` flag should be:

- **Create forms:** `true` when any field has a value or any sub-items exist (images, amenities)
- **Edit forms:** `true` when any field differs from the original loaded values (use `useFormDirtyTracking`)
- **Reset to `false`** after successful save

---

## NON-NEGOTIABLE: Field-Level Validation

A disabled submit button is NOT sufficient validation feedback. Users must see
**which fields** are wrong and **why**. Use `<Field>` validation props:

```tsx
<Field
  label="Price *"
  required
  validationMessage={touched.price && errors.price ? errors.price : ""}
  validationState={touched.price && errors.price ? "error" : "none"}
>
  <Input
    type="number"
    value={String(form.price)}
    onChange={(_, d) => update("price", Number(d.value))}
    onBlur={() => validate("price")}
  />
</Field>
```

**Rules:**

1. Show errors after blur (not on every keystroke) OR after submit attempt
2. Required fields MUST show `*` via `<Field required>` AND validate programmatically
3. The submit handler MUST call `validateAll()` and return early if invalid
4. Numeric fields: validate range (min/max), not just presence
5. Never rely solely on HTML `required` attribute — it doesn't work with Fluent UI's controlled inputs

Use the `useFormValidation` hook (below) for systematic validation.

---

## Form Validation Hook

A validation hook that integrates with Fluent UI's `<Field>` component:

```tsx
// src/hooks/useFormValidation.ts
import { useState, useCallback } from "react";

type ValidationRule<T> = {
  validate: (value: T[keyof T], formData: T) => boolean;
  message: string;
};

type ValidationRules<T> = {
  [K in keyof T]?: ValidationRule<T>[];
};

type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function useFormValidation<T extends Record<string, unknown>>(
  rules: ValidationRules<T>
) {
  const [errors, setErrors] = useState<FieldErrors<T>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});

  const validateField = useCallback(
    (field: keyof T, value: T[keyof T], formData: T): string | undefined => {
      const fieldRules = rules[field];
      if (!fieldRules) return undefined;
      for (const rule of fieldRules) {
        if (!rule.validate(value, formData)) return rule.message;
      }
      return undefined;
    },
    [rules]
  );

  const validateAll = useCallback(
    (formData: T): boolean => {
      const newErrors: FieldErrors<T> = {};
      let isValid = true;
      for (const field of Object.keys(rules) as (keyof T)[]) {
        const error = validateField(field, formData[field], formData);
        if (error) {
          newErrors[field] = error;
          isValid = false;
        }
      }
      setErrors(newErrors);
      // Mark all fields as touched on submit
      const allTouched = Object.keys(rules).reduce(
        (acc, key) => ({ ...acc, [key]: true }),
        {} as Partial<Record<keyof T, boolean>>
      );
      setTouched(allTouched);
      return isValid;
    },
    [rules, validateField]
  );

  const onBlur = useCallback(
    (field: keyof T, value: T[keyof T], formData: T) => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      const error = validateField(field, value, formData);
      setErrors((prev) => ({ ...prev, [field]: error }));
    },
    [validateField]
  );

  /** Get Field props for a given field name */
  const getFieldProps = useCallback(
    (field: keyof T) => {
      const error = touched[field] ? errors[field] : undefined;
      return {
        validationMessage: error ?? "",
        validationState: error ? ("error" as const) : ("none" as const),
      };
    },
    [errors, touched]
  );

  return { errors, touched, validateAll, onBlur, getFieldProps };
}
```

**Usage with a form component:**

```tsx
const validationRules = {
  title: [
    { validate: (v: string) => v.trim().length > 0, message: "Title is required" },
    { validate: (v: string) => v.length <= 200, message: "Title must be 200 characters or less" },
  ],
  budget: [
    { validate: (v: number) => v >= 0, message: "Budget cannot be negative" },
  ],
};

export const ProjectForm = ({ onSaved, onCancel }: Props) => {
  const [formData, setFormData] = useState<CreateProjectDto>({ title: "", budget: 0 });
  const { validateAll, onBlur, getFieldProps } = useFormValidation(validationRules);
  const create = useCreateProject();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAll(formData)) return;
    await create.mutateAsync(formData);
    onSaved?.();
  };

  return (
    <form onSubmit={handleSubmit}>
      <Field label="Title" required {...getFieldProps("title")}>
        <Input
          value={formData.title}
          onChange={(_, data) => setFormData(prev => ({ ...prev, title: data.value }))}
          onBlur={() => onBlur("title", formData.title, formData)}
        />
      </Field>
      <Field label="Budget" {...getFieldProps("budget")}>
        <Input
          type="number"
          value={String(formData.budget)}
          onChange={(_, data) => setFormData(prev => ({ ...prev, budget: Number(data.value) }))}
          onBlur={() => onBlur("budget", formData.budget, formData)}
        />
      </Field>
      {/* ...actions */}
    </form>
  );
};
```

**Validation rules:**

- Show errors only after the field is touched (blur) or after form submission
- Use `validationState="error"` to show red border + error icon
- Keep validation logic in a separate hook, not embedded in JSX
- For server-side validation errors (from mutations), merge them into the same error display

---

## Production Form Hooks

### useFormDirtyTracking

Track which fields have changed from the original saved values using JSON snapshot comparison. Provides per-field dirty state, an overall `isDirty` flag, and a `reset()` to re-snapshot.

```tsx
// src/hooks/useFormDirtyTracking.ts
import { useState, useCallback, useMemo, useRef, useEffect } from "react";

export function useFormDirtyTracking<T extends Record<string, unknown>>(
  currentData: T,
  /** Pass the record ID or a key that changes when navigating to a different record */
  resetKey?: string | number
) {
  const snapshotRef = useRef<string>(JSON.stringify(currentData));

  // Reset snapshot when the resetKey changes (e.g. navigating to a different record)
  useEffect(() => {
    snapshotRef.current = JSON.stringify(currentData);
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirtyFields = useMemo<Set<keyof T>>(() => {
    const original = JSON.parse(snapshotRef.current) as T;
    const dirty = new Set<keyof T>();
    for (const key of Object.keys(currentData) as (keyof T)[]) {
      if (JSON.stringify(currentData[key]) !== JSON.stringify(original[key])) {
        dirty.add(key);
      }
    }
    return dirty;
  }, [currentData]);

  const isDirty = dirtyFields.size > 0;

  const reset = useCallback(() => {
    snapshotRef.current = JSON.stringify(currentData);
  }, [currentData]);

  return { isDirty, dirtyFields, reset };
}
```

### useAutoSave

Timer-based auto-save that triggers after a configurable delay when the form is dirty, skipping saves when the record is new, already saving, or deactivated.

```tsx
// src/hooks/useAutoSave.ts
import { useEffect, useRef, useCallback } from "react";

interface AutoSaveOptions {
  /** Is the form dirty? */
  isDirty: boolean;
  /** Auto-save interval in ms (default: 30000 = 30s) */
  intervalMs?: number;
  /** Skip auto-save when true (e.g. new record, currently saving, deactivated) */
  skip?: boolean;
  /** The save function to invoke */
  onSave: () => void | Promise<void>;
}

export function useAutoSave({
  isDirty,
  intervalMs = 30_000,
  skip = false,
  onSave,
}: AutoSaveOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }, []);

  useEffect(() => {
    cancel();
    if (!isDirty || skip) return;

    timerRef.current = setTimeout(() => {
      onSaveRef.current();
    }, intervalMs);

    return cancel;
  }, [isDirty, intervalMs, skip, cancel]);

  return { cancel };
}
```

### useUnsavedChangesWarning

Block React Router navigation and browser close/refresh when the form has unsaved changes. Shows a Fluent `Dialog` for in-app navigation and uses the native `beforeunload` for browser close.

```tsx
// src/hooks/useUnsavedChangesWarning.ts
import { useEffect, useCallback, useState } from "react";
import { useBlocker } from "react-router-dom";

export function useUnsavedChangesWarning(isDirty: boolean) {
  const [showDialog, setShowDialog] = useState(false);

  // Block React Router navigation
  const blocker = useBlocker(
    useCallback(() => isDirty, [isDirty])
  );

  useEffect(() => {
    if (blocker.state === "blocked") {
      setShowDialog(true);
    }
  }, [blocker.state]);

  // Block browser close / refresh
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const confirmLeave = useCallback(() => {
    setShowDialog(false);
    blocker.proceed?.();
  }, [blocker]);

  const cancelLeave = useCallback(() => {
    setShowDialog(false);
    blocker.reset?.();
  }, [blocker]);

  return { showDialog, confirmLeave, cancelLeave };
}
```

**Render the confirmation dialog in the form component:**

```tsx
import {
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from "@fluentui/react-components";

const { showDialog, confirmLeave, cancelLeave } = useUnsavedChangesWarning(isDirty);

// In JSX:
<Dialog open={showDialog}>
  <DialogSurface>
    <DialogBody>
      <DialogTitle>Unsaved Changes</DialogTitle>
      <DialogContent>
        You have unsaved changes. Are you sure you want to leave?
      </DialogContent>
      <DialogActions>
        <Button appearance="secondary" onClick={cancelLeave}>Stay</Button>
        <Button appearance="primary" onClick={confirmLeave}>Leave</Button>
      </DialogActions>
    </DialogBody>
  </DialogSurface>
</Dialog>
```

### useKeyboardShortcuts

Register keyboard shortcuts for common form actions (Ctrl+S to save, Ctrl+Shift+S to save & close).

```tsx
// src/hooks/useKeyboardShortcuts.ts
import { useEffect, useRef } from "react";

interface ShortcutMap {
  /** Ctrl+S */
  save?: () => void;
  /** Ctrl+Shift+S */
  saveAndClose?: () => void;
}

export function useKeyboardShortcuts(shortcuts: ShortcutMap) {
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (e.shiftKey) {
          shortcutsRef.current.saveAndClose?.();
        } else {
          shortcutsRef.current.save?.();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);
}
```

### useDocumentTitle

Set the browser document title to reflect the current record being edited.

```tsx
// src/hooks/useDocumentTitle.ts
import { useEffect } from "react";

export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (title) {
      const prev = document.title;
      document.title = title;
      return () => { document.title = prev; };
    }
  }, [title]);
}

// Usage:
// useDocumentTitle(record ? `${record.name} — Edit` : "New Record");
```

### Composing Hooks in a Form

```tsx
const RecordForm = ({ id }: { id: string }) => {
  const { data: record } = useRecord(id);
  const [formData, setFormData] = useState(record);
  const updateRecord = useUpdateRecord();

  // Dirty tracking — resets snapshot when id changes
  const { isDirty, reset } = useFormDirtyTracking(formData, id);

  // Auto-save every 30s (skip for new records or while saving)
  useAutoSave({
    isDirty,
    skip: !id || updateRecord.isPending,
    onSave: () => updateRecord.mutateAsync({ id, dto: formData }),
  });

  // Block navigation if dirty
  const { showDialog, confirmLeave, cancelLeave } = useUnsavedChangesWarning(isDirty);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    save: () => updateRecord.mutate({ id, dto: formData }),
    saveAndClose: async () => {
      await updateRecord.mutateAsync({ id, dto: formData });
      navigate(-1);
    },
  });

  // Document title
  useDocumentTitle(record?.name ? `${record.name} — Edit` : undefined);

  const handleSave = async () => {
    await updateRecord.mutateAsync({ id, dto: formData });
    reset(); // Re-snapshot after successful save
  };

  // ...render form with unsaved changes dialog
};
```
