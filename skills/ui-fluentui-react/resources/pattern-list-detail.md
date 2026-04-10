# List / Detail View Patterns

## List / Card View

Use `Card` for item lists. Always handle loading, error, and empty states.

```tsx
import {
  Spinner,
  MessageBar,
  MessageBarBody,
  Card,
  CardHeader,
  Text,
  Button,
  makeStyles,
  tokens,
} from "@fluentui/react-components";

const useStyles = makeStyles({
  list: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
});

export const TodoList = () => {
  const styles = useStyles();
  const { data: todos, isLoading, error } = useTodos();

  if (isLoading) return <Spinner label="Loading..." />;
  if (error) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>Failed to load todos. Please try again.</MessageBarBody>
      </MessageBar>
    );
  }
  if (!todos?.length) {
    return (
      <MessageBar intent="info">
        <MessageBarBody>No todos found.</MessageBarBody>
      </MessageBar>
    );
  }

  return (
    <div className={styles.list}>
      {todos.map((todo) => (
        <Card key={todo.id}>
          <CardHeader
            header={<Text weight="semibold">{todo.title}</Text>}
            description={<Text size={200}>{todo.description}</Text>}
          />
        </Card>
      ))}
    </div>
  );
};
```

## Detail View

```tsx
import { Spinner, MessageBar, MessageBarBody, Text, makeStyles, tokens } from "@fluentui/react-components";

const useStyles = makeStyles({
  detail: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalL,
  },
  meta: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

export const TodoDetail = ({ id }: { id: string }) => {
  const styles = useStyles();
  const { data: todo, isLoading, error } = useTodoById(id);

  if (isLoading) return <Spinner label="Loading..." />;
  if (error) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>Failed to load todo.</MessageBarBody>
      </MessageBar>
    );
  }
  if (!todo) {
    return (
      <MessageBar intent="warning">
        <MessageBarBody>Todo not found.</MessageBarBody>
      </MessageBar>
    );
  }

  return (
    <div className={styles.detail}>
      <Text as="h2" size={600} weight="bold">{todo.title}</Text>
      <Text block>{todo.description}</Text>
      <Text className={styles.meta}>
        Created: {todo.createdOn.toLocaleDateString()}
      </Text>
    </div>
  );
};
```

---

## Clickable Cards — Accessibility Rules

Making a `<Card>` clickable with just `onClick` is NOT accessible. Keyboard users
can't activate it, and screen readers don't announce it as interactive.

```tsx
<Card
  onClick={() => navigate(url)}
  role="link"
  tabIndex={0}
  onKeyDown={(e) => { if (e.key === "Enter") navigate(url); }}
  style={{ cursor: "pointer" }}
>
  {/* Card content */}
</Card>
```

**Rules:**

- Clickable Cards MUST have `role="link"` (or `"button"`), `tabIndex={0}`, and `onKeyDown` for Enter key
- `onClick` alone is insufficient for accessibility
- Use `cursor: "pointer"` to signal interactivity visually

---

## Dashboard KPI Cards

KPI cards ("Active Listings: 4", "Appointments Today: 2") MUST be clickable.
Each should navigate to the relevant list screen with a pre-applied filter:

```tsx
<Card
  onClick={() => navigate("/properties?status=Active")}
  role="link"
  tabIndex={0}
  onKeyDown={(e) => { if (e.key === "Enter") navigate("/properties?status=Active"); }}
  style={{ cursor: "pointer" }}
>
  <Text weight="semibold">Active Listings</Text>
  <Text size={800}>{count}</Text>
</Card>
```

The target list screen reads the filter from URL search params on mount:

```tsx
const [searchParams] = useSearchParams();
const [filters, setFilters] = useState<Filters>(() => ({
  status: searchParams.get("status") ?? undefined,
}));
```

**Rule:** Static (non-clickable) KPI cards are an anti-pattern in business apps.
Every KPI MUST link to its associated entity list with filters pre-applied.
See `pattern-entity-list-advanced.md` → "URL Search Params" for the full pattern.
