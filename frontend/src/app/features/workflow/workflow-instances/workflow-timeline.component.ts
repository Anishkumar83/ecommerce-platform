import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

export interface TimelineItem {
  title: string;
  detail?: string;
  time?: string;
  /** Shown in full under the item, for failures. */
  error?: string;
  tone?: 'default' | 'success' | 'danger';
}

@Component({
  selector: 'app-workflow-timeline',
  standalone: true,
  imports: [DatePipe],
  template: `
    <ol>
      @for (item of items(); track $index) {
        <li [class]="item.tone ?? 'default'">
          <span class="cell-main">{{ item.title }}</span>
          @if (item.detail) {
            <span class="cell-sub">{{ item.detail }}</span>
          }
          @if (item.time) {
            <time class="cell-sub" [attr.datetime]="item.time">{{ item.time | date: 'd MMM y, HH:mm:ss' }}</time>
          }
          @if (item.error) {
            <span class="form-error">{{ item.error }}</span>
          }
        </li>
      }
    </ol>
  `,
  styles: [
    `
      ol { list-style: none; margin: 0; padding: 0; }
      li { position: relative; padding: 0 0 var(--space-5) var(--space-6); overflow-wrap: anywhere; }
      li:last-child { padding-bottom: 0; }
      li::before { content: ''; position: absolute; left: 0; top: 5px; width: 11px; height: 11px; border: 2px solid var(--border-strong); border-radius: 50%; background: var(--bg-surface); }
      li:not(:last-child)::after { content: ''; position: absolute; left: 5px; top: 20px; bottom: 0; width: 1px; background: var(--border-default); }
      li.success::before { border-color: var(--color-success); background: var(--color-success); }
      li.danger::before { border-color: var(--color-danger); background: var(--color-danger); }
    `,
  ],
})
export class WorkflowTimelineComponent {
  readonly items = input.required<TimelineItem[]>();
}
