import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ICONS, IconName } from './icon.data';

/** `<app-icon name="users" />`. Decorative: label the button or link around it. */
@Component({
  selector: 'app-icon',
  standalone: true,
  host: { 'aria-hidden': 'true', '[style.width.px]': 'size()', '[style.height.px]': 'size()' },
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    [innerHTML]="shapes()"
  ></svg>`,
  styles: [
    `
      :host {
        display: inline-flex;
        flex: none;
      }
      svg {
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class IconComponent {
  private readonly sanitizer = inject(DomSanitizer);
  readonly name = input.required<IconName | string>();
  readonly size = input<number>(16);
  // Safe to bypass: the markup only ever comes from the ICONS constant.
  readonly shapes = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(ICONS[this.name() as IconName] ?? ICONS.info),
  );
}
