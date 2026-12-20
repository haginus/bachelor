import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { SubmissionDetailsComponent } from '../../components/submission-details/submission-details.component';

export interface SubmissionDialogData {
  submissionId: number;
  studentName: string;
}

/** Shows a registration from other pages. Closes with whether something was changed. */
@Component({
  selector: 'app-submission-dialog',
  imports: [MatButtonModule, MatDialogModule, SubmissionDetailsComponent],
  template: `
    <h2 mat-dialog-title>Dosar: {{ data.studentName }}</h2>
    <mat-dialog-content>
      <app-submission-details [submissionId]="data.submissionId" (changed)="hasChanges.set(true)" />
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton (click)="dialogRef.close(hasChanges())">Închideți</button>
    </mat-dialog-actions>
  `,
})
export class SubmissionDialogComponent {
  protected readonly data = inject<SubmissionDialogData>(MAT_DIALOG_DATA);
  protected readonly dialogRef = inject(MatDialogRef<SubmissionDialogComponent, boolean>);
  protected readonly hasChanges = signal(false);

  static readonly config = { width: '900px', maxWidth: 'calc(100vw - 32px)', autoFocus: 'dialog' };
}
