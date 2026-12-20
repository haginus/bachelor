import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UserSnippetComponent } from '../../../shared/components/user-snippet/user-snippet.component';
import { CommitteeSnippetComponent } from '../../../shared/components/committee-snippet/committee-snippet.component';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../services/auth.service';
import { PapersService } from '../../../services/papers.service';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Paper, Submission } from '../../../lib/types';
import { PAPER_TYPES } from '../../../lib/constants';
import { formatDate, getCurrentEnrollment, getErrorMessage, getNowSignal, inclusiveDate, parseDate } from '../../../lib/utils';
import { DatetimePipe } from '../../../shared/pipes/datetime.pipe';
import { first, firstValueFrom } from 'rxjs';
import { EditPaperComponent } from '../../../shared/components/edit-paper/edit-paper.component';
import { MatTooltip } from "@angular/material/tooltip";
import { DatePipe } from '@angular/common';
import { AreDocumentsUploaded, DocumentMapElement, PaperDocumentEvent, PaperDocumentListComponent } from '../../../shared/components/paper-document-list/paper-document-list.component';
import { UserDetailsComponent } from '../../../shared/components/user-details/user-details.component';
import { MatExpansionModule } from '@angular/material/expansion';
import { SubmitPaperDialogComponent, SubmitPaperDialogResult } from '../../dialogs/submit-paper-dialog/submit-paper-dialog.component';
import { SubmissionsService } from '../../../services/submissions.service';
import { WrittenExamService } from '../../../services/written-exam.service';
import { FixedPipe } from '../../../shared/pipes/fixed.pipe';
import { SubmissionGradeTableComponent } from "../../../shared/components/submission-grade-table/submission-grade-table.component";

@Component({
  selector: 'app-my-submission',
  imports: [
    UserDetailsComponent,
    MatDialogModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    UserSnippetComponent,
    CommitteeSnippetComponent,
    DatetimePipe,
    DatePipe,
    MatTooltip,
    PaperDocumentListComponent,
    MatExpansionModule,
    FixedPipe,
    SubmissionGradeTableComponent,
    RouterLink,
  ],
  templateUrl: './my-submission.component.html',
  styleUrl: './my-submission.component.scss',
})
export class MySubmissionComponent {

  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly authService = inject(AuthService);
  private readonly papersService = inject(PapersService);
  private readonly submissionsService = inject(SubmissionsService);
  private readonly writtenExamService = inject(WrittenExamService);

  user = toSignal(this.authService.userData.pipe(first()));
  sessionSettings = toSignal(this.authService.sessionSettings);
  submission = signal<Submission>(this.route.snapshot.data['submission']);
  paper = signal<Paper>(this.route.snapshot.data['paper']);
  areSecretaryDocumentsUploaded = signal<AreDocumentsUploaded | null>(null);
  arePaperDocumentsUploaded = signal<AreDocumentsUploaded | null>(null);
  reuploadRequestSecretaryDocuments = signal<DocumentMapElement[]>([]);
  reuploadRequestPaperDocuments = signal<DocumentMapElement[]>([]);
  isWaitingForDocumentGeneration = signal(false);
  /** Why the documents could not be generated, such as missing personal details */
  documentGenerationError = signal<string | null>(null);

  hasWrittenExam = computed(() => getCurrentEnrollment(this.user())?.studyProgram.domain.hasWrittenExam ?? false);

  paperSchedulingLocation = computed(
    () => this.paper().scheduledGrading
      ? this.paper().committee?.activityDays.find(day => formatDate(day.startTime) === formatDate(this.paper().scheduledGrading))?.location
      : null
  );

  now = getNowSignal();

  isWrittenExamEquivalated = computed(() => this.submission().equivalatedPart === 'written_exam');
  isPaperEquivalated = computed(() => this.submission().equivalatedPart === 'paper');
  paperGrade = computed(() => this.isPaperEquivalated() ? this.submission().equivalatedGrade : this.paper().gradeAverage);
  /** Whether to tell the student that they can use a grade from a previous session */
  canRequestEquivalation = computed(() => (
    this.now() && this.hasWrittenExam() && getCurrentEnrollment(this.user())?.hasResults &&
    !this.submission().equivalatedPart && this.paper().submission.isValid == null && this.sessionSettings().canRequestEquivalation()
  ));

  canDisputeWrittenExamGrade = computed(() => (
    this.sessionSettings().writtenExamDisputeEndDate &&
    this.now() <= inclusiveDate(this.sessionSettings().writtenExamDisputeEndDate) &&
    (this.submission().writtenExamGrade?.initialGrade ?? 0) !== 0
  ));
  writtenExamTemporaryGrade = computed(() => {
    if(this.isWrittenExamEquivalated()) return this.submission().equivalatedGrade;
    const grade = this.submission().writtenExamGrade;
    const maxGrade = Math.max(grade?.initialGrade ?? 0, grade?.disputeGrade ?? 0);
    return maxGrade === 0 ? null : maxGrade;
  });
  writtenExamFinalGrade = computed(() => {
    if(this.isWrittenExamEquivalated()) return this.submission().equivalatedGrade;
    const grade = this.submission().writtenExamGrade;
    if(!grade || (this.canDisputeWrittenExamGrade() && !grade.isDisputed)) return null;
    if(grade.isDisputed && !grade.disputeGrade) return null;
    return Math.max(grade.initialGrade, grade.disputeGrade ?? 0);
  });
  /** Still shown as usual if the secretary's office has registered the student anyway */
  isBeforeFinalYear = computed(() => {
    const enrollment = getCurrentEnrollment(this.user());
    return !!enrollment && !this.submission().isSubmitted && !this.sessionSettings().canRegister(enrollment.promotionYear);
  });
  submissionStarted = computed(() => this.now() >= parseDate(this.sessionSettings().fileSubmissionStartDate));
  canUploadSecretaryFiles = computed(() => this.now() && this.sessionSettings().canUploadSecretaryFiles());
  canUploadPaperFiles = computed(() => this.now() && this.sessionSettings().canUploadPaperFiles());
  reuploadRequestDocuments = computed(() => [...this.reuploadRequestSecretaryDocuments(), ...this.reuploadRequestPaperDocuments()]);
  hasPendingReuploadRequests = computed(() => this.reuploadRequestDocuments().filter(doc => !doc.isUploaded).length > 0);
  deadlinePassed = computed(() => (
    (!this.canUploadSecretaryFiles() && !this.areSecretaryDocumentsUploaded()?.byUploader.student) ||
    (!this.canUploadPaperFiles() && !this.arePaperDocumentsUploaded()?.byUploader.student)
  ));
  areAllDocumentsUploaded = computed(() => {
    const secretaryFilesUploaded = this.areSecretaryDocumentsUploaded()?.byUploader.student ?? false;
    const paperFilesUploaded = this.arePaperDocumentsUploaded()?.byUploader.student ?? false;
    return secretaryFilesUploaded && paperFilesUploaded;
  });
  submissionRequirements = computed(() => {
    return [
      { title: $localize`Generați documentele de înscriere`, fulfilled: this.areDocumentsGenerated() },
      { title: $localize`Semnați cererea de înscriere`, fulfilled: this.paper().submission.documents.some(d => d.name === 'sign_up_form' && d.type === 'signed') },
      ...(this.isPaperEquivalated() ? [] : [
        { title: $localize`Încărcați lucrarea de ${PAPER_TYPES[this.paper().type]}`, fulfilled: this.paper().submission.documents.some(d => d.name === 'paper') },
      ]),
    ];
  });
  allSubmissionRequirementsFulfilled = computed(() => this.submissionRequirements().every(r => r.fulfilled));

  canEditPaper = computed(() => {
    const paperCreatedAt = parseDate(this.paper()?.createdAt);
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
    const nowMs = this.now().getTime();
    const endDateSecretary = inclusiveDate(this.sessionSettings().fileSubmissionEndDate).getTime();
    return !this.isPaperEquivalated() && (
      (paperCreatedAt.getTime() + SEVEN_DAYS <= nowMs || nowMs + SEVEN_DAYS >= endDateSecretary) &&
      nowMs <= endDateSecretary
    );
  });

  /** The documents signed by the student are generated from their personal details. */
  areDocumentsGenerated = computed(() => {
    const { requiredDocuments, documents } = this.paper().submission;
    const generatedDocuments = requiredDocuments.filter(requiredDocument => requiredDocument.types.generated);
    return generatedDocuments.length > 0 && generatedDocuments.every(
      ({ name }) => documents.some(document => document.name === name && document.type === 'generated')
    );
  });

  canGenerateDocuments = computed(() => {
    const reuploadRequestDocumentNames = new Set(this.reuploadRequestDocuments().map(doc => doc.requiredDocument.name));
    return this.paper().submission.isValid == null && (
      this.canUploadSecretaryFiles() ||
      (reuploadRequestDocumentNames.has('sign_up_form') && reuploadRequestDocumentNames.has('liquidation_form'))
    );
  });

  requiredSecretaryDocuments = computed(() => {
    const requiredDocuments = this.paper()?.submission.requiredDocuments || [];
    return requiredDocuments.filter(doc => doc.category === 'secretary_files');
  });

  requiredPaperDocuments = computed(() => {
    const requiredDocuments = this.paper()?.submission.requiredDocuments || [];
    return requiredDocuments.filter(doc => doc.category === 'paper_files');
  });

  async openEditPaperDialog() {
    const dialogRef = this.dialog.open<EditPaperComponent, Paper, { result: Paper; documentsGenerated: boolean; } | undefined>(EditPaperComponent, {
      data: this.paper(),
    });
    const result = await firstValueFrom(dialogRef.afterClosed());
    if(!result) return;
    this.paper.set(result.result);
    if(result.documentsGenerated) {
      this._refreshDocuments();
    }
  }

  async generateDocuments() {
    this.isWaitingForDocumentGeneration.set(true);
    this.documentGenerationError.set(null);
    try {
      await firstValueFrom(this.papersService.generateDocuments(this.paper().id));
      await this._refreshDocuments();
      this.snackBar.open($localize`Documentele sunt actualizate.`);
    } catch(error) {
      this.documentGenerationError.set(getErrorMessage(error));
    } finally {
      this.isWaitingForDocumentGeneration.set(false);
    }
  }

  private async _refreshDocuments() {
    try {
      this.isWaitingForDocumentGeneration.set(true);
      this.paper.set(await firstValueFrom(this.papersService.findMineStudent()));
    } finally {
      this.isWaitingForDocumentGeneration.set(false);
    }
  }

  async toggleSubmission(isSubmitted: boolean) {
    let result: Submission;
    if(isSubmitted) {
      const confirmDialogRef = this.dialog.open<SubmitPaperDialogComponent, Paper, SubmitPaperDialogResult>(SubmitPaperDialogComponent, {
        autoFocus: 'dialog',
        data: this.paper(),
      });
      const dialogResult = await firstValueFrom(confirmDialogRef.afterClosed());
      if(dialogResult === 'edit-paper') {
        this.openEditPaperDialog();
        return;
      }
      if(dialogResult !== 'submit') return;
      result = await firstValueFrom(this.submissionsService.submit(this.submission().id));
      this.snackBar.open($localize`V-ați înscris în această sesiune.`);
    } else {
      result = await firstValueFrom(this.submissionsService.unsubmit(this.submission().id));
      this.snackBar.open($localize`V-ați retras din această sesiune.`);
    }
    this.submission.set(result);
  }

  async onDocumentsChange(event: PaperDocumentEvent) {
    this.paper.update(paper => ({ ...paper, submission: { ...paper.submission, documents: event.documents } }));
  }

  async disputeWrittenExamGrade() {
    const writtenExamGrade = await firstValueFrom(this.writtenExamService.disputeGrade(this.submission().id));
    this.submission.update(submission => ({ ...submission, writtenExamGrade }));
    this.snackBar.open($localize`Ați contestat nota la examenul scris.`);
  }

  PAPER_TYPES = PAPER_TYPES;
}
