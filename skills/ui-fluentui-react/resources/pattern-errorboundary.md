# ErrorBoundary Pattern

Wrap route-level components in an ErrorBoundary to prevent a single page crash from taking down the entire app.

```tsx
import { Component, type ReactNode } from "react";
import { MessageBar, MessageBarBody, Button, makeStyles, tokens } from "@fluentui/react-components";

const useStyles = makeStyles({
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingVerticalXXL,
  },
});

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", padding: "24px" }}>
          <MessageBar intent="error">
            <MessageBarBody>
              Something went wrong: {this.state.error?.message ?? "Unknown error"}
            </MessageBarBody>
          </MessageBar>
          <Button appearance="primary" onClick={() => this.setState({ hasError: false })}>
            Try Again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

**Usage:** Wrap each `<Route>` element or major section:

```tsx
<Route path="/accounts" element={<ErrorBoundary><AccountsPage /></ErrorBoundary>} />
```
