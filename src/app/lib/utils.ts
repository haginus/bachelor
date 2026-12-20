import { toSignal } from "@angular/core/rxjs-interop";
import { DOMAIN_TYPES, USER_TYPES } from "./constants";
import { Enrollment, SessionArea, SessionUser, Submission, SubmissionStatus, UserArea } from "./types";
import { interval, map } from "rxjs";

// export interface UrlParam {
//   name: string;
//   value: string | number;
// }


// export function constructUrlWithParams(url: string, params: UrlParam[]) {
//   const paramsStr = params.reduce((str, param) => {
//     if(typeof param === "number") {
//       return "&" + param;
//     } else {
//       return !!param ?
//     }
//   })
// }

export function getErrorMessage(err: any) {
  function maybeTakeFirst(message: any) {
    return message instanceof Array ? message[0] : message;
  }
  return err.error?.message || maybeTakeFirst(err.message) || err.error?.error || $localize`A apărut o eroare.`;
}

export function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatDate(date: Date | string) {
  const d = new Date(date);
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  return [year, month, day].join('-');
}

export function inclusiveDate(dateStr: string | Date) {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + 1);
  return date;
}

export function parseDate(dateStr: string | Date) {
  return new Date(dateStr);
}

export function arrayMap<T, K extends keyof any>(arr: T[], getKey: (item: T) => K) {
  return arr.reduce((map, val) => {
    map[getKey(val)] = val;
    return map;
  }, {} as Record<K, T>);
}

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function toFixedTruncate(number: number, digits: number) {
  let re = new RegExp("(\\d+\\.\\d{" + digits + "})(\\d)");
  // Remove floating point errors first, or 8.06 could become 8.05
  let m = Number(number.toFixed(6)).toString().match(re);
  return m ? parseFloat(m[1]) : number.valueOf();
};

export function copyObject<Type = Object>(object: Type): Type {
  return JSON.parse(JSON.stringify(object));
}

export function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
}

export function dateToDatetimeLocal(dateStr: string | Date | null) {
  if(!dateStr) return null as any as string;
  const date = new Date(dateStr);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Finds the enrollment a student currently acts for */
export function getCurrentEnrollment(user: SessionUser | null | undefined): Enrollment | undefined {
  if(user?.type !== 'student') return undefined;
  return user.enrollments?.find(enrollment => enrollment.id === user.enrollmentId);
}

/** Whether the user has confirmed their details for the area they are in */
export function isAreaValidated(user: SessionUser): boolean {
  return user.type === 'student' ? !!getCurrentEnrollment(user)?.validated : user.validated;
}

export function isSameArea(a: SessionArea, b: SessionArea): boolean {
  return a.type === b.type && a.enrollmentId === b.enrollmentId;
}

/** Path of an area's home page. Users that are not in an area choose one first. */
export function getAreaPath(area: Pick<SessionArea, 'type'> | null | undefined): string {
  switch(area?.type) {
    case 'admin':
    case 'secretary':
      return '/admin';
    case 'teacher':
    case 'student':
      return `/${area.type}`;
    default:
      return '/dashboard';
  }
}

/** Where to go after entering an area: the page requested earlier, if it belongs to the area, or the home page */
export function getLandingUrl(area: Pick<SessionArea, 'type'>, requestedUrl?: string | null): string {
  const path = getAreaPath(area);
  return requestedUrl && ['/', '?'].some(separator => requestedUrl.startsWith(path + separator)) ? requestedUrl : path;
}

export function getEnrollmentDescription({ studyProgram, groupName, promotionYear, graduatedAt }: Enrollment) {
  let str = '';
  if(studyProgram) {
    const domain = studyProgram.domain;
    str += domain ? `${capitalize(DOMAIN_TYPES[domain.type])}, ` : '';
    str += `${studyProgram.name} (${studyProgram.studyForm.toLocaleUpperCase()})`;
  }
  str += $localize` · Gr. ${groupName}`;
  str += ` · ${promotionYear}`;
  return graduatedAt ? $localize`${str} · Absolvent` : str;
}

export function getAreaDescription({ type, enrollment }: UserArea) {
  const str = capitalize(USER_TYPES[type]);
  return enrollment ? `${str} · ${getEnrollmentDescription(enrollment)}` : str;
}

export function getUserDescription(user: SessionUser) {
  return user.type ? getAreaDescription({ ...user, type: user.type, enrollment: getCurrentEnrollment(user) }) : '';
}

export function removeEmptyProperties<T extends Object>(obj: T): Partial<T> {
  const newObj: Partial<T> = {};
  for(const key in obj) {
    const value = obj[key];
    if(value !== null && value !== undefined && value !== '') {
      newObj[key] = value;
    }
  }
  return newObj;
}

export function getNowSignal(intervalMs: number = 60000) {
  return toSignal(interval(intervalMs).pipe(map(() => new Date())), { initialValue: new Date() });
}

export function removeDiacritics(str: string) {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function toComparable(value: string | number | Date): string | number {
  if(value instanceof Date) {
    return value.getTime();
  }
  return value;
}

type GetValueFn<T> = (item: T) => string | number | Date;

export type SortCriterion<T> =
  | GetValueFn<T>
  | {
    getValue: GetValueFn<T>;
    direction?: 'asc' | 'desc';
  };

export function sortArray<T>(array: T[], criteria: SortCriterion<T>[]): T[] {
  function sortFn(a: T, b: T): number {
    for(const criterion of criteria) {
      const getValue = typeof criterion === 'function' ? criterion : criterion.getValue;
      const direction = typeof criterion === 'function' ? 'asc' : criterion.direction ?? 'asc';
      const dir = direction === 'desc' ? -1 : 1;
      const aValue = toComparable(getValue(a));
      const bValue = toComparable(getValue(b));
      if (aValue < bValue) return -1 * dir;
      if (aValue > bValue) return 1 * dir;
    }
    return 0;
  };
  return array.sort(sortFn);
}

export function getProperty(object: any, propertyPath: string): any {
  if(!propertyPath) {
    return undefined;
  }
  const properties = propertyPath.split('.');
  let currentObject = object;
  for (const property of properties) {
    if (currentObject && typeof currentObject === 'object' && property in currentObject) {
      currentObject = currentObject[property];
    } else {
      return undefined;
    }
  }
  return currentObject;
}

export function getSubmissionStatus({ isSubmitted, isValid }: Submission): SubmissionStatus {
  if(isValid === false) return 'invalid';
  if(!isSubmitted) return 'not_submitted';
  return isValid ? 'valid' : 'pending';
}
