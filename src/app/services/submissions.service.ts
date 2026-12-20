import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { firstValueFrom, Observable } from "rxjs";
import { environment } from "../../environments/environment";
import { ExamStatus, Paginated, PaginatedQuery, SessionResult, Submission, SubmissionDetails, SubmissionOverview, SubmissionStatus } from "../lib/types";
import { removeEmptyProperties } from "../lib/utils";
import { FilesService } from "./files.service";

@Injectable({
  providedIn: 'any'
})
export class SubmissionsService {

  constructor(
    private readonly http: HttpClient,
    private readonly filesService: FilesService,
  ) {}

  private readonly apiUrl = `${environment.apiUrl}/submissions`;

  findAll(params: SubmissionQueryDto): Observable<Paginated<Submission>> {
    return this.http.get<Paginated<Submission>>(this.apiUrl, { params: removeEmptyProperties(params) });
  }

  /** Lists registrations with the grades of the students. By default, only those that were submitted. */
  findAllOverviews(params: Partial<PaginatedQuery<SubmissionOverviewFilters>>) {
    return this.http.get<Paginated<SubmissionOverview>>(`${this.apiUrl}/overviews`, { params: removeEmptyProperties(params) as Record<string, any> });
  }

  findOverview(id: number) {
    return this.http.get<SubmissionDetails>(`${this.apiUrl}/overviews/${id}`);
  }

  validate(id: number, dto: { isValid: boolean; generalAverage?: number; ignoreRequiredDocuments?: boolean; }) {
    return this.http.post<Submission>(`${this.apiUrl}/${id}/validate`, dto);
  }

  undoValidation(id: number) {
    return this.http.post<Submission>(`${this.apiUrl}/${id}/undo-validation`, {});
  }

  async saveDocumentsArchive({ filters = {}, documentNames, groupStrategy }: SubmissionDocumentsArchiveDto) {
    const params = removeEmptyProperties({ documentNames, groupStrategy }) as Record<string, any>;
    Object.entries(removeEmptyProperties(filters)).forEach(([name, value]) => params[`filters[${name}]`] = value);
    const file = await firstValueFrom(this.filesService.getFileWithProgress(`${this.apiUrl}/export/zip`, {
      params,
      indeterminateTitle: 'Se generează arhiva...',
      determinateTitle: 'Se descarcă arhiva...',
    }));
    this.filesService.saveFile(file);
  }

  findMine(): Observable<Submission> {
    return this.http.get<Submission>(`${this.apiUrl}/me`);
  }

  findMyResults(): Observable<SessionResult[]> {
    return this.http.get<SessionResult[]>(`${this.apiUrl}/me/results`);
  }

  findOne(id: number): Observable<Submission> {
    return this.http.get<Submission>(`${this.apiUrl}/${id}`);
  }

  getExportCsv() {
    return this.filesService.getFileWithProgress(`${this.apiUrl}/export/csv`, { indeterminateTitle: $localize`Se generează fișierul...` });
  }

  getStats() {
    return this.http.get<SubmissionStats>(`${this.apiUrl}/stats`);
  }

  submit(id: number) {
    const url = `${this.apiUrl}/${id}/submit`;
    return this.http.post<Submission>(url, {});
  }

  unsubmit(id: number) {
    const url = `${this.apiUrl}/${id}/unsubmit`;
    return this.http.post<Submission>(url, {});
  }

}

export interface SubmissionQueryDto {
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  hasWrittenExam?: boolean;
  writtenExamState?: string;
  domainId?: number;
  studentName?: string;
}

export interface SubmissionStats {
  totalWithWrittenExam: number;
  notGraded: number;
  initiallyGraded: number;
  disputed: number;
  disputeGraded: number;
}

export interface SubmissionOverviewFilters {
  status?: SubmissionStatus;
  examStatus?: ExamStatus;
  /** Whether the paper is assigned to a committee */
  assigned?: boolean;
  domainId?: number;
  studyProgramId?: number;
  search?: string;
}

interface SubmissionDocumentsArchiveDto {
  filters?: SubmissionOverviewFilters;
  documentNames?: string[];
  groupStrategy?: 'paper' | 'document_name';
}
