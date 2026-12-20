import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-submission-validation-dialog',
  templateUrl: './submission-validation-dialog.component.html',
  styleUrls: ['./submission-validation-dialog.component.scss'],
  standalone: false
})
export class SubmissionValidationDialogComponent implements OnInit {

  form = new FormGroup({
    "generalAverage": new FormControl(null, [Validators.required, Validators.min(5), Validators.max(10), Validators.pattern(/^\d+(\.\d+)?$/)]),
    "warning": new FormControl(null)
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: SubmissionValidationDialogData, private dialogRef: MatDialogRef<SubmissionValidationDialogComponent>) {
    if(!this.data?.areDocumentsUploaded) {
      this.form.get("warning").setValidators([Validators.requiredTrue]);
      this.form.get("warning").updateValueAndValidity();
    }
    if(this.data?.generalAverage) {
      this.form.get("generalAverage").setValue('' + this.data?.generalAverage);
    }
  }

  ngOnInit(): void { }

  validate() {
    let generalAverage = Number(this.form.value["generalAverage"] as string);
    this.dialogRef.close(generalAverage);
  }
}

export interface SubmissionValidationDialogData {
  areDocumentsUploaded: boolean;
  generalAverage?: number;
}
