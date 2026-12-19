import { createPaginatedResolver, parseBooleanParam, parseEnumParam, parseSortDirectionParam } from "../../lib/resolver-factory";
import { removeEmptyProperties } from "../../lib/utils";
import { UsersService } from "../../services/users.service";
import { inject } from "@angular/core";

export const teachersResolver = createPaginatedResolver({
  pageSizes: [25, 50, 100],
  getData: (params) => inject(UsersService).findAll({ ...params, role: 'teacher' }),
  getAdditionalParams: (params) => {
    return removeEmptyProperties({
      sortBy: parseEnumParam(params['sortBy'], ['id', 'firstName', 'lastName', 'email', 'offerCount', 'paperCount', 'plagiarismReportCount', 'missingPlagiarismReportCount']),
      sortDirection: parseSortDirectionParam(params['sortDirection']),
      firstName: params['firstName'],
      lastName: params['lastName'],
      email: params['email'],
      onlyMissingPlagiarismReports: parseBooleanParam(params['onlyMissingPlagiarismReports']),
      detailed: true,
    });
  },
});
