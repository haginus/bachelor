import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { catchError, of, switchMap } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { SessionSelectionService } from '../../../services/session-selection.service';
import { SessionSettingsService } from '../../../services/session-settings.service';

/** Lets administrators and secretaries look at closed sessions. Hidden until there is one. */
@Component({
  selector: 'app-session-picker',
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './session-picker.component.html',
  styleUrl: './session-picker.component.scss',
})
export class SessionPickerComponent {

  private readonly sessionSettingsService = inject(SessionSettingsService);
  private readonly sessionSelection = inject(SessionSelectionService);

  protected readonly currentSession = toSignal(inject(AuthService).sessionSettings);
  // The list changes when a new session starts
  protected readonly sessions = toSignal(inject(AuthService).sessionSettings.pipe(
    switchMap(() => this.sessionSettingsService.findAll().pipe(catchError(() => of([])))),
  ), { initialValue: [] });
  protected readonly selectedId = computed(() => this.sessionSelection.selectedId() ?? this.sessions().find(session => !session.closedAt)?.id);

  protected select(id: number, isClosed: boolean) {
    if(id !== this.selectedId()) {
      this.sessionSelection.select(isClosed ? id : null);
    }
  }

}
