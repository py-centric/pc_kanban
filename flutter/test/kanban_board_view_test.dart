// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pc_kanban/pc_kanban.dart';

void main() {
  testWidgets('KanbanBoardView renders cards and moves card via Shift+ArrowRight',
      (WidgetTester tester) async {
    var board = BoardState(
      config: createDefaultWorkflowBoard(id: 'b1', title: 'Delivery'),
      cards: <KanbanCard>[
        createCard(
          id: 'c1',
          columnId: 'backlog',
          title: 'Ship Flutter Kanban',
          priority: CardPriority.p0,
          points: 8,
          labels: const <String>['ai:hitl'],
          assignees: const <ActorRef>[
            ActorRef(id: 'agent-1', name: 'CoderAgent', kind: ActorKind.agent),
          ],
        ),
      ],
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) {
              return KanbanBoardView(
                state: board,
                onChanged: (next) => setState(() => board = next),
              );
            },
          ),
        ),
      ),
    );

    expect(find.text('Ship Flutter Kanban'), findsOneWidget);
    expect(find.text(kNeedsDecompositionLabel), findsOneWidget);
    expect(find.text('Agent: CoderAgent'), findsOneWidget);

    await tester.sendKeyDownEvent(LogicalKeyboardKey.shiftLeft);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.shiftLeft);
    await tester.pumpAndSettle();

    expect(board.cards.first.columnId, 'ready');
    expect(find.textContaining('Moved "Ship Flutter Kanban" to Ready.'), findsOneWidget);
  });
}
