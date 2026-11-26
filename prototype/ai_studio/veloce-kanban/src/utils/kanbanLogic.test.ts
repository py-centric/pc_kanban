import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTask,
  cycleTaskPriority,
  filterTasks,
  getDueStatus,
  getInitialTasks,
  moveTaskAdjacentColumn,
  moveTaskToColumn,
  parseQuickTaskInput,
} from './kanbanLogic';
import { FilterState } from '../types/kanban';

const TODAY = '2026-11-25';

test('parseQuickTaskInput extracts inline priority, column, and category shorthand', () => {
  const res = parseQuickTaskInput('Fix memory leak in worker !urgent @today #Backend');
  assert.equal(res.cleanTitle, 'Fix memory leak in worker');
  assert.equal(res.priority, 'urgent');
  assert.equal(res.columnId, 'today');
  assert.equal(res.category, 'Backend');
});

test('createTask creates a valid task with sequential VEL code and rejects empty titles', () => {
  const initial = getInitialTasks(TODAY);
  const created = createTask(initial, {
    title: 'Ship keyboard shortcut modal !high',
    columnId: 'backlog',
    priority: 'medium',
    dueDate: TODAY,
    category: 'Frontend',
  });

  assert.equal(created.code, 'VEL-109');
  assert.equal(created.title, 'Ship keyboard shortcut modal');
  assert.equal(created.priority, 'high');
  assert.equal(created.columnId, 'backlog');

  assert.throws(() => {
    createTask(initial, {
      title: '   ',
      columnId: 'today',
      priority: 'low',
      dueDate: TODAY,
      category: 'Frontend',
    });
  }, /Task title cannot be empty/);
});

test('moveTaskToColumn and moveTaskAdjacentColumn transition tasks across columns accurately', () => {
  const initial = getInitialTasks(TODAY);
  const moved = moveTaskToColumn(initial, 'task-105', 'today', 0);
  const target = moved.find((t) => t.id === 'task-105');
  assert.equal(target?.columnId, 'today');
  assert.equal(target?.order, 0);

  const movedRight = moveTaskAdjacentColumn(moved, 'task-105', 'right');
  const afterRight = movedRight.find((t) => t.id === 'task-105');
  assert.equal(afterRight?.columnId, 'in_progress');
});

test('filterTasks performs instant search, priority filtering, and overdue status filtering', () => {
  const initial = getInitialTasks(TODAY);

  const searchFilter: FilterState = {
    searchQuery: 'PgBouncer',
    priority: 'all',
    dueFilter: 'all',
    viewPreset: 'all',
  };
  const searchResult = filterTasks(initial, searchFilter, TODAY);
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].code, 'VEL-102');

  const urgentFilter: FilterState = {
    searchQuery: '',
    priority: 'urgent',
    dueFilter: 'all',
    viewPreset: 'all',
  };
  const urgentResult = filterTasks(initial, urgentFilter, TODAY);
  assert.equal(urgentResult.every((t) => t.priority === 'urgent'), true);
  assert.equal(urgentResult.length, 2);

  const overdueFilter: FilterState = {
    searchQuery: '',
    priority: 'all',
    dueFilter: 'overdue',
    viewPreset: 'all',
  };
  const overdueResult = filterTasks(initial, overdueFilter, TODAY);
  assert.equal(
    overdueResult.every((t) => getDueStatus(t, TODAY) === 'overdue'),
    true
  );
  assert.equal(overdueResult.length, 2);
});

test('cycleTaskPriority rotates through low -> medium -> high -> urgent', () => {
  assert.equal(cycleTaskPriority('low'), 'medium');
  assert.equal(cycleTaskPriority('medium'), 'high');
  assert.equal(cycleTaskPriority('high'), 'urgent');
  assert.equal(cycleTaskPriority('urgent'), 'low');
});
