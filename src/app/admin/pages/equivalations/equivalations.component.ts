import { DatePipe } from '@angular/common';
import { Component, computed, inject, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltip } from '@angular/material/tooltip';
import { firstValueFrom, Observable } from 'rxjs';
import { EQUIVALATION_STATUSES, EXAM_PARTS } from '../../../lib/constants';
import { EquivalationRequest, EquivalationStatus, ExamPart } from '../../../lib/types';
import { getEnrollmentDescription } from '../../../lib/utils';
import { EquivalationRequestsService } from '../../../services/equivalation-requests.service';
import { SessionSelectionService } from '../../../services/session-selection.service';
import { CommonDialogComponent, CommonDialogData } from '../../../shared/components/common-dialog/common-dialog.component';
import { FixedPipe } from '../../../shared/pipes/fixed.pipe';
import { AppTable, TableFilter, TableQueryLoader } from '../../../shared/table/table.component';
import { TableModule } from '../../../shared/table/table.module';
import { AddEquivalationDialogComponent } from '../../dialogs/add-equivalation-dialog/add-equivalation-dialog.component';
import { SubmissionDialogComponent, SubmissionDialogData } from '../../dialogs/submission-dialog/submission-dialog.component';
import { RejectEquivalationDialogComponent } from '../../dialogs/reject-equivalation-dialog/reject-equivalation-dialog.component';

/** Administrators and secretaries review the requests to use grades from previous sessions. */
@Component({
  selector: 'app-equivalations',
  imports: [
    TableModule,
    DatePipe,
    FixedPipe,
    MatButtonModule,
    MatIconModule,
    MatTooltip,
  ],
  templateUrl: './equivalations.component.html',
  styleUrl: './equivalations.component.scss',
})
export class EquivalationsComponent {

  private readonly equivalationRequestsService = inject(EquivalationRequestsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly table = viewChild<AppTable<EquivalationRequest>>(AppTable);
  protected readonly isReadOnly = inject(SessionSelectionService).isReadOnly;
  protected readonly displayedColumns = computed(() => [
    'id', 'student', 'part', 'grade', 'source', 'status', ...(this.isReadOnly() ? [] : ['actions']),
  ]);

  protected readonly EXAM_PARTS = EXAM_PARTS;
  protected readonly EQUIVALATION_STATUSES = EQUIVALATION_STATUSES;
  protected readonly STATUS_ICONS = {
    pending: 'pending',
    approved: 'done',
    rejected: 'close',
    cancelled: 'block',
  } as const satisfies Record<EquivalationStatus, string>;

  protected readonly filters: TableFilter[] = [
    {
      property: 'status', name: 'Stare', icon: 'rule',
      options: Object.entries(EQUIVALATION_STATUSES).map(([value, label]) => ({ label, value })),
    },
    {
      property: 'part', name: 'Probă', icon: 'quiz',
      options: Object.entries(EXAM_PARTS).map(([value, label]) => ({ label, value })),
    },
  ];

  protected readonly queryLoader: TableQueryLoader<EquivalationRequest> = query => this.equivalationRequestsService.findAll(query);

  protected readonly getEnrollmentDescription = getEnrollmentDescription;

  protected openSubmission({ submission }: EquivalationRequest) {
    this.dialog.open<SubmissionDialogComponent, SubmissionDialogData>(SubmissionDialogComponent, {
      ...SubmissionDialogComponent.config,
      data: { submissionId: submission.id, studentName: submission.enrollment.user.fullName },
    });
  }

  protected async approve(request: EquivalationRequest) {
    const { fullName } = request.submission.enrollment.user;
    const consequences = {
      written_exam: 'Studentul nu va mai susține proba scrisă în această sesiune.',
      paper: 'Studentul se va înscrie cu lucrarea din acea sesiune și nu o va mai prezenta. Dacă lucrarea este atribuită unei comisii, va fi scoasă din aceasta.',
    } as const satisfies Record<ExamPart, string>;
    const isConfirmed = await this.confirm(
      'Aprobați echivalarea?',
      `Nota ${request.grade} a studentului ${fullName} va fi folosită în sesiunea curentă. ${consequences[request.part]}`,
      'Aprobați',
    );
    if(isConfirmed) {
      await this.perform(this.equivalationRequestsService.approve(request.id), 'Echivalarea a fost aprobată.');
    }
  }

  protected async reject(request: EquivalationRequest) {
    const dialogRef = this.dialog.open<RejectEquivalationDialogComponent, EquivalationRequest, { comment: string | null }>(RejectEquivalationDialogComponent, { data: request });
    const result = await firstValueFrom(dialogRef.afterClosed());
    if(result) {
      await this.perform(this.equivalationRequestsService.reject(request.id, result.comment), 'Cererea a fost respinsă.');
    }
  }

  protected async undoApproval(request: EquivalationRequest) {
    const isConfirmed = await this.confirm(
      'Anulați echivalarea?',
      `${request.submission.enrollment.user.fullName} va trebui să susțină din nou proba, dacă cererea nu este aprobată din nou.`,
      'Anulați echivalarea',
    );
    if(isConfirmed) {
      await this.perform(this.equivalationRequestsService.undoApproval(request.id), 'Echivalarea a fost anulată.');
    }
  }

  protected async add() {
    const dialogRef = this.dialog.open(AddEquivalationDialogComponent, { width: '500px', maxWidth: 'calc(100vw - 32px)' });
    if(await firstValueFrom(dialogRef.afterClosed())) {
      this.snackBar.open('Nota a fost echivalată.');
      this.table().refresh();
    }
  }

  private async perform(action: Observable<EquivalationRequest>, message: string) {
    try {
      await firstValueFrom(action);
      this.snackBar.open(message);
    } finally {
      // After an error, someone else may have reviewed it
      this.table().refresh();
    }
  }

  private confirm(title: string, content: string, confirmation: string) {
    return firstValueFrom(this.dialog.open<CommonDialogComponent, CommonDialogData, boolean>(CommonDialogComponent, {
      data: {
        title,
        content,
        actions: [
          { name: 'Înapoi', value: false },
          { name: confirmation, value: true },
        ],
      },
      maxWidth: '500px',
    }).afterClosed());
  }

}
