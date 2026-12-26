import { Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { PartyPickerComponent } from './party-picker.component';
import { RelationFormPage } from './relation-form';
import { RELATION_TYPES, ROLE_CODES } from './relation-types';

/** The "Create relationship" dialog. All state lives in the page that opens it. */
@Component({
  selector: 'app-relation-modal',
  standalone: true,
  imports: [FormsModule, ModalComponent, LabelPipe, PartyPickerComponent],
  template: `
    @let f = page();
    <app-modal [isOpen]="f.createModalOpen()" title="Create relationship" maxWidth="600px" (close)="f.createModalOpen.set(false)">
      <form id="relationForm" class="form-fields" (ngSubmit)="f.commitRelationship()">
        <div class="form-group">
          <label class="form-label" for="relFrom">From party<span class="required">*</span></label>
          <app-party-picker
            inputId="relFrom"
            [value]="f.newFromRef"
            [name]="f.newFromName"
            [locked]="f.fromLocked()"
            [invalid]="f.relationSubmitted() && !f.newFromRef"
            (picked)="f.pickFrom($event)"
          />
          @if (f.relationSubmitted() && !f.newFromRef) {
            <span class="form-error">Search for a party and pick it from the list.</span>
          }
        </div>
        <div class="form-group">
          <label class="form-label" for="relFromRole">Acting as<span class="required">*</span></label>
          <select id="relFromRole" name="fromRole" class="form-control form-select" [(ngModel)]="f.newFromRole" (ngModelChange)="f.onRelationFormChange()">
            @for (role of roles; track role) {
              <option [value]="role">{{ role | label }}</option>
            }
          </select>
        </div>

        <div class="form-group field-wide">
          <label class="form-label" for="relType">Relationship<span class="required">*</span></label>
          <select id="relType" name="type" class="form-control form-select" [(ngModel)]="f.newRelationCode" (ngModelChange)="f.onRelationFormChange()">
            @for (type of types; track type.code) {
              <option [value]="type.code">{{ type.verb }} ({{ type.hint }})</option>
            }
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="relTo">To party<span class="required">*</span></label>
          <app-party-picker
            inputId="relTo"
            [value]="f.newToRef"
            [name]="f.newToName"
            [invalid]="f.relationSubmitted() && !f.newToRef"
            (picked)="f.pickTo($event)"
          />
          @if (f.relationSubmitted() && !f.newToRef) {
            <span class="form-error">Search for a party and pick it from the list.</span>
          }
        </div>
        <div class="form-group">
          <label class="form-label" for="relToRole">Acting as<span class="required">*</span></label>
          <select id="relToRole" name="toRole" class="form-control form-select" [(ngModel)]="f.newToRole" (ngModelChange)="f.onRelationFormChange()">
            @for (role of roles; track role) {
              <option [value]="role">{{ role | label }}</option>
            }
          </select>
        </div>

        <div class="field-wide" aria-live="polite">
          @if (f.validating()) {
            <p class="form-hint">Checking whether these parties can be linked…</p>
          } @else if (f.validationFeedback(); as feedback) {
            <div class="notice" [class.notice-success]="f.isValidRelation()" [class.notice-warning]="!f.isValidRelation()">{{ feedback }}</div>
          } @else {
            <p class="form-hint">Pick both parties to check that they can be linked.</p>
          }
        </div>
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="f.createModalOpen.set(false)">Cancel</button>
        <button type="submit" form="relationForm" class="btn btn-primary" [disabled]="f.submitting()">
          @if (f.submitting()) {
            <span class="spinner"></span>
          }
          Create relationship
        </button>
      </ng-container>
    </app-modal>
  `,
})
export class RelationModalComponent {
  readonly page = input.required<RelationFormPage>();
  readonly types = RELATION_TYPES;
  readonly roles = ROLE_CODES;
}
