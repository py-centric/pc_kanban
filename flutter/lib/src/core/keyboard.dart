import 'models.dart';

class KeyboardNavState {
  const KeyboardNavState({
    required this.columnIndex,
    required this.cardIndex,
    this.activeCardId,
  });

  final int columnIndex;
  final int cardIndex;
  final String? activeCardId;
}

sealed class KeyboardNavAction {
  const KeyboardNavAction();
}

final class FocusAction extends KeyboardNavAction {
  const FocusAction({required this.state, required this.announcement});
  final KeyboardNavState state;
  final String announcement;
}

final class MoveCardAction extends KeyboardNavAction {
  const MoveCardAction({
    required this.cardId,
    required this.toColumnId,
    required this.announcement,
  });
  final String cardId;
  final String toColumnId;
  final String announcement;
}

final class QuickAddAction extends KeyboardNavAction {
  const QuickAddAction({required this.columnId});
  final String columnId;
}

final class FocusSearchAction extends KeyboardNavAction {
  const FocusSearchAction();
}

final class OpenCardAction extends KeyboardNavAction {
  const OpenCardAction({required this.cardId});
  final String cardId;
}

final class ToggleHelpAction extends KeyboardNavAction {
  const ToggleHelpAction();
}

final class NoopAction extends KeyboardNavAction {
  const NoopAction();
}

KeyboardNavAction _focusAt(
  BoardState state,
  int columnIndex,
  int cardIndex,
  Map<String, List<KanbanCard>> visibleByColumn,
) {
  final cols = state.config.columns;
  if (cols.isEmpty) return const NoopAction();
  final nextColIdx = columnIndex.clamp(0, cols.length - 1);
  final col = cols[nextColIdx];
  final colCards = visibleByColumn[col.id] ?? const <KanbanCard>[];
  final nextCardIdx =
      colCards.isEmpty ? 0 : cardIndex.clamp(0, colCards.length - 1);
  final activeCard = colCards.isEmpty ? null : colCards[nextCardIdx];
  final announcement = activeCard != null
      ? 'Focused ${activeCard.title} in ${col.title} (${nextCardIdx + 1} of ${colCards.length}).'
      : 'Focused empty column ${col.title}.';
  return FocusAction(
    state: KeyboardNavState(
      columnIndex: nextColIdx,
      cardIndex: nextCardIdx,
      activeCardId: activeCard?.id,
    ),
    announcement: announcement,
  );
}

KeyboardNavAction _resolveMove(
  BoardState state,
  KeyboardNavState nav,
  int delta,
) {
  final cardId = nav.activeCardId;
  if (cardId == null) return const NoopAction();
  final targetIdx = nav.columnIndex + delta;
  if (targetIdx < 0 || targetIdx >= state.config.columns.length) {
    return const NoopAction();
  }
  final targetCol = state.config.columns[targetIdx];
  return MoveCardAction(
    cardId: cardId,
    toColumnId: targetCol.id,
    announcement: 'Requested move to ${targetCol.title}.',
  );
}

KeyboardNavAction resolveKeyboardCommand(
  BoardState state,
  KeyboardNavState nav,
  String key,
  bool shiftKey,
  Map<String, List<KanbanCard>> visibleByColumn,
) {
  final cols = state.config.columns;
  if (cols.isEmpty) return const NoopAction();

  if (shiftKey && key == 'ArrowRight') return _resolveMove(state, nav, 1);
  if (shiftKey && key == 'ArrowLeft') return _resolveMove(state, nav, -1);
  if (key == ']') return _resolveMove(state, nav, 1);
  if (key == '[') return _resolveMove(state, nav, -1);

  if (key == 'j' || key == 'ArrowDown') {
    return _focusAt(state, nav.columnIndex, nav.cardIndex + 1, visibleByColumn);
  }
  if (key == 'k' || key == 'ArrowUp') {
    return _focusAt(state, nav.columnIndex, nav.cardIndex - 1, visibleByColumn);
  }
  if (key == 'l' || key == 'ArrowRight') {
    return _focusAt(state, nav.columnIndex + 1, nav.cardIndex, visibleByColumn);
  }
  if (key == 'h' || key == 'ArrowLeft') {
    return _focusAt(state, nav.columnIndex - 1, nav.cardIndex, visibleByColumn);
  }
  if (key == 'n') {
    final col = cols[nav.columnIndex.clamp(0, cols.length - 1)];
    return QuickAddAction(columnId: col.id);
  }
  if (key == '/') return const FocusSearchAction();
  if (key == 'Enter' && nav.activeCardId != null) {
    return OpenCardAction(cardId: nav.activeCardId!);
  }
  if (key == '?') return const ToggleHelpAction();

  return const NoopAction();
}
