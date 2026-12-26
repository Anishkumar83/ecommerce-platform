import { Component, output } from '@angular/core';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';
import { StateType } from '../../../models/workflow.models';
import { STATE_TYPES } from '../state-types';

@Component({
  selector: 'app-state-palette',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="head">
      <h2>Add a state</h2>
      <button type="button" class="btn-icon" (click)="collapse.emit()" aria-label="Hide the state list" title="Hide (Ctrl+B)">
        <app-icon name="chevron-left" />
      </button>
    </div>
    @for (item of items; track item.type) {
      <button type="button" class="item" [title]="item.hint" (click)="addState.emit(item.type)">
        <app-icon [name]="item.icon" [style.color]="item.tone" />
        <span class="state-card-title">{{ item.label }}</span>
      </button>
    }
    <p class="tip">To connect two states, drag from the dot under one onto the other.</p>
  `,
  styles: [
    `
      :host { display: block; width: 184px; flex: none; overflow-y: auto; border-right: 1px solid var(--border-default); background: var(--bg-surface); }
      :host(.collapsed) { display: none; }
      .head { display: flex; align-items: center; justify-content: space-between; padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4); }
      h2 { font-size: var(--font-size-sm); }
      .item { display: flex; align-items: center; gap: 10px; width: 100%; height: 36px; padding: 0 var(--space-4); border: 0; background: none; color: var(--text-primary); font: inherit; text-align: left; cursor: pointer; }
      .item:hover { background: var(--bg-surface-hover); }
      .item:focus-visible { box-shadow: inset 0 0 0 2px var(--border-focus); }
      .tip { margin: var(--space-3) var(--space-4); padding-top: var(--space-3); border-top: 1px solid var(--border-subtle); font-size: var(--font-size-xs); color: var(--text-muted); }
    `,
  ],
})
export class StatePaletteComponent {
  readonly addState = output<StateType>();
  readonly collapse = output<void>();

  readonly items = (Object.keys(STATE_TYPES) as StateType[]).map(type => ({ type, ...STATE_TYPES[type] }));
}
