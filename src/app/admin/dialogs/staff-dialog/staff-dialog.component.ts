import { Component, Inject } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, map, of, switchMap, timer } from 'rxjs';
import { CNPValidator } from '../../../validators/CNP-validator';
import { SessionUser, StaffRole, User } from '../../../lib/types';
import { STAFF_ROLES } from '../../../lib/constants';
import { AuthService } from '../../../services/auth.service';
import { UpdateUserDto, UsersService } from '../../../services/users.service';

const ACADEMIC_TITLES = ['Prof.univ.dr.', 'Conf.univ.dr.', 'Lect.univ.dr.', 'Asist.dr.', 'Asist. drd.', 'Asist.(det.) drd.', 'Drd.'];

/** Manages the details and the roles of teachers, secretaries and administrators */
@Component({
  selector: 'app-staff-dialog',
  templateUrl: './staff-dialog.component.html',
  styleUrls: ['./staff-dialog.component.scss'],
  standalone: false
})
export class StaffDialogComponent {

  constructor(
    @Inject(MAT_DIALOG_DATA) data: StaffDialogData,
    private readonly usersService: UsersService,
    private readonly auth: AuthService,
    private readonly dialogRef: MatDialogRef<StaffDialogComponent>,
    private readonly snackBar: MatSnackBar,
  ) {
    this.mode = data.mode;
    this.user = data.user;
    this.auth.userData.pipe(takeUntilDestroyed()).subscribe(user => {
      this.currentUser = user;
    });
    this.resetForm(data.user ? this.getStaffRoles(data.user) : data.roles || []);
  }

  mode: StaffDialogData['mode'];
  user?: User;
  currentUser: SessionUser;
  isLoading = false;
  titles: string[] = [];

  readonly STAFF_ROLES = STAFF_ROLES;

  form = new FormGroup({
    title: new FormControl<string | null>(null),
    lastName: new FormControl('', [Validators.required]),
    firstName: new FormControl('', [Validators.required]),
    cnp: new FormControl<string | null>(null, [CNPValidator]),
    email: new FormControl('', {
      validators: [Validators.required, Validators.email],
      asyncValidators: (control) => this.validateEmail(control),
    }),
    roles: new FormControl<StaffRole[]>([]),
  });

  /** The details of linked users are managed in FMI Identity. Only their roles can change. */
  get isLinked() {
    return !!this.user?.identityId;
  }

  /** Administrators cannot remove their own access */
  get isCurrentUser() {
    return !!this.user && this.user.id === this.currentUser?.id;
  }

  get emailChanged() {
    return this.mode === 'edit' && this.form.controls.email.value !== this.user.email;
  }

  private getStaffRoles(user: User) {
    return user.roles.filter((role): role is StaffRole => role !== 'student');
  }

  private resetForm(roles: StaffRole[]) {
    const { title = null, lastName = '', firstName = '', cnp = null, email = '' } = this.user || {};
    this.titles = !title || ACADEMIC_TITLES.includes(title) ? ACADEMIC_TITLES : [title, ...ACADEMIC_TITLES];
    this.form.reset({ title, lastName, firstName, cnp, email, roles });
    this.form.enable();
    const { roles: rolesControl, ...detailControls } = this.form.controls;
    rolesControl.setValidators(this.mode === 'create' ? Validators.required : null);
    rolesControl.updateValueAndValidity();
    if(this.isLinked) {
      Object.values(detailControls).forEach(control => control.disable());
    }
    if(this.isCurrentUser) {
      rolesControl.disable();
    }
  }

  private validateEmail(control: AbstractControl<string>) {
    const email = control.value?.trim();
    if(!email || email === this.user?.email) {
      return of(null);
    }
    return timer(500).pipe(
      switchMap(() => this.usersService.checkEmail(email)),
      map(({ existingId }) => existingId == null || existingId === this.user?.id ? null : { emailUnique: { existingId } }),
    );
  }

  /** Gives the chosen roles to the user that already has this email address. */
  async editExistingUser() {
    const { existingId } = this.form.controls.email.getError('emailUnique');
    const roles = this.form.controls.roles.value;
    this.isLoading = true;
    try {
      this.user = await firstValueFrom(this.usersService.findOne(existingId));
      this.mode = 'edit';
      this.resetForm([...new Set([...this.getStaffRoles(this.user), ...roles])]);
    } finally {
      this.isLoading = false;
    }
  }

  private getDto(): UpdateUserDto {
    const { roles, cnp, ...details } = this.form.getRawValue();
    if(this.isLinked) {
      const { title, firstName, lastName, cnp, email } = this.user;
      return { title, firstName, lastName, cnp, email, roles };
    }
    return { ...details, cnp: cnp || null, roles: this.isCurrentUser ? undefined : roles };
  }

  async save() {
    const dto = this.getDto();
    const managesAdministration = [...dto.roles || [], ...this.user?.roles || []].some(role => role === 'admin' || role === 'secretary');
    if(managesAdministration && !await firstValueFrom(this.auth.enterSudoMode())) return;
    this.isLoading = true;
    try {
      const result = this.mode === 'create'
        ? await firstValueFrom(this.usersService.create(dto))
        : (await firstValueFrom(this.usersService.update(this.user.id, dto))).result;
      this.dialogRef.close(result);
      this.snackBar.open('Utilizatorul a fost salvat.');
    } finally {
      this.isLoading = false;
    }
  }

}

export interface StaffDialogData {
  mode: 'view' | 'create' | 'edit';
  user?: User;
  /** The roles selected for a new user */
  roles?: StaffRole[];
}
