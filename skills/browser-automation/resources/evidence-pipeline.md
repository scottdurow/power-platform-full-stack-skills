# Playwright Evidence Pipeline

The complete browser automation workflow integrates Playwright automation with structured evidence review:

**1. Configure Playwright for video/screenshots** (playwright.config.ts):

```typescript
use: {
  video: 'retain-on-failure',
  screenshot: 'on',
  trace: 'retain-on-failure',
}
```

**2. Generate test with caption logging** (see Phase 2 workflow for full example)

**3. Run Playwright tests:**

```bash
npx playwright test tests/browser-automation-*.spec.ts
```

**4. Review evidence bundle:**

- `test-results/videos/*.webm`
- `screenshots/*.png`
- `test-results/captions.json`
- `playwright-report/index.html`

**5. Create a consolidated findings report** and prioritize fixes:

- Visual alignment problems
- Inconsistent styling
- Confusing UX flows
- Missing user feedback
- Accessibility concerns

## Evidence Review Integration

Use a consistent evidence review template when assessing browser automation artifacts.

For each timestamped event, capture:

1. TIMESTAMP and EVENT ID
2. STATUS: PASS | FAIL | PARTIAL | UNCLEAR
3. EXPECTED: What should have happened (from captions)
4. ACTUAL: What you observed in video/screenshots
5. ISSUE: If FAIL or PARTIAL, describe the discrepancy
6. SEVERITY: Critical | High | Medium | Low
7. ROOT CAUSE: APP_CODE | TEST_SCRIPT | ENVIRONMENT | UNCLEAR
8. SUGGESTED FIX
