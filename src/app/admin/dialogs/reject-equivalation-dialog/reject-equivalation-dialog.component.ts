import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { EquivalationRequest } from '../../../lib/types';

@Component({
  selector: 'app-reject-equivalation-dialog',
  imports: [ReactiveFormsModule, MatButtonModule, MatDialogModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>Respingeți cererea?</h2>
    <mat-dialog-content>
      <p>{{ data.submission.enrollment.user.fullName }} va trebui să susțină din nou proba. Motivul îi va fi trimis prin e-mail.</p>
      <mat-form-field>
        <mat-label>Motiv (opțional)</mat-label>
        <textarea matInput rows="3" [formControl]="comment"></textarea>
        <mat-error>Motivul poate avea cel mult 1024 de caractere.</mat-error>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton mat-dialog-close>Înapoi</button>
      <button matButton [disabled]="comment.invalid" [mat-dialog-close]="{ comment: comment.value.trim() || null }">Respingeți</button>
    </mat-dialog-actions>
  `,
  styles: `
    mat-form-field { width: 100%; }
  `,
})
export class RejectEquivalationDialogComponent {
  protected readonly data = inject<EquivalationRequest>(MAT_DIALOG_DATA);
  protected readonly comment = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(1024)] });
}
