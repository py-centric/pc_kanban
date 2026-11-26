import 'dart:convert';
import 'models.dart';

bool isValidStoryPoints(int value) => kValidStoryPoints.contains(value);

List<String> normalizeCardLabels(List<String> labels, int? points) {
  final unique = <String>[];
  for (final raw in labels) {
    final trimmed = raw.trim();
    if (trimmed.isNotEmpty && !unique.contains(trimmed)) {
      unique.add(trimmed);
    }
  }
  if (points == kXlStoryPoints && !unique.contains(kNeedsDecompositionLabel)) {
    unique.add(kNeedsDecompositionLabel);
  }
  return unique;
}

KanbanCard createCard({
  required String id,
  required String columnId,
  required String title,
  String description = '',
  CardPriority priority = CardPriority.p1,
  int? points,
  List<String> labels = const <String>[],
  List<ActorRef> assignees = const <ActorRef>[],
  String? project,
  String? dueDate,
  int order = 1000,
  int version = 1,
  List<CardComment> comments = const <CardComment>[],
  int? githubIssueNumber,
}) {
  if (points != null && !isValidStoryPoints(points)) {
    throw ArgumentError('Invalid story points: $points. Allowed: 1, 2, 3, 5, 8.');
  }
  return KanbanCard(
    id: id,
    columnId: columnId,
    title: title.trim(),
    description: description,
    priority: priority,
    points: points,
    labels: normalizeCardLabels(labels, points),
    assignees: List<ActorRef>.unmodifiable(assignees),
    project: project,
    dueDate: dueDate,
    order: order,
    version: version,
    comments: List<CardComment>.unmodifiable(comments),
    githubIssueNumber: githubIssueNumber,
  );
}

List<KanbanCard> getCardsInColumn(List<KanbanCard> cards, String columnId) {
  final list = cards.where((c) => c.columnId == columnId).toList();
  list.sort((a, b) {
    final orderCmp = a.order.compareTo(b.order);
    return orderCmp != 0 ? orderCmp : a.id.compareTo(b.id);
  });
  return list;
}

bool isTransitionAllowed(
  BoardConfig config,
  String fromColumnId,
  String toColumnId,
) {
  if (fromColumnId == toColumnId) return true;
  final allowed = config.allowedTransitions[fromColumnId];
  if (allowed == null) return true;
  return allowed.contains(toColumnId);
}

MoveResult addCard(BoardState state, KanbanCard card) {
  final colIndex = state.config.columns.indexWhere((c) => c.id == card.columnId);
  if (colIndex < 0) {
    return MoveFailure(
      code: MoveErrorCode.columnNotFound,
      message: 'Column "${card.columnId}" does not exist.',
      columnId: card.columnId,
    );
  }
  final column = state.config.columns[colIndex];
  final existing = getCardsInColumn(state.cards, card.columnId);
  if (column.wipLimit != null && existing.length >= column.wipLimit!) {
    return MoveFailure(
      code: MoveErrorCode.wipLimitExceeded,
      message:
          'Column "${column.title}" reached WIP limit (${existing.length}/${column.wipLimit}).',
      columnId: column.id,
      wipCount: existing.length,
      wipLimit: column.wipLimit,
    );
  }
  final nextOrder = existing.isNotEmpty ? existing.last.order + 1000 : 1000;
  final normalized = createCard(
    id: card.id,
    columnId: card.columnId,
    title: card.title,
    description: card.description,
    priority: card.priority,
    points: card.points,
    labels: card.labels,
    assignees: card.assignees,
    project: card.project,
    dueDate: card.dueDate,
    order: nextOrder,
    version: card.version,
    comments: card.comments,
    githubIssueNumber: card.githubIssueNumber,
  );
  return MoveSuccess(
    state: state.copyWith(cards: <KanbanCard>[...state.cards, normalized]),
    card: normalized,
    announcement: 'Added "${normalized.title}" to ${column.title}.',
  );
}

MoveResult moveCard(
  BoardState state,
  String cardId,
  String toColumnId, {
  int? targetIndex,
}) {
  final cardIdx = state.cards.indexWhere((c) => c.id == cardId);
  if (cardIdx < 0) {
    return MoveFailure(
      code: MoveErrorCode.cardNotFound,
      message: 'Card "$cardId" not found.',
    );
  }
  final card = state.cards[cardIdx];
  final colIdx = state.config.columns.indexWhere((c) => c.id == toColumnId);
  if (colIdx < 0) {
    return MoveFailure(
      code: MoveErrorCode.columnNotFound,
      message: 'Column "$toColumnId" not found.',
      columnId: toColumnId,
    );
  }
  final targetCol = state.config.columns[colIdx];
  final sameColumn = card.columnId == toColumnId;
  if (!sameColumn && !isTransitionAllowed(state.config, card.columnId, toColumnId)) {
    return MoveFailure(
      code: MoveErrorCode.illegalTransition,
      message: 'Transition from "${card.columnId}" to "$toColumnId" is not allowed.',
      columnId: toColumnId,
    );
  }
  final destCards =
      getCardsInColumn(state.cards, toColumnId).where((c) => c.id != cardId).toList();
  if (!sameColumn &&
      targetCol.wipLimit != null &&
      destCards.length >= targetCol.wipLimit!) {
    return MoveFailure(
      code: MoveErrorCode.wipLimitExceeded,
      message:
          'Column "${targetCol.title}" reached WIP limit (${destCards.length}/${targetCol.wipLimit}).',
      columnId: targetCol.id,
      wipCount: destCards.length,
      wipLimit: targetCol.wipLimit,
    );
  }
  final insertAt = targetIndex == null
      ? destCards.length
      : targetIndex.clamp(0, destCards.length);
  final updated = card.copyWith(
    columnId: toColumnId,
    version: card.version + 1,
  );
  final nextDestOrder = <KanbanCard>[...destCards]..insert(insertAt, updated);
  final orderMap = <String, int>{};
  for (var i = 0; i < nextDestOrder.length; i++) {
    orderMap[nextDestOrder[i].id] = (i + 1) * 1000;
  }
  final finalCard = updated.copyWith(order: orderMap[cardId] ?? 1000);
  final nextCards = state.cards.map((c) {
    if (c.id == cardId) return finalCard;
    if (c.columnId == toColumnId) {
      return c.copyWith(order: orderMap[c.id] ?? c.order);
    }
    return c;
  }).toList();

  return MoveSuccess(
    state: state.copyWith(cards: nextCards),
    card: finalCard,
    announcement: 'Moved "${finalCard.title}" to ${targetCol.title}.',
  );
}

MoveResult reorderCard(BoardState state, String cardId, int targetIndex) {
  final idx = state.cards.indexWhere((c) => c.id == cardId);
  if (idx < 0) {
    return MoveFailure(
      code: MoveErrorCode.cardNotFound,
      message: 'Card "$cardId" not found.',
    );
  }
  return moveCard(state, cardId, state.cards[idx].columnId, targetIndex: targetIndex);
}

bool _matchesQuery(KanbanCard card, String query) {
  if (query.isEmpty) return true;
  final q = query.toLowerCase();
  return card.title.toLowerCase().contains(q) ||
      card.description.toLowerCase().contains(q) ||
      card.id.toLowerCase().contains(q) ||
      card.labels.any((l) => l.toLowerCase().contains(q));
}

List<KanbanCard> filterCards(List<KanbanCard> cards, BoardFilter filter) {
  final q = filter.query.trim();
  return cards.where((card) {
    if (!_matchesQuery(card, q)) return false;
    if (filter.priority != 'all' && card.priority.wire != filter.priority) {
      return false;
    }
    if (filter.aiLabel != 'all' && !card.labels.contains(filter.aiLabel)) {
      return false;
    }
    if (filter.assigneeId != 'all' &&
        !card.assignees.any((a) => a.id == filter.assigneeId)) {
      return false;
    }
    if (filter.project != 'all' &&
        (card.project ?? 'unassigned') != filter.project) {
      return false;
    }
    return true;
  }).toList();
}

Map<String, List<KanbanCard>> _emptyColumnMap(BoardConfig config) {
  return <String, List<KanbanCard>>{
    for (final col in config.columns) col.id: <KanbanCard>[],
  };
}

List<SwimlaneGroup> groupBySwimlane(BoardConfig config, List<KanbanCard> cards) {
  if (config.swimlaneKey == SwimlaneKey.none) {
    final map = _emptyColumnMap(config);
    for (final card in cards) {
      map[card.columnId]?.add(card);
    }
    for (final list in map.values) {
      list.sort((a, b) => a.order.compareTo(b.order));
    }
    return <SwimlaneGroup>[
      SwimlaneGroup(id: 'all', label: 'All Cards', cardsByColumn: map),
    ];
  }

  final groups = <String, SwimlaneGroup>{};
  for (final card in cards) {
    final isProject = config.swimlaneKey == SwimlaneKey.project;
    final key = isProject
        ? (card.project ?? 'unassigned')
        : (card.assignees.isNotEmpty ? card.assignees.first.id : 'unassigned');
    final label = isProject
        ? (card.project ?? 'Unassigned Project')
        : (card.assignees.isNotEmpty ? card.assignees.first.name : 'Unassigned');
    final group = groups.putIfAbsent(
      key,
      () => SwimlaneGroup(
        id: key,
        label: label,
        cardsByColumn: _emptyColumnMap(config),
      ),
    );
    group.cardsByColumn[card.columnId]?.add(card);
  }
  final result = groups.values.toList()
    ..sort((a, b) => a.label.compareTo(b.label));
  for (final g in result) {
    for (final list in g.cardsByColumn.values) {
      list.sort((a, b) => a.order.compareTo(b.order));
    }
  }
  return result;
}

String serializeBoard(BoardState state) => jsonEncode(state.toJson());

BoardState deserializeBoard(String raw) {
  final map = jsonDecode(raw) as Map<String, dynamic>;
  if (map['schemaVersion'] != kKanbanSchemaVersion) {
    throw FormatException('Unsupported schemaVersion: ${map['schemaVersion']}');
  }
  return BoardState.fromJson(map);
}
