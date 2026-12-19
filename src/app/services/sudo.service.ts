import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { firstValueFrom, from, Observable, tap } from "rxjs";
import { environment } from "../../environments/environment";
import { SudoDialogComponent, SudoDialogData } from "../admin/dialogs/sudo-dialog/sudo-dialog.component";
import { IdentitySignInConfig } from "./identity-sign-in.service";

/**
 * Sudo mode belongs to the session and is checked by the server. Here we only remember when it ends,
 * to know when to ask the user to confirm their identity.
 */
@Injectable({
  providedIn: 'root'
})
export class SudoService {

  private readonly http = inject(HttpClient);
  private readonly dialog = inject(MatDialog);
  private readonly url = `${environment.apiUrl}/auth/sudo`;

  private expiresAt: Date | null = null;
  private pendingRequest: Promise<boolean> | null = null;

  /** Emits whether sudo mode is active. If it is not, the user is asked to confirm their identity first. */
  enterSudoMode(): Observable<boolean> {
    // Several requests may need it at the same time
    this.pendingRequest ??= this.requestSudoMode().finally(() => this.pendingRequest = null);
    return from(this.pendingRequest);
  }

  private async requestSudoMode(): Promise<boolean> {
    if(this.isActive()) {
      return true;
    }
    const { expiresAt, identity } = await firstValueFrom(this.http.get<SudoStatus>(this.url));
    this.setExpirationDate(expiresAt);
    if(this.isActive()) {
      return true;
    }
    const dialogRef = this.dialog.open<SudoDialogComponent, SudoDialogData, boolean>(SudoDialogComponent, {
      data: { identity },
      width: '440px',
    });
    return !!await firstValueFrom(dialogRef.afterClosed());
  }

  /** Starts sudo mode with an FMI Identity code, or with the password of an account that is not linked. */
  confirm(confirmation: { code: string; codeVerifier: string; } | { password: string }): Observable<{ expiresAt: string }> {
    return this.http.post<{ expiresAt: string }>(this.url, confirmation).pipe(
      tap(({ expiresAt }) => this.setExpirationDate(expiresAt)),
    );
  }

  /** Has to be called when the session changes. */
  reset() {
    this.expiresAt = null;
  }

  private setExpirationDate(date: string | null) {
    this.expiresAt = date ? new Date(date) : null;
  }

  private isActive(): boolean {
    // Leave some time for the action itself
    return !!this.expiresAt && this.expiresAt.getTime() - 30_000 > Date.now();
  }

}

interface SudoStatus {
  expiresAt: string | null;
  /** Null if the password has to be used instead */
  identity: IdentitySignInConfig | null;
}
