import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../shared/components/filter-bar/filter-bar.component';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BarListComponent } from '../../shared/components/charts/bar-list.component';
import { ChartSlice, DonutChartComponent } from '../../shared/components/charts/donut-chart.component';
import { TrendChartComponent } from '../../shared/components/charts/trend-chart.component';
import { DashHeroComponent } from '../../shared/components/dashboard/dash-hero.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../shared/pipes/label.pipe';

export type PreviewRow = Record<string, string | number>;

export interface PreviewColumn extends Omit<TableColumn, 'type' | 'sortable'> {
  kind?: 'name' | 'ref' | 'tag' | 'money' | 'date' | 'status';
  /** For `name`: the key shown on the second line. */
  subKey?: string;
  /** For `name`: the second line is a code, so show it in mono. */
  subIsRef?: boolean;
}

/** `tone` is a status app-status-badge has a colour for. */
export interface PreviewStatus {
  code: string;
  label: string;
  tone: 'ACTIVE' | 'PENDING' | 'WARNING' | 'FAILED' | 'INACTIVE';
}

export interface PreviewTrend {
  title: string;
  name: string;
  /** One made-up value a day, oldest first. */
  values: number[];
}

export interface PreviewRanking {
  title: string;
  labelKey: string;
  valueKey: string;
  prefix?: string;
}

const TONE_COLORS: Record<PreviewStatus['tone'], string> = {
  ACTIVE: 'var(--color-success)',
  PENDING: 'var(--chart-5)',
  WARNING: 'var(--status-suspended)',
  FAILED: 'var(--color-danger)',
  INACTIVE: 'var(--chart-6)',
};

/** The planned dashboard of a module that has no backend yet, filled with labelled sample rows. */
@Component({
  selector: 'app-preview-list',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    FormsModule,
    AvatarComponent,
    BarListComponent,
    DashHeroComponent,
    DonutChartComponent,
    IconComponent,
    TrendChartComponent,
    FilterBarComponent,
    SearchBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    LabelPipe,
  ],
  template: `
    <div class="page">
      <app-dash-hero [title]="title()" [summary]="subtitle()">
        <p actions class="notice sample"><app-icon name="info" />Sample data. The {{ service() }} service is not connected yet.</p>
        @if (trend(); as t) {
          <app-trend-chart [title]="t.title" [days]="sampleDays(t.values.length)" [series]="[{ name: t.name, color: 'var(--hero-series)', values: t.values, area: true }]" />
        }
      </app-dash-hero>

      <div class="dash-grid">
        <section class="panel" [class.span-12]="!ranking()">
          <div class="panel-head"><h2>By status</h2></div>
          <div class="panel-body"><app-donut-chart [unit]="service()" [slices]="statusSlices()" /></div>
        </section>
        @if (ranking(); as r) {
          <section class="panel">
            <div class="panel-head"><h2>{{ r.title }}</h2></div>
            <div class="panel-body tight"><app-bar-list [prefix]="r.prefix ?? ''" [items]="ranked()" /></div>
          </section>
        }
      </div>

      <app-data-table
        [columns]="columns()"
        [data]="visibleRows()"
        [showPagination]="false"
        emptyTitle="No sample rows match"
        emptyDescription="Try a different search or clear the filters."
      >
        <app-filter-bar toolbar [hasActiveFilters]="!!search() || !!status()" (reset)="reset()">
          <ng-container filters>
            <app-search-bar
              [placeholder]="searchPlaceholder()"
              [value]="search()"
              (searchChange)="search.set($event)"
            />
            <select
              class="form-control form-select"
              [ngModel]="status()"
              (ngModelChange)="status.set($event)"
              aria-label="Status"
            >
              <option value="">Any status</option>
              @for (s of statuses(); track s.code) {
                <option [value]="s.code">{{ s.label }}</option>
              }
            </select>
          </ng-container>
        </app-filter-bar>

        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.kind) {
            @case ('name') {
              <span class="person">
                @if (people()) {
                  <app-avatar [name]="val" />
                }
                <span>
                  <span class="cell-main">{{ val }}</span>
                  @if (col.subKey) {
                    <span class="cell-sub" [class.ref]="col.subIsRef">{{ row[col.subKey] }}</span>
                  }
                </span>
              </span>
            }
            @case ('tag') {
              <span class="tag">{{ val | label }}</span>
            }
            @case ('money') {
              {{ val | currency }}
            }
            @case ('date') {
              <span class="line">{{ val | date: 'd MMM y, HH:mm' }}</span>
            }
            @case ('status') {
              @if (statusOf(val); as s) {
                <app-status-badge [status]="s.tone" [customLabel]="s.label" />
              }
            }
            @case ('ref') {
              <span class="ref line">{{ val }}</span>
            }
            @default {
              <span class="line">{{ val }}</span>
            }
          }
        </ng-template>
      </app-data-table>
    </div>
  `,
  // On a phone the table scrolls sideways instead of squeezing every cell.
  styles: `.sample { align-items: center; max-width: none; margin: 0; border-color: var(--hero-control); background: var(--nav-bg-active); color: #fff; } .tight { padding: var(--space-3); } .cell-main { min-width: 160px; } .cell-sub, .line { white-space: nowrap; }`,
})
export class PreviewListComponent {
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  /** Completes "The … service is not connected yet." */
  readonly service = input.required<string>();
  readonly columns = input.required<PreviewColumn[]>();
  /** Each row's `status` holds one of the `statuses` codes. */
  readonly rows = input.required<PreviewRow[]>();
  readonly statuses = input.required<PreviewStatus[]>();
  readonly searchKeys = input.required<string[]>();
  readonly searchPlaceholder = input.required<string>();

  readonly trend = input<PreviewTrend>();
  readonly ranking = input<PreviewRanking>();
  /** The first column holds names of people or companies, so show their initials. */
  readonly people = input<boolean>(false);

  readonly statusSlices = computed((): ChartSlice[] =>
    this.statuses().map((s) => ({
      label: s.label,
      value: this.rows().filter((row) => row['status'] === s.code).length,
      color: TONE_COLORS[s.tone],
    })),
  );
  readonly ranked = computed((): ChartSlice[] => {
    const r = this.ranking();
    if (!r) return [];
    return this.rows()
      .map((row) => ({ label: String(row[r.labelKey]), value: Number(row[r.valueKey]), color: 'var(--chart-1)' }))
      .sort((a, b) => b.value - a.value);
  });

  readonly search = signal('');
  readonly status = signal('');

  readonly visibleRows = computed(() => {
    const term = this.search().trim().toLowerCase();
    const status = this.status();
    return this.rows().filter(
      (row) =>
        (!status || row['status'] === status) &&
        this.searchKeys().some((key) => String(row[key]).toLowerCase().includes(term)),
    );
  });

  /** Sample trends end on the same day as the newest sample rows. */
  sampleDays(count: number): string[] {
    return Array.from({ length: count }, (_, i) => new Date(Date.UTC(2026, 7, 14 - (count - 1 - i))).toISOString().slice(0, 10));
  }

  statusOf(code: string): PreviewStatus | undefined {
    return this.statuses().find((s) => s.code === code);
  }

  reset(): void {
    this.search.set('');
    this.status.set('');
  }
}
