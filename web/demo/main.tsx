import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  KanbanBoard,
  createDefaultWorkflowBoard,
  type BoardState,
} from '../src/index';

const INITIAL_STATE: BoardState = {
  config: createDefaultWorkflowBoard('pycentric-sprint', 'PyCentric Release Sprint'),
  cards: [
    {
      id: 'k-1',
      columnId: 'ready',
      order: 0,
      title: 'Wire Cordon sandbox AppArmor checks',
      description: 'Verify bwrap isolation & L7 egress allowlist rules.',
      priority: 'high',
      labels: ['security', 'rust'],
      assignees: ['V'],
      blocked: false,
      comments: [],
    },
    {
      id: 'k-2',
      columnId: 'in_progress',
      order: 0,
      title: 'Publish ZAR 64-bit ledger SDK v0.2',
      description: 'Ensure integer-cent rounding invariants across VAT helpers.',
      priority: 'medium',
      labels: ['fintech', 'za'],
      assignees: ['N'],
      blocked: false,
      comments: [],
    },
    {
      id: 'k-3',
      columnId: 'in_review',
      order: 0,
      title: 'SMS Portal WebAssembly release gate',
      description: 'Run 50 widget tests and validate Calm Mode CSS.',
      priority: 'high',
      labels: ['flutter', 'a11y'],
      assignees: ['T'],
      blocked: false,
      comments: [],
    },
    {
      id: 'k-4',
      columnId: 'done',
      order: 0,
      title: 'Promote Consortia & SiliconIndex to FOSS',
      description: 'Tagged v0.1.0 with MIT license and CI workflows.',
      priority: 'low',
      labels: ['oss'],
      assignees: ['V'],
      blocked: false,
      comments: [],
    },
  ],
};

function DemoApp() {
  const [board, setBoard] = useState<BoardState>(INITIAL_STATE);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [calm, setCalm] = useState<boolean>(() => {
    try { return window.localStorage.getItem('pycentric_calm_mode') === 'true'; } catch { return false; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.calm = calm ? 'true' : 'false';
    try { window.localStorage.setItem('pycentric_calm_mode', String(calm)); } catch {}
  }, [calm]);

  return (
    <>
      <header className="demo-bar">
        <div>
          <strong style={{ fontSize: '1.1rem' }}>@pycentric/kanban</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            Interactive WIP-limited Kanban Engine &amp; Keyboard Navigation
          </div>
        </div>
        <div className="demo-controls">
          <button type="button" className="demo-btn" onClick={() => setCalm((c) => !c)} aria-pressed={calm}>
            {calm ? 'Calm: On' : 'Calm'}
          </button>
          <button type="button" className="demo-btn" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
            {theme === 'dark' ? 'Light Mode' : 'Obsidian Dark'}
          </button>
        </div>
      </header>
      <main>
        <KanbanBoard state={board} onChange={setBoard} />
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<DemoApp />);
