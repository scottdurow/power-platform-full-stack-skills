````markdown
# Business Process Flow Bar

## Contents

- [BPFBar Component](#bpfbar-component)
- [Usage Example](#usage-example)
- [Status Config Pattern](#status-config-pattern)
- [Rules](#rules)
An MDA-style horizontal progression bar showing BPF stages with completed/active/future states, clickable stage navigation, and stage details flyout.

## BPFBar Component

```tsx
import { useState, type ReactNode } from "react";
import {
  makeStyles,
  mergeClasses,
  tokens,
  Button,
  Popover,
  PopoverTrigger,
  PopoverSurface,
  Text,
  Tooltip,
} from "@fluentui/react-components";
import {
  CheckmarkCircleFilled,
  CircleRegular,
  ArrowCircleRightFilled,
  ChevronRightRegular,
} from "@fluentui/react-icons";

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    backgroundColor: tokens.colorNeutralBackground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalXL}`,
    overflowX: "auto",
    gap: 0,
  },
  stage: {
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    gap: tokens.spacingHorizontalXS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    borderRadius: tokens.borderRadiusMedium,
    whiteSpace: "nowrap",
    transition: "background-color 0.15s ease",
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
    ":focus-visible": {
      outlineStyle: "solid",
      outlineWidth: "2px",
      outlineColor: tokens.colorStrokeFocus2,
      outlineOffset: "2px",
    },
  },
  stageCompleted: {
    color: tokens.colorPaletteGreenForeground1,
  },
  stageCurrent: {
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
    backgroundColor: tokens.colorBrandBackground2,
  },
  stageFuture: {
    color: tokens.colorNeutralForeground3,
  },
  stageLabel: {
    fontSize: tokens.fontSizeBase200,
  },
  chevron: {
    color: tokens.colorNeutralForeground4,
    marginLeft: tokens.spacingHorizontalXXS,
    marginRight: tokens.spacingHorizontalXXS,
  },
  /* Popover content */
  popoverBody: {
    padding: tokens.spacingHorizontalM,
    minWidth: "200px",
    maxWidth: "300px",
  },
  popoverTitle: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
    marginBottom: tokens.spacingVerticalS,
  },
  popoverField: {
    display: "flex",
    flexDirection: "column",
    marginBottom: tokens.spacingVerticalS,
  },
  popoverFieldLabel: {
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
    fontWeight: tokens.fontWeightSemibold,
  },
  popoverFieldValue: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground1,
  },
  popoverActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: tokens.spacingHorizontalS,
    marginTop: tokens.spacingVerticalM,
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
    paddingTop: tokens.spacingVerticalS,
  },
  /* Progress track (optional thin bar below stages) */
  progressTrack: {
    height: "3px",
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusSmall,
    overflow: "hidden",
    margin: `0 ${tokens.spacingHorizontalXL}`,
  },
  progressFill: {
    height: "100%",
    backgroundColor: tokens.colorBrandBackground,
    borderRadius: tokens.borderRadiusSmall,
    transition: "width 0.3s ease",
  },
});

type StageStatus = "completed" | "current" | "future";

interface StageField {
  label: string;
  value: string;
}

interface BPFStage {
  key: string;
  label: string;
  status: StageStatus;
  /** Fields to display in the stage flyout */
  fields?: StageField[];
}

interface BPFBarProps {
  stages: BPFStage[];
  /** Called when user clicks "Next Stage" or "Set Active" */
  onStageChange?: (stageKey: string) => void;
  /** Called when user clicks a completed stage to navigate back */
  onStageClick?: (stageKey: string) => void;
  /** Show the thin progress track below the stages */
  showProgressBar?: boolean;
}

export function BPFBar({
  stages,
  onStageChange,
  onStageClick,
  showProgressBar = true,
}: BPFBarProps) {
  const styles = useStyles();
  const [openStageKey, setOpenStageKey] = useState<string | null>(null);

  const currentIndex = stages.findIndex((s) => s.status === "current");
  const progressPercent =
    stages.length > 1
      ? ((currentIndex >= 0 ? currentIndex : 0) / (stages.length - 1)) * 100
      : 0;

  const getStageIcon = (status: StageStatus) => {
    switch (status) {
      case "completed":
        return <CheckmarkCircleFilled fontSize={16} />;
      case "current":
        return <ArrowCircleRightFilled fontSize={16} />;
      case "future":
        return <CircleRegular fontSize={16} />;
    }
  };

  const getStageClass = (status: StageStatus) => {
    switch (status) {
      case "completed":
        return styles.stageCompleted;
      case "current":
        return styles.stageCurrent;
      case "future":
        return styles.stageFuture;
    }
  };

  return (
    <>
      <div className={styles.root} role="navigation" aria-label="Business process flow">
        {stages.map((stage, index) => (
          <div key={stage.key} style={{ display: "flex", alignItems: "center" }}>
            <Popover
              open={openStageKey === stage.key}
              onOpenChange={(_, data) =>
                setOpenStageKey(data.open ? stage.key : null)
              }
              positioning="below"
            >
              <PopoverTrigger disableButtonEnhancement>
                <div
                  className={mergeClasses(
                    styles.stage,
                    getStageClass(stage.status),
                  )}
                  role="button"
                  tabIndex={0}
                  aria-current={stage.status === "current" ? "step" : undefined}
                  onClick={() => {
                    onStageClick?.(stage.key);
                    setOpenStageKey(stage.key);
                  }}
                >
                  {getStageIcon(stage.status)}
                  <span className={styles.stageLabel}>{stage.label}</span>
                </div>
              </PopoverTrigger>
              <PopoverSurface>
                <div className={styles.popoverBody}>
                  <div className={styles.popoverTitle}>{stage.label}</div>
                  {stage.fields?.map((field) => (
                    <div key={field.label} className={styles.popoverField}>
                      <span className={styles.popoverFieldLabel}>
                        {field.label}
                      </span>
                      <span className={styles.popoverFieldValue}>
                        {field.value || "—"}
                      </span>
                    </div>
                  ))}
                  <div className={styles.popoverActions}>
                    {stage.status === "current" && (
                      <Button
                        size="small"
                        appearance="primary"
                        onClick={() => {
                          const nextStage = stages[currentIndex + 1];
                          if (nextStage) onStageChange?.(nextStage.key);
                          setOpenStageKey(null);
                        }}
                        disabled={currentIndex >= stages.length - 1}
                      >
                        Next Stage
                      </Button>
                    )}
                    {stage.status === "future" && (
                      <Button
                        size="small"
                        appearance="primary"
                        onClick={() => {
                          onStageChange?.(stage.key);
                          setOpenStageKey(null);
                        }}
                      >
                        Set Active
                      </Button>
                    )}
                    {stage.status === "completed" && (
                      <Button
                        size="small"
                        appearance="subtle"
                        onClick={() => {
                          onStageChange?.(stage.key);
                          setOpenStageKey(null);
                        }}
                      >
                        Move Back
                      </Button>
                    )}
                  </div>
                </div>
              </PopoverSurface>
            </Popover>
            {index < stages.length - 1 && (
              <ChevronRightRegular
                className={styles.chevron}
                fontSize={12}
              />
            )}
          </div>
        ))}
      </div>
      {showProgressBar && (
        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}
    </>
  );
}
```

---

## Usage Example

```tsx
import { BPFBar } from "@/components/common/BPFBar";

<BPFBar
  stages={[
    {
      key: "qualify",
      label: "Qualify",
      status: "completed",
      fields: [
        { label: "Contact", value: "John Smith" },
        { label: "Company", value: "Contoso Ltd" },
      ],
    },
    {
      key: "develop",
      label: "Develop",
      status: "current",
      fields: [
        { label: "Need", value: "CRM Solution" },
        { label: "Budget", value: "$50,000" },
        { label: "Decision Maker", value: "Jane Doe" },
      ],
    },
    {
      key: "propose",
      label: "Propose",
      status: "future",
      fields: [
        { label: "Proposal", value: "" },
        { label: "Review Date", value: "" },
      ],
    },
    {
      key: "close",
      label: "Close",
      status: "future",
      fields: [
        { label: "Won/Lost", value: "" },
        { label: "Close Date", value: "" },
      ],
    },
  ]}
  onStageChange={(stageKey) => updateBPFStage(stageKey)}
  onStageClick={(stageKey) => scrollToStageSection(stageKey)}
/>
```

---

## Status Config Pattern

Use a centralized config map for BPF colors and labels (not inline conditionals):

```ts
import { tokens } from "@fluentui/react-components";

interface BPFStageConfig {
  label: string;
  iconColor: string;
  bgColor: string;
}

export const bpfStageConfigs: Record<string, BPFStageConfig> = {
  completed: {
    label: "Completed",
    iconColor: tokens.colorPaletteGreenForeground1,
    bgColor: tokens.colorPaletteGreenBackground2,
  },
  current: {
    label: "Active",
    iconColor: tokens.colorBrandForeground1,
    bgColor: tokens.colorBrandBackground2,
  },
  future: {
    label: "Upcoming",
    iconColor: tokens.colorNeutralForeground3,
    bgColor: tokens.colorNeutralBackground3,
  },
};
```

---

## Rules

- **Use `tokens.*` for all colors** — completed uses `colorPaletteGreenForeground1`, current uses `colorBrandForeground1`, future uses `colorNeutralForeground3`
- **Never hardcode hex colors** like `#0078d4` — always reference Fluent design tokens
- **Clickable stages** — each stage opens a `Popover` showing the stage fields
- **Stage navigation** — "Next Stage", "Set Active", "Move Back" actions in the popover
- **Progress bar** — optional thin bar below stages showing completion percentage
- **Horizontal overflow** — use `overflowX: "auto"` for many stages on narrow screens
- **Accessibility** — use `role="navigation"`, `aria-label`, `aria-current="step"` for the active stage, and `tabIndex={0}` on each stage
- **Status config map** — define reusable named presets instead of inline conditionals

````
