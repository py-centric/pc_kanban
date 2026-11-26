# design.md - pc_kanban UI/UX Contract

## 1. Tri-Theme Token Contract
`pc_kanban` never embeds raw colour hex or rgb literals in UI components.

### Web (`@pycentric/kanban`)
All surfaces, borders, text, elevation, and shape tokens are consumed from `@pycentric/m3e-web-kit` CSS custom properties:
- Surfaces: `var(--pc-bg-canvas)`, `var(--pc-bg-surface)`, `var(--pc-bg-subtle)`, `var(--pc-surface-high)`
- Text: `var(--pc-text-primary)`, `var(--pc-text-secondary)`, `var(--pc-text-muted)`
- Borders: `var(--pc-border)`, `var(--pc-border-strong)`
- Accent & Semantic Containers: `var(--pc-accent)`, `var(--pc-accent-fg)`, `var(--pc-gold)`, `var(--md-sys-color-primary-container)`, `var(--md-sys-color-on-primary-container)`, `var(--md-sys-color-secondary-container)`, `var(--md-sys-color-on-secondary-container)`, `var(--md-sys-color-tertiary-container)`, `var(--md-sys-color-on-tertiary-container)`
- Shape & Motion: `var(--m3e-shape-sm)`, `var(--m3e-shape-md)`, `var(--m3e-shape-lg)`, `var(--md-easing-standard)`
- Tri-Theme modes supported automatically: Light M3E, Dark M3E (`html.dark`), and High-Contrast WCAG AAA (`html.high-contrast`).

### Flutter (`pc_kanban`)
All widgets consume `Theme.of(context).colorScheme` (`surface`, `surfaceContainerLow`, `surfaceContainerHigh`, `primary`, `primaryContainer`, `onPrimaryContainer`, `secondaryContainer`, `tertiaryContainer`, `errorContainer`, `onErrorContainer`, `outlineVariant`).

## 2. Responsive Layout Tiers
- **Compact (`< 600px`)**: Single-column horizontal pager / swipeable columns; sticky search toolbar; 44px minimum touch targets on all buttons and card triggers.
- **Medium (`600px - 839px`)**: 2-column horizontal scroll grid with column quick-jump chips.
- **Expanded (`840px - 1199px`)**: 3-to-4 visible columns side-by-side with swimlane dividers.
- **Ultra (`>= 1200px`)**: Full multi-column board (including 6-column `R0..R4 + Deprecated` readiness preset) with persistent toolbar and spacious card density.

## 3. Accessibility (WCAG 2.2 AA Minimum)
- **Keyboard Operability**:
  - `j` / `ArrowDown` and `k` / `ArrowUp`: move focus vertically across cards in the active column.
  - `h` / `ArrowLeft` and `l` / `ArrowRight`: move focus horizontally across columns.
  - `Shift+ArrowLeft` / `[` and `Shift+ArrowRight` / `]`: move focused card to adjacent column (validating transition + WIP limit).
  - `n`: open inline quick-add input in the active column.
  - `/`: focus the board search input.
  - `Enter`: open the `CardDetailDialog` for the focused card.
  - `?`: toggle the `ShortcutsHelpDialog`.
  - `Escape`: close active dialog or clear inline quick-add.
- **Screen Reader Announcements**: Polite ARIA live region (`role="status" aria-live="polite"`) announces card focus, successful moves, and WIP/transition rejections.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables all transitions and drag animations.
- **Focus Visibility**: 2px solid `var(--pc-accent)` focus ring with `outline-offset: 2px`.
