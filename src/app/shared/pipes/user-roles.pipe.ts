import { Pipe, PipeTransform } from '@angular/core';
import { USER_TYPES } from '../../lib/constants';
import { UserType } from '../../lib/types';
import { capitalize } from '../../lib/utils';

@Pipe({ name: 'userRoles' })
export class UserRolesPipe implements PipeTransform {
  transform(roles: UserType[]): string {
    return roles.map(role => capitalize(USER_TYPES[role])).join(', ') || '-';
  }
}
