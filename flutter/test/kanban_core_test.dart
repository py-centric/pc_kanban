import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:pc_kanban/pc_kanban.dart';

void main() {
  final raw = File('../test_vectors/kanban_vectors.json').readAsStringSync();
  final vectors = jsonDecode(raw) as Map<String, dynamic>;

  group('pc_kanban shared test vectors (Dart)', () {
    test('flags XL (8 points) cards with needs-decomposition', () {
      final xl = vectors['xlDecomposition'] as Map<String, dynamic>;
      final input = xl['input'] as Map<String, dynamic>;
      final card = createCard(
        id: input['id'] as String,
        columnId: input['columnId'] as String,
        title: input['title'] as String,
        description: input['description'] as String,
        priority: CardPriority.fromWire(input['priority'] as String),
        points: input['points'] as int,
        labels: (input['labels'] as List<dynamic>).cast<String>(),
        project: input['project'] as String?,
      );
      expect(
        card.labels.contains(kNeedsDecompositionLabel),
        xl['expectedHasNeedsDecomposition'],
      );
      expect(card.labels, (xl['expectedLabels'] as List<dynamic>).cast<String>());
    });

    test('executes all moveCases vectors', () {
      final baseBoard =
          BoardState.fromJson(vectors['baseBoard'] as Map<String, dynamic>);
      final cases = vectors['moveCases'] as List<dynamic>;
      for (final rawCase in cases) {
        final tc = rawCase as Map<String, dynamic>;
        final result = moveCard(
          baseBoard,
          tc['cardId'] as String,
          tc['toColumnId'] as String,
          targetIndex: tc['targetIndex'] as int?,
        );
        if (tc['expectedOk'] == true) {
          expect(result, isA<MoveSuccess>(), reason: tc['name'] as String);
          final ok = result as MoveSuccess;
          expect(ok.card.columnId, tc['expectedColumnId']);
          if (tc['expectedVersion'] != null) {
            expect(ok.card.version, tc['expectedVersion']);
          }
        } else {
          expect(result, isA<MoveFailure>(), reason: tc['name'] as String);
          final err = result as MoveFailure;
          expect(err.code.wire, tc['expectedErrorCode']);
        }
      }
    });

    test('executes all filterCases vectors', () {
      final baseBoard =
          BoardState.fromJson(vectors['baseBoard'] as Map<String, dynamic>);
      final cases = vectors['filterCases'] as List<dynamic>;
      for (final rawCase in cases) {
        final tc = rawCase as Map<String, dynamic>;
        final filter = BoardFilter.fromJson(tc['filter'] as Map<String, dynamic>);
        final matched =
            filterCards(baseBoard.cards, filter).map((c) => c.id).toList();
        expect(
          matched,
          (tc['expectedCardIds'] as List<dynamic>).cast<String>(),
          reason: tc['name'] as String,
        );
      }
    });

    test('round-trips GitHub issue <-> KanbanCard', () {
      final gh = vectors['githubRoundTrip'] as Map<String, dynamic>;
      final card = KanbanCard.fromJson(gh['card'] as Map<String, dynamic>);
      final issue = cardToGitHubIssue(card);
      expect(issue.state, gh['expectedIssueState']);
      for (final label
          in (gh['expectedIssueLabelsContains'] as List<dynamic>).cast<String>()) {
        expect(issue.labels, contains(label));
      }
      expect(
        issue.assignees,
        (gh['expectedIssueAssignees'] as List<dynamic>).cast<String>(),
      );

      final restored = githubIssueToCard(issue);
      expect(restored.columnId, card.columnId);
      expect(restored.priority, card.priority);
      expect(restored.points, card.points);
      expect(restored.labels, contains(kNeedsDecompositionLabel));
      expect(
        restored.assignees.firstWhere((a) => a.id == 'bot-triage').kind,
        ActorKind.agent,
      );
    });

    test('validates R0..R4 readiness board preset', () {
      final preset =
          createReadinessBoardPreset(id: 'atlas-r', title: 'Readiness');
      final rp = vectors['readinessPreset'] as Map<String, dynamic>;
      expect(
        preset.columns.map((c) => c.id).toList(),
        (rp['expectedColumnIds'] as List<dynamic>).cast<String>(),
      );
      for (final pair in rp['allowedPairs'] as List<dynamic>) {
        final p = (pair as List<dynamic>).cast<String>();
        expect(isTransitionAllowed(preset, p[0], p[1]), isTrue);
      }
      for (final pair in rp['disallowedPairs'] as List<dynamic>) {
        final p = (pair as List<dynamic>).cast<String>();
        expect(isTransitionAllowed(preset, p[0], p[1]), isFalse);
      }
    });

    test('executes keyboard navigation vectors', () {
      final baseBoard =
          BoardState.fromJson(vectors['baseBoard'] as Map<String, dynamic>);
      final visible = <String, List<KanbanCard>>{
        'backlog': <KanbanCard>[baseBoard.cards[0]],
        'in_progress': <KanbanCard>[baseBoard.cards[1]],
        'in_review': <KanbanCard>[baseBoard.cards[2]],
        'done': const <KanbanCard>[],
      };
      for (final rawCase in vectors['keyboardCases'] as List<dynamic>) {
        final tc = rawCase as Map<String, dynamic>;
        final init = tc['initial'] as Map<String, dynamic>;
        final nav = KeyboardNavState(
          columnIndex: init['columnIndex'] as int,
          cardIndex: init['cardIndex'] as int,
          activeCardId: init['activeCardId'] as String?,
        );
        final action = resolveKeyboardCommand(
          baseBoard,
          nav,
          tc['key'] as String,
          tc['shiftKey'] as bool,
          visible,
        );
        switch (tc['expectedType']) {
          case 'focus':
            expect(action, isA<FocusAction>());
            final f = action as FocusAction;
            expect(f.state.columnIndex, tc['expectedColumnIndex']);
            expect(f.state.activeCardId, tc['expectedActiveCardId']);
          case 'move_card':
            expect(action, isA<MoveCardAction>());
            expect((action as MoveCardAction).toColumnId, tc['expectedToColumnId']);
          case 'quick_add':
            expect(action, isA<QuickAddAction>());
            expect((action as QuickAddAction).columnId, tc['expectedColumnId']);
          case 'focus_search':
            expect(action, isA<FocusSearchAction>());
          case 'open_card':
            expect(action, isA<OpenCardAction>());
            expect((action as OpenCardAction).cardId, tc['expectedCardId']);
        }
      }
    });

    test('groups swimlanes and serializes board JSON', () {
      final baseBoard =
          BoardState.fromJson(vectors['baseBoard'] as Map<String, dynamic>);
      expect(
        groupBySwimlane(
          baseBoard.config.copyWith(swimlaneKey: SwimlaneKey.none),
          baseBoard.cards,
        ),
        hasLength(1),
      );
      expect(
        groupBySwimlane(
          baseBoard.config.copyWith(swimlaneKey: SwimlaneKey.project),
          baseBoard.cards,
        ),
        hasLength(2),
      );
      expect(
        groupBySwimlane(
          baseBoard.config.copyWith(swimlaneKey: SwimlaneKey.assignee),
          baseBoard.cards,
        ),
        hasLength(3),
      );

      final roundTripped = deserializeBoard(serializeBoard(baseBoard));
      expect(roundTripped.schemaVersion, kKanbanSchemaVersion);
      expect(roundTripped.cards, hasLength(baseBoard.cards.length));
    });
  });
}
