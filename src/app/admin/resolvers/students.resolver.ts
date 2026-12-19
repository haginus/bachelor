import { createPaginatedResolver, parseEnumParam, parseIntParam, parseSortDirectionParam } from "../../lib/resolver-factory";
import { removeEmptyProperties } from "../../lib/utils";
import { UsersService } from "../../services/users.service";
import { inject } from "@angular/core";

export const studentsResolver = createPaginatedResolver({
  pageSizes: [25, 50, 100],
  getData: (params) => inject(UsersService).findAll({ ...params, role: 'student' }),
  getAdditionalParams: (params) => {
    return removeEmptyProperties({
      sortBy: parseEnumParam(params['sortBy'], ['id', 'firstName', 'lastName', 'email', 'domain', 'groupName', 'promotionYear']),
      sortDirection: parseSortDirectionParam(params['sortDirection']),
      domainId: parseIntParam(params['domainId']),
      studyProgramId: parseIntParam(params['studyProgramId']),
      groupName: params['groupName'],
      promotionYear: parseIntParam(params['promotionYear']),
      firstName: params['firstName'],
      lastName: params['lastName'],
      email: params['email'],
    });
  },
});
