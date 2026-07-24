# Browser Operation

Use a persistent Playwright MCP profile for Copilot Studio exploration and authoring so the user can complete Microsoft sign-in once and retain the session.

## Session Setup

1. Reuse an existing preview Copilot Studio page when one is available.
2. Otherwise open `https://copilotstudio.preview.microsoft.com` in a persistent headed browser.
3. If Microsoft sign-in, MFA, consent, account selection, legal terms, or CAPTCHA appears, tell the user exactly what is waiting and let them complete it directly.
4. After sign-in, verify the browser returned to `copilotstudio.preview.microsoft.com`.
5. Open the bottom-left environment picker, inspect the selected environment name and type, and explicitly reselect the intended option. Verify its environment ID matches the URL.
6. Confirm the `New experience` switch is checked before selecting an artifact.
7. Repeat the environment-picker check before creation, testing, publication, installation, sharing, or cleanup.
8. Keep the authenticated page open until the task is complete. A persistent profile can be used by only one browser instance at a time.

Prefer accessibility snapshots over screenshots for deterministic interaction. Use screenshots only when visual layout, canvas wiring, icons, or rendering must be verified.

## Playwright MCP Compatibility

The server supports persistent profiles by default. Do not add `--isolated` for a session that must retain login.

If the default channel expects Chrome and Chrome is unavailable:

1. Verify an installed Edge executable.
2. Check the resolved `@playwright/mcp` version and help output.
3. Configure `--browser msedge` only when the installed server supports it.
4. If a private npm proxy serves an obsolete package, pin only this MCP invocation to a current trusted registry. Do not change the machine-wide npm registry.
5. Validate with an `about:blank` snapshot, then navigate to Copilot Studio.

Never install a browser with elevated privileges or alter a user profile merely to bypass a failed sign-in.

Verified Windows setup evidence: Google Chrome was absent and its installer could not run with the available privileges, while Microsoft Edge worked with the default persistent workspace profile and produced valid Playwright MCP snapshots. The configured private npm proxy resolved `@playwright/mcp@latest` to an obsolete alpha without `--browser`; scoping only the MCP invocation to npmjs and passing `--browser msedge` restored a current compatible server. Treat these as recovery evidence, not universal machine assumptions, and reverify them after moving projects or machines.

## Deterministic Interaction Loop

For each bounded change:

1. Snapshot the page and confirm the preview hostname, page title, artifact, environment, active tab, and visible control.
2. Select the control by accessible role and exact current label.
3. Change one logical section.
4. Save when the product requires it.
5. Wait for the operation to settle.
6. Verify the field, component, card, state, or owning list visibly reflects the change.
7. Reopen or reload after major sections and before publishing or testing.

Do not reuse stale element references after navigation, dialogs, tab changes, or rerendering. Take a new snapshot.

## Dialogs, Tabs, and Connections

- Before opening an OAuth or connection dialog, save the current artifact.
- Record the nonsecret connection display identity before and after authorization.
- The user reviews and accepts or rejects OAuth scopes. Do not click consent on their behalf unless the user has just approved the exact scopes and policy allows automation.
- After an external tab or popup closes, return to the artifact, take a fresh snapshot, and verify the component survived the round trip.
- If a graph or component disappears after authentication, reopen the last saved version and restore only the missing section.

## Uploads

Before uploading a file:

- Verify the requested source path and file type.
- Inspect the file name and size without exposing sensitive content.
- Confirm the active agent, environment, and destination component.
- Upload once, wait for validation, and verify the resulting source or skill identity.

Do not upload secrets, real personal data, or production documents for exploratory testing.

## Evidence Discipline

After each phase, record:

- Artifact name and stable URL or ID
- Tenant and environment display names
- Active tab and component or node changed
- Saved, published, installed, or run state
- Nonsecret connection display identity
- Validation evidence and timestamp

Do not record cookies, authorization headers, tokens, secret values, full personal addresses, private messages, or document contents.

If the current workspace is not a Git repository, do not use `git diff --check` as validation evidence. Run direct file-hygiene checks for trailing whitespace, conflict markers, required content, links, and editor diagnostics instead.

## Screenshot Capture and Validation

For browser screenshots created through in-page Playwright code:

1. Use an absolute workspace output path. A relative path can report success while writing outside the intended workspace or producing no requested artifact.
2. Bind the operation to the exact page object selected by stable URL. With many persistent tabs, a background Copilot Studio page can reclaim the foreground and a generic current-page capture can record the wrong artifact.
3. Use CSS-pixel scaling, such as `page.screenshot({ scale: 'css' })`, unless a different scale is required and documented.
4. Capture the smallest complete product surface that proves the feature while excluding unrelated mail, chat, tenant rows, and personal data.
5. Remember that an element screenshot captures only the element's current scroll viewport. When complete content is required, temporarily expand the real scroll region, capture it, and restore every style immediately.
6. Verify after restoration that Save, Publish, connection, and other mutation controls retain their original state.
7. Open every resulting PNG and visually inspect framing, readable labels, blank/failed rendering, unrelated-tab capture, secret exposure, and internal clipping.
8. Record dimensions, byte size, and digest when screenshots are evidence artifacts.

A screenshot tool returning successfully is not evidence that the correct page, full content, or intended output file was captured.

## Browser Recovery

If the page is blank, stale, or unexpected:

1. Snapshot title and URL.
2. Verify the browser did not switch hostname, tenant, environment, experience, or account.
3. Reload once and wait for the owning surface.
4. Return through the Agents or Workflows list rather than guessing a deep URL.
5. Compare the reopened artifact with the last verified record.
6. Resume from the smallest missing section.

If a visible label differs from this skill, follow the product's accessible labels and record the drift. Do not force selectors from screenshots or documentation.

## Current Source

- <https://github.com/microsoft/playwright-mcp>
