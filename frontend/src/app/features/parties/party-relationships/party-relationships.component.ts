import { DatePipe, LowerCasePipe } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  PartyRelation,
  PartyRelationSearchRequest,
  PartySummary,
  ValidateNetworkRelationRequest,
} from '../../../core/models/party.models';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { PartyPickerComponent } from '../party-network/party-picker.component';
import { RelationFormPage } from '../party-network/relation-form';
import { RelationModalComponent } from '../party-network/relation-modal.component';
import { RELATION_FILTERS, relationVerb } from '../party-network/relation-types';

@Component({
  selector: 'app-party-relationships',
  standalone: true,
  imports: [
    DatePipe,
    LowerCasePipe,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    IconComponent,
    LabelPipe,
    PartyPickerComponent,
    RelationModalComponent,
  ],
  template: `
    <div class="page">
      <app-page-header
        title="Relationships"
        [subtitle]="isPlatformAdmin() ? 'How people and organizations are linked.' : 'Links to and from your organization.'"
      >
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">
          <app-icon name="plus" />
          Create relationship
        </button>
      </app-page-header>

      @if (loadFailed()) {
        <div class="notice notice-danger">
          <span class="flex-1">Relationships could not be loaded.</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadRelations()">Try again</button>
        </div>
      }

      <app-data-table
        [columns]="columns"
        [data]="relations()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        [emptyTitle]="loadFailed() ? 'Nothing to show' : 'No relationships match'"
        [emptyDescription]="loadFailed() ? 'Try loading the list again.' : 'Try another party or clear the filters.'"
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <app-filter-bar toolbar [hasActiveFilters]="hasActiveFilters()" (reset)="onResetFilters()">
          <ng-container filters>
            @if (isPlatformAdmin()) {
              <app-party-picker
                class="party"
                inputId="partyFilter"
                ariaLabel="Party"
                [value]="searchText()"
                [name]="partyName()"
                (picked)="onPartyPicked($event)"
              />
            } @else {
              <app-search-bar placeholder="Party name or reference" [value]="searchText()" (searchChange)="onSearchChange($event)" />
            }
            <select class="form-control form-select" aria-label="Relationship type" [ngModel]="selectedRelationCode()" (ngModelChange)="onRelationFilterChange($event)">
              <option value="">Any type</option>
              @for (code of relationCodes; track code) {
                <option [value]="code">{{ code | label }}</option>
              }
            </select>
            <select class="form-control form-select" aria-label="Status" [ngModel]="selectedStatus()" (ngModelChange)="onStatusFilterChange($event)">
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </ng-container>
        </app-filter-bar>

        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('relationCode') {
              <a class="party-link" [routerLink]="['/party/people', row.fromPartyReferenceId]">{{ row.fromPartyName || row.fromPartyReferenceId }}</a>
              <span class="text-muted"> {{ verb(val) }} </span>
              <a class="party-link" [routerLink]="['/party/people', row.toPartyReferenceId]">{{ row.toPartyName || row.toPartyReferenceId }}</a>
              <span class="cell-sub ref">{{ row.referenceId }}</span>
            }
            @case ('roles') {
              <span class="nowrap">{{ row.fromRoleCode | label }} to {{ row.toRoleCode | label | lowercase }}</span>
            }
            @case ('statusCode') {
              <app-status-badge [status]="val" />
            }
            @case ('effectiveFrom') {
              <span class="nowrap">{{ val | date: 'd MMM y' }}</span>
              @if (row.effectiveTo) {
                <span class="cell-sub nowrap">to {{ row.effectiveTo | date: 'd MMM y' }}</span>
              }
            }
            @case ('actions') {
              @if (row.statusCode === 'ACTIVE') {
                <button
                  type="button"
                  class="btn-icon"
                  title="End relationship"
                  [attr.aria-label]="'End relationship: ' + sentence(row)"
                  (click)="ending.set(row)"
                >
                  <app-icon name="unlink" />
                </button>
              }
            }
          }
        </ng-template>
      </app-data-table>

      <app-relation-modal [page]="this" />

      <app-confirm-dialog
        [isOpen]="!!ending()"
        title="End relationship"
        [message]="ending() ? sentence(ending()!) + '. Ending this link keeps it in the history as inactive.' : ''"
        confirmText="End relationship"
        [isDanger]="true"
        [loading]="endingBusy()"
        (confirm)="endRelation()"
        (cancel)="ending.set(null)"
      />
    </div>
  `,
  styles: [
    `
      :host ::ng-deep .table td:first-child { min-width: 260px; }
      .party { flex: 0 1 280px; }
      .party-link { color: var(--text-primary); font-weight: 550; }
      .party-link:hover { color: var(--color-primary); text-decoration: underline; }
      .nowrap { white-space: nowrap; }
      @media (max-width: 640px) {
        /* Let the filters use the full row, with the view switch below them. */
        :host ::ng-deep .filter-bar .filter-controls { flex-basis: 100%; }
        :host ::ng-deep .filter-bar .filter-controls > * { flex: 1 1 130px; max-width: none; }
        :host ::ng-deep .filter-bar .filter-controls > :is(app-party-picker, app-search-bar) { flex-basis: 100%; }
      }
    `,
  ],
})
export class PartyRelationshipsComponent extends RelationFormPage implements OnInit {
  readonly relationCodes = RELATION_FILTERS;
  readonly verb = relationVerb;

  readonly isPlatformAdmin = computed(() => this.partyService.isPlatformAdmin());
  readonly userPartyRef = signal<string | null>(null);

  readonly relations = signal<PartyRelation[]>([]);
  readonly loading = signal<boolean>(true);
  readonly loadFailed = signal<boolean>(false);
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);

  /** Reference of the picked party for admins, free text for everyone else. */
  readonly searchText = signal<string>('');
  readonly partyName = signal<string>('');
  readonly selectedRelationCode = signal<string>('');
  readonly selectedStatus = signal<string>('');
  readonly hasActiveFilters = computed(() => !!this.searchText() || !!this.selectedRelationCode() || !!this.selectedStatus());

  readonly ending = signal<PartyRelation | null>(null);
  readonly endingBusy = signal<boolean>(false);
  private search?: Subscription;

  readonly columns: TableColumn[] = [
    { key: 'relationCode', label: 'Relationship' },
    { key: 'roles', label: 'Roles', width: '210px' },
    { key: 'statusCode', label: 'Status', width: '120px' },
    { key: 'effectiveFrom', label: 'Since', width: '130px' },
    { key: 'actions', label: '', width: '64px', align: 'right' },
  ];

  ngOnInit(): void {
    this.partyService.getCurrentUserPartyReferenceId().subscribe((ref) => {
      this.userPartyRef.set(ref);
      this.loadRelations();
    });
  }

  loadRelations(): void {
    this.search?.unsubscribe();
    this.loading.set(true);
    this.loadFailed.set(false);

    const isAdmin = this.isPlatformAdmin();
    const own = this.userPartyRef();
    // Non-admin text search runs here on the user's own links, so it needs them all at once.
    const query = isAdmin ? '' : this.searchText().trim().toLowerCase();
    const req: PartyRelationSearchRequest = {
      partyReferenceId: (isAdmin ? this.searchText().trim() : own) || undefined,
      relationCode: this.selectedRelationCode() || undefined,
      statusCode: this.selectedStatus() || undefined,
      page: query ? 0 : this.page(),
      size: query ? 100 : this.size(),
    };

    this.search = this.partyService.searchRelations(req).subscribe({
      next: (res) => {
        this.loading.set(false);
        let items = res.data?.items || res.data?.content || [];
        if (!isAdmin && own) {
          items = items.filter((r) => r.fromPartyReferenceId === own || r.toPartyReferenceId === own);
        }
        if (query) {
          items = items.filter((r) =>
            [r.fromPartyReferenceId, r.toPartyReferenceId, r.fromPartyName, r.toPartyName].some((v) => v?.toLowerCase().includes(query)),
          );
        }
        this.relations.set(items);
        this.totalElements.set(query ? items.length : (res.data?.totalElements ?? items.length));
        this.totalPages.set(query ? 1 : (res.data?.totalPages ?? 1));
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
        this.relations.set([]);
      },
    });
  }

  private reload(): void {
    this.page.set(0);
    this.loadRelations();
  }

  onPartyPicked(party: PartySummary | null): void {
    this.partyName.set(party?.displayName ?? '');
    this.onSearchChange(party?.referenceId ?? '');
  }

  onSearchChange(text: string): void {
    this.searchText.set(text);
    this.reload();
  }

  onRelationFilterChange(code: string): void {
    this.selectedRelationCode.set(code);
    this.reload();
  }

  onStatusFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.reload();
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.partyName.set('');
    this.selectedRelationCode.set('');
    this.selectedStatus.set('');
    this.reload();
  }

  onPageChange(page: number): void {
    this.page.set(page);
    this.loadRelations();
  }

  onSizeChange(size: number): void {
    this.size.set(size);
    this.reload();
  }

  openCreateModal(): void {
    this.openRelationForm();
  }

  protected validate(req: ValidateNetworkRelationRequest) {
    return this.partyService.validateRelation(req);
  }

  protected relationCreated(): void {
    this.loadRelations();
  }

  sentence(r: PartyRelation): string {
    return `${r.fromPartyName || r.fromPartyReferenceId} ${relationVerb(r.relationCode)} ${r.toPartyName || r.toPartyReferenceId}`;
  }

  endRelation(): void {
    const relation = this.ending();
    if (!relation) return;

    this.endingBusy.set(true);
    // INACTIVE is the only status that ends a link; the service turns any other value into ACTIVE.
    this.partyService.updateRelationStatus(relation.referenceId, 'INACTIVE', relation.version).subscribe({
      next: () => {
        this.endingBusy.set(false);
        this.ending.set(null);
        this.notification.success(this.sentence(relation), 'Relationship ended');
        this.loadRelations();
      },
      error: (err) => {
        this.endingBusy.set(false);
        this.ending.set(null);
        this.notification.error(err.error?.message || 'The relationship could not be ended', 'Not ended');
      },
    });
  }
}
