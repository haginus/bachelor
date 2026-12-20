import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { map, shareReplay } from 'rxjs';
import { DOMAIN_TYPES, EXAM_STATUSES, SUBMISSION_STATUSES } from '../../../lib/constants';
import { ExamStatus, SubmissionDetails, SubmissionOverview } from '../../../lib/types';
import { getEnrollmentDescription } from '../../../lib/utils';
import { DomainsService } from '../../../services/domains.service';
import { SessionSelectionService } from '../../../services/session-selection.service';
import { SubmissionOverviewFilters, SubmissionsService } from '../../../services/submissions.service';
import { SubmissionDocumentsArchiveDialogComponent, SubmissionDocumentsArchiveDialogData } from '../../dialogs/submission-documents-archive-dialog/submission-documents-archive-dialog.component';
import { FixedPipe } from '../../../shared/pipes/fixed.pipe';
import { TableFilter, TableQueryLoader } from '../../../shared/table/table.component';
import { TableModule } from '../../../shared/table/table.module';
import { SubmissionDetailsComponent } from '../../components/submission-details/submission-details.component';
import { getStudyProgramOptions } from '../../lib/study-program-options';

/** The registrations of the students in a session: their documents, their grades and whether they passed */
@Component({
  selector: 'app-submissions',
  imports: [
    TableModule,
    FixedPipe,
    MatButtonModule,
    MatIconModule,
    MatTooltip,
    SubmissionDetailsComponent,
  ],
  templateUrl: './submissions.component.html',
  styleUrl: './submissions.component.scss',
})
export class SubmissionsComponent {

  private readonly submissionsService = inject(SubmissionsService);
  private readonly dialog = inject(MatDialog);
  private readonly domains$ = inject(DomainsService).findAll().pipe(shareReplay(1));

  protected readonly displayedColumns = ['expand', 'status', 'student', 'writtenExamGrade', 'paperGrade', 'average'];
  private readonly isReadOnly = inject(SessionSelectionService).isReadOnly;
  protected readonly SUBMISSION_STATUSES = SUBMISSION_STATUSES;
  protected readonly getEnrollmentDescription = getEnrollmentDescription;

  protected readonly filters: TableFilter[] = [
    {
      property: 'status', name: 'Dosar', icon: 'rule',
      options: Object.entries(SUBMISSION_STATUSES).map(([value, label]) => ({ label, value })),
    },
    {
      property: 'examStatus', name: 'Rezultat', icon: 'grade',
      options: Object.entries(EXAM_STATUSES).map(([value, label]) => ({ label, value })),
    },
    {
      property: 'assigned', name: 'Comisie', icon: 'group', valueType: 'boolean',
      options: [{ label: 'Atribuite unei comisii', value: true }, { label: 'Neatribuite', value: false }],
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

  private currentFilters: SubmissionOverviewFilters = {};

  protected readonly queryLoader: TableQueryLoader<SubmissionOverview> = query => {
    const { limit, offset, sortBy, sortDirection, ...filters } = query;
    this.currentFilters = filters;
    return this.submissionsService.findAllOverviews(query);
  };

  /** In a closed session, students without grades are those that did not take part. */
  protected getExamStatusLabel(status: ExamStatus) {
    return status === 'pending' && this.isReadOnly() ? 'Nu a participat' : EXAM_STATUSES[status];
  }

  /** Keeps the row up to date, without closing its details. */
  protected updateRow(row: SubmissionOverview, { isSubmitted, isValid, status, exam, hasMissingDocuments, paper }: SubmissionDetails) {
    Object.assign(row, { isSubmitted, isValid, status, exam, hasMissingDocuments, paper });
  }

  protected openArchiveDialog() {
    this.dialog.open<SubmissionDocumentsArchiveDialogComponent, SubmissionDocumentsArchiveDialogData>(SubmissionDocumentsArchiveDialogComponent, {
      data: { filters: this.currentFilters },
    });
  }

}
