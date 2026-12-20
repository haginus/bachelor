import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { getCurrentEnrollment } from '../lib/utils';
import { AuthService } from '../services/auth.service';

/** Graduates can only see their results. */
export const notGraduatedGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const user = await firstValueFrom(inject(AuthService).userData);
  return !getCurrentEnrollment(user)?.graduatedAt || router.createUrlTree(['/student/results']);
};
