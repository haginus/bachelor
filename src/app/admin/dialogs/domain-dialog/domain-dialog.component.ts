import { Component, Inject, OnInit } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PAPER_TYPES } from '../../../lib/constants';
import { DomainsService } from '../../../services/domains.service';
import { firstValueFrom, map } from 'rxjs';
import { Domain, DomainType, PaperType, StudyForm, StudyProgram } from '../../../lib/types';
import { toSignal } from '@angular/core/rxjs-interop';
import { UsersService } from '../../../services/users.service';

@Component({
  selector: 'app-domain-dialog',
  templateUrl: './domain-dialog.component.html',
  styleUrls: ['./domain-dialog.component.scss'],
  standalone: false
})
export class AdminDomainDialogComponent implements OnInit {

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: DomainDialogData,
    private domains: DomainsService,
    private readonly usersService: UsersService,
    private dialogRef: MatDialogRef<AdminDomainDialogComponent>,
    private snackbar: MatSnackBar
  ) {}

  isLoading = false;
  secretaries = toSignal(this.usersService.findAll({ role: 'secretary', limit: 1000 }).pipe(map(({ rows }) => rows)));

  editDomainForm = new FormGroup({
    name: new FormControl<string>(this.data.domain?.name || '', { validators: [Validators.required], nonNullable: true }),
    type: new FormControl<DomainType>(this.data.domain?.type || 'bachelor', { validators: [Validators.required], nonNullable: true }),
    paperType: new FormControl<PaperType | null>(this.data.domain ? this.data.domain.paperType : 'bachelor', { validators: [Validators.required], nonNullable: true }),
    hasWrittenExam: new FormControl<boolean>(this.data.domain?.hasWrittenExam || false, { nonNullable: true }),
    studyPrograms: new FormArray([])
  });

  PAPER_TYPES = PAPER_TYPES;

  get formStudyPrograms() { return this.editDomainForm.get("studyPrograms") as FormArray }

  ngOnInit(): void {
    if(this.data.mode == 'edit') {
      let studyPrograms = this.data.domain.studyPrograms;

      studyPrograms.forEach(studyProgram => {
        this.addStudyProgram(studyProgram);
      });

      if(this.isLinked) {
        this.editDomainForm.controls.name.disable();
        this.editDomainForm.controls.type.disable();
      }
    }
  }

  get isLinked() {
    return !!this.data.domain?.identityId;
  }

  addStudyProgram(studyProgram?: StudyProgram) {
    let group = new FormGroup({
      id: new FormControl<number | undefined>(studyProgram?.id, { nonNullable: true }),
      name: new FormControl<string>(studyProgram?.name, { validators: [Validators.required], nonNullable: true }),
      catalogName: new FormControl<string>(studyProgram?.catalogName || '', { nonNullable: true }),
      studyYears: new FormControl(studyProgram?.studyYears, { validators: [Validators.required, Validators.min(1)], nonNullable: true }),
      studyForm: new FormControl<StudyForm>(studyProgram?.studyForm || 'if', { validators: [Validators.required], nonNullable: true }),
      secretaryId: new FormControl<number | null>(studyProgram?.secretary?.id || null, { nonNullable: true }),
      studentNumber: new FormControl((studyProgram?.studentCount ?? 0), { nonNullable: true })
    });
    if(studyProgram?.identityId) {
      [group.controls.name, group.controls.studyYears, group.controls.studyForm].forEach(control => control.disable());
    }
    this.formStudyPrograms.push(group);
  }

  removeStudyProgram(index: number) {
    this.formStudyPrograms.removeAt(index);
  }

  async saveDomain() {
    const dto = this.editDomainForm.getRawValue();
    this.isLoading = true;
    try {
      const domain = this.data.mode === 'create'
        ? await firstValueFrom(this.domains.create(dto))
        : await firstValueFrom(this.domains.update(this.data.domain.id, dto));
      this.snackbar.open("Domeniu salvat.");
      this.dialogRef.close(domain);
    } finally {
      this.isLoading = false;
    }
  }

  async deleteDomain() {
    this.isLoading = true;
    try {
      await firstValueFrom(this.domains.delete(this.data.domain.id));
      this.snackbar.open("Domeniu șters.");
      this.dialogRef.close(true);
    } finally {
      this.isLoading = false;
    }
  }

  get domainType() {
    return this.editDomainForm.get("type");
  }

  get paperType() {
    return this.editDomainForm.get("paperType");
  }

}

export interface DomainDialogData {
  mode: 'create' | 'edit' | 'delete';
  domain?: Domain;
}
