import { DatePipe, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CIVIL_STATUS, DOMAIN_TYPES, FUNDING_FORMS } from '../../../lib/constants';
import { Address, Teacher } from '../../../lib/types';
import { UsersService } from '../../../services/users.service';
import { CountryNamePipe } from '../../../shared/pipes/country-name.pipe';
import { UserRolesPipe } from '../../../shared/pipes/user-roles.pipe';

/** Shows every detail of a user, along with all their enrollments */
@Component({
  selector: 'app-user-overview',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    UserRolesPipe,
    TitleCasePipe,
    UpperCasePipe,
  ],
  providers: [CountryNamePipe, DatePipe],
  templateUrl: './user-overview.component.html',
  styleUrl: './user-overview.component.scss',
})
export class UserOverviewComponent {

  private readonly usersService = inject(UsersService);
  private readonly countryName = inject(CountryNamePipe);
  private readonly date = inject(DatePipe);

  readonly userId = input.required<number>();

  protected readonly DOMAIN_TYPES = DOMAIN_TYPES;
  protected readonly FUNDING_FORMS = FUNDING_FORMS;

  protected readonly userResource = rxResource({
    params: () => this.userId(),
    stream: ({ params: id }) => this.usersService.findOne(id),
  });
  protected readonly user = computed<Teacher | undefined>(() => this.userResource.hasValue() ? this.userResource.value() : undefined);
  protected readonly isStudent = computed(() => !!this.user()?.roles.includes('student'));
  protected readonly isTeacher = computed(() => !!this.user()?.roles.includes('teacher'));

  /** Past enrollments are listed last. */
  protected readonly enrollments = computed(() => [...this.user()?.enrollments ?? []]
    .sort((a, b) => Number(!!a.graduatedAt) - Number(!!b.graduatedAt)));
  protected readonly initials = computed(() => {
    const user = this.user();
    return [user?.lastName, user?.firstName].map(name => name?.trim()[0] ?? '').join('').toLocaleUpperCase();
  });
  protected readonly missingReportCount = computed(() => (this.user()?.submittedPaperCount ?? 0) - (this.user()?.plagiarismReportCount ?? 0));

  private readonly allGroups = computed<PropertyGroup[]>(() => {
    const user = this.user();
    if(!user) return [];
    return [
      {
        title: 'Identitate',
        properties: [
          ['CNP', user.cnp],
          ['Carte de identitate', user.identityCardNumber],
          ['Pașaport', user.passportNumber],
          ['Permis de ședere', user.residencePermitNumber],
          ['Cetățenie', this.countryName.transform(user.citizenship)],
          ['Etnie', user.ethnicity],
          ['Stare civilă', CIVIL_STATUS[user.civilStatus]],
        ],
      },
      {
        title: 'Naștere și familie',
        properties: [
          ['Data nașterii', this.date.transform(user.dateOfBirth, 'dd.MM.yyyy')],
          ['Locul nașterii', this.join([user.placeOfBirth?.locality, user.placeOfBirth?.region, this.countryName.transform(user.placeOfBirth?.country)])],
          ['Nume la naștere', user.birthLastName],
          ['Inițiala părintelui', user.parentInitial],
          ['Prenumele tatălui', user.fatherFirstName],
          ['Prenumele mamei', user.motherFirstName],
        ],
      },
      {
        title: 'Contact',
        properties: [
          ['Domiciliu', this.formatAddress(user.address)],
          ['E-mail personal', user.personalEmail],
          ['Telefon fix', user.landline],
        ],
      },
    ];
  });

  /** Only what is filled in. The rest is listed separately, in one place. */
  protected readonly groups = computed(() => this.allGroups()
    .map(({ title, properties }) => ({ title, properties: properties.filter(([, value]) => value) }))
    .filter(({ properties }) => properties.length > 0));
  protected readonly missingProperties = computed(() => [
    ...(this.user()?.mobile ? [] : ['Telefon mobil']),
    ...this.allGroups().flatMap(({ properties }) => properties.filter(([, value]) => !value).map(([name]) => name)),
  ]);

  private formatAddress(address?: Address | null) {
    if(!address) return '';
    const part = (label: string, value?: string | null) => value ? `${label} ${value}` : '';
    return this.join([
      address.street, part('nr.', address.number), part('bl.', address.building), part('sc.', address.stair),
      part('et.', address.floor), part('ap.', address.apartment), address.locality, address.region,
      this.countryName.transform(address.country),
    ]);
  }

  private join(parts: (string | null | undefined)[]) {
    return parts.filter(Boolean).join(', ');
  }

}

interface PropertyGroup {
  title: string;
  properties: [name: string, value: string | null | undefined][];
}
