import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AREA_ICONS, STUDY_FORMS } from '../lib/constants';
import { UserArea } from '../lib/types';
import { getLandingUrl, isSameArea } from '../lib/utils';
import { AuthService } from '../services/auth.service';

/** Lets the user choose the area they want to enter */
@Component({
  selector: 'app-area-dashboard',
  imports: [
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {

  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected user = toSignal(this.auth.userData);
  protected areas = toSignal(this.auth.areas, { initialValue: [] });
  protected adminArea = computed(() => this.areas().find(area => area.type === 'admin'));
  protected secretaryArea = computed(() => this.areas().find(area => area.type === 'secretary'));
  protected teacherArea = computed(() => this.areas().find(area => area.type === 'teacher'));
  protected studentAreas = computed(() => this.areas().filter(area => area.type === 'student'));
  protected isEntering = signal(false);

  protected readonly AREA_ICONS = AREA_ICONS;
  protected readonly STUDY_FORMS = STUDY_FORMS;

  async enter(area: UserArea) {
    this.isEntering.set(true);
    try {
      if(!isSameArea(area, this.user())) {
        const result = await firstValueFrom(this.auth.switchArea(area));
        if(result.error) return;
      }
      await this.router.navigateByUrl(getLandingUrl(area, this.route.snapshot.queryParamMap.get('next')));
    } finally {
      this.isEntering.set(false);
    }
  }

}
