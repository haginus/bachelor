import { ApplicationConfig, importProvidersFrom, inject, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import { isActive, provideRouter, Router, TitleStrategy, ViewTransitionInfo, withViewTransitions } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MatPaginatorIntlRo } from './providers/mat-paginator-intl-ro';
import { AppTitleStrategy } from './providers/app-title-strategy';
import { environment } from '../environments/environment';
import { RECAPTCHA_LANGUAGE, RECAPTCHA_SETTINGS } from 'ng-recaptcha';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { CodeEditorModule } from '@ngstack/code-editor';
import { authInterceptor } from './interceptors/auth.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { sudoInterceptor } from './interceptors/sudo.interceptor';
import { sessionInterceptor } from './interceptors/session.interceptor';
import { languageInterceptor } from './interceptors/language.interceptor';

/** Changing the filters of a table only changes the query parameters, so the page should not be animated. */
function skipTransitionOnSamePage({ transition }: ViewTransitionInfo) {
  const router = inject(Router);
  const targetUrl = router.currentNavigation()?.finalUrl;
  const samePage = targetUrl && isActive(targetUrl, router, {
    paths: 'exact', matrixParams: 'exact', fragment: 'ignored', queryParams: 'ignored',
  })();
  if(samePage) {
    transition.skipTransition();
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes, withViewTransitions({ onViewTransitionCreated: skipTransitionOnSamePage })),
    provideHttpClient(
      withInterceptors([
        languageInterceptor,
        sudoInterceptor,
        authInterceptor,
        sessionInterceptor,
        errorInterceptor
      ])
    ),
    provideAnimations(),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    { provide: MAT_SNACK_BAR_DEFAULT_OPTIONS, useValue: { duration: 4000, horizontalPosition: 'center' } },
    { provide: MatPaginatorIntl, useClass: MatPaginatorIntlRo },
    { provide: RECAPTCHA_SETTINGS, useValue: { siteKey: environment.captchaKey, } },
    { provide: RECAPTCHA_LANGUAGE, useFactory: (locale: string) => locale, deps: [LOCALE_ID] },
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: { appearance: 'outline', subscriptSizing: 'dynamic' }
    },
    importProvidersFrom(CodeEditorModule.forRoot()),
  ],
};
