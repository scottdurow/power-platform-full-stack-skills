````markdown
# Theming — CSS Variables Approach

## Contents

- [Architecture Overview](#architecture-overview)
- [Token Naming Conventions](#token-naming-conventions)
- [Dark Mode](#dark-mode)
- [`useTheme` Hook](#usetheme-hook)
- [Theme Toggle Component](#theme-toggle-component)
- [Custom Themes (Beyond Light/Dark)](#custom-themes-beyond-lightdark)
- [How Components Consume Tokens](#how-components-consume-tokens)
- [Creating a Theme for a New Site](#creating-a-theme-for-a-new-site)
- [Quick Checklist](#quick-checklist)
Comprehensive theming architecture for React websites using CSS custom properties. Covers file structure, token naming, dark/light mode, theme switching, custom themes, and component integration.

---

## Architecture Overview

All visual tokens (colors, fonts, spacing, radii, shadows) are CSS custom properties defined in `:root`. Components never hardcode visual values — they always reference `var(--token-name)`. Theme switching is done by overriding variables on the root element via a `[data-theme]` attribute.

```
src/
  styles/
    theme.css          ← Token definitions (:root + dark overrides)
    theme-tokens.ts    ← Optional TypeScript constants for token names
    globals.css        ← Reset, base element styles, utility classes
  hooks/
    useTheme.ts        ← Theme state + toggle logic
  components/
    ThemeToggle.tsx     ← Light/dark toggle button
    ThemeToggle.css
```

Import `theme.css` first in your entry point (`main.tsx`) so all components can reference the variables:

```tsx
// src/main.tsx
import './styles/theme.css';
import './styles/globals.css';
```

---

## Token Naming Conventions

Use a flat, semantic naming scheme. Tokens describe **purpose**, not raw values.

### Color Tokens

```css
:root {
  /* Primary palette */
  --color-primary: #3b82f6;
  --color-primary-hover: #2563eb;
  --color-primary-active: #1d4ed8;
  --color-primary-subtle: #eff6ff;    /* tinted background for badges, alerts */

  /* Secondary & accent */
  --color-secondary: #6366f1;
  --color-accent: #f59e0b;

  /* Surfaces & backgrounds */
  --color-bg: #ffffff;                 /* page background */
  --color-surface: #f8fafc;           /* cards, panels, raised areas */
  --color-surface-hover: #f1f5f9;     /* hovered surface */
  --color-overlay: rgba(0, 0, 0, 0.5); /* modals, drawers */

  /* Text */
  --color-text: #1e293b;
  --color-text-muted: #64748b;
  --color-text-inverse: #ffffff;       /* text on primary-colored backgrounds */

  /* Borders & dividers */
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  --color-focus-ring: #3b82f6;         /* focus outline color */

  /* Semantic / feedback */
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  --color-info: #3b82f6;
}
```

### Typography Tokens

```css
:root {
  /* Font families — set to chosen Google Fonts */
  --font-heading: 'Cabinet Grotesk', sans-serif;
  --font-body: 'IBM Plex Sans', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  /* Font sizes — use rem for scalability */
  --text-xs: 0.75rem;    /* 12px */
  --text-sm: 0.875rem;   /* 14px */
  --text-base: 1rem;     /* 16px */
  --text-lg: 1.125rem;   /* 18px */
  --text-xl: 1.25rem;    /* 20px */
  --text-2xl: 1.5rem;    /* 24px */
  --text-3xl: 2rem;      /* 32px */
  --text-4xl: 2.5rem;    /* 40px */
  --text-5xl: 3.5rem;    /* 56px */

  /* Line heights */
  --leading-tight: 1.1;
  --leading-normal: 1.5;
  --leading-relaxed: 1.7;

  /* Font weights */
  --weight-light: 200;
  --weight-normal: 400;
  --weight-medium: 500;
  --weight-semibold: 600;
  --weight-bold: 700;
  --weight-black: 900;
}
```

### Spacing Tokens

```css
:root {
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;
  --space-3xl: 64px;
  --space-4xl: 96px;
}
```

### Shape & Elevation Tokens

```css
:root {
  /* Border radii */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 9999px;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.12);
  --shadow-xl: 0 16px 48px rgba(0, 0, 0, 0.16);

  /* Transitions */
  --transition-fast: 150ms ease;
  --transition-normal: 250ms ease;
  --transition-slow: 400ms ease;
}
```

---

## Dark Mode

### Approach: `data-theme` Attribute

Override color tokens on the root element. Non-color tokens (spacing, radii, fonts) stay the same.

```css
[data-theme="dark"] {
  --color-primary: #60a5fa;
  --color-primary-hover: #93bbfd;
  --color-primary-active: #3b82f6;
  --color-primary-subtle: #1e3a5f;

  --color-bg: #0f172a;
  --color-surface: #1e293b;
  --color-surface-hover: #334155;
  --color-overlay: rgba(0, 0, 0, 0.7);

  --color-text: #f1f5f9;
  --color-text-muted: #94a3b8;
  --color-text-inverse: #0f172a;

  --color-border: #334155;
  --color-border-strong: #475569;
  --color-focus-ring: #60a5fa;

  /* Shadows: lighter opacity on dark backgrounds */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.5);
  --shadow-xl: 0 16px 48px rgba(0, 0, 0, 0.6);
}
```

### Why `data-theme` instead of CSS `prefers-color-scheme`

- User can override system preference per-site
- State is stored in `localStorage` and persists across visits
- The `useTheme` hook reads system preference as the **default** but respects user override
- No flash of wrong theme — the theme attribute is set before React hydrates (see SSR note below)

### Preventing Flash of Wrong Theme (FOUC)

Add an inline script in `index.html` **before** React loads:

```html
<script>
  (function() {
    var theme = localStorage.getItem('theme');
    if (!theme) {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', theme);
  })();
</script>
```

This ensures the correct theme is applied immediately, before the first paint.

---

## `useTheme` Hook

Manages theme state, persistence, and system preference detection.

```tsx
// src/hooks/useTheme.ts
import { useState, useEffect, useCallback } from 'react';

type Theme = 'light' | 'dark';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Listen for system preference changes (if user hasn't explicitly chosen)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('theme')) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const toggle = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  return { theme, setTheme, toggle, isDark: theme === 'dark' };
}
```

---

## Theme Toggle Component

A minimal, accessible toggle button:

```tsx
// src/components/ThemeToggle.tsx
import { useTheme } from '../hooks/useTheme';
import './ThemeToggle.css';

export function ThemeToggle() {
  const { theme, toggle } = useTheme();

  return (
    <button
      className="theme-toggle"
      onClick={toggle}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {theme === 'light' ? '🌙' : '☀️'}
      </span>
    </button>
  );
}
```

```css
/* src/components/ThemeToggle.css */
.theme-toggle {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background var(--transition-fast), border-color var(--transition-fast);
}

.theme-toggle:hover {
  background: var(--color-surface-hover);
  border-color: var(--color-border-strong);
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.theme-toggle-icon {
  font-size: 1.25rem;
  line-height: 1;
}
```

Replace the emoji icons with SVG icons for a more polished look when appropriate.

---

## Custom Themes (Beyond Light/Dark)

For sites that need branded or user-selectable themes, extend the `data-theme` pattern:

```css
/* Brand theme */
[data-theme="brand"] {
  --color-primary: #e11d48;
  --color-bg: #fff1f2;
  --color-surface: #ffffff;
  --color-text: #1c1917;
  /* override other tokens as needed */
}

/* High contrast theme (accessibility) */
[data-theme="high-contrast"] {
  --color-bg: #000000;
  --color-surface: #1a1a1a;
  --color-text: #ffffff;
  --color-primary: #ffff00;
  --color-border: #ffffff;
  --color-focus-ring: #ffff00;
}
```

Update `useTheme` to support additional theme values:

```tsx
type Theme = 'light' | 'dark' | 'brand' | 'high-contrast';
```

---

## Power Pages CSS Gotchas

Power Pages injects its own CSS (Bootstrap V5) which conflicts with custom theming.
These issues apply when building React sites deployed to Power Pages.

1. **Bootstrap heading color override.** Power Pages injects Bootstrap V5 CSS that
   overrides `h1`–`h6` color. You MUST explicitly set `color` on heading rules in your
   CSS — relying on inheritance from `body` or `:root` will not work.

2. **Define CSS variables in BOTH `:root` AND `[data-theme="dark"]`.** Every color
   variable defined in `:root` must also be overridden in `[data-theme="dark"]`.
   Missing overrides cause contrast failures in dark mode (e.g., dark text on dark
   background).

3. **Never use `rgba(var(--custom-rgb))` without a defined `-rgb` variable.** If you
   need alpha transparency, use the `var(--color-*-subtle)` pattern instead. The
   `rgba(var(--custom-rgb), 0.5)` pattern fails silently when the `-rgb` variable
   doesn't exist.

4. **No hardcoded colors in TSX.** Inline colors in components (e.g.,
   `style={{ color: '#333' }}`) don't adapt to theme changes. Always use CSS variables
   via `var()` — either in CSS classes or via `makeStyles` / CSS modules.

5. **Consolidate duplicate color tokens.** Don't define both `--color-danger` and
   `--color-error` for the same purpose — pick one name and use it everywhere.
   Duplicate tokens drift apart over time and cause inconsistent UI.

---

## How Components Consume Tokens

Components use standard CSS that references variables. They never import theme values directly.

### Pattern: CSS file per component

```css
/* src/components/Button.css */
.button {
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  padding: var(--space-sm) var(--space-lg);
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
  cursor: pointer;
}

.button-primary {
  background: var(--color-primary);
  color: var(--color-text-inverse);
  border: none;
}

.button-primary:hover {
  background: var(--color-primary-hover);
}

.button-primary:active {
  background: var(--color-primary-active);
  transform: scale(0.98);
}

.button-primary:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.button-outline {
  background: transparent;
  color: var(--color-primary);
  border: 1px solid var(--color-primary);
}

.button-outline:hover {
  background: var(--color-primary-subtle);
}
```

### Pattern: CSS Modules (optional)

If the project uses CSS Modules (`.module.css`), the same variable references work — only class names are scoped, not custom properties.

### Anti-patterns to avoid

- **Never hardcode colors**: `color: #3b82f6` — use `color: var(--color-primary)` instead
- **Never hardcode spacing**: `padding: 40px` or `style={{ paddingBottom: "40px" }}` — use `padding: var(--space-xl)` instead. Hardcoded pixel values are workarounds, not solutions.
- **Never use inline styles for theme values**: `style={{ color: '#3b82f6' }}` — components lose theme-ability
- **Never import theme.css in individual components**: Import it once in `main.tsx`; variables cascade globally
- **Never create component-local CSS variables for theme values**: Use the global tokens so theme switching works everywhere

---

## Creating a Theme for a New Site

When setting up theming for a new React website:

1. **Choose an aesthetic + mood** from the mapping table in `design-aesthetics.md`
2. **Pick fonts** — Select a heading + body + mono combination from Google Fonts
3. **Define the color palette** — Primary, secondary, accent, backgrounds, text, borders
4. **Create `src/styles/theme.css`** with all token definitions (copy the template above)
5. **Add dark mode overrides** in the same file using `[data-theme="dark"]`
6. **Add the FOUC prevention script** to `index.html`
7. **Create `src/hooks/useTheme.ts`** — copy the hook above
8. **Add the `ThemeToggle` component** to the site header/nav
9. **Import `theme.css` first** in `main.tsx`
10. **Verify** — toggle between light and dark, check all components pick up the changes

---

## Quick Checklist

Before considering theming complete:

- [ ] All tokens defined in `theme.css` under `:root`
- [ ] Dark mode overrides defined under `[data-theme="dark"]`
- [ ] FOUC prevention script in `index.html`
- [ ] `useTheme` hook implemented
- [ ] `ThemeToggle` component added to navigation
- [ ] No hardcoded colors, spacing, or font values in any component CSS or inline styles
- [ ] Focus ring token (`--color-focus-ring`) used for all `:focus-visible` styles
- [ ] Reduced motion media query wraps non-essential animations
- [ ] Contrast ratios meet WCAG AA (4.5:1 text, 3:1 large text) in both themes
- [ ] Theme persists across page reloads (localStorage)
- [ ] System preference respected as default when no stored preference exists
````
