import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { CIVIL_STATUS } from '../../../lib/constants';
import { User } from '../../../lib/types';
import { CountryNamePipe } from '../../pipes/country-name.pipe';

/** Shows the personal details needed for the registration documents */
@Component({
  selector: 'app-user-details',
  imports: [
    CountryNamePipe,
    DatePipe,
  ],
  templateUrl: './user-details.component.html',
  styleUrl: './user-details.component.scss',
})
export class UserDetailsComponent {

  user = input.required<User>();

  protected readonly CIVIL_STATUS = CIVIL_STATUS;

}
