import { Component, computed, input } from '@angular/core';
import { avatarHue, initialsOf } from './initials';

/** Initials in a coloured tile. Round for people, squared for organizations. The name must be next to it. */
@Component({
  selector: 'app-avatar',
  standalone: true,
  host: {
    'aria-hidden': 'true',
    '[class.squared]': 'squared()',
    '[style.--size.px]': 'size()',
    '[style.background]': 'background()',
  },
  template: `{{ initials() }}`,
  styles: [
    `
      :host {
        display: inline-grid;
        flex: none;
        place-items: center;
        width: var(--size);
        height: var(--size);
        border-radius: 50%;
        color: #fff;
        font-size: calc(var(--size) * 0.38);
        font-weight: 650;
        font-stretch: 92%;
        line-height: 1;
        letter-spacing: 0.01em;
        user-select: none;
        transition: transform var(--transition-spring), box-shadow var(--transition-normal);
      }
      :host(.squared) { border-radius: 28%; }
      :host-context(tr:hover), :host-context(.person:hover), :host-context(.row-list > a:hover) {
        transform: scale(1.08) rotate(-3deg);
      }
    `,
  ],
})
export class AvatarComponent {
  readonly name = input.required<string | null | undefined>();
  readonly size = input<number>(34);
  readonly squared = input<boolean>(false);
  readonly initials = computed(() => initialsOf(this.name()));
  readonly background = computed(() => `var(--avatar-${avatarHue(this.name())})`);
}
