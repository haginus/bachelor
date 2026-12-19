import { Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { BehaviorSubject, combineLatest, firstValueFrom, Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { StaffDialogComponent, StaffDialogData } from '../../dialogs/staff-dialog/staff-dialog.component';
import { AuthService } from '../../../services/auth.service';
import { rowAnimation } from '../../../row-animations';
import { SessionUser, User } from '../../../lib/types';
import { arrayMap } from '../../../lib/utils';
import { UsersService } from '../../../services/users.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-admins',
  templateUrl: './admins.component.html',
  styleUrls: ['./admins.component.scss'],
  animations: [
    rowAnimation,
  ],
  standalone: false
})
export class AdminsComponent {

  constructor(
    private usersService: UsersService,
    private auth: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private snackbar: MatSnackBar
  ) {
    combineLatest([this.auth.enterSudoMode(), this.performedActions]).pipe(
      takeUntilDestroyed(),
      switchMap(([password]) => {
        if(!password) return of([]);
        this.isLoadingResults = true;
        return this.findAll().pipe(catchError(() => of([])));
      }),
    ).subscribe(users => {
      this.isLoadingResults = false;
      this.users = users;
    });

    this.auth.userData.pipe(takeUntilDestroyed()).subscribe(user => {
      this.currentUser = user;
    });
  }

  displayedColumns: string[] = ['id', 'lastName', 'firstName', 'email', 'roles', 'actions'];
  users: User[] = [];
  currentUser: SessionUser;
  isLoadingResults = true;

  performedActions: BehaviorSubject<string> = new BehaviorSubject('');

  private findAll(): Observable<User[]> {
    return combineLatest(
      (['admin', 'secretary'] as const).map(role => this.usersService.findAll({ role, limit: 1000 }))
    ).pipe(
      map(results => Object.values(arrayMap(results.flatMap(({ rows }) => rows), user => user.id))),
    );
  }

  refreshResults() {
    this.performedActions.next('refresh');
  }

  async addUser() {
    const dialogRef = this.dialog.open<StaffDialogComponent, StaffDialogData, User>(StaffDialogComponent, {
      data: { mode: 'create', roles: ['admin'] }
    });
    if(!await firstValueFrom(dialogRef.afterClosed())) return;
    this.performedActions.next('addUser');
  }

  async editUser(user: User) {
    const dialogRef = this.dialog.open<StaffDialogComponent, StaffDialogData, User>(StaffDialogComponent, {
      data: { mode: 'edit', user }
    });
    if(!await firstValueFrom(dialogRef.afterClosed())) return;
    this.performedActions.next('editUser');
  }

  async resendActivationCode(user: User) {
    await firstValueFrom(this.usersService.sendActivationEmail(user.id));
    this.snackbar.open("Link de activare trimis.");
  }

  impersonateSecretary(user: User) {
    this.auth.impersonateUser(user.id, { type: 'secretary', enrollmentId: null }).subscribe(result => {
      if(!result.error) {
        this.router.navigate(['admin']);
      }
    });
  }

}
