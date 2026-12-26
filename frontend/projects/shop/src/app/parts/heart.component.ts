import { Component, computed, inject, input } from '@angular/core';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { SavedService } from '../core/saved.service';

/** Saves a product for later. Filling the heart sends out a small burst. */
@Component({
  selector: 'shop-heart',
  imports: [IconComponent],
  template: `
    <button type="button" class="round" [class.on]="on()" [attr.aria-pressed]="on()" [attr.aria-label]="'Save ' + name()" (click)="saved.toggle(id())">
      <app-icon name="heart" [size]="20" />
      @if (on()) { <i aria-hidden="true"></i> }
    </button>
  `,
  styles: [
    `
      :host { display: inline-block; }
      app-icon { transition: scale 300ms var(--swift); }
      .on { color: var(--color-primary); }
      .on app-icon { animation: beat 520ms var(--swift); }
      .on ::ng-deep path { fill: currentColor; }
      i { position: absolute; inset: 50% auto auto 50%; width: 5px; height: 5px; border-radius: 50%; color: var(--color-primary); opacity: 0; animation: burst 560ms ease-out; }
      @keyframes beat { 30% { scale: 0.6; } 60% { scale: 1.35; } }
      @keyframes burst {
        0% { opacity: 1; box-shadow: 0 0, 0 0, 0 0, 0 0, 0 0, 0 0, 0 0, 0 0; }
        100% { opacity: 0; box-shadow: 0 -34px, 24px -24px #7fa8d8, 34px 0, 24px 24px #7fa8d8, 0 34px, -24px 24px #7fa8d8, -34px 0, -24px -24px #7fa8d8; }
      }
    `,
  ],
})
export class HeartComponent {
  readonly saved = inject(SavedService);
  readonly id = input.required<string>();
  readonly name = input.required<string>();
  readonly on = computed(() => this.saved.has(this.id()));
}
