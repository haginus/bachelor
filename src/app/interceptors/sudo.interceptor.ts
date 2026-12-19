import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { catchError, switchMap, throwError } from "rxjs";
import { SudoService } from "../services/sudo.service";

/** Asks the user to confirm their identity when the server requires it, then tries again. */
export const sudoInterceptor: HttpInterceptorFn = (req, next) => {
  const sudoService = inject(SudoService);
  return next(req).pipe(
    catchError(err => {
      if(!isSudoRequired(err)) {
        return throwError(() => err);
      }
      sudoService.reset();
      return sudoService.enterSudoMode().pipe(
        switchMap(isActive => isActive ? next(req) : throwError(() => err)),
      );
    }),
  );
};

export function isSudoRequired(err: any): boolean {
  return err instanceof HttpErrorResponse && err.status === 403 && err.error?.error === 'SUDO_REQUIRED';
}
