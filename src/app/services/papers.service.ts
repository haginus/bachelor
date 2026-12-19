import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { AuthService } from "./auth.service";
import { MatSnackBar } from "@angular/material/snack-bar";
import { Observable, catchError, firstValueFrom, map, of } from "rxjs";
import { environment } from "../../environments/environment";
import { DocumentReuploadRequest, Paginated, Paper, PaperType } from "../lib/types";
import { removeEmptyProperties } from "../lib/utils";
import { FilesService } from "./files.service";

@Injectable({
  providedIn: 'any'
})
export class PapersService {

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private filesService: FilesService,
    private snackbar: MatSnackBar
  ) {}

  private readonly apiUrl = `${environment.apiUrl}/papers`;

  findAll(params: PaperQueryDto): Observable<Paginated<Paper>> {
    return this.http.get<Paginated<Paper>>(this.apiUrl, { params: removeEmptyProperties(params) });
  }

  findMineStudent() {
    return this.http.get<Paper>(`${this.apiUrl}/me`);
  }

  findMineTeacher() {
    return this.http.get<Paper[]>(`${this.apiUrl}/me`);
  }

  getXlsxExport(params?: { onlySubmitted?: boolean; teacherId?: number; }) {
    return this.filesService.getFileWithProgress(`${this.apiUrl}/export/xlsx`, { params: removeEmptyProperties(params), indeterminateTitle: $localize`Se generează fișierul...` });
  }

  async saveXlsxExport(params?: { onlySubmitted?: boolean; teacherId?: number; }) {
    const file = await firstValueFrom(this.getXlsxExport(params));
    this.filesService.saveFile(file);
  }

  getPaperDocumentsArchive(params?: PaperDocumentsArchiveDto) {
    params = removeEmptyProperties(params || {});
    if (params.paperFilters) {
      Object.keys(removeEmptyProperties(params.paperFilters)).forEach(key => {
        params[`paperFilters[${key}]`] = params.paperFilters[key as keyof PaperQueryDto];
      });
      delete params.paperFilters;
    }
    return this.filesService.getFileWithProgress(`${this.apiUrl}/export/zip`, { params: params as any, indeterminateTitle: $localize`Se generează arhiva...`, determinateTitle: $localize`Se descarcă arhiva...` });
  }

  async savePaperDocumentsArchive(params?: PaperDocumentsArchiveDto) {
    const file = await firstValueFrom(this.getPaperDocumentsArchive(params));
    this.filesService.saveFile(file);
  }

  create(paper: CreatePaperDto) {
    return this.http.post<Paper>(this.apiUrl, paper);
  }

  update(paperId: number, paper: UpdatePaperDto) {
    const url = `${this.apiUrl}/${paperId}`;
    return this.http.put<{ result: Paper; documentsGenerated: boolean; }>(url, paper);
  }

  /** Generates the registration documents from the student's current details. */
  generateDocuments(paperId: number) {
    return this.http.post<Paper>(`${this.apiUrl}/${paperId}/generate-documents`, {});
  }

  validate(paperId: number, validationDto: ValidatePaperDto) {
    return this.http.post<Paper>(`${this.apiUrl}/${paperId}/validate`, validationDto);
  }

  undoValidation(paperId: number) {
    const url = `${this.apiUrl}/${paperId}/undo-validation`;
    return this.http.post<Paper>(url, {});
  }

  delete(paperId: number) {
    return this.http.delete<void>(`${this.apiUrl}/${paperId}`);
  }

}

export interface PaperQueryDto {
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  submitted?: boolean;
  assigned?: boolean;
  /** ID of committee where the paper has been assigned */
  assignedTo?: number;
  /** ID of committee that can take the papers for grading. */
  forCommittee?: number;
  validity?: 'valid' | 'invalid' | 'not_validated' | 'not_invalid';
  title?: string;
  type?: PaperType;
  domainId?: number;
  studyProgramId?: number;
  studentName?: string;
  minified?: boolean;
}

type UpdatePaperDto = {
  title: string;
  description: string;
  topicIds: number[];
  teacherId?: number;
}

type CreatePaperDto = UpdatePaperDto & {
  enrollmentId: number;
  teacherId: number;
}

type ValidatePaperDto = {
  isValid: boolean;
  generalAverage?: number;
  ignoreRequiredDocuments?: boolean;
}

type PaperDocumentsArchiveDto = {
  paperFilters?: PaperQueryDto;
  documentNames?: string[];
  groupStrategy?: 'paper' | 'document_name';
}
