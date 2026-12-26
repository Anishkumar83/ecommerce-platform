import { StateType } from '../../models/workflow.models';

export interface StateTypeInfo {
  label: string;
  hint: string;
  icon: string;
  /** Design token used for the edge of the state and its icon. */
  tone: string;
}

/** One place for how each state type is named and marked, in palette, canvas, inspector and outline. */
export const STATE_TYPES: Record<StateType, StateTypeInfo> = {
  INITIAL: { label: 'Start state', hint: 'Where every run begins', icon: 'play', tone: 'var(--color-success)' },
  INPUT: { label: 'User task', hint: 'Someone fills in a form', icon: 'form', tone: 'var(--chart-1)' },
  HUMAN_REVIEW: { label: 'Human review', hint: 'Someone approves or rejects', icon: 'user', tone: 'var(--chart-3)' },
  SYSTEM_TASK: { label: 'System task', hint: 'Calls a service', icon: 'plug', tone: 'var(--chart-5)' },
  DECISION: { label: 'Decision state', hint: 'Picks a path by condition', icon: 'branch', tone: 'var(--chart-2)' },
  FORK: { label: 'Fork state', hint: 'Starts paths in parallel', icon: 'fork', tone: 'var(--chart-6)' },
  JOIN: { label: 'Join state', hint: 'Waits for parallel paths', icon: 'merge', tone: 'var(--chart-6)' },
  WAIT: { label: 'Wait', hint: 'Pauses for a time or event', icon: 'timer', tone: 'var(--chart-6)' },
  TERMINAL_SUCCESS: { label: 'End state', hint: 'The run finishes', icon: 'flag', tone: 'var(--color-success)' },
  TERMINAL_REJECT: { label: 'Rejected end', hint: 'The run ends as rejected', icon: 'x-circle', tone: 'var(--color-danger)' },
};

export function stateTypeInfo(type: StateType): StateTypeInfo {
  return STATE_TYPES[type] ?? { label: type, hint: '', icon: 'info', tone: 'var(--chart-6)' };
}
