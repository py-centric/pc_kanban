import 'models.dart';
import 'operations.dart';

const Map<int, String> _pointsToSize = <int, String>{
  1: 'XS',
  2: 'S',
  3: 'M',
  5: 'L',
  8: 'XL',
};

const Map<String, int> _sizeToPoints = <String, int>{
  'XS': 1,
  'S': 2,
  'M': 3,
  'L': 5,
  'XL': 8,
};

const Set<String> _closedColumns = <String>{'done', 'deprecated'};

GitHubIssuePayload cardToGitHubIssue(KanbanCard card) {
  final baseLabels = card.labels
      .where(
        (l) =>
            !l.startsWith('priority:') &&
            !l.startsWith('size:') &&
            !l.startsWith('column:'),
      )
      .toList();
  final labels = <String>[
    'priority:${card.priority.wire}',
    if (card.points != null && _pointsToSize.containsKey(card.points))
      'size:${_pointsToSize[card.points]}',
    'column:${card.columnId}',
    ...baseLabels,
  ];
  final uniqueLabels = <String>[];
  for (final l in labels) {
    if (!uniqueLabels.contains(l)) uniqueLabels.add(l);
  }
  final assignees = card.assignees
      .map((a) => a.kind == ActorKind.agent ? 'agent:${a.id}' : a.id)
      .toList();

  return GitHubIssuePayload(
    number: card.githubIssueNumber ?? 0,
    title: card.title,
    body: card.description,
    state: _closedColumns.contains(card.columnId) ? 'closed' : 'open',
    labels: uniqueLabels,
    assignees: assignees,
  );
}

CardPriority _parsePriority(List<String> labels) {
  for (final l in labels) {
    if (l.startsWith('priority:')) {
      return CardPriority.fromWire(l.substring('priority:'.length));
    }
  }
  return CardPriority.p1;
}

int? _parsePoints(List<String> labels) {
  for (final l in labels) {
    if (l.startsWith('size:')) {
      return _sizeToPoints[l.substring('size:'.length).toUpperCase()];
    }
  }
  return null;
}

String _parseColumn(
  List<String> labels,
  String state,
  String defaultColumnId,
) {
  for (final l in labels) {
    if (l.startsWith('column:')) {
      return l.substring('column:'.length);
    }
  }
  return state == 'closed' ? 'done' : defaultColumnId;
}

ActorRef _parseAssignee(String raw) {
  if (raw.startsWith('agent:')) {
    final id = raw.substring('agent:'.length);
    return ActorRef(id: id, name: id, kind: ActorKind.agent);
  }
  return ActorRef(id: raw, name: raw, kind: ActorKind.human);
}

KanbanCard githubIssueToCard(
  GitHubIssuePayload issue, {
  String defaultColumnId = 'backlog',
}) {
  final priority = _parsePriority(issue.labels);
  final points = _parsePoints(issue.labels);
  final columnId = _parseColumn(issue.labels, issue.state, defaultColumnId);
  final extraLabels = issue.labels
      .where(
        (l) =>
            !l.startsWith('priority:') &&
            !l.startsWith('size:') &&
            !l.startsWith('column:'),
      )
      .toList();
  return createCard(
    id: 'gh-${issue.number}',
    columnId: columnId,
    title: issue.title,
    description: issue.body,
    priority: priority,
    points: points,
    labels: extraLabels,
    assignees: issue.assignees.map(_parseAssignee).toList(),
    githubIssueNumber: issue.number,
  );
}
