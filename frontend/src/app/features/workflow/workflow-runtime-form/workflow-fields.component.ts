import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FieldConfig } from '../models/workflow.models';

type FormValues = Record<string, any>;

/** The input fields of one workflow state. Used by the runtime form and the simulator. */
@Component({
  selector: 'app-workflow-fields',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="form-fields">
      @for (field of fields(); track field.fieldCode) {
        @let id = 'wf-' + field.fieldCode;
        @let value = data()[field.fieldCode];
        @let error = shownErrors()[field.fieldCode];
        <div class="form-group" [class.field-wide]="isWide(field)">
          @if (field.fieldType === 'RADIO') {
            <span class="form-label" [id]="id + '-label'"
              >{{ field.fieldName }}@if (field.required) {<span class="required">*</span>}</span
            >
          } @else {
            <label class="form-label" [for]="id"
              >{{ field.fieldName }}@if (field.required) {<span class="required">*</span>}</label
            >
          }

          @switch (field.fieldType) {
            @case ('SELECT') {
              <select
                class="form-control form-select"
                [id]="id"
                [class.is-invalid]="error"
                [ngModel]="value ?? ''"
                (ngModelChange)="set(field, $event)"
                (blur)="touch(field)"
                [disabled]="!!field.readOnly"
                [attr.aria-invalid]="!!error"
                [attr.aria-describedby]="id + '-help'"
              >
                <option value="">Select an option</option>
                @for (opt of field.options ?? []; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            }
            @case ('RADIO') {
              <div class="options" role="radiogroup" [attr.aria-labelledby]="id + '-label'">
                @for (opt of field.options ?? []; track opt.value) {
                  <label class="choice">
                    <input
                      type="radio"
                      [name]="id"
                      [value]="opt.value"
                      [checked]="value === opt.value"
                      [disabled]="!!field.readOnly"
                      (change)="set(field, opt.value)"
                    />
                    <span>
                      {{ opt.label }}
                      @if (opt.description) {
                        <span class="cell-sub">{{ opt.description }}</span>
                      }
                    </span>
                  </label>
                }
              </div>
            }
            @case ('CHECKBOX') {
              <label class="choice">
                <input
                  type="checkbox"
                  [id]="id"
                  [ngModel]="!!value"
                  (ngModelChange)="set(field, $event)"
                  [disabled]="!!field.readOnly"
                  [attr.aria-invalid]="!!error"
                  [attr.aria-describedby]="id + '-help'"
                />
                <span>{{ field.placeholder || 'Confirmed' }}</span>
              </label>
            }
            @case ('TEXTAREA') {
              <textarea
                class="form-control"
                rows="3"
                [id]="id"
                [class.is-invalid]="error"
                [ngModel]="value"
                (ngModelChange)="set(field, $event)"
                (blur)="touch(field)"
                [placeholder]="field.placeholder || ''"
                [readonly]="field.readOnly"
                [attr.aria-invalid]="!!error"
                [attr.aria-describedby]="id + '-help'"
              ></textarea>
            }
            @case ('JSON') {
              <textarea
                class="form-control font-mono"
                rows="5"
                [id]="id"
                [class.is-invalid]="error"
                [value]="jsonText(value)"
                (change)="setJson(field, $any($event.target).value)"
                (blur)="touch(field)"
                [placeholder]="field.placeholder || ''"
                [readonly]="field.readOnly"
                [attr.aria-invalid]="!!error"
                [attr.aria-describedby]="id + '-help'"
              ></textarea>
            }
            @case ('NUMBER') {
              <input
                type="number"
                class="form-control"
                [id]="id"
                [class.is-invalid]="error"
                [ngModel]="value"
                (ngModelChange)="set(field, $event)"
                (blur)="touch(field)"
                [placeholder]="field.placeholder || ''"
                [readonly]="field.readOnly"
                [attr.aria-invalid]="!!error"
                [attr.aria-describedby]="id + '-help'"
              />
            }
            @case ('FILE_UPLOAD') {
              <input class="form-control" [id]="id" disabled value="File upload is not available here yet" />
            }
            @default {
              <input
                class="form-control"
                [type]="inputType(field)"
                [id]="id"
                [class.is-invalid]="error"
                [ngModel]="value"
                (ngModelChange)="set(field, $event)"
                (blur)="touch(field)"
                [placeholder]="field.placeholder || ''"
                [readonly]="field.readOnly"
                [attr.aria-invalid]="!!error"
                [attr.aria-describedby]="id + '-help'"
              />
            }
          }

          @if (error) {
            <span class="form-error" [id]="id + '-help'">{{ error }}</span>
          } @else if (field.tooltip) {
            <span class="form-hint" [id]="id + '-help'">{{ field.tooltip }}</span>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .options { display: grid; gap: var(--space-2); }
      /* The form also sits in drawers, so columns follow its own width */
      @container (max-width: 560px) { .form-fields { grid-template-columns: minmax(0, 1fr); } }
    `,
  ],
})
export class WorkflowFieldsComponent {
  readonly fields = input.required<FieldConfig[]>();
  readonly data = input.required<FormValues>();
  /** Messages from the server, by field code. */
  readonly errors = input<Record<string, string>>({});
  /** The simulator accepts incomplete input, so it turns checks off. */
  readonly checked = input<boolean>(true);
  readonly dataChange = output<FormValues>();

  private readonly touched = signal<ReadonlySet<string>>(new Set());

  private readonly invalid = computed<Record<string, string>>(() => {
    const result: Record<string, string> = {};
    if (!this.checked()) return result;
    for (const field of this.fields()) {
      const message = this.check(field, this.data()[field.fieldCode]);
      if (message) result[field.fieldCode] = message;
    }
    return result;
  });

  readonly shownErrors = computed<Record<string, string>>(() => {
    const shown = { ...this.errors() };
    for (const [code, message] of Object.entries(this.invalid())) {
      if (this.touched().has(code)) shown[code] = message;
    }
    return shown;
  });

  /** Shows every problem. True when the fields can be submitted. */
  validate(): boolean {
    this.touched.set(new Set(this.fields().map((f) => f.fieldCode)));
    return Object.keys(this.invalid()).length === 0;
  }

  reset(): void {
    this.touched.set(new Set());
  }

  set(field: FieldConfig, value: unknown): void {
    this.dataChange.emit({ ...this.data(), [field.fieldCode]: value });
  }

  setJson(field: FieldConfig, text: string): void {
    let value: unknown = text;
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed !== 'string') value = parsed;
    } catch {
      // Kept as typed. check() reports it.
    }
    this.set(field, value);
  }

  jsonText(value: unknown): string {
    if (value === undefined || value === null) return '';
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }

  touch(field: FieldConfig): void {
    this.touched.update((codes) => new Set(codes).add(field.fieldCode));
  }

  isWide(field: FieldConfig): boolean {
    return ['TEXTAREA', 'JSON', 'RADIO', 'CHECKBOX'].includes(field.fieldType);
  }

  inputType(field: FieldConfig): string {
    switch (field.fieldType) {
      case 'EMAIL':
        return 'email';
      case 'PHONE':
        return 'tel';
      case 'DATE':
        return 'date';
      default:
        return 'text';
    }
  }

  /** Same rules as the workflow service, so nothing it accepts is blocked here. */
  private check(field: FieldConfig, value: unknown): string | null {
    const name = field.fieldName;
    if (value === undefined || value === null || String(value).trim() === '') {
      if (!field.required || field.fieldType === 'FILE_UPLOAD') return null;
      if (field.fieldType === 'CHECKBOX') return 'Tick this to continue.';
      return field.fieldType === 'SELECT' || field.fieldType === 'RADIO'
        ? `Choose an option for ${name}.`
        : `Enter a value for ${name}.`;
    }
    if (field.fieldType === 'JSON' && typeof value === 'string') {
      try {
        JSON.parse(value);
      } catch {
        return 'Enter valid JSON.';
      }
    }
    const pattern = field.validation?.pattern;
    if (pattern) {
      try {
        if (!new RegExp(`^(?:${pattern})$`).test(String(value))) {
          return field.validation?.customErrorMessage || `${name} is not in the expected format.`;
        }
      } catch {
        // Not a valid pattern in the browser. The server decides.
      }
    }
    return null;
  }
}
