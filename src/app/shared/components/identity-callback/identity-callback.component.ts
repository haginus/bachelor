import { Component } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

/**
 * FMI Identity opens this page after signing in. The window that started the process reads the
 * address of this one, then closes it.
 */
@Component({
  selector: 'app-identity-callback',
  imports: [
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="flex-container fullscreen align-center v-align-center">
      <mat-spinner [diameter]="48" />
      <p i18n>Se finalizează autentificarea...</p>
    </div>
  `,
  styles: `
    .flex-container {
      flex-direction: column;
      gap: 16px;
    }
  `,
})
export class IdentityCallbackComponent {}
