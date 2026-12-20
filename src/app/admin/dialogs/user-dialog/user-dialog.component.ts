import { Component, ElementRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom, map, of, switchMap, timer } from 'rxjs';
import { CIVIL_STATUS, DOMAIN_TYPES, USER_ROLES } from '../../../lib/constants';
import { countries } from '../../../lib/countries';
import { CivilStatus, Enrollment, FundingForm, User, UserType } from '../../../lib/types';
import { AuthService } from '../../../services/auth.service';
import { DomainsService } from '../../../services/domains.service';
import { SaveUserDto, UserEnrollmentDto, UsersService } from '../../../services/users.service';
import { CommonDialogComponent, CommonDialogData } from '../../../shared/components/common-dialog/common-dialog.component';
import { LoadingPageBarComponent } from '../../../shared/components/loading-page-bar/loading-page-bar.component';
import { UserRolesPipe } from '../../../shared/pipes/user-roles.pipe';
import { CNPValidator } from '../../../validators/CNP-validator';
import { SessionSelectionService } from '../../../services/session-selection.service';
import { UserOverviewComponent } from '../../components/user-overview/user-overview.component';

const ACADEMIC_TITLES = ['Prof.univ.dr.', 'Conf.univ.dr.', 'Lect.univ.dr.', 'Asist.dr.', 'Asist. drd.', 'Asist.(det.) drd.', 'Drd.'];

const text = (maxLength = 255) => new FormControl('', [Validators.maxLength(maxLength)]);
const year = () => new FormControl<number | null>(null, [Validators.required, Validators.min(1900), Validators.max(2100)]);

/** Adds and edits users of any role. Users linked to FMI Identity are only shown, because they are managed there. */
@Component({
  selector: 'app-user-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    LoadingPageBarComponent,
    UserOverviewComponent,
    UserRolesPipe,
  ],
  templateUrl: './user-dialog.component.html',
  styleUrl: './user-dialog.component.scss',
})
export class UserDialogComponent {

  private readonly data = inject<UserDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<UserDialogComponent, boolean>);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly usersService = inject(UsersService);
  private readonly auth = inject(AuthService);
  private readonly sessionSelection = inject(SessionSelectionService);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly currentUser = toSignal(this.auth.userData);
  protected readonly domains = toSignal(inject(DomainsService).findAll(), { initialValue: [] });
  protected readonly user = signal<User | undefined>(undefined);
  protected readonly isEdit = signal(!!this.data.userId);
  protected readonly isLoading = signal(false);
  protected readonly titles = signal(ACADEMIC_TITLES);

  protected readonly DOMAIN_TYPES = DOMAIN_TYPES;
  protected readonly USER_ROLES = USER_ROLES;
  protected readonly civilStatuses = Object.entries(CIVIL_STATUS).map(([value, label]) => ({ value, label }));
  protected readonly countries = Object.entries(countries).map(([value, label]) => ({ value, label }));

  protected readonly form = new FormGroup({
    roles: new FormControl<UserType[]>([], { nonNullable: true, validators: [Validators.required] }),
    details: new FormGroup({
      title: new FormControl<string | null>(null),
      position: text(),
      lastName: new FormControl('', [Validators.required, Validators.maxLength(255)]),
      firstName: new FormControl('', [Validators.required, Validators.maxLength(255)]),
      email: new FormControl('', {
        validators: [Validators.required, Validators.email, Validators.maxLength(255)],
        asyncValidators: control => this.validateEmail(control),
      }),
      cnp: new FormControl('', [CNPValidator]),
      identityCardNumber: text(16),
      passportNumber: text(16),
      residencePermitNumber: text(16),
      birthLastName: text(),
      parentInitial: text(32),
      fatherFirstName: text(),
      motherFirstName: text(),
      dateOfBirth: new FormControl<string | null>(null),
      civilStatus: new FormControl<CivilStatus | null>(null),
      citizenship: new FormControl<string | null>(null),
      ethnicity: text(128),
      personalEmail: new FormControl('', [Validators.email, Validators.maxLength(255)]),
      mobile: text(32),
      landline: text(32),
      placeOfBirth: new FormGroup({
        country: new FormControl<string | null>(null),
        region: text(128),
        locality: text(128),
      }),
      address: new FormGroup({
        country: new FormControl<string | null>(null),
        region: text(128),
        locality: text(128),
        street: text(),
        number: text(32),
        building: text(32),
        stair: text(32),
        floor: text(32),
        apartment: text(32),
      }),
    }),
    enrollments: new FormArray<ReturnType<typeof this.createEnrollmentForm>>([]),
  });

  constructor() {
    this.form.controls.roles.valueChanges.subscribe(() => this.updateEnrollmentFields());
    if(this.data.userId) {
      this.loadUser(this.data.userId);
    } else {
      this.form.controls.roles.setValue(this.isAdmin ? (this.data.role ? [this.data.role] : []) : ['student']);
    }
  }

  protected get isAdmin() {
    return this.currentUser()?.type === 'admin';
  }

  protected get isLinked() {
    return !!this.user()?.identityId;
  }

  /** Users do not belong to a session, but nothing can be edited while looking at a closed one. */
  protected get isReadOnly() {
    return this.isLinked || this.sessionSelection.isReadOnly();
  }

  protected get isStudent() {
    return this.form.controls.roles.value.includes('student');
  }

  /** Secretaries cannot edit the details of students that also have other roles. */
  protected get canEditDetails() {
    return this.isAdmin || !this.user()?.roles.some(role => role !== 'student');
  }

  protected get emailChanged() {
    return !!this.user() && this.form.controls.details.controls.email.value !== this.user().email;
  }

  protected get losesEnrollments() {
    return !this.isStudent && this.user()?.enrollments.length > 0;
  }

  private createEnrollmentForm(enrollment?: Enrollment) {
    const form = new FormGroup({
      id: new FormControl<number | undefined>(enrollment?.id),
      studyProgramId: new FormControl<number | null>(null, [Validators.required]),
      enrollmentNumber: new FormControl('', [Validators.required, Validators.maxLength(64)]),
      enrollmentYear: year(),
      groupName: new FormControl('', [Validators.required, Validators.pattern(/^\d+$/)]),
      promotionYear: year(),
      fundingForm: new FormControl<FundingForm | null>(null, [Validators.required]),
      generalAverage: new FormControl<number | null>(null, [Validators.min(1), Validators.max(10)]),
    });
    if(enrollment) form.patchValue(enrollment);
    return form;
  }

  private async loadUser(id: number) {
    this.isLoading.set(true);
    try {
      this.setUser(await firstValueFrom(this.usersService.findOne(id)));
    } catch {
      this.dialogRef.close(false);
    } finally {
      this.isLoading.set(false);
    }
  }

  private setUser(user: User, newEnrollments: typeof this.form.controls.enrollments.controls = []) {
    this.user.set(user);
    this.isEdit.set(true);
    if(user.identityId) return;
    if(user.title && !ACADEMIC_TITLES.includes(user.title)) {
      this.titles.set([user.title, ...ACADEMIC_TITLES]);
    }
    const { details, enrollments, roles } = this.form.controls;
    details.reset(user);
    if(!this.canEditDetails) {
      details.disable();
    }
    enrollments.clear();
    [...user.enrollments.map(enrollment => this.createEnrollmentForm(enrollment)), ...newEnrollments].forEach(form => enrollments.push(form));
    roles.setValue([...new Set([...user.roles, ...(newEnrollments.length > 0 ? ['student' as const] : [])])]);
    if(user.id === this.currentUser()?.id) {
      // Administrators could otherwise lock themselves out
      roles.disable();
    }
  }

  /** Hidden enrollments do not have to be valid. They come back if the student role is selected again. */
  private updateEnrollmentFields() {
    const { enrollments } = this.form.controls;
    if(!this.isStudent) {
      enrollments.disable();
      return;
    }
    enrollments.enable();
    if(enrollments.length === 0) {
      this.addEnrollment();
    }
  }

  protected addEnrollment() {
    this.form.controls.enrollments.push(this.createEnrollmentForm());
  }

  protected removeEnrollment(index: number) {
    this.form.controls.enrollments.removeAt(index);
  }

  protected getExistingEnrollment(index: number) {
    const id = this.form.controls.enrollments.at(index).controls.id.value;
    return this.user()?.enrollments.find(enrollment => enrollment.id === id);
  }

  private validateEmail(control: AbstractControl<string>) {
    const email = control.value?.trim();
    if(!email || email === this.user()?.email) {
      return of(null);
    }
    return timer(500).pipe(
      switchMap(() => this.usersService.checkEmail(email)),
      map(({ existingId }) => existingId == null || existingId === this.user()?.id ? null : { emailUnique: { existingId } }),
    );
  }

  /** Opens the user that already has this email address, and keeps the enrollments that were filled in. */
  protected async editExistingUser() {
    const { existingId } = this.form.controls.details.controls.email.getError('emailUnique');
    const newEnrollments = this.form.controls.enrollments.controls.filter(form => this.isStudent && form.dirty);
    this.isLoading.set(true);
    try {
      this.setUser(await firstValueFrom(this.usersService.findOne(existingId)), newEnrollments);
    } finally {
      this.isLoading.set(false);
    }
  }

  protected async save() {
    if(this.form.invalid || this.form.pending || this.isLoading()) {
      this.form.markAllAsTouched();
      this.scrollToInvalidField();
      return;
    }
    if(this.losesEnrollments && !await this.confirmEnrollmentRemoval()) return;
    const { roles, details, enrollments } = this.form.getRawValue();
    const managesAdministration = [...roles, ...this.user()?.roles || []].some(role => role === 'admin' || role === 'secretary');
    if(this.isAdmin && managesAdministration && !await firstValueFrom(this.auth.enterSudoMode())) return;
    const dto: SaveUserDto = {
      ...details,
      ...(this.isAdmin ? { roles } : {}),
      ...(this.isStudent ? { enrollments: enrollments as UserEnrollmentDto[] } : {}),
    };
    this.isLoading.set(true);
    this.dialogRef.disableClose = true;
    try {
      let documentsGenerated = false;
      if(this.user()) {
        documentsGenerated = (await firstValueFrom(this.usersService.update(this.user().id, dto))).documentsGenerated;
      } else {
        await firstValueFrom(this.usersService.create(dto));
      }
      this.snackBar.open(`Utilizatorul a fost salvat.${documentsGenerated ? ' Documentele au fost regenerate.' : ''}`);
      this.dialogRef.close(true);
    } finally {
      this.dialogRef.disableClose = false;
      this.isLoading.set(false);
    }
  }

  /** The form is long, so the field that prevents saving may be out of sight. */
  private scrollToInvalidField() {
    setTimeout(() => this.elementRef.nativeElement.querySelector('mat-form-field.ng-invalid')
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }

  private confirmEnrollmentRemoval() {
    return firstValueFrom(this.dialog.open<CommonDialogComponent, CommonDialogData, boolean>(CommonDialogComponent, {
      data: {
        title: 'Ștergeți înmatriculările?',
        content: `${this.user().fullName} nu va mai fi student, iar înmatriculările sale vor fi șterse.`,
        actions: [
          { name: 'Anulați', value: false },
          { name: 'Continuați', value: true },
        ],
      },
    }).afterClosed());
  }

}

export interface UserDialogData {
  /** Missing for new users */
  userId?: number;
  /** The role selected for a new user */
  role?: UserType;
}
