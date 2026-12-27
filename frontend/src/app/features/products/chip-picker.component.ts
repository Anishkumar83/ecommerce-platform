import { Component, input, output } from '@angular/core';
import { IconComponent } from '../../shared/components/icon/icon.component';

export interface Chip {
  referenceId: string;
  name: string;
  colorHex?: string | null;
}

let groups = 0;

/** Choices as chips, with a swatch where there is a colour. Real radios or checkboxes underneath, so the keyboard works. */
@Component({
  selector: 'app-chip-picker',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="chips" [attr.role]="multiple() ? 'group' : 'radiogroup'" [attr.aria-label]="label() + (required() ? ', required' : '')">
      @for (chip of chips(); track chip.referenceId) {
        <label class="chip" [class.on]="isOn(chip)" [style.animationDelay.ms]="$index < 12 ? $index * 18 : 216">
          <input
            class="sr-only"
            [attr.type]="multiple() ? 'checkbox' : 'radio'"
            [attr.name]="group"
            [checked]="isOn(chip)"
            (change)="pick(chip)"
          />
          @if (chip.colorHex) {
            <span class="swatch" [style.backgroundColor]="chip.colorHex" aria-hidden="true"></span>
          }
          {{ chip.name }}
          <span class="tick" aria-hidden="true"><app-icon name="check" [size]="11" /></span>
        </label>
      }
    </div>
  `,
  styles: [
    `
      .chips { display: flex; flex-wrap: wrap; gap: var(--space-2); }
      .chip {
        position: relative; display: inline-flex; align-items: center; gap: var(--space-2); min-height: 34px; padding: 4px 14px;
        border: 1px solid var(--border-strong); border-radius: var(--radius-full); background: var(--bg-surface); color: var(--text-primary);
        cursor: pointer; user-select: none; animation: riseIn 260ms var(--ease-out) backwards;
        transition: background var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast), transform var(--transition-spring), box-shadow var(--transition-normal);
      }
      .chip:has(.swatch) { padding-left: 7px; }
      .chip:hover { border-color: var(--color-primary); transform: translateY(-1px); box-shadow: var(--shadow-md); }
      .chip:active { transform: scale(0.96); }
      .chip:has(input:focus-visible) { box-shadow: var(--focus-ring); }
      .chip.on { border-color: var(--color-primary); background: var(--color-primary-light); color: var(--color-primary); }
      .swatch { width: 20px; height: 20px; border: 1px solid var(--border-hover); border-radius: 50%; transition: transform var(--transition-spring); }
      .chip:hover .swatch, .chip.on .swatch { transform: scale(1.12); }
      .tick {
        position: absolute; top: -5px; right: -3px; display: grid; place-items: center; width: 17px; height: 17px; border-radius: 50%;
        background: var(--color-primary); color: var(--on-primary); transform: scale(0); transition: transform var(--transition-spring);
      }
      .chip.on .tick { transform: none; }
    `,
  ],
})
export class ChipPickerComponent {
  readonly chips = input.required<Chip[]>();
  readonly selected = input<string[]>([]);
  readonly multiple = input(false);
  readonly label = input.required<string>();
  readonly required = input(false);
  readonly selectedChange = output<string[]>();
  readonly group = `chips-${++groups}`;

  isOn(chip: Chip): boolean {
    return this.selected().includes(chip.referenceId);
  }

  pick(chip: Chip): void {
    const id = chip.referenceId;
    if (!this.multiple()) this.selectedChange.emit([id]);
    else this.selectedChange.emit(this.isOn(chip) ? this.selected().filter((s) => s !== id) : [...this.selected(), id]);
  }
}
