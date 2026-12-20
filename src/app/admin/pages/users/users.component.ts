import { Component, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { firstValueFrom, map, shareReplay } from 'rxjs';
import { DOMAIN_TYPES, USER_ROLES, USER_TYPES } from '../../../lib/constants';
import { Enrollment, Teacher, User, UserArea, UserType } from '../../../lib/types';
import { capitalize, getAreaDescription, getAreaPath, getEnrollmentDescription } from '../../../lib/utils';
import { AuthService } from '../../../services/auth.service';
import { DomainsService } from '../../../services/domains.service';
import { UsersService } from '../../../services/users.service';
import { CommonDialogComponent, CommonDialogData } from '../../../shared/components/common-dialog/common-dialog.component';
import { LogLinkDirective } from '../../../shared/directives/log-link.directive';
import { UserRolesPipe } from '../../../shared/pipes/user-roles.pipe';
import { AppTable, FilterValues, Option, TableFilter, TableQueryLoader } from '../../../shared/table/table.component';
import { TableModule } from '../../../shared/table/table.module';
import { StandardImportDialogComponent } from '../../abstract/import-dialog.component';
import { UserOverviewComponent } from '../../components/user-overview/user-overview.component';
import { StudentImportDialogComponent } from '../../dialogs/student-import-dialog/student-import-dialog.component';
import { UserDialogComponent, UserDialogData } from '../../dialogs/user-dialog/user-dialog.component';

/** Administrators manage everyone here. Secretaries only see and manage students. */
@Component({
  selector: 'app-users',
  imports: [
    TableModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    LogLinkDirective,
    UserOverviewComponent,
    UserRolesPipe,
  ],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {

  private readonly usersService = inject(UsersService);
  private readonly domainsService = inject(DomainsService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly table = viewChild<AppTable<Teacher>>(AppTable);
  protected readonly currentUser = toSignal(this.auth.userData);
  protected readonly isAdmin = computed(() => this.currentUser()?.type === 'admin');
  protected readonly lockedFilters = computed<FilterValues>(() => this.isAdmin() ? {} : { role: 'student' });
  protected readonly role = computed<UserType | undefined>(() => this.table()?.filterValues()['role']);

  protected readonly displayedColumns = computed(() => [
    'expand', 'id', 'lastName', 'email', 'roles',
    ...(this.role() === 'student' ? ['enrollments'] : []),
    ...(this.role() === 'teacher' ? ['offerCount', 'paperCount'] : []),
    'actions',
  ]);

  private readonly domains$ = this.domainsService.findAll().pipe(shareReplay(1));

  protected readonly filters: TableFilter[] = [
    {
      property: 'role', name: 'Rol', icon: 'group',
      options: USER_ROLES.map(role => ({ label: capitalize(USER_TYPES[role]), value: role })),
    },
    {
      property: 'domainId', name: 'Domeniu', icon: 'category', valueType: 'number',
      visible: ({ role }) => role === 'student',
      options: this.domains$.pipe(map(domains => domains.map(({ id, name, type }) => ({ label: `${name}, ${DOMAIN_TYPES[type]}`, value: id })))),
    },
    {
      property: 'studyProgramId', name: 'Program de studiu', icon: 'school', valueType: 'number',
      dependsOn: ['domainId'],
      visible: ({ role, domainId }) => role === 'student' && !!domainId,
      options: ({ domainId }) => this.getStudyProgramOptions(domainId),
    },
    { property: 'groupName', name: 'Grupă', icon: 'groups', type: 'text', visible: ({ role }) => role === 'student' },
    { property: 'promotionYear', name: 'Promoție', icon: 'event', type: 'number', visible: ({ role }) => role === 'student' },
    {
      property: 'onlyMissingPlagiarismReports', name: 'Referate', icon: 'task', valueType: 'boolean',
      visible: ({ role }) => role === 'teacher',
      options: [{ label: 'Cu referate lipsă', value: true }],
    },
  ];

  protected readonly queryLoader: TableQueryLoader<Teacher> = query =>
    this.usersService.findAll({ ...query, includeGraduates: true, detailed: query['role'] === 'teacher' });

  private getStudyProgramOptions(domainId: number) {
    return this.domains$.pipe(map((domains): Option<number>[] => (
      domains.find(domain => domain.id === domainId)?.studyPrograms || []
    ).map(({ id, name, studyForm }) => ({ label: `${name} (${studyForm.toLocaleUpperCase()})`, value: id }))));
  }

  protected getEnrollmentDescription = (enrollment: Enrollment) => getEnrollmentDescription(enrollment);

  /** Linked users are managed in FMI Identity */
  protected canEdit(user: User) {
    return !user.identityId;
  }

  protected canDelete(user: User) {
    return !user.identityId && user.id !== this.currentUser()?.id &&
      (this.isAdmin() || user.roles.every(role => role === 'student'));
  }

  /** Administrators cannot act as other administrators */
  protected getImpersonationAreas(user: User): UserArea[] {
    if(!this.isAdmin() || user.id === this.currentUser()?.id) return [];
    const staffAreas = (['secretary', 'teacher'] as const)
      .filter(type => user.roles.includes(type))
      .map(type => ({ type, enrollmentId: null }));
    // Graduates can only see their results
    const studentAreas = user.enrollments.filter(enrollment => !enrollment.graduatedAt || enrollment.hasResults).map(enrollment => ({ type: 'student' as const, enrollmentId: enrollment.id, enrollment }));
    return [...staffAreas, ...studentAreas];
  }

  protected getAreaDescription = getAreaDescription;

  protected async openDialog(user?: User) {
    const dialogRef = this.dialog.open<UserDialogComponent, UserDialogData, boolean>(UserDialogComponent, {
      data: { userId: user?.id, role: this.role() },
      width: '800px',
      maxWidth: 'calc(100vw - 32px)',
      autoFocus: user ? 'dialog' : 'first-tabbable',
    });
    if(await firstValueFrom(dialogRef.afterClosed())) {
      this.table().refresh();
    }
  }

  protected async deleteUser(user: User) {
    const dialogRef = this.dialog.open<CommonDialogComponent, CommonDialogData, boolean>(CommonDialogComponent, {
      data: {
        title: 'Ștergeți utilizatorul?',
        content: `${user.fullName} nu se va mai putea autentifica${user.roles.includes('student') ? ', iar înmatriculările sale vor fi șterse' : ''}.`,
        actions: [
          { name: 'Anulați', value: false },
          { name: 'Ștergeți', value: true },
        ],
      },
    });
    if(!await firstValueFrom(dialogRef.afterClosed())) return;
    await firstValueFrom(this.usersService.delete(user.id));
    this.snackBar.open('Utilizatorul a fost șters.');
    this.table().refresh();
  }

  protected async resendActivationEmail(user: User) {
    await firstValueFrom(this.usersService.sendActivationEmail(user.id));
    this.snackBar.open('Link de activare trimis.');
  }

  protected async impersonate(user: User, area: UserArea) {
    const result = await firstValueFrom(this.auth.impersonateUser(user.id, { type: area.type, enrollmentId: area.enrollmentId }));
    if(!result.error) {
      this.router.navigate([getAreaPath(result.user)]);
    }
  }

  protected async importStudents() {
    const dialogRef = this.dialog.open(StudentImportDialogComponent);
    if(await firstValueFrom(dialogRef.afterClosed())) {
      this.table().refresh();
    }
  }

  protected async importTeachers() {
    const dialogRef = this.dialog.open(StandardImportDialogComponent, {
      data: {
        title: 'Adăugare profesori din .CSV',
        description: 'Încărcați un fișier CSV conform specificațiilor.',
        specification$: this.usersService.getImportSpecification('teacher'),
        uploadFile: (file: File) => this.usersService.importTeachers(file),
      }
    });
    if(await firstValueFrom(dialogRef.afterClosed())) {
      this.table().refresh();
    }
  }

}
