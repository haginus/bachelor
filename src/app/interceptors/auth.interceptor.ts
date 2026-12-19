import { inject } from "@angular/core";
import { HttpContextToken, HttpInterceptorFn } from "@angular/common/http";
import { AccessTokenService } from "../services/access-token.service";
import { from, switchMap } from "rxjs";

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if(req.context.get(skipAuthToken)) {
    return next(req);
  }
  const accessTokenService = inject(AccessTokenService);
  return from(accessTokenService.getAccessToken()).pipe(
    switchMap(token => {
      if(!token) {
        return next(req);
      }
      const authReq = req.clone({
        headers: req.headers.set('Authorization', `Bearer ${token}`),
      });
      return next(authReq);
    }),
  );
};

export const skipAuthToken = new HttpContextToken<boolean>(() => false);
