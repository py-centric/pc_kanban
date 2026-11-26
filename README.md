# pc_kanban

Modular, keyboard-first Kanban board engine and cross-platform UI kit for the PyCentric portfolio.
Provides identical pure domain semantics in TypeScript (`@pycentric/kanban`) and Dart/Flutter (`pc_kanban`), backed by shared JSON test vectors in `test_vectors/kanban_vectors.json`.

## Packages

| Package | Path | Description | License |
|---|---|---|---|
| `@pycentric/kanban` | `web/` | Pure TypeScript Kanban core + accessible React 19 UI components (`KanbanBoard`, `KanbanCard`, `CardDetailDialog`, `BoardToolbar`, `ShortcutsHelpDialog`) | `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial` |
| `pc_kanban` | `flutter/` | Pure Dart Kanban core + Flutter widgets (`KanbanBoardView`, `KanbanCardTile`) with `LongPressDraggable`/`DragTarget` and `Shortcuts`/`Actions` | `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial` |

## Key Capabilities

1. **Keyboard-first board**: roving focus (`j`/`k`/`h`/`l`, arrow keys), `Shift+Arrow` and `[`/`]` card moves, `n` quick add, `/` search, `Enter` open detail, `?` shortcuts help, and ARIA live-region announcements.
2. **WIP limits and state machine**: per-column WIP caps and explicit allowed-transition maps returning explicit `MoveResult` outcomes (`ok`, `wip_limit_exceeded`, `illegal_transition`, `card_not_found`, `column_not_found`).
3. **Swimlanes**: group cards by `none`, `project`, or `assignee`.
4. **Fibonacci sizing, P0..P2 priority, and AI execution labels**: points in `{1, 2, 3, 5, 8}` with XL (`8`) automatically flagged `needs-decomposition`, plus `ai:autonomous`, `ai:hitl`, and `ai:human-only` labels.
5. **Two-way GitHub Issues mapper**: lossless bidirectional conversion between `KanbanCard` and GitHub Issue payloads.
6. **R0..R4 readiness preset**: drop-in board configuration for `pc_atlas` repository readiness tracking (`R0`, `R1`, `R2`, `R3`, `R4`, `deprecated`).
7. **Human and agent collaboration**: assignees and comments distinguish `human` and `agent` actors.
8. **Tri-Theme M3E compliance**: web components consume `@pycentric/m3e-web-kit` CSS custom properties; Flutter widgets consume `Theme.of(context).colorScheme`.

## Quick Start

### Web (`@pycentric/kanban`)

```bash
cd web
npm install
npx tsc --noEmit
npx vitest run
```

```tsx
import { useState } from 'react';
import {
  KanbanBoard,
  createDefaultWorkflowBoard,
  createCard,
  type BoardState,
} from '@pycentric/kanban';

export function MyBoard() {
  const [board, setBoard] = useState<BoardState>(() => ({
    schemaVersion: 1,
    config: createDefaultWorkflowBoard('eng-board', 'Engineering'),
    cards: [
      createCard({
        id: 'card-1',
        columnId: 'backlog',
        title: 'Wire GitHub sync adapter',
        priority: 'P1',
        points: 3,
        labels: ['ai:hitl'],
      }),
    ],
  }));

  return <KanbanBoard state={board} onChange={setBoard} />;
}
```

### Flutter (`pc_kanban`)

```bash
cd flutter
flutter pub get
flutter analyze
flutter test
```

```dart
import 'package:flutter/material.dart';
import 'package:pc_kanban/pc_kanban.dart';

class MyBoardPage extends StatefulWidget {
  const MyBoardPage({super.key});

  @override
  State<MyBoardPage> createState() => _MyBoardPageState();
}

class _MyBoardPageState extends State<MyBoardPage> {
  late BoardState _state = BoardState(
    schemaVersion: kKanbanSchemaVersion,
    config: createDefaultWorkflowBoard(id: 'eng-board', title: 'Engineering'),
    cards: [
      createCard(
        id: 'card-1',
        columnId: 'backlog',
        title: 'Wire GitHub sync adapter',
        priority: CardPriority.p1,
        points: 3,
        labels: const ['ai:hitl'],
      ),
    ],
  );

  @override
  Widget build(BuildContext context) {
    return KanbanBoardView(
      state: _state,
      onChanged: (next) => setState(() => _state = next),
    );
  }
}
```

## License

Dual-licensed under `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial`. See `LICENSE`.
