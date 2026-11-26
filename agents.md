# agents.md - pc_kanban

## Repository Identity
- **Name**: `pc_kanban`
- **Layer**: `layer2_domain_ai_fintech`
- **Kind**: Shared library (TypeScript web kit `@pycentric/kanban` + Dart/Flutter twin `pc_kanban`)
- **Platform Spec**: `pycentric_platform_docs/docs/subsystems/layer2_domain_ai_fintech/pc_kanban.md` (`PYC-SPEC-L2-KANBAN-01`)
- **Frozen Reference**: `prototype/ai_studio/veloce-kanban/` (READ-ONLY; never edit)

## Constitutional Invariants
- `[INV-NO-EMDASH]`: Zero Unicode em-dash (U+2014) or en-dash (U+2013) in any authored file.
- `[INV-NO-RAW-COLOR]`: Zero hard-coded hex/rgb colour literals in UI components. Web uses `@pycentric/m3e-web-kit` CSS custom properties (`var(--pc-*)`, `var(--md-sys-color-*)`); Flutter uses `Theme.of(context).colorScheme`.
- `[INV-NO-AI-SDK]`: Zero AI/LLM SDK imports or API keys in this library.
- `[INV-CORE-PARITY]`: Pure domain logic in `web/src/core/` and `flutter/lib/src/core/` MUST share identical semantics and pass all fixtures in `test_vectors/kanban_vectors.json`.
- `[INV-WIP-GUARD]`: Column moves MUST validate both transition legality and WIP capacity before mutating state, returning explicit discriminated result types.
- `[INV-XL-DECOMP]`: Any card with `points === 8` (XL) MUST automatically carry the `needs-decomposition` label.
- `[INV-A11Y-WCAG-AA]`: WCAG 2.2 AA minimum. Full keyboard navigation (`j/k/h/l`, arrows, `Shift+Arrow`, `n`, `/`, `Enter`, `?`), visible focus rings, ARIA live-region announcements, `prefers-reduced-motion`, and 44px touch targets on compact viewports.
- `[INV-FILE-LIMIT]`: Source files <= 400 lines; cyclomatic complexity <= 10 per function.
- `[INV-LICENSE-OSI]`: Dual-licensed `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial`; only OSI-permissive third-party dependencies.

## Commands
- `task install` - install web npm dependencies and Flutter pub dependencies
- `task lint` - run `tsc --noEmit` and `flutter analyze`
- `task test:fast` - run `vitest run` and `flutter test`
- `task test` - run full web coverage + Flutter tests
- `task audit` - verify zero em-dashes/en-dashes and zero forbidden SDK imports
- `task ci` - audit + lint + test:fast

## File Ownership
- `test_vectors/kanban_vectors.json` - shared JSON fixtures consumed by both TS and Dart tests
- `web/src/core/` - framework-free TypeScript domain engine
- `web/src/components/` - React 19 UI adapters
- `flutter/lib/src/core/` - framework-free Dart domain engine
- `flutter/lib/src/widgets/` - Flutter UI adapters
- `specs/001-pc-kanban/` - Speckit specification, plan, and tasks
- `prototype/ai_studio/veloce-kanban/` - frozen intake archive (do not modify)
