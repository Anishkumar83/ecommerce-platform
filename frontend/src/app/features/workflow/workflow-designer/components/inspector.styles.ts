/** Shared by the state and transition inspectors. */
export const INSPECTOR_STYLES = `
  :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
  .head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-2); padding: var(--space-3) var(--space-2) var(--space-3) var(--space-4); border-bottom: 1px solid var(--border-default); }
  .head > div { min-width: 0; }
  .head h2 { font-size: var(--font-size-md); overflow-wrap: anywhere; }
  .kind { display: flex; align-items: center; gap: 6px; margin: 0 0 2px; font-size: var(--font-size-xs); color: var(--text-muted); }
  .head .ref { overflow-wrap: anywhere; font-size: var(--font-size-xs); }
  .body { flex: 1; min-height: 0; min-width: 0; margin: 0; padding: 0; border: 0; overflow-y: auto; }
  .fields { display: flex; flex-direction: column; gap: var(--space-4); padding: var(--space-4); }
  details { border-top: 1px solid var(--border-subtle); }
  summary { display: flex; align-items: center; gap: var(--space-2); min-height: 44px; padding: 0 var(--space-4); font-weight: 600; list-style: none; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary:hover { background: var(--bg-surface-hover); }
  summary:focus-visible { box-shadow: inset 0 0 0 2px var(--border-focus); }
  summary > app-icon:first-child { color: var(--text-muted); transition: transform var(--transition-fast); }
  details[open] > summary > app-icon:first-child { transform: rotate(90deg); }
  .count { margin-left: auto; font-weight: 400; font-size: var(--font-size-sm); color: var(--text-muted); }
  details details { margin: 0 0 0 var(--space-4); }
  details details summary { min-height: 40px; padding-left: 0; font-weight: 500; }
  details details .fields { padding: var(--space-2) var(--space-4) var(--space-4) 0; }
  .label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .note { margin: 0; padding: 0 var(--space-4) var(--space-3); font-size: var(--font-size-sm); color: var(--text-muted); }
  .add { margin: var(--space-2) var(--space-4) var(--space-3); }
  .form-control.font-mono { font-family: var(--font-mono); font-size: var(--font-size-sm); }
  .check { display: flex; align-items: center; gap: var(--space-2); cursor: pointer; }
  .link { display: flex; align-items: center; gap: var(--space-2); width: 100%; min-height: 36px; padding: 0 var(--space-4); border: 0; background: none; color: var(--text-primary); font: inherit; text-align: left; cursor: pointer; }
  .link:hover { background: var(--bg-surface-hover); }
  .link .count { flex: none; }
  .foot { display: flex; gap: var(--space-2); padding: var(--space-3) var(--space-4); border-top: 1px solid var(--border-default); }
`;
