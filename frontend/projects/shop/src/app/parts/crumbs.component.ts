import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** The way back up. The last step is the page itself, unless `linked`. */
@Component({
  selector: 'shop-crumbs',
  imports: [RouterLink],
  template: `
    <nav aria-label="Breadcrumb">
      <ol>
        <li><a routerLink="/search">Everything</a></li>
        @for (step of path(); track step.referenceId) {
          <li>
            @if ($last && !linked()) { <span aria-current="page">{{ step.name }}</span> } @else { <a routerLink="/search" [queryParams]="{ category: step.referenceId }">{{ step.name }}</a> }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: [
    `
      ol { list-style: none; display: flex; flex-wrap: wrap; margin: 0; padding: 0; font-size: var(--font-size-md); }
      li + li::before { content: ''; display: inline-block; width: 18px; height: 1px; margin-inline: var(--space-3); background: var(--border-strong); vertical-align: middle; }
      a { display: inline-block; padding-block: 6px; color: var(--text-secondary); background: linear-gradient(currentColor, currentColor) 0 calc(100% - 4px) / 0 1px no-repeat; transition: background-size 420ms var(--swift), color 200ms; }
      a:hover { color: var(--color-primary); background-size: 100% 1px; }
      span { display: inline-block; padding-block: 6px; color: var(--text-primary); font-weight: 550; }
    `,
  ],
})
export class CrumbsComponent {
  readonly path = input.required<{ referenceId: string; name: string }[]>();
  readonly linked = input(false);
}
