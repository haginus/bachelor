import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { SubmissionOverviewFilters, SubmissionsService } from '../../../services/submissions.service';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { A11yModule } from "@angular/cdk/a11y";

@Component({
  selector: 'app-submission-documents-archive-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    LoadingComponent,
    MatButtonToggleModule,
    ReactiveFormsModule,
    A11yModule
],
  templateUrl: './submission-documents-archive-dialog.component.html',
  styleUrl: './submission-documents-archive-dialog.component.scss',
})
export class SubmissionDocumentsArchiveDialogComponent {

  protected readonly data: SubmissionDocumentsArchiveDialogData = inject(MAT_DIALOG_DATA);
  private readonly submissionsService = inject(SubmissionsService);
  private readonly dialogRef = inject(MatDialogRef);
  protected readonly hasFilters = Object.keys(this.data.filters).length > 0;
  formGroup = new FormGroup({
    includeFilters: new FormControl(this.hasFilters),
    documentNames: new FormControl([]),
    groupStrategy: new FormControl<'paper' | 'document_name'>('paper'),
  });
  isDownloading = signal(false);

  async download() {
    this.isDownloading.set(true);
    try {
      const formValue = this.formGroup.getRawValue();
      const filters = formValue.includeFilters ? this.data.filters : undefined;
      const documentNames = formValue.documentNames.length > 0 ? formValue.documentNames : undefined;
      const groupStrategy = formValue.groupStrategy;
      await this.submissionsService.saveDocumentsArchive({ filters, documentNames, groupStrategy });
      this.dialogRef.close();
    } finally {
      this.isDownloading.set(false);
    }
  }
}

export interface SubmissionDocumentsArchiveDialogData {
  filters: SubmissionOverviewFilters;
}
