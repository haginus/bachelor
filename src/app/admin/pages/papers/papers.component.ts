import { TitleCasePipe } from '@angular/common';
import { Component, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom, map, shareReplay } from 'rxjs';
import { DOMAIN_TYPES, PAPER_TYPES, SUBMISSION_STATUSES } from '../../../lib/constants';
import { Paper } from '../../../lib/types';
import { capitalize, getSubmissionStatus } from '../../../lib/utils';
import { AuthService } from '../../../services/auth.service';
import { DomainsService } from '../../../services/domains.service';
import { PapersService } from '../../../services/papers.service';
import { SessionSelectionService } from '../../../services/session-selection.service';
import { CommonDialogComponent, CommonDialogData } from '../../../shared/components/common-dialog/common-dialog.component';
import { EditPaperComponent } from '../../../shared/components/edit-paper/edit-paper.component';
import { LogLinkDirective } from '../../../shared/directives/log-link.directive';
import { AppTable, TableFilter, TableQueryLoader } from '../../../shared/table/table.component';
import { TableModule } from '../../../shared/table/table.module';
import { AddPaperComponent } from '../../../teacher/dialogs/add-paper/add-paper.component';
import { SubmissionDialogComponent, SubmissionDialogData } from '../../dialogs/submission-dialog/submission-dialog.component';
import { UserDialogComponent, UserDialogData } from '../../dialogs/user-dialog/user-dialog.component';
import { getStudyProgramOptions } from '../../lib/study-program-options';

/** The papers that students write with a teacher. Their documents and grades are found in submissions. */
@Component({
  selector: 'app-papers',
  imports: [
    TableModule,
    LogLinkDirective,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    TitleCasePipe,
  ],
  templateUrl: './papers.component.html',
  styleUrl: './papers.component.scss',
})
export class AdminPapersComponent {

  private readonly papersService = inject(PapersService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly domains$ = inject(DomainsService).findAll().pipe(shareReplay(1));

  private readonly table = viewChild<AppTable<Paper>>(AppTable);
  protected readonly currentUser = toSignal(inject(AuthService).userData);
  protected readonly isReadOnly = inject(SessionSelectionService).isReadOnly;

  protected readonly displayedColumns = ['expand', 'id', 'title', 'student', 'teacher', 'submission', 'actions'];
  protected readonly PAPER_TYPES = PAPER_TYPES;
  protected readonly SUBMISSION_STATUSES = SUBMISSION_STATUSES;
  protected readonly getSubmissionStatus = getSubmissionStatus;

  protected readonly filters: TableFilter[] = [
    {
      property: 'type', name: 'Tip', icon: 'description',
      options: Object.entries(PAPER_TYPES).map(([value, label]) => ({ label: capitalize(label), value })),
    },
    {
      property: 'domainId', name: 'Domeniu', icon: 'category', valueType: 'number',
      options: this.domains$.pipe(map(domains => domains.map(({ id, name, type }) => ({ label: `${name}, ${DOMAIN_TYPES[type]}`, value: id })))),
    },
    {
      property: 'studyProgramId', name: 'Program de studiu', icon: 'school', valueType: 'number',
      dependsOn: ['domainId'],
      visible: ({ domainId }) => !!domainId,
      options: ({ domainId }) => getStudyProgramOptions(this.domains$, domainId),
    },
  ];

  protected readonly queryLoader: TableQueryLoader<Paper> = query => this.papersService.findAll({ ...query, minified: true });

  /** Validated papers cannot be changed, and equivalated ones belong to the session in which they were graded. */
  protected canEdit({ submission }: Paper) {
    return submission.isValid === null && submission.equivalatedPart !== 'paper';
  }

  protected async addPaper() {
    if(await firstValueFrom(this.dialog.open(AddPaperComponent).afterClosed())) {
      this.table().refresh();
    }
  }

  protected async editPaper(paper: Paper) {
    const dialogRef = this.dialog.open<EditPaperComponent, Paper>(EditPaperComponent, { data: paper });
    const result = await firstValueFrom(dialogRef.afterClosed());
    if(!result?.result) return;
    this.table().refresh();
    if(result.documentsGenerated) {
      this.snackBar.open(
        'Documente noi au fost generate în urma modificărilor. Cereți studentului să le semneze.',
        null,
        { duration: 10000 },
      );
    }
  }

  protected async removePaper(paper: Paper) {
    const dialogRef = this.dialog.open<CommonDialogComponent, CommonDialogData, boolean>(CommonDialogComponent, {
      data: {
        title: 'Rupeți asocierea?',
        content: `Sunteți sigur că doriți să rupeți asocierea dintre ${paper.enrollment.user.fullName} și ${paper.teacher?.fullName}?`,
        actions: [
          { name: 'Anulați', value: false },
          { name: 'Rupeți asocierea', value: true },
        ],
      },
    });
    if(!await firstValueFrom(dialogRef.afterClosed())) return;
    await firstValueFrom(this.papersService.delete(paper.id));
    this.snackBar.open('Asociere ruptă.');
    this.table().refresh();
  }

  protected async openSubmission({ submission, enrollment }: Paper) {
    const dialogRef = this.dialog.open<SubmissionDialogComponent, SubmissionDialogData, boolean>(SubmissionDialogComponent, {
      ...SubmissionDialogComponent.config,
      data: { submissionId: submission.id, studentName: enrollment.user.fullName },
    });
    if(await firstValueFrom(dialogRef.afterClosed())) {
      this.table().refresh();
    }
  }

  protected async openStudent({ enrollment }: Paper) {
    const dialogRef = this.dialog.open<UserDialogComponent, UserDialogData, boolean>(UserDialogComponent, {
      data: { userId: enrollment.userId },
      width: '800px',
      maxWidth: 'calc(100vw - 32px)',
      autoFocus: 'dialog',
    });
    if(await firstValueFrom(dialogRef.afterClosed())) {
      this.table().refresh();
    }
  }

}
