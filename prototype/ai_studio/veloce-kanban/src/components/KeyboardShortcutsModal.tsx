import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    category: 'Global Actions',
    items: [
      { keys: 'N', description: 'Focus quick task creation input' },
      { keys: '/', description: 'Focus instant search filter bar' },
      { keys: '?', description: 'Open or close keyboard shortcuts reference' },
      { keys: 'Esc', description: 'Clear active search or close modal dialog' },
    ],
  },
  {
    category: 'Board & Card Navigation',
    items: [
      { keys: 'J / ↓', description: 'Focus next task card in current column' },
      { keys: 'K / ↑', description: 'Focus previous task card in current column' },
      { keys: 'H / ←', description: 'Jump focus to adjacent column on the left' },
      { keys: 'L / →', description: 'Jump focus to adjacent column on the right' },
    ],
  },
  {
    category: 'Focused Card Commands',
    items: [
      { keys: '[', description: 'Move focused task one column left' },
      { keys: ']', description: 'Move focused task one column right' },
      { keys: '1 - 4', description: 'Set priority (1 Urgent, 2 High, 3 Medium, 4 Low)' },
      { keys: 'P', description: 'Cycle task priority level' },
      { keys: 'Space', description: 'Toggle task between Done and active column' },
      { keys: 'Enter / E', description: 'Open full task editor modal' },
      { keys: 'Backspace', description: 'Delete focused task (with undo option)' },
    ],
  },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="shortcuts-modal-title" className="font-display text-base font-bold text-slate-900">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts guide"
            className="p-1 text-slate-400 hover:text-slate-800 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.category}>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">
                {group.category}
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {group.items.map((item) => (
                  <div
                    key={item.keys}
                    className="flex items-center justify-between px-3.5 py-2 text-xs"
                  >
                    <span className="text-slate-700">{item.description}</span>
                    <kbd className="font-mono tabular-nums font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-sm border border-slate-200">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
