import { Component, computed, effect, ElementRef, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Attribute } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

interface Row {
  key: number;
  referenceId?: string;
  name: string;
  colorHex: string | null;
  inUse: boolean;
}

/** Edits one detail and its choices. `attribute` is 'new' for a new one. */
@Component({
  selector: 'app-attribute-drawer',
  standalone: true,
  imports: [ReactiveFormsModule, DrawerComponent, IconComponent],
  template: `
    <app-drawer [isOpen]="!!attribute()" [title]="editing() ? 'Edit detail' : 'Add detail'" width="520px" (close)="closed.emit()">
      <form id="attributeForm" class="flex flex-col gap-5" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="pair">
          <div class="form-group">
            <label for="attributeName" class="form-label">Name<span class="required">*</span></label>
            <input id="attributeName" class="form-control" maxlength="100" formControlName="name" placeholder="Fabric" [class.is-invalid]="nameInvalid()" />
            @if (nameInvalid()) {
              <span class="form-error">Enter a name.</span>
            }
          </div>
          <div class="form-group">
            <label for="attributeOrder" class="form-label">Position</label>
            <input id="attributeOrder" type="number" step="1" class="form-control" formControlName="sortOrder" />
          </div>
        </div>
        <fieldset class="how">
          <legend class="form-label">A product has</legend>
          <label class="choice"><input type="radio" formControlName="multiple" [value]="false" /><span><span class="cell-main">One of the choices</span><span class="cell-sub">Such as a pattern</span></span></label>
          <label class="choice"><input type="radio" formControlName="multiple" [value]="true" /><span><span class="cell-main">One or more</span><span class="cell-sub">Such as colours</span></span></label>
        </fieldset>

        <section aria-labelledby="choicesHeading">
          <div class="flex items-center justify-between gap-3">
            <h3 id="choicesHeading">Choices<span class="required">*</span></h3>
            <label class="colours"><input type="checkbox" formControlName="hasColours" />Show a colour with each</label>
          </div>
          @if (rows().length) {
            <ul>
              @for (row of rows(); track row.key; let i = $index) {
                <li [class.off]="!row.inUse">
                  @if (form.controls.hasColours.value) {
                    <span class="swatch" [class.none]="!row.colorHex" [style.backgroundColor]="row.colorHex">
                      <input type="color" [value]="row.colorHex ?? '#ffffff'" [attr.aria-label]="'Colour of ' + (row.name || 'this choice')" (input)="change(row, { colorHex: $any($event.target).value })" />
                    </span>
                  }
                  <input
                    class="form-control"
                    maxlength="100"
                    [value]="row.name"
                    [class.is-invalid]="problemOf(row)"
                    [attr.aria-label]="'Name of choice ' + (i + 1)"
                    (input)="change(row, { name: $any($event.target).value })"
                    (keydown.enter)="$event.preventDefault()"
                  />
                  <button type="button" class="btn-icon" [id]="'up-' + row.key" [disabled]="i === 0" [attr.aria-label]="'Move ' + row.name + ' up'" (click)="move(i, -1)"><app-icon name="arrow-up" /></button>
                  <button type="button" class="btn-icon" [id]="'down-' + row.key" [disabled]="i === rows().length - 1" [attr.aria-label]="'Move ' + row.name + ' down'" (click)="move(i, 1)"><app-icon name="arrow-down" /></button>
                  @if (row.referenceId) {
                    <button type="button" class="btn btn-ghost btn-sm switch" [attr.aria-label]="(row.inUse ? 'Retire ' : 'Use ') + row.name" (click)="change(row, { inUse: !row.inUse })">{{ row.inUse ? 'Retire' : 'Use again' }}</button>
                  } @else {
                    <button type="button" class="btn btn-ghost btn-sm switch" [attr.aria-label]="'Remove ' + row.name" (click)="remove(row)">Remove</button>
                  }
                  @if (problemOf(row); as problem) {
                    <span class="form-error problem">{{ problem }}</span>
                  }
                </li>
              }
            </ul>
          }
          <div class="add">
            <input #newOption class="form-control" maxlength="500" aria-label="New choice" placeholder="Cotton, Linen, Wool" (keydown.enter)="$event.preventDefault(); add()" />
            <button type="button" class="btn btn-secondary" (click)="add()"><app-icon name="plus" />Add</button>
          </div>
          @if (submitted() && !rows().length) {
            <span class="form-error" role="alert">Add at least one choice.</span>
          } @else {
            <span class="form-hint">Press Enter to add. Separate several with commas. Retired choices stay on products that have them.</span>
          }
        </section>

        @if (editing()) {
          <label class="choice">
            <input type="checkbox" formControlName="inUse" />
            <span>
              <span class="cell-main">In use</span>
              <span class="cell-sub">Sellers cannot choose a retired detail, and it is no longer a filter in the shop.</span>
            </span>
          </label>
        }
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancel</button>
        <button type="submit" form="attributeForm" class="btn btn-primary" [disabled]="saving()">Save detail</button>
      </ng-container>
    </app-drawer>
  `,
  styles: [
    `
      .pair { display: grid; grid-template-columns: minmax(0, 1fr) 110px; gap: var(--space-4); align-items: start; }
      .how { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2); margin: 0; padding: 0; border: 0; }
      .how legend { margin-bottom: 6px; padding: 0; }
      .required { margin-left: 2px; color: var(--color-danger); }
      .colours { display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-size-sm); cursor: pointer; }
      ul { margin: var(--space-3) 0 0; padding: 0; list-style: none; }
      li { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1); padding: 3px 0; animation: riseIn 220ms var(--ease-out); }
      li .form-control { flex: 1 1 120px; width: auto; min-width: 0; margin-right: var(--space-1); }
      .off .form-control { color: var(--text-muted); text-decoration: line-through; }
      .off .swatch { opacity: 0.5; }
      .switch { width: 82px; }
      .problem { flex-basis: 100%; }
      .swatch { position: relative; flex: none; width: 28px; height: 28px; margin-right: var(--space-1); border: 1px solid var(--border-hover); border-radius: 50%; overflow: hidden; transition: transform var(--transition-spring); }
      .swatch:hover { transform: scale(1.12); }
      .swatch.none { border-style: dashed; }
      .swatch:focus-within { box-shadow: var(--focus-ring); }
      .swatch input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
      .add { display: flex; gap: var(--space-2); margin: var(--space-2) 0 6px; }
    `,
  ],
})
export class AttributeDrawerComponent {
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);

  readonly attribute = input<Attribute | 'new' | null>(null);
  /** Position offered to a new detail. */
  readonly nextPosition = input(1);
  readonly closed = output<void>();
  readonly saved = output<Attribute>();

  readonly saving = signal(false);
  readonly submitted = signal(false);
  readonly rows = signal<Row[]>([]);
  private readonly newOption = viewChild<ElementRef<HTMLInputElement>>('newOption');
  private key = 0;

  readonly editing = computed(() => {
    const attribute = this.attribute();
    return attribute === 'new' ? null : attribute;
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    multiple: [false],
    sortOrder: [0],
    hasColours: [false],
    inUse: [true],
  });

  constructor() {
    effect(() => {
      if (this.attribute()) untracked(() => this.reset());
    });
  }

  private reset(): void {
    const attribute = this.editing();
    this.submitted.set(false);
    this.rows.set((attribute?.options ?? []).map((o) => ({ key: ++this.key, referenceId: o.referenceId, name: o.name, colorHex: o.colorHex, inUse: o.activeCode === 'ACTV' })));
    this.form.reset({
      name: attribute?.name ?? '',
      multiple: attribute?.multiple ?? false,
      sortOrder: attribute?.sortOrder ?? this.nextPosition(),
      hasColours: !!attribute?.options.some((o) => o.colorHex),
      inUse: attribute?.activeCode !== 'INACTV',
    });
  }

  nameInvalid(): boolean {
    return this.form.controls.name.invalid && this.form.controls.name.touched;
  }

  change(row: Row, change: Partial<Row>): void {
    this.rows.update((rows) => rows.map((r) => (r.key === row.key ? { ...r, ...change } : r)));
  }

  remove(row: Row): void {
    this.rows.update((rows) => rows.filter((r) => r.key !== row.key));
  }

  move(index: number, by: 1 | -1): void {
    const rows = [...this.rows()];
    const [row] = rows.splice(index, 1);
    rows.splice(index + by, 0, row);
    this.rows.set(rows);
    // The row has moved in the page, which drops the focus. At either end the other arrow takes over.
    setTimeout(() => {
      const buttons = [by === 1 ? 'down-' : 'up-', by === 1 ? 'up-' : 'down-'].map((id) => document.getElementById(id + row.key) as HTMLButtonElement | null);
      buttons.find((b) => b && !b.disabled)?.focus();
    });
  }

  add(): void {
    const input = this.newOption()?.nativeElement;
    if (!input) return;
    const known = new Set(this.rows().map((r) => normal(r.name)));
    const names = input.value.split(',').map((n) => n.trim().slice(0, 100));
    for (const name of names) {
      if (!name || known.has(normal(name))) continue;
      known.add(normal(name));
      this.rows.update((rows) => [...rows, { key: ++this.key, name, colorHex: null, inUse: true }]);
    }
    input.value = '';
  }

  problemOf(row: Row): string {
    if (!row.name.trim()) return this.submitted() ? 'Enter a name.' : '';
    return this.rows().some((r) => r.key !== row.key && normal(r.name) === normal(row.name)) ? 'Another choice has this name.' : '';
  }

  save(): void {
    // Something typed but not added yet was meant to be there.
    this.add();
    this.submitted.set(true);
    if (this.form.invalid || !this.rows().length || this.rows().some((r) => this.problemOf(r))) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const attribute = this.editing();
    this.saving.set(true);
    this.productService
      .saveAttribute({
        referenceId: attribute?.referenceId,
        version: attribute?.version,
        name: value.name.trim(),
        multiple: value.multiple,
        sortOrder: value.sortOrder ?? 0,
        activeCode: value.inUse ? 'ACTV' : 'INACTV',
        options: this.rows().map((r) => ({
          referenceId: r.referenceId,
          name: r.name.trim(),
          colorHex: value.hasColours ? r.colorHex : null,
          activeCode: r.inUse ? 'ACTV' : 'INACTV',
        })),
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.notification.success(`${res.data.name} saved`);
          this.saved.emit(res.data);
        },
        error: (err) => {
          this.saving.set(false);
          this.notification.error(err?.error?.message || 'The detail could not be saved');
        },
      });
  }
}

const normal = (name: string) => name.trim().toLowerCase();
