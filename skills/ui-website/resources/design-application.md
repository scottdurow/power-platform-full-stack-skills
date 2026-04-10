````markdown
# Design Application Steps

Step-by-step process for applying design to a React website. Follow this order for consistent results. After each subsection, verify the site and fix any issues before proceeding.

---

## Step 1: Typography

1. **Add Google Fonts** — Add `<link>` tags to `index.html` for the chosen fonts. Include the specific weights needed (e.g., 200, 400, 700, 900).

   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=<FONT_1>:<WEIGHTS>&family=<FONT_2>:<WEIGHTS>&display=swap" rel="stylesheet">
   ```

2. **Update CSS variables** — Set font families in the global CSS:

   ```css
   :root {
     --font-heading: '<Display Font>', sans-serif;
     --font-body: '<Body Font>', sans-serif;
     --font-mono: '<Mono Font>', monospace;
   }
   ```

3. **Apply to elements** — Update `body`, `h1`-`h6`, `code`, and any component-specific typography. Use extreme weight contrasts and large size jumps.

4. **Verify the site is rendering fonts correctly**

---

## Step 2: Color Palette

1. **Define CSS variables** — Replace existing color variables (or add new ones) in the global CSS:

   ```css
   :root {
     --color-primary: <hex>;
     --color-secondary: <hex>;
     --color-accent: <hex>;
     --color-bg: <hex>;
     --color-surface: <hex>;
     --color-text: <hex>;
     --color-text-muted: <hex>;
     --color-border: <hex>;
   }
   ```

2. **Update component references** — Replace any hardcoded colors with the CSS variables.

3. **Verify the site looks correct with the new palette**

---

## Step 3: Backgrounds & Atmosphere

Add depth and atmosphere to key sections. Choose techniques matching the aesthetic:

- **Gradient backgrounds**: Layer multiple CSS gradients for depth
- **Geometric patterns**: SVG patterns via `background-image` or pseudo-elements
- **Ambient effects**: Subtle radial gradients, mesh gradients, or backdrop blur
- **Dark themes**: Use `background: linear-gradient(...)` with dark-to-darker transitions rather than flat `#000` or `#111`

Apply to the main layout container, hero sections, and card components. Update the global CSS and key layout components.

**Verify the site looks correct**

---

## Step 4: Motion & Animation

Add CSS animations for high-impact moments. Prioritize CSS-only solutions:

1. **Page load sequence** — Stagger element reveals with `animation-delay`:

   ```css
   @keyframes fadeInUp {
     from { opacity: 0; transform: translateY(20px); }
     to { opacity: 1; transform: translateY(0); }
   }

   .animate-in {
     animation: fadeInUp 0.6s ease-out both;
   }
   .animate-in:nth-child(1) { animation-delay: 0.1s; }
   .animate-in:nth-child(2) { animation-delay: 0.2s; }
   .animate-in:nth-child(3) { animation-delay: 0.3s; }
   ```

2. **Hover states** — Add transitions to interactive elements (buttons, cards, links):

   ```css
   .card {
     transition: transform 0.2s ease, box-shadow 0.2s ease;
   }
   .card:hover {
     transform: translateY(-2px);
     box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
   }
   ```

3. **Reduced motion** — Always wrap non-essential animations:

   ```css
   @media (prefers-reduced-motion: reduce) {
     .animate-in {
       animation: none;
       opacity: 1;
       transform: none;
     }
   }
   ```

4. **Page transitions** — If using react-router, add route transition animations

5. **Apply animation classes** to key components (header, hero, cards, navigation items)

**Verify the site animations work correctly**

---

## Step 5: Layout & Spacing Refinement

Refine the overall visual rhythm:

- Increase whitespace where the design feels cramped
- Use consistent spacing scale via CSS variables (4, 8, 16, 24, 32, 48, 64px)
- Ensure visual hierarchy through size contrast (headings should be dramatically larger than body text)
- Add container max-widths for readability (prose content at 65-75ch)
- Test responsive behavior at common breakpoints (320px, 768px, 1024px, 1440px)

**Verify the site layout and spacing**

---

## Step 6: Responsive Design

Ensure the site works well at all viewport sizes:

```css
/* Mobile-first breakpoints */
@media (min-width: 768px) {
  .grid { grid-template-columns: repeat(2, 1fr); }
}

@media (min-width: 1024px) {
  .grid { grid-template-columns: repeat(3, 1fr); }
}

/* Navigation collapse */
@media (max-width: 767px) {
  .nav-links { display: none; }
  .mobile-menu-button { display: flex; }
}
```

Key responsive patterns:
- **Navigation**: Collapse to hamburger menu on mobile
- **Grid layouts**: Single column on mobile, multi-column on desktop
- **Typography**: Scale down heading sizes on small screens
- **Spacing**: Reduce padding/margins on mobile
- **Images**: Use `max-width: 100%` and appropriate `srcset` sizes

**Verify the site at multiple viewport sizes**

---

## Git Commit Checkpoints

Commit after each major design subsection:

```powershell
git add -A
git commit -m "<short description of design change>"
```

**When to commit:**
- After typography changes
- After color palette changes
- After background/atmosphere changes
- After motion/animation changes
- After layout refinement
- After responsive design adjustments
````
