import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PAPER_TYPES } from '../../../lib/constants';
import { SubmissionsService } from '../../../services/submissions.service';
import { SubmissionGradeTableComponent } from '../../../shared/components/submission-grade-table/submission-grade-table.component';

/** How the student did in the closed sessions that they took part in */
@Component({
  selector: 'app-student-results',
  imports: [
    DatePipe,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    SubmissionGradeTableComponent,
  ],
  templateUrl: './results.component.html',
  styleUrl: './results.component.scss',
})
export class StudentResultsComponent {

  protected readonly results = toSignal(inject(SubmissionsService).findMyResults());
  protected readonly PAPER_TYPES = PAPER_TYPES;

}
