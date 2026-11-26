// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../core/keyboard.dart';
import '../core/models.dart';
import '../core/operations.dart';
import 'kanban_card_tile.dart';

class _BoardCommandIntent extends Intent {
  const _BoardCommandIntent(this.key, {this.shiftKey = false});
  final String key;
  final bool shiftKey;
}

class KanbanBoardView extends StatefulWidget {
  const KanbanBoardView({
    super.key,
    required this.state,
    required this.onChanged,
    this.onMoveRejected,
    this.onCardSelected,
  });

  final BoardState state;
  final ValueChanged<BoardState> onChanged;
  final ValueChanged<MoveFailure>? onMoveRejected;
  final ValueChanged<KanbanCard>? onCardSelected;

  @override
  State<KanbanBoardView> createState() => _KanbanBoardViewState();
}

class _KanbanBoardViewState extends State<KanbanBoardView> {
  late KeyboardNavState _nav;
  String _statusMessage = '';

  @override
  void initState() {
    super.initState();
    _nav = _initialNav(widget.state);
  }

  KeyboardNavState _initialNav(BoardState state) {
    if (state.config.columns.isEmpty) {
      return const KeyboardNavState(columnIndex: 0, cardIndex: 0);
    }
    final firstCol = state.config.columns.first.id;
    final colCards = getCardsInColumn(state.cards, firstCol);
    return KeyboardNavState(
      columnIndex: 0,
      cardIndex: 0,
      activeCardId: colCards.isNotEmpty ? colCards.first.id : null,
    );
  }

  Map<String, List<KanbanCard>> _cardsByColumn() {
    return <String, List<KanbanCard>>{
      for (final col in widget.state.config.columns)
        col.id: getCardsInColumn(widget.state.cards, col.id),
    };
  }

  void _applyMove(String cardId, String toColumnId) {
    final result = moveCard(widget.state, cardId, toColumnId);
    switch (result) {
      case MoveSuccess(:final state, :final announcement):
        widget.onChanged(state);
        final nextIdx =
            state.config.columns.indexWhere((c) => c.id == toColumnId);
        setState(() {
          _statusMessage = announcement;
          _nav = KeyboardNavState(
            columnIndex: nextIdx < 0 ? 0 : nextIdx,
            cardIndex: 0,
            activeCardId: cardId,
          );
        });
      case MoveFailure(:final message):
        setState(() => _statusMessage = message);
        widget.onMoveRejected?.call(result);
    }
  }

  void _handleCommand(_BoardCommandIntent intent) {
    final action = resolveKeyboardCommand(
      widget.state,
      _nav,
      intent.key,
      intent.shiftKey,
      _cardsByColumn(),
    );
    switch (action) {
      case FocusAction(:final state, :final announcement):
        setState(() {
          _nav = state;
          _statusMessage = announcement;
        });
      case MoveCardAction(:final cardId, :final toColumnId):
        _applyMove(cardId, toColumnId);
      case OpenCardAction(:final cardId):
        final idx = widget.state.cards.indexWhere((c) => c.id == cardId);
        if (idx >= 0) widget.onCardSelected?.call(widget.state.cards[idx]);
      case QuickAddAction():
      case FocusSearchAction():
      case ToggleHelpAction():
      case NoopAction():
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final swimlanes = groupBySwimlane(widget.state.config, widget.state.cards);

    return Shortcuts(
      shortcuts: const <ShortcutActivator, Intent>{
        SingleActivator(LogicalKeyboardKey.keyJ): _BoardCommandIntent('j'),
        SingleActivator(LogicalKeyboardKey.keyK): _BoardCommandIntent('k'),
        SingleActivator(LogicalKeyboardKey.keyH): _BoardCommandIntent('h'),
        SingleActivator(LogicalKeyboardKey.keyL): _BoardCommandIntent('l'),
        SingleActivator(LogicalKeyboardKey.arrowDown):
            _BoardCommandIntent('ArrowDown'),
        SingleActivator(LogicalKeyboardKey.arrowUp):
            _BoardCommandIntent('ArrowUp'),
        SingleActivator(LogicalKeyboardKey.arrowLeft):
            _BoardCommandIntent('ArrowLeft'),
        SingleActivator(LogicalKeyboardKey.arrowRight):
            _BoardCommandIntent('ArrowRight'),
        SingleActivator(LogicalKeyboardKey.arrowRight, shift: true):
            _BoardCommandIntent('ArrowRight', shiftKey: true),
        SingleActivator(LogicalKeyboardKey.arrowLeft, shift: true):
            _BoardCommandIntent('ArrowLeft', shiftKey: true),
        SingleActivator(LogicalKeyboardKey.enter): _BoardCommandIntent('Enter'),
      },
      child: Actions(
        actions: <Type, Action<Intent>>{
          _BoardCommandIntent: CallbackAction<_BoardCommandIntent>(
            onInvoke: _handleCommand,
          ),
        },
        child: Focus(
          autofocus: true,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              if (_statusMessage.isNotEmpty)
                Semantics(
                  liveRegion: true,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                    color: scheme.secondaryContainer,
                    child: Text(
                      _statusMessage,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: scheme.onSecondaryContainer,
                          ),
                    ),
                  ),
                ),
              Expanded(
                child: ListView(
                  children: <Widget>[
                    for (final lane in swimlanes)
                      _SwimlaneRow(
                        config: widget.state.config,
                        allCards: widget.state.cards,
                        lane: lane,
                        activeCardId: _nav.activeCardId,
                        onDropCard: _applyMove,
                        onSelectCard: (colIdx, cardIdx, card) {
                          setState(() {
                            _nav = KeyboardNavState(
                              columnIndex: colIdx,
                              cardIndex: cardIdx,
                              activeCardId: card.id,
                            );
                          });
                          widget.onCardSelected?.call(card);
                        },
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SwimlaneRow extends StatelessWidget {
  const _SwimlaneRow({
    required this.config,
    required this.allCards,
    required this.lane,
    required this.activeCardId,
    required this.onDropCard,
    required this.onSelectCard,
  });

  final BoardConfig config;
  final List<KanbanCard> allCards;
  final SwimlaneGroup lane;
  final String? activeCardId;
  final void Function(String cardId, String toColumnId) onDropCard;
  final void Function(int colIdx, int cardIdx, KanbanCard card) onSelectCard;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (config.swimlaneKey != SwimlaneKey.none)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: Text(
              lane.label,
              style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
            ),
          ),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.all(8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              for (var colIdx = 0; colIdx < config.columns.length; colIdx++)
                _ColumnPanel(
                  column: config.columns[colIdx],
                  totalCount: allCards
                      .where((c) => c.columnId == config.columns[colIdx].id)
                      .length,
                  cards: lane.cardsByColumn[config.columns[colIdx].id] ??
                      const <KanbanCard>[],
                  activeCardId: activeCardId,
                  onDropCard: onDropCard,
                  onSelectCard: (cardIdx, card) =>
                      onSelectCard(colIdx, cardIdx, card),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ColumnPanel extends StatelessWidget {
  const _ColumnPanel({
    required this.column,
    required this.totalCount,
    required this.cards,
    required this.activeCardId,
    required this.onDropCard,
    required this.onSelectCard,
  });

  final KanbanColumn column;
  final int totalCount;
  final List<KanbanCard> cards;
  final String? activeCardId;
  final void Function(String cardId, String toColumnId) onDropCard;
  final void Function(int cardIdx, KanbanCard card) onSelectCard;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final wipLabel = column.wipLimit != null
        ? '$totalCount/${column.wipLimit}'
        : '$totalCount';

    return DragTarget<KanbanCard>(
      onAcceptWithDetails: (details) => onDropCard(details.data.id, column.id),
      builder: (context, candidateData, rejectedData) {
        final isHovered = candidateData.isNotEmpty;
        return Container(
          width: 260,
          margin: const EdgeInsets.only(right: 12),
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: isHovered
                ? scheme.primaryContainer
                : scheme.surfaceContainerLow,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: isHovered ? scheme.primary : scheme.outlineVariant,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  Text(
                    column.title,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  Text(
                    wipLabel,
                    style: Theme.of(context).textTheme.labelMedium,
                  ),
                ],
              ),
              const SizedBox(height: 8),
              for (var i = 0; i < cards.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: LongPressDraggable<KanbanCard>(
                    data: cards[i],
                    feedback: SizedBox(
                      width: 240,
                      child: KanbanCardTile(card: cards[i], isFocused: true),
                    ),
                    child: KanbanCardTile(
                      card: cards[i],
                      isFocused: activeCardId == cards[i].id,
                      onTap: () => onSelectCard(i, cards[i]),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
