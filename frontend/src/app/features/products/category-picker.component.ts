import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { ProductCategory } from '../../core/models/product.models';
import { categoryTree, pathOf } from './catalogue';
import { ChipPickerComponent } from './chip-picker.component';

/** Men first, then Shirts. Emits '' while a main category still needs its subcategory. */
@Component({
  selector: 'app-category-picker',
  standalone: true,
  imports: [ChipPickerComponent],
  template: `
    <fieldset class="step" [class.is-invalid]="invalid()" [attr.tabindex]="invalid() ? -1 : null">
      <legend class="form-label">
        Category<span class="required">*</span>
        @if (path()) {
          <span class="answer">{{ path() }}</span>
        }
      </legend>
      <app-chip-picker label="Category" [chips]="mains()" [selected]="[main()]" (selectedChange)="pickMain($event[0])" />
      @if (subs().length) {
        @for (id of [main()]; track id) {
          <div class="subs">
            <span class="form-hint">{{ staysInMain() ? 'It sits directly in ' + mainName() + '. Move it to a subcategory if one fits.' : 'What kind? Choose one.' }}</span>
            <app-chip-picker [label]="'Subcategory of ' + mainName()" [chips]="subs()" [selected]="[value()]" (selectedChange)="valueChange.emit($event[0])" />
          </div>
        }
      }
      @if (invalid()) {
        <span class="form-error">{{ main() ? 'Choose what kind of ' + mainName() + ' it is.' : 'Choose a category.' }}</span>
      }
    </fieldset>
  `,
  styles: [
    `
      .step { display: flex; flex-direction: column; gap: var(--space-2); min-width: 0; margin: 0; padding: 0; border: 0; outline: none; }
      legend { margin-bottom: var(--space-2); padding: 0; }
      .answer { margin-left: var(--space-2); font-weight: 400; color: var(--text-muted); }
      .subs {
        display: flex; flex-direction: column; gap: var(--space-2); margin-top: var(--space-1); padding: var(--space-3) var(--space-4);
        border-left: 3px solid var(--color-primary); border-radius: 0 var(--radius-md) var(--radius-md) 0; background: var(--bg-subtle);
        animation: riseIn 260ms var(--ease-out) backwards;
      }
    `,
  ],
})
export class CategoryPickerComponent {
  readonly categories = input.required<ProductCategory[]>();
  readonly value = input('');
  /** Where the product is now. It may stay there, even in a retired or a main category. */
  readonly current = input('');
  readonly invalid = input(false);
  readonly valueChange = output<string>();

  private readonly tree = computed(() => categoryTree(this.categories()));

  /** The main category in view. It outlives an empty value, which means "subcategory still missing". */
  readonly main = linkedSignal<{ tree: ReturnType<typeof categoryTree>; value: string }, string>({
    source: () => ({ tree: this.tree(), value: this.value() }),
    computation: ({ tree, value }, previous) =>
      value
        ? (tree.find((b) => b.category.referenceId === value || b.children.some((c) => c.referenceId === value))?.category.referenceId ?? '')
        : (previous?.value ?? ''),
  });

  private readonly branch = computed(() => this.tree().find((b) => b.category.referenceId === this.main()));
  readonly mainName = computed(() => this.branch()?.category.name ?? '');
  readonly staysInMain = computed(() => !!this.value() && this.value() === this.main());

  readonly mains = computed(() =>
    this.tree()
      .filter(
        ({ category, children }) =>
          (category.activeCode === 'ACTV' && (!children.length || children.some((c) => c.activeCode === 'ACTV'))) ||
          [category, ...children].some((c) => c.referenceId === this.current()),
      )
      .map((b) => b.category),
  );
  readonly subs = computed(() => {
    const { category, children } = this.branch() ?? {};
    return (children ?? []).filter((c) => (c.activeCode === 'ACTV' && category!.activeCode === 'ACTV') || c.referenceId === this.current());
  });

  readonly path = computed(() => {
    const sub = this.branch()?.children.find((c) => c.referenceId === this.value());
    return sub ? pathOf(sub.name, this.mainName()) : this.staysInMain() ? this.mainName() : '';
  });

  pickMain(id: string): void {
    this.main.set(id);
    const hasSubcategories = !!this.tree().find((b) => b.category.referenceId === id)?.children.length;
    this.valueChange.emit(hasSubcategories && id !== this.current() ? '' : id);
  }
}
