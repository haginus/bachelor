import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom, Observable } from 'rxjs';
import { EXAM_STATUSES, PAPER_TYPES } from '../../../lib/constants';
import { ExamStatus, RequiredDocument, SubmissionDetails } from '../../../lib/types';
import { formatDate } from '../../../lib/utils';
import { AuthService } from '../../../services/auth.service';
import { DocumentReuploadRequestsService } from '../../../services/document-reupload-requests.service';
import { PapersService } from '../../../services/papers.service';
import { SessionSelectionService } from '../../../services/session-selection.service';
import { SubmissionsService } from '../../../services/submissions.service';
import { CommitteeSnippetComponent } from '../../../shared/components/committee-snippet/committee-snippet.component';
import { DocumentMapElement, PaperDocumentListComponent } from '../../../shared/components/paper-document-list/paper-document-list.component';
import { PaperGradeTableComponent } from '../../../shared/components/paper-grade-table/paper-grade-table.component';
import { SubmissionGradeTableComponent } from '../../../shared/components/submission-grade-table/submission-grade-table.component';
import { UserSnippetComponent } from '../../../shared/components/user-snippet/user-snippet.component';
import { LogLinkDirective } from '../../../shared/directives/log-link.directive';
import { DatetimePipe } from '../../../shared/pipes/datetime.pipe';
import { FixedPipe } from '../../../shared/pipes/fixed.pipe';
import { RequestDocumentReuploadDialogComponent, RequestDocumentReuploadDialogData } from '../../dialogs/request-document-reupload-dialog/request-document-reupload-dialog.component';
import { SubmissionValidationDialogComponent, SubmissionValidationDialogData } from '../../dialogs/submission-validation-dialog/submission-validation-dialog.component';

/** The registration of a student: their documents, their grades, and what staff can do with it */
@Component({
  selector: 'app-submission-details',
  imports: [
    CommitteeSnippetComponent,
    DatePipe,
    DatetimePipe,
    FixedPipe,
    LogLinkDirective,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    PaperDocumentListComponent,
    PaperGradeTableComponent,
    SubmissionGradeTableComponent,
    UserSnippetComponent,
  ],
  templateUrl: './submission-details.component.html',
  styleUrl: './submission-details.component.scss',
})
export class SubmissionDetailsComponent {

  private readonly submissionsService = inject(SubmissionsService);
  private readonly papersService = inject(PapersService);
  private readonly documentReuploadRequestsService = inject(DocumentReuploadRequestsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly currentUser = toSignal(inject(AuthService).userData);

  readonly submissionId = input.required<number>();
  /** Emits the new details after something is changed */
  readonly changed = output<SubmissionDetails>();

  protected readonly isReadOnly = inject(SessionSelectionService).isReadOnly;
  protected readonly isAdmin = computed(() => this.currentUser()?.type === 'admin');
  protected readonly isSaving = signal(false);
  protected readonly areSecretaryDocumentsUploaded = signal(false);
  protected readonly arePaperDocumentsUploaded = signal(false);
  protected readonly areStudentDocumentsUploaded = computed(() => (
    this.areSecretaryDocumentsUploaded() && (this.requiredPaperDocuments().length === 0 || this.arePaperDocumentsUploaded())
  ));

  protected readonly resource = rxResource({
    params: () => this.submissionId(),
    stream: ({ params: id }) => this.submissionsService.findOverview(id),
  });
  protected readonly submission = computed<SubmissionDetails | undefined>(() => this.resource.hasValue() ? this.resource.value() : undefined);
  protected readonly requiredSecretaryDocuments = computed(() => this.getRequiredDocuments('secretary_files'));
  /** Empty if the paper is equivalated, because it is not presented in this session. */
  protected readonly requiredPaperDocuments = computed(() => this.getRequiredDocuments('paper_files'));
  protected readonly schedulingLocation = computed(() => {
    const { scheduledGrading, committee } = this.submission()?.paper ?? {};
    if(!scheduledGrading) return undefined;
    return committee?.activityDays.find(day => formatDate(day.startTime) === formatDate(scheduledGrading))?.location;
  });
  /** Parts without a grade are either pending or, if the student did not come, marked as absent. */
  protected readonly writtenExamGrade = computed(() => {
    const { writtenExamGrade, isAbsentFromWrittenExam } = this.submission().exam;
    return isAbsentFromWrittenExam ? null : writtenExamGrade ?? undefined;
  });
  protected readonly paperGrade = computed(() => {
    const { paperGrade, isAbsentFromPresentation } = this.submission().exam;
    return isAbsentFromPresentation ? null : paperGrade ?? undefined;
  });

  protected readonly PAPER_TYPES = PAPER_TYPES;

  /** In a closed session, students without grades are those that did not take part. */
  protected getExamStatusLabel(status: ExamStatus) {
    return status === 'pending' && this.isReadOnly() ? 'Nu a participat' : EXAM_STATUSES[status];
  }

  protected async validate() {
    const dialogRef = this.dialog.open<SubmissionValidationDialogComponent, SubmissionValidationDialogData, number>(SubmissionValidationDialogComponent, {
      data: {
        areDocumentsUploaded: this.areStudentDocumentsUploaded(),
        generalAverage: this.submission().enrollment.generalAverage,
      },
    });
    const generalAverage = await firstValueFrom(dialogRef.afterClosed());
    if(!generalAverage) return;
    await this.perform(
      this.submissionsService.validate(this.submissionId(), { isValid: true, generalAverage, ignoreRequiredDocuments: true }),
      'Dosarul a fost validat.',
    );
  }

  protected async reject() {
    await this.perform(this.submissionsService.validate(this.submissionId(), { isValid: false }), 'Dosarul a fost respins.');
  }

  protected async undoValidation() {
    await this.perform(this.submissionsService.undoValidation(this.submissionId()), 'Dosarul poate fi verificat din nou.');
  }

  protected async submit(isSubmitted: boolean) {
    await this.perform(
      isSubmitted ? this.submissionsService.submit(this.submissionId()) : this.submissionsService.unsubmit(this.submissionId()),
      isSubmitted ? 'Studentul a fost înscris în această sesiune.' : 'Studentul a fost retras din această sesiune.',
    );
  }

  protected async generateDocuments() {
    await this.perform(this.papersService.generateDocuments(this.submission().paper.id), 'Documentele sunt actualizate.');
  }

  protected async requestReupload(checkedDocument?: string) {
    const dialogRef = this.dialog.open<RequestDocumentReuploadDialogComponent, RequestDocumentReuploadDialogData, any[]>(RequestDocumentReuploadDialogComponent, {
      data: {
        submissionId: this.submissionId(),
        requiredDocuments: this.submission().requiredDocuments.filter(document => document.uploadBy === 'student'),
        checkedDocuments: checkedDocument ? { [checkedDocument]: true } : null,
      },
    });
    if((await firstValueFrom(dialogRef.afterClosed()))?.length) {
      await this.refresh();
    }
  }

  protected async handleReuploadRequest({ document, reuploadRequested }: { document: DocumentMapElement; reuploadRequested: boolean }) {
    if(reuploadRequested) {
      await this.requestReupload(document.requiredDocument.name);
    } else {
      await this.perform(this.documentReuploadRequestsService.cancel(document.reuploadRequest.id), 'Solicitarea de reîncărcare a fost anulată.');
    }
  }

  protected async refresh() {
    const details = await firstValueFrom(this.submissionsService.findOverview(this.submissionId()));
    this.resource.set(details);
    this.changed.emit(details);
  }

  private getRequiredDocuments(category: RequiredDocument['category']) {
    return this.submission()?.requiredDocuments.filter(document => document.category === category) ?? [];
  }

  private async perform(action: Observable<unknown>, message: string) {
    this.isSaving.set(true);
    try {
      await firstValueFrom(action, { defaultValue: null });
      this.snackBar.open(message);
      await this.refresh();
    } finally {
      this.isSaving.set(false);
    }
  }

}
