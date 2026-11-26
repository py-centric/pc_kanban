# Plan 001: pc_kanban Implementation Plan

## Architecture
1. **Shared Contract (`test_vectors/kanban_vectors.json`)**: Single source of truth for move validation, WIP limits, XL decomposition, swimlane grouping, filtering, keyboard navigation, GitHub mapping, and `R0..R4` preset transitions.
2. **Pure Core (`web/src/core/` & `flutter/lib/src/core/`)**:
   - `types` / `models`: immutable data models with `schemaVersion: 1`.
   - `presets`: default workflow board and `R0..R4` readiness preset.
   - `operations`: `createCard`, `addCard`, `moveCard`, `reorderCard`, `filterCards`, `groupBySwimlane`, `serializeBoard`, `deserializeBoard`.
   - `keyboard`: pure roving-focus and keyboard-DnD command resolver.
   - `githubMapper`: bidirectional `KanbanCard <-> GitHubIssuePayload` mapper.
3. **Web UI Kit (`web/src/components/` + `web/src/styles/kanban.css`)**:
   - Token-only CSS using `@pycentric/m3e-web-kit` custom properties.
   - `KanbanBoard`, `KanbanCard`, `CardDetailDialog`, `BoardToolbar`, `ShortcutsHelpDialog`.
4. **Flutter UI Kit (`flutter/lib/src/widgets/`)**:
   - `KanbanCardTile` and `KanbanBoardView` using `Theme.of(context).colorScheme`, `LongPressDraggable`, `DragTarget`, `Shortcuts`, and `Actions`.

## Verification Gates
- `cd web && npm install && npx tsc --noEmit && npx vitest run`
- `cd flutter && flutter pub get && flutter analyze && flutter test`
- Em-dash/en-dash grep returns empty output.
