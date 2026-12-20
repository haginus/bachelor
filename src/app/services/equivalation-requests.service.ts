import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "../../environments/environment";
import { EquivalationRequest, EquivalationStatus, ExamPart, Paginated, PaginatedQuery } from "../lib/types";
import { removeEmptyProperties } from "../lib/utils";

@Injectable({
  providedIn: 'root'
})
export class EquivalationRequestsService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/equivalation-requests`;

  findAll(query: Partial<PaginatedQuery<{ status?: EquivalationStatus; part?: ExamPart; search?: string; }>>) {
    return this.http.get<Paginated<EquivalationRequest>>(this.apiUrl, { params: removeEmptyProperties(query) });
  }

  /** Lists the requests of the current student in the active session, starting with the latest one. */
  findMine() {
    return this.http.get<EquivalationRequest[]>(`${this.apiUrl}/me`);
  }

  create(part: ExamPart, sourceSubmissionId: number) {
    return this.http.post<EquivalationRequest>(this.apiUrl, { part, sourceSubmissionId });
  }

  cancel(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /** For grades from sessions that are not in the platform */
  add(dto: { enrollmentId: number; part: ExamPart; grade: number; sourceSessionName: string; }) {
    return this.http.post<EquivalationRequest>(`${this.apiUrl}/add`, dto);
  }

  approve(id: number) {
    return this.http.post<EquivalationRequest>(`${this.apiUrl}/${id}/approve`, {});
  }

  reject(id: number, comment: string | null) {
    return this.http.post<EquivalationRequest>(`${this.apiUrl}/${id}/reject`, comment ? { comment } : {});
  }

  undoApproval(id: number) {
    return this.http.post<EquivalationRequest>(`${this.apiUrl}/${id}/undo-approval`, {});
  }

}
