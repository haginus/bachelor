import { Component, Inject, OnInit } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom, map, of, switchMap, timer } from 'rxjs';
import { CNPValidator } from '../../../validators/CNP-validator';
import { Domain, Enrollment, FundingForm, User } from '../../../lib/types';
import { DOMAIN_TYPES } from '../../../lib/constants';
import { getEnrollmentDescription } from '../../../lib/utils';
import { AuthService } from '../../../services/auth.service';
import { DomainsService } from '../../../services/domains.service';
import { EnrollmentDto, UsersService } from '../../../services/users.service';

/** Manages the details of a student, along with one of their enrollments */
@Component({
  selector: 'app-student-dialog',
  templateUrl: './student-dialog.component.html',
  styleUrls: ['./student-dialog.component.scss'],
  standalone: false
})
export class StudentDialogComponent implements OnInit {

  constructor(
    @Inject(MAT_DIALOG_DATA) data: StudentDialogData,
    private readonly dialogRef: MatDialogRef<StudentDialogComponent>,
    private readonly snackBar: MatSnackBar,
    private readonly domainsService: DomainsService,
    private readonly usersService: UsersService,
    private readonly auth: AuthService,
  ) {
    this.mode = data.mode;
    this.userId = data.userId;
    this.initialEnrollmentId = data.enrollmentId;
    this.enrollmentForm.controls.domainId.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.enrollmentForm.controls.studyProgramId.reset();
    });
    this.updateEditableFields();
  }

  /** `addEnrollment` adds an enrollment to an existing user, whose details do not change */
  mode: StudentDialogData['mode'] | 'addEnrollment';
  userId?: number;
  user?: User;
  enrollment?: Enrollment;
  domains: Domain[] = [];
  isLoadingDomains = true;
  isLoading = false;
  private readonly initialEnrollmentId?: number;
  private readonly currentUser = toSignal(this.auth.userData);

  DOMAIN_TYPES = DOMAIN_TYPES;
  getEnrollmentDescription = getEnrollmentDescription;

  detailsForm = new FormGroup({
    firstName: new FormControl('', [Validators.required]),
    lastName: new FormControl('', [Validators.required]),
    cnp: new FormControl<string | null>(null, [CNPValidator]),
    email: new FormControl('', {
      validators: [Validators.required, Validators.email],
      asyncValidators: (control) => this.validateEmail(control),
    }),
  });

  enrollmentForm = new FormGroup({
    domainId: new FormControl<number | null>(null, [Validators.required]),
    studyProgramId: new FormControl<number | null>(null, [Validators.required]),
    enrollmentNumber: new FormControl('', [Validators.required]),
    fundingForm: new FormControl<FundingForm | null>(null, [Validators.required]),
    groupName: new FormControl('', [Validators.required]),
    promotionYear: new FormControl<number | string | null>(null, [Validators.required, Validators.pattern(/^\d{4}$/)]),
    enrollmentYear: new FormControl<number | string | null>(null, [Validators.required, Validators.pattern(/^\d{4}$/)]),
    generalAverage: new FormControl<number | string | null>(null, [Validators.min(1), Validators.max(10), Validators.pattern(/^\d+(\.\d+)?$/)]),
  });

  ngOnInit() {
    this.loadDomains();
    if(this.userId) {
      this.loadUser(this.userId);
    }
  }

  private async loadDomains() {
    try {
      this.domains = await firstValueFrom(this.domainsService.findAll());
    } finally {
      this.isLoadingDomains = false;
    }
  }

  private async loadUser(id: number) {
    this.isLoading = true;
    try {
      this.user = await firstValueFrom(this.usersService.findOne(id));
      const { firstName, lastName, cnp, email, enrollments } = this.user;
      this.detailsForm.reset({ firstName, lastName, cnp, email });
      this.selectEnrollment(
        enrollments.find(enrollment => enrollment.id === this.initialEnrollmentId) ||
        enrollments.find(enrollment => !enrollment.graduatedAt) ||
        enrollments[0]
      );
      this.updateEditableFields();
    } catch {
      this.dialogRef.close();
    } finally {
      this.isLoading = false;
    }
  }

  selectEnrollment(enrollment?: Enrollment) {
    this.enrollment = enrollment;
    this.enrollmentForm.reset({
      domainId: enrollment?.studyProgram.domain.id,
      studyProgramId: enrollment?.studyProgramId,
      enrollmentNumber: enrollment?.enrollmentNumber,
      fundingForm: enrollment?.fundingForm,
      groupName: enrollment?.groupName,
      promotionYear: enrollment?.promotionYear,
      enrollmentYear: enrollment?.enrollmentYear,
      generalAverage: enrollment?.generalAverage,
    }, { emitEvent: false });
  }

  get studyPrograms() {
    const domainId = this.enrollmentForm.controls.domainId.value;
    return this.domains.find(domain => domain.id === domainId)?.studyPrograms || [];
  }

  /** Linked users are managed in FMI Identity, which does not know the overall average of their enrollments. */
  get isLinked() {
    return !!this.user?.identityId;
  }

  /** Secretaries cannot edit the details of staff members, even if they are also students. */
  get canEditDetails() {
    if(this.mode === 'create') return true;
    return this.mode === 'edit' && !this.isLinked && (
      this.currentUser()?.type === 'admin' || !this.user?.roles.some(role => role !== 'student')
    );
  }

  get emailChanged() {
    return this.mode === 'edit' && this.detailsForm.controls.email.value !== this.user?.email;
  }

  get isInvalid() {
    return [this.detailsForm, this.enrollmentForm].some(form => form.invalid || form.pending);
  }

  private updateEditableFields() {
    this.canEditDetails ? this.detailsForm.enable({ emitEvent: false }) : this.detailsForm.disable({ emitEvent: false });
    if(this.mode === 'view') {
      this.enrollmentForm.disable({ emitEvent: false });
    } else if(this.isLinked) {
      this.enrollmentForm.disable({ emitEvent: false });
      this.enrollmentForm.controls.generalAverage.enable({ emitEvent: false });
    } else {
      this.enrollmentForm.enable({ emitEvent: false });
    }
  }

  private validateEmail(control: AbstractControl<string>) {
    const email = control.value?.trim();
    if(!email || email === this.user?.email) {
      return of(null);
    }
    return timer(500).pipe(
      switchMap(() => this.usersService.checkEmail(email)),
      map(({ existingId }) => existingId == null || existingId === this.userId ? null : { emailUnique: { existingId } }),
    );
  }

  switchToEdit() {
    this.mode = 'edit';
    this.updateEditableFields();
  }

  addEnrollment() {
    this.mode = 'addEnrollment';
    this.selectEnrollment(undefined);
    this.updateEditableFields();
  }

  /** Adds the enrollment to the user that already has this email address. */
  addEnrollmentToExistingUser() {
    this.userId = this.detailsForm.controls.email.getError('emailUnique').existingId;
    this.mode = 'addEnrollment';
    this.updateEditableFields();
  }

  private getEnrollmentDto(): EnrollmentDto {
    const { domainId, promotionYear, enrollmentYear, ...enrollment } = this.enrollmentForm.getRawValue();
    return {
      ...enrollment,
      promotionYear: Number(promotionYear),
      enrollmentYear: Number(enrollmentYear),
      generalAverage: this.getGeneralAverage(),
    };
  }

  private getGeneralAverage() {
    const { generalAverage } = this.enrollmentForm.getRawValue();
    return generalAverage ? Number(generalAverage) : null;
  }

  async save() {
    this.isLoading = true;
    try {
      let documentsGenerated = false;
      if(this.mode === 'create') {
        await firstValueFrom(this.usersService.create({ ...this.getDetailsDto(), enrollment: this.getEnrollmentDto() }));
      } else if(this.mode === 'addEnrollment') {
        await firstValueFrom(this.usersService.createEnrollment(this.userId, this.getEnrollmentDto()));
      } else {
        documentsGenerated = await this.saveChanges();
      }
      this.snackBar.open(`Studentul a fost salvat.${documentsGenerated ? ' Documentele au fost regenerate.' : ''}`);
      this.dialogRef.close(true);
    } finally {
      this.isLoading = false;
    }
  }

  private getDetailsDto() {
    const { cnp, ...details } = this.detailsForm.getRawValue();
    return { ...details, cnp: cnp || null };
  }

  private async saveChanges(): Promise<boolean> {
    const results: { documentsGenerated: boolean; }[] = [];
    if(this.canEditDetails && this.detailsForm.dirty) {
      results.push(await firstValueFrom(this.usersService.update(this.userId, this.getDetailsDto())));
    }
    if(this.enrollment && this.enrollmentForm.dirty) {
      results.push(await firstValueFrom(
        this.isLinked
          ? this.usersService.updateGeneralAverage(this.userId, this.enrollment.id, this.getGeneralAverage())
          : this.usersService.updateEnrollment(this.userId, this.enrollment.id, this.getEnrollmentDto())
      ));
    }
    return results.some(result => result.documentsGenerated);
  }

}

export interface StudentDialogData {
  mode: 'view' | 'create' | 'edit';
  userId?: number;
  /** The enrollment shown first. By default, an active one. */
  enrollmentId?: number;
}
