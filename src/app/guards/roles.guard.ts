import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { UserType } from '../lib/types';
import { getAreaPath } from '../lib/utils';

export const rolesGuard: (allowedRoles: UserType | UserType[]) => CanActivateFn = (allowedRoles) => {
  const expectedRoles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return async (_route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const user = await firstValueFrom(authService.userData);
    if(!user) {
      return false;
    }
    if(!expectedRoles.includes(user.type)) {
      // Once the user chooses an area, take them to the page they wanted to open
      const queryParams = !user.type && state.url !== '/' ? { next: state.url } : {};
      return router.createUrlTree([getAreaPath(user)], { queryParams });
    }
    return true;
  };
};
