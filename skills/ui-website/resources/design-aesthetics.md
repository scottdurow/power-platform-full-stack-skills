````markdown
# Design Aesthetics Reference

Design principles, typography, color, and motion guidance for React websites. Used by the `ui-website` skill for all aesthetic decisions.

## Frontend Aesthetics Principles

> **CRITICAL: Follow these principles throughout ALL design decisions. Generic "AI slop" aesthetics are the enemy — make creative, distinctive choices that surprise and delight.**

### Typography
Choose fonts that are beautiful, unique, and interesting. Load from Google Fonts.

**Never use:** Inter, Roboto, Open Sans, Lato, Arial, default system fonts

**Recommended choices by mood:**
- Code/Technical aesthetic: JetBrains Mono, Fira Code, Space Grotesk
- Editorial/Content: Playfair Display, Crimson Pro, Fraunces
- Modern/Startup: Clash Display, Satoshi, Cabinet Grotesk
- Technical/Corporate: IBM Plex family, Source Sans 3
- Distinctive/Unique: Bricolage Grotesque, Obviously, Newsreader

**Pairing principle:** High contrast = interesting. Display + monospace, serif + geometric sans, variable font across weights. Use weight extremes — 100/200 vs 800/900, not 400 vs 600. Size jumps of 3x+, not 1.5x.

### Color & Theme
Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes. Draw from IDE themes and cultural aesthetics for inspiration.

**Never use:** Purple gradients on white backgrounds as the primary scheme. Avoid the cliched AI-generated color palette.

### Motion
Use animations for effects and micro-interactions. Prioritize CSS-only solutions. Focus on high-impact moments: one well-orchestrated page load with staggered reveals (`animation-delay`) creates more delight than scattered micro-interactions.

### Accessibility
Accessibility is mandatory (WCAG 2.1 AA). Semantic structure, strong contrast, visible focus states, keyboard navigation, accessible form validation.

- **Semantic HTML**: Use `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`, `<article>` — never rely on `<div>` soup. Headings (`h1`–`h6`) must follow a logical hierarchy with no skipped levels.
- **Color contrast**: Text must meet WCAG AA minimums — 4.5:1 for normal text, 3:1 for large text (18px+ bold or 24px+ regular). Never convey meaning through color alone.
- **Focus states**: Every interactive element must have a visible focus indicator. Use `outline` (not just `box-shadow`) with sufficient contrast against the background. Never use `outline: none` without a replacement.
- **Keyboard navigation**: All functionality must be operable via keyboard. Tab order must follow a logical reading sequence. Use `tabindex="0"` for custom interactive elements, never positive `tabindex` values.
- **Images & media**: All `<img>` tags must have meaningful `alt` text (or `alt=""` for purely decorative images). Icons used as actions need `aria-label`.
- **Forms**: Every `<input>` must have an associated `<label>`. Use `aria-required`, `aria-invalid`, and `aria-describedby` for validation messages. Error messages must be announced to screen readers.
- **Motion**: Wrap non-essential animations in `@media (prefers-reduced-motion: reduce)` to disable or minimize them. Essential transitions (e.g., loading indicators) may remain but should be simplified.
- **Links**: Link text must be descriptive — never use "click here" or "read more" without context. Links that open new windows must indicate this (e.g., `aria-label` or visible icon with `sr-only` text).

### Backgrounds
Create atmosphere and depth rather than defaulting to solid colors. Layer CSS gradients, use geometric patterns, or add contextual effects that match the overall aesthetic.

---

## Aesthetic x Mood Mapping

Use this table to map aesthetic + mood preferences to concrete design choices:

| Aesthetic | Mood | Font Direction | Color Direction | Motion Direction |
|-----------|------|---------------|-----------------|------------------|
| Minimal & Clean | Professional | IBM Plex Sans + JetBrains Mono | Neutral with one sharp accent | Subtle fades, minimal |
| Minimal & Clean | Creative | Space Grotesk + Crimson Pro | Muted pastels with pop accent | Smooth reveals |
| Bold & Vibrant | Professional | Cabinet Grotesk + Fira Code | Strong primary + contrasting accent | Confident slide-ins |
| Bold & Vibrant | Creative | Clash Display + Bricolage Grotesque | Saturated complementary pair | Energetic staggers |
| Dark & Moody | Technical | JetBrains Mono + Space Grotesk | Dark base (IDE-inspired) + neon accent | Terminal-style fades |
| Dark & Moody | Elegant | Playfair Display + Source Sans 3 | Deep charcoals + gold/copper accent | Slow, cinematic reveals |
| Warm & Organic | Professional | Newsreader + IBM Plex Sans | Earth tones + warm accent | Gentle eases |
| Warm & Organic | Creative | Fraunces + Satoshi | Terracotta/sage/cream palette | Organic, springy motion |

If the user provides a specific inspiration reference, adapt the design choices to match while maintaining the site's functionality.

---

## React Theming Patterns

See `theming.md` for the full theming architecture — token naming, dark/light mode, `useTheme` hook, theme toggle component, custom themes, and component integration patterns.

The key principle: all visual values are CSS custom properties in `:root`. Components reference them via `var(--token-name)`. Theme switching overrides variables on `[data-theme]`.

### Layout Patterns

Use CSS flex and grid with CSS variables for consistent spacing:

```css
/* Page layout */
.page {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-xl) var(--space-lg);
}

/* Responsive grid */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: var(--space-lg);
}

/* Flex row */
.flex-row {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

/* Flex column */
.flex-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

/* Prose content */
.prose {
  max-width: 65ch;
  line-height: 1.7;
}

/* Section spacing */
.section {
  padding: var(--space-3xl) 0;
}
```
````
