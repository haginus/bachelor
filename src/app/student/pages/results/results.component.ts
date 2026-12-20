import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom, startWith, Subject, switchMap } from 'rxjs';
import { EXAM_PARTS, PAPER_TYPES } from '../../../lib/constants';
import { EquivalationRequest, ExamPart, SessionResult } from '../../../lib/types';
import { getCurrentEnrollment } from '../../../lib/utils';
import { AuthService } from '../../../services/auth.service';
import { EquivalationRequestsService } from '../../../services/equivalation-requests.service';
import { SubmissionsService } from '../../../services/submissions.service';
import { CommonDialogComponent, CommonDialogData } from '../../../shared/components/common-dialog/common-dialog.component';
import { SubmissionGradeTableComponent } from '../../../shared/components/submission-grade-table/submission-grade-table.component';
import { FixedPipe } from '../../../shared/pipes/fixed.pipe';

interface PassedPart {
  part: ExamPart;
  grade: number;
}

/** Lowest grade with which a part is passed */
const PART_PASS_GRADE = 5;

/**
 * How the student did in the closed sessions that they took part in. If they passed a part, they can
 * ask to use its grade in the active session.
 */
@Component({
  selector: 'app-student-results',
  imports: [
    DatePipe,
    FixedPipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    SubmissionGradeTableComponent,
  ],
  templateUrl: './results.component.html',
  styleUrl: './results.component.scss',
})
export class StudentResultsComponent {

  private readonly auth = inject(AuthService);
  private readonly equivalationRequestsService = inject(EquivalationRequestsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly results = toSignal(inject(SubmissionsService).findMyResults());
  private readonly requestChanges = new Subject<void>();
  private readonly requests = toSignal(this.requestChanges.pipe(
    startWith(undefined),
    switchMap(() => this.equivalationRequestsService.findMine()),
  ));
  private readonly user = toSignal(this.auth.userData);
  private readonly sessionSettings = toSignal(this.auth.sessionSettings);
  protected readonly isLoading = signal(false);

  private readonly isGraduate = computed(() => !!getCurrentEnrollment(this.user())?.graduatedAt);
  /** The open request or, if there is none, the last one that was rejected */
  protected readonly visibleRequests = computed(() => (
    (this.requests() ?? []).filter(request => request.status !== 'cancelled').slice(0, 1)
  ));
  protected readonly canRequest = computed(() => (
    !!this.requests() && !this.isGraduate() &&
    !!getCurrentEnrollment(this.user())?.studyProgram.domain.hasWrittenExam &&
    !this.requests().some(request => request.status === 'pending' || request.status === 'approved') &&
    this.sessionSettings()?.canRequestEquivalation()
  ));

  protected readonly PAPER_TYPES = PAPER_TYPES;
  protected readonly EXAM_PARTS = EXAM_PARTS;

  /** Grades that were equivalated have to be requested from the session in which they were given. */
  protected getPassedParts({ hasWrittenExam, writtenExamGrade, paperGrade, equivalatedPart }: SessionResult): PassedPart[] {
    if(!hasWrittenExam) return [];
    const parts: PassedPart[] = [
      { part: 'written_exam', grade: writtenExamGrade },
      { part: 'paper', grade: paperGrade },
    ];
    return parts.filter(({ part, grade }) => grade !== null && grade >= PART_PASS_GRADE && part !== equivalatedPart);
  }

  protected async request(result: SessionResult, { part }: PassedPart) {
    const content = part === 'paper'
      ? $localize`După aprobare, vă veți înscrie cu lucrarea din acea sesiune și nu o veți mai prezenta. Nu veți putea echivala și proba scrisă.`
      : $localize`După aprobare, nu veți mai susține proba scrisă. Nu veți putea echivala și prezentarea lucrării.`;
    const dialogRef = this.dialog.open<CommonDialogComponent, CommonDialogData, boolean>(CommonDialogComponent, {
      data: {
        title: $localize`Cereți echivalarea?`,
        content,
        actions: [
          { name: $localize`Înapoi`, value: false },
          { name: $localize`Trimiteți cererea`, value: true },
        ],
      },
      maxWidth: '500px',
    });
    if(!await firstValueFrom(dialogRef.afterClosed())) return;
    this.isLoading.set(true);
    try {
      await firstValueFrom(this.equivalationRequestsService.create(part, result.submissionId));
      this.snackBar.open($localize`Cererea a fost trimisă.`);
    } finally {
      this.isLoading.set(false);
      this.requestChanges.next();
    }
  }

  protected async cancelRequest(request: EquivalationRequest) {
    this.isLoading.set(true);
    try {
      await firstValueFrom(this.equivalationRequestsService.cancel(request.id));
      this.snackBar.open($localize`Ați renunțat la cerere.`);
    } finally {
      this.isLoading.set(false);
      this.requestChanges.next();
    }
  }

}
