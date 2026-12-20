import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionSelectionService } from '../services/session-selection.service';

/** For pages that do not depend on the session or that change its data. They are not available for closed ones. */
export const activeSessionGuard: CanActivateFn = () => {
  return !inject(SessionSelectionService).isReadOnly() || inject(Router).createUrlTree(['/admin']);
};
