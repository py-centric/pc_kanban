import type { BoardConfig } from './types';

export function createDefaultWorkflowBoard(id: string, title: string): BoardConfig {
  return {
    id,
    title,
    swimlaneKey: 'none',
    columns: [
      { id: 'backlog', title: 'Backlog', wipLimit: null, description: 'Queued scope' },
      { id: 'ready', title: 'Ready', wipLimit: 5, description: 'Refined and ready' },
      { id: 'in_progress', title: 'In Progress', wipLimit: 3, description: 'Active work' },
      { id: 'in_review', title: 'In Review', wipLimit: 2, description: 'Verification gate' },
      { id: 'done', title: 'Done', wipLimit: null, description: 'Shipped' },
    ],
    allowedTransitions: {
      backlog: ['ready', 'in_progress'],
      ready: ['backlog', 'in_progress'],
      in_progress: ['ready', 'in_review', 'backlog'],
      in_review: ['in_progress', 'done'],
      done: ['in_progress'],
    },
  };
}

export function createReadinessBoardPreset(id: string, title: string): BoardConfig {
  return {
    id,
    title,
    swimlaneKey: 'project',
    columns: [
      { id: 'R0', title: 'R0 Concept', wipLimit: null, description: 'Idea or ADR draft' },
      { id: 'R1', title: 'R1 Prototype', wipLimit: 6, description: 'Working prototype' },
      { id: 'R2', title: 'R2 Pilot', wipLimit: 4, description: 'Internal or alpha pilot' },
      { id: 'R3', title: 'R3 Hardening', wipLimit: 3, description: 'Security and load gates' },
      { id: 'R4', title: 'R4 Production', wipLimit: null, description: 'GA SLA backed' },
      { id: 'deprecated', title: 'Deprecated', wipLimit: null, description: 'Retired repo' },
    ],
    allowedTransitions: {
      R0: ['R1', 'deprecated'],
      R1: ['R0', 'R2', 'deprecated'],
      R2: ['R1', 'R3', 'deprecated'],
      R3: ['R2', 'R4', 'deprecated'],
      R4: ['R3', 'deprecated'],
      deprecated: ['R0'],
    },
  };
}
