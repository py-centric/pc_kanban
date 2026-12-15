
import { useEffect } from 'react';

export interface ShortcutsHelpDialogProps {
  onClose: () => void;
}

const SHORTCUTS: Array<[string, string]> = [
  ['j / ArrowDown', 'Focus next card in column'],
  ['k / ArrowUp', 'Focus previous card in column'],
  ['h / ArrowLeft', 'Focus previous column'],
  ['l / ArrowRight', 'Focus next column'],
  ['Shift+ArrowLeft or [', 'Move focused card left'],
  ['Shift+ArrowRight or ]', 'Move focused card right'],
  ['n', 'Quick-add card in active column'],
  ['/', 'Focus search input'],
  ['Enter', 'Open focused card detail dialog'],
  ['?', 'Toggle this keyboard shortcuts dialog'],
  ['Escape', 'Close open dialog'],
];

export function ShortcutsHelpDialog({ onClose }: ShortcutsHelpDialogProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="pc-kanban-dialog-backdrop"
      role="presentation"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" className="pc-kanban-dialog">
        <h2>Keyboard Shortcuts</h2>
        <dl>
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={keys} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="pc-kanban-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
