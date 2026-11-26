# Spec 001: pc_kanban Shared Core, Web Kit, and Flutter Twin

- **Feature ID**: `001-pc-kanban`
- **Platform Spec**: `pycentric_platform_docs/docs/subsystems/layer2_domain_ai_fintech/pc_kanban.md` (`PYC-SPEC-L2-KANBAN-01`)
- **Status**: ACTIVE

## User Stories
1. **US-01 (Keyboard-First Triage)**: As an engineer or triage lead, I want to navigate cards with `j/k/h/l` or arrow keys, move cards across columns with `Shift+Arrow`, quick-add with `n`, search with `/`, open card details with `Enter`, and view help with `?` without touching a mouse.
2. **US-02 (WIP & State Machine Guard)**: As a delivery lead, I want moves to enforce allowed column transitions and per-column WIP limits, returning explicit errors and ARIA announcements when rejected.
3. **US-03 (Swimlanes & Portfolio Presets)**: As a platform architect, I want to group cards by `none`, `project`, or `assignee`, and instantiate an `R0..R4` readiness board preset out of the box.
4. **US-04 (Fibonacci Sizing & AI Labels)**: As an issue governor, I want cards sized in `{1, 2, 3, 5, 8}` where `8` (XL) automatically receives `needs-decomposition`, alongside `P0..P2` priority and `ai:autonomous|ai:hitl|ai:human-only` labels.
5. **US-05 (GitHub Issues Bidirectional Mapping)**: As a platform integrator, I want lossless pure conversion between `KanbanCard` and GitHub Issue payloads so `GitHubSyncPort` adapters can stay thin.
6. **US-06 (Human + Agent Collaboration)**: As a Tandem coordinator, I want assignees and comments to distinguish `human` and `agent` actors.
7. **US-07 (Web + Flutter Parity)**: As a consumer app developer, I want identical pure core behavior in `@pycentric/kanban` (React 19) and `pc_kanban` (Flutter) verified by shared JSON test vectors.

## Acceptance Criteria
- **AC1**: All shared fixtures in `test_vectors/kanban_vectors.json` pass in both TypeScript (`vitest`) and Dart (`flutter test`). `[INV-CORE-PARITY]`
- **AC2**: `moveCard` returns `{ ok: false, code: 'wip_limit_exceeded' }` when destination occupancy equals `wipLimit` and `{ ok: false, code: 'illegal_transition' }` when target is disallowed. `[INV-WIP-GUARD]`
- **AC3**: `createCard` with `points: 8` automatically appends `needs-decomposition` to `labels`. `[INV-XL-DECOMP]`
- **AC4**: `cardToGitHubIssue` and `githubIssueToCard` round-trip priority, Fibonacci size, `ai:*` labels, `needs-decomposition`, column/state, and human/agent assignees.
- **AC5**: `createReadinessBoardPreset` produces columns `R0`, `R1`, `R2`, `R3`, `R4`, `deprecated` with valid transition rules.
- **AC6**: Web `KanbanBoard` supports pointer DnD, keyboard navigation (`j/k/h/l`, arrows, `Shift+Arrow`, `n`, `/`, `Enter`, `?`), ARIA live-region announcements, and zero raw hex colours. `[INV-NO-RAW-COLOR]` `[INV-A11Y-WCAG-AA]`
- **AC7**: Flutter `KanbanBoardView` supports `LongPressDraggable`/`DragTarget`, `Shortcuts`/`Actions`, and uses `Theme.of(context).colorScheme` exclusively. `[INV-NO-RAW-COLOR]`
- **AC8**: Zero em-dashes/en-dashes across authored files; `tsc --noEmit`, `vitest run`, `flutter analyze`, and `flutter test` all pass with zero errors. `[INV-NO-EMDASH]`

## Out of Scope
- Live GitHub REST/GraphQL network transport (handled by backend `GitHubSyncPort` adapter in `pc-kanban-core`).
- MongoDB/Redis persistence adapters (specified in `PYC-SPEC-L2-KANBAN-01` backend engine).
- AI/LLM card summarization inside the shared UI library (`[INV-NO-AI-SDK]`).

## Tea Integration Test Sketch (`.tea`)
```yaml
name: pc_kanban_core_contract
steps:
  - name: web_typecheck_and_unit_tests
    cli:
      command: npm --prefix web test
      expect_exit: 0
  - name: flutter_analyze_and_tests
    cli:
      command: bash -c "cd flutter && flutter analyze && flutter test"
      expect_exit: 0
  - name: constitutional_audit
    cli:
      command: task audit
      expect_exit: 0
```
