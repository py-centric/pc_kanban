const int kKanbanSchemaVersion = 1;
const List<int> kValidStoryPoints = <int>[1, 2, 3, 5, 8];
const int kXlStoryPoints = 8;
const String kNeedsDecompositionLabel = 'needs-decomposition';

enum CardPriority {
  p0('P0'),
  p1('P1'),
  p2('P2');

  const CardPriority(this.wire);
  final String wire;

  static CardPriority fromWire(String value) {
    return CardPriority.values.firstWhere(
      (e) => e.wire == value,
      orElse: () => CardPriority.p1,
    );
  }
}

enum ActorKind {
  human('human'),
  agent('agent');

  const ActorKind(this.wire);
  final String wire;

  static ActorKind fromWire(String value) {
    return value == 'agent' ? ActorKind.agent : ActorKind.human;
  }
}

enum SwimlaneKey {
  none('none'),
  project('project'),
  assignee('assignee');

  const SwimlaneKey(this.wire);
  final String wire;

  static SwimlaneKey fromWire(String value) {
    return SwimlaneKey.values.firstWhere(
      (e) => e.wire == value,
      orElse: () => SwimlaneKey.none,
    );
  }
}

enum MoveErrorCode {
  cardNotFound('card_not_found'),
  columnNotFound('column_not_found'),
  illegalTransition('illegal_transition'),
  wipLimitExceeded('wip_limit_exceeded');

  const MoveErrorCode(this.wire);
  final String wire;
}

class ActorRef {
  const ActorRef({
    required this.id,
    required this.name,
    required this.kind,
  });

  final String id;
  final String name;
  final ActorKind kind;

  factory ActorRef.fromJson(Map<String, dynamic> json) => ActorRef(
        id: json['id'] as String,
        name: json['name'] as String,
        kind: ActorKind.fromWire(json['kind'] as String),
      );

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'name': name,
        'kind': kind.wire,
      };
}

class CardComment {
  const CardComment({
    required this.id,
    required this.author,
    required this.body,
    required this.createdAt,
  });

  final String id;
  final ActorRef author;
  final String body;
  final String createdAt;

  factory CardComment.fromJson(Map<String, dynamic> json) => CardComment(
        id: json['id'] as String,
        author: ActorRef.fromJson(json['author'] as Map<String, dynamic>),
        body: json['body'] as String,
        createdAt: json['createdAt'] as String,
      );

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'author': author.toJson(),
        'body': body,
        'createdAt': createdAt,
      };
}

class KanbanCard {
  const KanbanCard({
    required this.id,
    required this.columnId,
    required this.title,
    this.description = '',
    this.priority = CardPriority.p1,
    this.points,
    this.labels = const <String>[],
    this.assignees = const <ActorRef>[],
    this.project,
    this.dueDate,
    this.order = 1000,
    this.version = 1,
    this.comments = const <CardComment>[],
    this.githubIssueNumber,
  });

  final String id;
  final String columnId;
  final String title;
  final String description;
  final CardPriority priority;
  final int? points;
  final List<String> labels;
  final List<ActorRef> assignees;
  final String? project;
  final String? dueDate;
  final int order;
  final int version;
  final List<CardComment> comments;
  final int? githubIssueNumber;

  KanbanCard copyWith({
    String? columnId,
    String? title,
    String? description,
    CardPriority? priority,
    int? points,
    List<String>? labels,
    List<ActorRef>? assignees,
    String? project,
    String? dueDate,
    int? order,
    int? version,
    List<CardComment>? comments,
    int? githubIssueNumber,
  }) {
    return KanbanCard(
      id: id,
      columnId: columnId ?? this.columnId,
      title: title ?? this.title,
      description: description ?? this.description,
      priority: priority ?? this.priority,
      points: points ?? this.points,
      labels: labels ?? this.labels,
      assignees: assignees ?? this.assignees,
      project: project ?? this.project,
      dueDate: dueDate ?? this.dueDate,
      order: order ?? this.order,
      version: version ?? this.version,
      comments: comments ?? this.comments,
      githubIssueNumber: githubIssueNumber ?? this.githubIssueNumber,
    );
  }

  factory KanbanCard.fromJson(Map<String, dynamic> json) => KanbanCard(
        id: json['id'] as String,
        columnId: json['columnId'] as String,
        title: json['title'] as String,
        description: (json['description'] as String?) ?? '',
        priority: CardPriority.fromWire((json['priority'] as String?) ?? 'P1'),
        points: json['points'] as int?,
        labels: ((json['labels'] as List<dynamic>?) ?? const <dynamic>[])
            .cast<String>(),
        assignees: ((json['assignees'] as List<dynamic>?) ?? const <dynamic>[])
            .map((e) => ActorRef.fromJson(e as Map<String, dynamic>))
            .toList(),
        project: json['project'] as String?,
        dueDate: json['dueDate'] as String?,
        order: (json['order'] as int?) ?? 1000,
        version: (json['version'] as int?) ?? 1,
        comments: ((json['comments'] as List<dynamic>?) ?? const <dynamic>[])
            .map((e) => CardComment.fromJson(e as Map<String, dynamic>))
            .toList(),
        githubIssueNumber: json['githubIssueNumber'] as int?,
      );

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'columnId': columnId,
        'title': title,
        'description': description,
        'priority': priority.wire,
        'points': points,
        'labels': labels,
        'assignees': assignees.map((e) => e.toJson()).toList(),
        'project': project,
        'dueDate': dueDate,
        'order': order,
        'version': version,
        'comments': comments.map((e) => e.toJson()).toList(),
        'githubIssueNumber': githubIssueNumber,
      };
}

class KanbanColumn {
  const KanbanColumn({
    required this.id,
    required this.title,
    this.wipLimit,
    this.description,
  });

  final String id;
  final String title;
  final int? wipLimit;
  final String? description;

  factory KanbanColumn.fromJson(Map<String, dynamic> json) => KanbanColumn(
        id: json['id'] as String,
        title: json['title'] as String,
        wipLimit: json['wipLimit'] as int?,
        description: json['description'] as String?,
      );

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'title': title,
        'wipLimit': wipLimit,
        'description': description,
      };
}

class BoardConfig {
  const BoardConfig({
    required this.id,
    required this.title,
    required this.columns,
    required this.allowedTransitions,
    this.swimlaneKey = SwimlaneKey.none,
  });

  final String id;
  final String title;
  final List<KanbanColumn> columns;
  final Map<String, List<String>> allowedTransitions;
  final SwimlaneKey swimlaneKey;

  BoardConfig copyWith({SwimlaneKey? swimlaneKey}) => BoardConfig(
        id: id,
        title: title,
        columns: columns,
        allowedTransitions: allowedTransitions,
        swimlaneKey: swimlaneKey ?? this.swimlaneKey,
      );

  factory BoardConfig.fromJson(Map<String, dynamic> json) {
    final rawTransitions =
        (json['allowedTransitions'] as Map<String, dynamic>?) ??
            const <String, dynamic>{};
    return BoardConfig(
      id: json['id'] as String,
      title: json['title'] as String,
      columns: (json['columns'] as List<dynamic>)
          .map((e) => KanbanColumn.fromJson(e as Map<String, dynamic>))
          .toList(),
      allowedTransitions: rawTransitions.map(
        (k, v) => MapEntry(k, (v as List<dynamic>).cast<String>()),
      ),
      swimlaneKey: SwimlaneKey.fromWire(
        (json['swimlaneKey'] as String?) ?? 'none',
      ),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'title': title,
        'columns': columns.map((e) => e.toJson()).toList(),
        'allowedTransitions': allowedTransitions,
        'swimlaneKey': swimlaneKey.wire,
      };
}

class BoardState {
  const BoardState({
    this.schemaVersion = kKanbanSchemaVersion,
    required this.config,
    required this.cards,
  });

  final int schemaVersion;
  final BoardConfig config;
  final List<KanbanCard> cards;

  BoardState copyWith({BoardConfig? config, List<KanbanCard>? cards}) =>
      BoardState(
        schemaVersion: schemaVersion,
        config: config ?? this.config,
        cards: cards ?? this.cards,
      );

  factory BoardState.fromJson(Map<String, dynamic> json) => BoardState(
        schemaVersion: (json['schemaVersion'] as int?) ?? kKanbanSchemaVersion,
        config: BoardConfig.fromJson(json['config'] as Map<String, dynamic>),
        cards: (json['cards'] as List<dynamic>)
            .map((e) => KanbanCard.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  Map<String, dynamic> toJson() => <String, dynamic>{
        'schemaVersion': schemaVersion,
        'config': config.toJson(),
        'cards': cards.map((e) => e.toJson()).toList(),
      };
}

class BoardFilter {
  const BoardFilter({
    this.query = '',
    this.priority = 'all',
    this.aiLabel = 'all',
    this.assigneeId = 'all',
    this.project = 'all',
  });

  final String query;
  final String priority;
  final String aiLabel;
  final String assigneeId;
  final String project;

  factory BoardFilter.fromJson(Map<String, dynamic> json) => BoardFilter(
        query: (json['query'] as String?) ?? '',
        priority: (json['priority'] as String?) ?? 'all',
        aiLabel: (json['aiLabel'] as String?) ?? 'all',
        assigneeId: (json['assigneeId'] as String?) ?? 'all',
        project: (json['project'] as String?) ?? 'all',
      );
}

sealed class MoveResult {
  const MoveResult();
}

final class MoveSuccess extends MoveResult {
  const MoveSuccess({
    required this.state,
    required this.card,
    required this.announcement,
  });

  final BoardState state;
  final KanbanCard card;
  final String announcement;
}

final class MoveFailure extends MoveResult {
  const MoveFailure({
    required this.code,
    required this.message,
    this.columnId,
    this.wipCount,
    this.wipLimit,
  });

  final MoveErrorCode code;
  final String message;
  final String? columnId;
  final int? wipCount;
  final int? wipLimit;
}

class SwimlaneGroup {
  const SwimlaneGroup({
    required this.id,
    required this.label,
    required this.cardsByColumn,
  });

  final String id;
  final String label;
  final Map<String, List<KanbanCard>> cardsByColumn;
}

class GitHubIssuePayload {
  const GitHubIssuePayload({
    required this.number,
    required this.title,
    required this.body,
    required this.state,
    required this.labels,
    required this.assignees,
  });

  final int number;
  final String title;
  final String body;
  final String state;
  final List<String> labels;
  final List<String> assignees;
}
