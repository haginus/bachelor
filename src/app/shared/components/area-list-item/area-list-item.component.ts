import { Component, computed, input } from '@angular/core';
import { MatRipple } from '@angular/material/core';
import { MatIcon } from '@angular/material/icon';
import { UserArea } from '../../../lib/types';
import { capitalize, getEnrollmentDescription } from '../../../lib/utils';
import { AREA_ICONS, USER_TYPES } from '../../../lib/constants';

@Component({
  selector: 'app-area-list-item',
  imports: [
    MatRipple,
    MatIcon,
  ],
  templateUrl: './area-list-item.component.html',
  styleUrl: './area-list-item.component.scss'
})
export class AreaListItemComponent {

  area = input.required<UserArea>();

  protected icon = computed(() => AREA_ICONS[this.area().type]);
  protected title = computed(() => capitalize(USER_TYPES[this.area().type]));
  protected description = computed(() => {
    const { enrollment } = this.area();
    return enrollment ? getEnrollmentDescription(enrollment) : null;
  });

}
