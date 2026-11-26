// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import '../core/models.dart';

class KanbanCardTile extends StatelessWidget {
  const KanbanCardTile({
    super.key,
    required this.card,
    this.isFocused = false,
    this.onTap,
  });

  final KanbanCard card;
  final bool isFocused;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final needsDecomp = card.labels.contains(kNeedsDecompositionLabel);
    final aiLabels = card.labels.where((l) => l.startsWith('ai:')).toList();

    return Semantics(
      label: '${card.title}, priority ${card.priority.wire}',
      button: true,
      child: Material(
        color: scheme.surface,
        elevation: isFocused ? 3 : 1,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(
            color: isFocused ? scheme.primary : scheme.outlineVariant,
            width: isFocused ? 2 : 1,
          ),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: <Widget>[
                    _Badge(
                      label: card.priority.wire,
                      bg: card.priority == CardPriority.p0
                          ? scheme.errorContainer
                          : scheme.secondaryContainer,
                      fg: card.priority == CardPriority.p0
                          ? scheme.onErrorContainer
                          : scheme.onSecondaryContainer,
                    ),
                    if (card.points != null)
                      _Badge(
                        label: '${card.points} pts',
                        bg: scheme.surfaceContainerHigh,
                        fg: scheme.onSurface,
                      ),
                    if (needsDecomp)
                      _Badge(
                        label: kNeedsDecompositionLabel,
                        bg: scheme.tertiaryContainer,
                        fg: scheme.onTertiaryContainer,
                      ),
                    for (final ai in aiLabels)
                      _Badge(
                        label: ai,
                        bg: scheme.primaryContainer,
                        fg: scheme.onPrimaryContainer,
                      ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  card.title,
                  style: textTheme.titleSmall?.copyWith(
                    color: scheme.onSurface,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                if (card.assignees.isNotEmpty) ...<Widget>[
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 6,
                    children: <Widget>[
                      for (final actor in card.assignees)
                        _Badge(
                          label: actor.kind == ActorKind.agent
                              ? 'Agent: ${actor.name}'
                              : actor.name,
                          bg: scheme.surfaceContainerLow,
                          fg: scheme.onSurfaceVariant,
                        ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({required this.label, required this.bg, required this.fg});

  final String label;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(color: fg),
      ),
    );
  }
}
