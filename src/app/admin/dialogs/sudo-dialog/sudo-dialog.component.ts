import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { IdentitySignInConfig, IdentitySignInService } from '../../../services/identity-sign-in.service';
import { SudoService } from '../../../services/sudo.service';
import { LoadingPageBarComponent } from '../../../shared/components/loading-page-bar/loading-page-bar.component';

/** Asks administrators to confirm their identity. Closes with `true` when sudo mode is active. */
@Component({
  selector: 'app-sudo-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    LoadingPageBarComponent,
  ],
  templateUrl: './sudo-dialog.component.html',
  styleUrls: ['./sudo-dialog.component.scss'],
})
export class SudoDialogComponent {

  protected readonly identity = inject<SudoDialogData>(MAT_DIALOG_DATA).identity;
  private readonly dialogRef = inject(MatDialogRef<SudoDialogComponent, boolean>);
  private readonly sudoService = inject(SudoService);
  private readonly identitySignIn = inject(IdentitySignInService);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly passwordForm = new FormGroup({
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  protected readonly isLoading = signal(false);
  /** The window of FMI Identity can only be opened after everything it needs is ready. */
  protected readonly isReady = signal(false);

  constructor() {
    if(this.identity) {
      this.identitySignIn.prepare(this.identity).then(
        () => this.isReady.set(true),
        error => {
          console.error(error);
          this.snackBar.open('FMI Identity nu este disponibil momentan. Încercați din nou mai târziu.');
        },
      );
    }
  }

  protected async confirmWithIdentity() {
    this.isLoading.set(true);
    try {
      await this.confirm(await this.identitySignIn.requestCode());
    } catch(error) {
      if(error?.code && error.code !== 'POPUP_CLOSED_BY_USER') {
        this.snackBar.open('Confirmarea cu FMI Identity a eșuat. Încercați din nou.');
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  protected async confirmWithPassword() {
    if(this.passwordForm.invalid || this.isLoading()) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.isLoading.set(true);
    try {
      await this.confirm(this.passwordForm.getRawValue());
    } catch {
      // The error is shown by the interceptor
      this.passwordForm.reset();
    } finally {
      this.isLoading.set(false);
    }
  }

  private async confirm(confirmation: Parameters<SudoService['confirm']>[0]) {
    await firstValueFrom(this.sudoService.confirm(confirmation));
    this.dialogRef.close(true);
  }

}

export interface SudoDialogData {
  /** Null if the account is not linked to FMI Identity, so the password from this app is needed */
  identity: IdentitySignInConfig | null;
}
