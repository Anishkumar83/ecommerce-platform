import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (lines() > 1) {
      <div class="skeleton-lines" [style.gap]="gap()">
        @for (i of lineArray; track i) {
          <div
            class="skeleton-box"
            [style.width]="i === lineArray.length - 1 ? '60%' : '100%'"
            [style.height]="height()"
            [style.borderRadius]="radius()"
          ></div>
        }
      </div>
    } @else {
      <div
        class="skeleton-box"
        [style.width]="width()"
        [style.height]="height()"
        [style.borderRadius]="shape() === 'circle' ? '50%' : radius()"
      ></div>
    }
  `,
  styles: [`
    :host {
      display: inline-block;
      width: 100%;
    }

    .skeleton-lines {
      display: flex;
      flex-direction: column;
      width: 100%;
    }
  `]
})
export class SkeletonComponent {
  readonly width = input<string>('100%');
  readonly height = input<string>('1rem');
  readonly radius = input<string>('var(--radius-sm)');
  readonly shape = input<'rect' | 'circle'>('rect');
  readonly lines = input<number>(1);
  readonly gap = input<string>('8px');

  get lineArray(): number[] {
    return Array.from({ length: this.lines() }, (_, i) => i);
  }
}
