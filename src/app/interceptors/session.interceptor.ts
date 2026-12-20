import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { SessionSelectionService } from '../services/session-selection.service';

/** Asks for the data of the examination session that the user is looking at. */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionId = inject(SessionSelectionService).selectedId();
  if(sessionId === null || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { 'X-Exam-Session': String(sessionId) } }));
};
