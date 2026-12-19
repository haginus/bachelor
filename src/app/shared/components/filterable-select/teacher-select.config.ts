import { FilterableSelectConfig } from "./filterable-select";
import { inject } from "@angular/core";
import { UserLookupResult } from "../../../lib/types";
import { UsersService } from "../../../services/users.service";

export const getTeacherSelectConfig = (): FilterableSelectConfig<UserLookupResult, number> => {
  const usersService = inject(UsersService);
  return {
    clearable: true,
    getOptions: (query) => usersService.lookupTeachers(query),
    getSelectedOption: (value) => usersService.lookupTeacher(value),
    getOptionLabel: (option) => option.fullName,
    getOptionValue: (option) => option.id,
  };
};
