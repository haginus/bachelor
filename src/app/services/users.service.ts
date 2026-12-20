import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Enrollment, ImportResponse, ImportSpecification, Paginated, Teacher, User, UserLookupResult, UserType } from '../lib/types';
import { removeEmptyProperties } from '../lib/utils';
import { ImportJobsService } from './import-jobs.service';

@Injectable({
  providedIn: 'any'
})
export class UsersService {

  constructor(
    private readonly http: HttpClient,
    private readonly importJobsService: ImportJobsService,
  ) {}

  private readonly baseUrl = `${environment.apiUrl}/users`;

  /** Lists users, with their enrollments. Only administrators can list users other than students. */
  findAll(query: UserQueryDto = {}): Observable<Paginated<Teacher>> {
    return this.http.get<Paginated<Teacher>>(this.baseUrl, { params: removeEmptyProperties(query) });
  }

  findOne(id: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${id}`);
  }

  lookupTeachers(query: { search?: string; limit?: number; offset?: number; } = {}): Observable<Paginated<UserLookupResult>> {
    return this.http.get<Paginated<UserLookupResult>>(`${this.baseUrl}/lookup`, { params: { role: 'teacher', ...removeEmptyProperties(query) } });
  }

  lookupTeacher(id: number): Observable<UserLookupResult> {
    return this.http.get<Paginated<UserLookupResult>>(`${this.baseUrl}/lookup`, { params: { role: 'teacher', ids: id } }).pipe(
      map(({ rows }) => {
        if(!rows[0]) throw new Error("Teacher not found");
        return rows[0];
      }),
    );
  }

  create(dto: SaveUserDto): Observable<User> {
    return this.http.post<User>(this.baseUrl, dto);
  }

  update(id: number, dto: SaveUserDto): Observable<{ result: User; documentsGenerated: boolean; }> {
    return this.http.put<{ result: User; documentsGenerated: boolean; }>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getImportSpecification(role: ImportedRole): Observable<ImportSpecification> {
    return this.http.get<ImportSpecification>(`${this.baseUrl}/import/specification`, { params: { role } });
  }

  importStudents(file: File, studyProgramId: number) {
    return this.import<Enrollment>(file, { role: 'student', studyProgramId: studyProgramId.toString() });
  }

  importTeachers(file: File) {
    return this.import<User>(file, { role: 'teacher' });
  }

  private import<EntityType>(file: File, fields: { role: ImportedRole; studyProgramId?: string; }) {
    const formData: FormData = new FormData();
    Object.entries(fields).forEach(([name, value]) => formData.append(name, value));
    formData.append('file', file, file.name);
    return this.importJobsService.createAndWatchImportJob<any, EntityType>(
      () => this.http.post<ImportResponse<any, EntityType>>(`${this.baseUrl}/import`, formData)
    );
  }

  sendActivationEmail(userId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${userId}/resend-activation-email`, {});
  }

  checkEmail(email: string): Observable<{ existingId: number | null }> {
    const url = `${this.baseUrl}/check-email`;
    return this.http.get<{ existingId: number | null }>(url, { params: { email } });
  }

}

type ImportedRole = 'student' | 'teacher';

export interface UserQueryDto {
  role?: UserType;
  search?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  domainId?: number;
  studyProgramId?: number;
  groupName?: string;
  promotionYear?: number;
  /** Include the enrollments from which the students graduated */
  includeGraduates?: boolean;
  /** Include the teacher counters */
  detailed?: boolean;
  onlyMissingPlagiarismReports?: boolean;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export type SaveUserDto = Partial<Omit<User, 'id' | 'identityId' | 'validated' | 'fullName' | 'profile' | 'enrollments'>> & {
  enrollments?: UserEnrollmentDto[];
};

export type UserEnrollmentDto = Pick<Enrollment, 'studyProgramId' | 'groupName' | 'promotionYear' | 'enrollmentNumber' | 'enrollmentYear' | 'fundingForm' | 'generalAverage'> & {
  /** Missing for new enrollments */
  id?: number;
};
