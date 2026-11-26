import 'models.dart';

BoardConfig createDefaultWorkflowBoard({
  required String id,
  required String title,
}) {
  return BoardConfig(
    id: id,
    title: title,
    swimlaneKey: SwimlaneKey.none,
    columns: const <KanbanColumn>[
      KanbanColumn(id: 'backlog', title: 'Backlog', description: 'Queued scope'),
      KanbanColumn(id: 'ready', title: 'Ready', wipLimit: 5, description: 'Refined'),
      KanbanColumn(
        id: 'in_progress',
        title: 'In Progress',
        wipLimit: 3,
        description: 'Active work',
      ),
      KanbanColumn(
        id: 'in_review',
        title: 'In Review',
        wipLimit: 2,
        description: 'Verification gate',
      ),
      KanbanColumn(id: 'done', title: 'Done', description: 'Shipped'),
    ],
    allowedTransitions: const <String, List<String>>{
      'backlog': <String>['ready', 'in_progress'],
      'ready': <String>['backlog', 'in_progress'],
      'in_progress': <String>['ready', 'in_review', 'backlog'],
      'in_review': <String>['in_progress', 'done'],
      'done': <String>['in_progress'],
    },
  );
}

BoardConfig createReadinessBoardPreset({
  required String id,
  required String title,
}) {
  return BoardConfig(
    id: id,
    title: title,
    swimlaneKey: SwimlaneKey.project,
    columns: const <KanbanColumn>[
      KanbanColumn(id: 'R0', title: 'R0 Concept', description: 'Idea or ADR draft'),
      KanbanColumn(id: 'R1', title: 'R1 Prototype', wipLimit: 6, description: 'Working prototype'),
      KanbanColumn(id: 'R2', title: 'R2 Pilot', wipLimit: 4, description: 'Internal pilot'),
      KanbanColumn(id: 'R3', title: 'R3 Hardening', wipLimit: 3, description: 'Security gates'),
      KanbanColumn(id: 'R4', title: 'R4 Production', description: 'GA SLA backed'),
      KanbanColumn(id: 'deprecated', title: 'Deprecated', description: 'Retired repo'),
    ],
    allowedTransitions: const <String, List<String>>{
      'R0': <String>['R1', 'deprecated'],
      'R1': <String>['R0', 'R2', 'deprecated'],
      'R2': <String>['R1', 'R3', 'deprecated'],
      'R3': <String>['R2', 'R4', 'deprecated'],
      'R4': <String>['R3', 'deprecated'],
      'deprecated': <String>['R0'],
    },
  );
}
