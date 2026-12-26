import { Directive, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ApiResponse } from '../../../core/models/api-response.model';
import { CreatePartyRelationRequest, PartySummary, ValidateNetworkRelationRequest } from '../../../core/models/party.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PartyService } from '../../../core/services/party.service';
import { relationVerb } from './relation-types';

/** State and requests behind "Create relationship", shared by the network and relationships pages. */
@Directive()
export abstract class RelationFormPage {
  protected readonly partyService = inject(PartyService);
  protected readonly notification = inject(NotificationService);

  newFromRef = '';
  newFromName = '';
  newFromRole = 'PARTNER';
  newRelationCode = 'REPRESENTS';
  newToRef = '';
  newToName = '';
  newToRole = 'SELLER';

  readonly createModalOpen = signal<boolean>(false);
  readonly relationSubmitted = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly validating = signal<boolean>(false);
  readonly validationFeedback = signal<string | null>(null);
  readonly isValidRelation = signal<boolean | null>(null);
  private check?: Subscription;

  protected abstract validate(req: ValidateNetworkRelationRequest): Observable<ApiResponse<{ valid: boolean; issues?: string }>>;
  protected abstract relationCreated(): void;

  /** Non-admins can only create links from their own organization. */
  fromLocked(): boolean {
    return !this.partyService.isPlatformAdmin() && !!this.partyService.currentUserPartyRef();
  }

  protected openRelationForm(from?: { ref: string; name: string; role?: string }): void {
    const own = this.partyService.currentUserPartyRef();
    if (this.fromLocked()) {
      this.newFromRef = own!;
      this.newFromName = from?.ref === own ? from!.name : '';
    } else {
      this.newFromRef = from?.ref ?? '';
      this.newFromName = from?.name ?? '';
    }
    if (from?.role) this.newFromRole = from.role;
    this.newToRef = '';
    this.newToName = '';
    this.relationSubmitted.set(false);
    this.clearCheck();
    this.createModalOpen.set(true);
  }

  pickFrom(party: PartySummary | null): void {
    this.newFromRef = party?.referenceId ?? '';
    this.newFromName = party?.displayName ?? '';
    if (party?.roleCodes?.length) this.newFromRole = party.roleCodes[0];
    this.onRelationFormChange();
  }

  pickTo(party: PartySummary | null): void {
    this.newToRef = party?.referenceId ?? '';
    this.newToName = party?.displayName ?? '';
    if (party?.roleCodes?.length) this.newToRole = party.roleCodes[0];
    this.onRelationFormChange();
  }

  onRelationFormChange(): void {
    this.clearCheck();
    if (this.newFromRef.trim() && this.newToRef.trim()) this.runValidationCheck();
  }

  runValidationCheck(): void {
    this.clearCheck();
    if (this.newFromRef.trim() === this.newToRef.trim()) {
      this.isValidRelation.set(false);
      this.validationFeedback.set('Self-relationships are prohibited. Choose two different parties.');
      return;
    }

    this.validating.set(true);
    this.check = this.validate(this.relationRequest()).subscribe({
      next: (res) => {
        this.validating.set(false);
        this.isValidRelation.set(!!res.data?.valid);
        this.validationFeedback.set(
          res.data?.valid
            ? 'Validation passed. This relationship can be created.'
            : res.data?.issues || 'These roles and this type of relationship do not go together.',
        );
      },
      error: (err) => {
        this.validating.set(false);
        this.isValidRelation.set(false);
        this.validationFeedback.set(err.error?.message || 'This relationship could not be checked.');
      },
    });
  }

  commitRelationship(): void {
    this.relationSubmitted.set(true);
    if (this.submitting() || !this.newFromRef.trim() || !this.newToRef.trim()) return;
    if (this.newFromRef.trim() === this.newToRef.trim()) {
      this.runValidationCheck();
      return;
    }

    this.submitting.set(true);
    const req: CreatePartyRelationRequest = this.relationRequest();
    this.partyService.createRelation(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.createModalOpen.set(false);
        this.notification.success(
          `${this.newFromName || this.newFromRef} ${relationVerb(req.relationCode)} ${this.newToName || this.newToRef}`,
          'Relationship created',
        );
        this.relationCreated();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'The relationship could not be created', 'Not created');
      },
    });
  }

  private clearCheck(): void {
    this.check?.unsubscribe();
    this.validating.set(false);
    this.validationFeedback.set(null);
    this.isValidRelation.set(null);
  }

  private relationRequest(): ValidateNetworkRelationRequest {
    return {
      fromPartyReferenceId: this.newFromRef.trim(),
      fromRoleCode: this.newFromRole,
      toPartyReferenceId: this.newToRef.trim(),
      toRoleCode: this.newToRole,
      relationCode: this.newRelationCode,
    };
  }
}
