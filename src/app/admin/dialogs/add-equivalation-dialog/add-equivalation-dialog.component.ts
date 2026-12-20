import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom, map, of } from 'rxjs';
import { EXAM_PARTS } from '../../../lib/constants';
import { Enrollment, ExamPart, User } from '../../../lib/types';
import { getEnrollmentDescription } from '../../../lib/utils';
import { EquivalationRequestsService } from '../../../services/equivalation-requests.service';
import { UsersService } from '../../../services/users.service';
import { FilterableSelect, FilterableSelectConfig } from '../../../shared/components/filterable-select/filterable-select';
import { LoadingPageBarComponent } from '../../../shared/components/loading-page-bar/loading-page-bar.component';

type StudentEnrollment = Enrollment & { user: User };

/** Adds a grade from a session that is not in the platform. It is approved right away. */
@Component({
  selector: 'app-add-equivalation-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatInputModule,
    MatSelectModule,
    FilterableSelect,
    LoadingPageBarComponent,
  ],
  templateUrl: './add-equivalation-dialog.component.html',
  styleUrl: './add-equivalation-dialog.component.scss',
})
export class AddEquivalationDialogComponent {

  private readonly usersService = inject(UsersService);
  private readonly equivalationRequestsService = inject(EquivalationRequestsService);
  private readonly dialogRef = inject(MatDialogRef<AddEquivalationDialogComponent>);

  protected readonly isLoading = signal(false);
  protected readonly parts = Object.entries(EXAM_PARTS).map(([value, label]) => ({ value: value as ExamPart, label }));

  protected readonly form = new FormGroup({
    enrollmentId: new FormControl<number | null>(null, [Validators.required]),
    part: new FormControl<ExamPart | null>(null, [Validators.required]),
    grade: new FormControl<number | null>(null, [Validators.required, Validators.min(5), Validators.max(10)]),
    sourceSessionName: new FormControl('', [Validators.required, Validators.maxLength(255)]),
  });

  private readonly loadedEnrollments = new Map<number, StudentEnrollment>();

  /** Students are listed once for each enrollment. */
  protected readonly studentSelectConfig: FilterableSelectConfig<StudentEnrollment, number> = {
    getOptions: query => this.usersService.findAll({ ...query, role: 'student' }).pipe(
      map(({ rows, count }) => {
        const enrollments = rows.flatMap(user => user.enrollments
          .filter(enrollment => enrollment.studyProgram.domain.hasWrittenExam)
          .map(enrollment => ({ ...enrollment, user })));
        enrollments.forEach(enrollment => this.loadedEnrollments.set(enrollment.id, enrollment));
        return { rows: enrollments, count };
      }),
    ),
    getSelectedOption: id => of(this.loadedEnrollments.get(id)),
    getOptionId: enrollment => enrollment.id,
    getOptionValue: enrollment => enrollment.id,
    getOptionLabel: enrollment => enrollment.user.fullName,
    getOptionSecondaryLabel: getEnrollmentDescription,
  };

  protected async save() {
    const { enrollmentId, part, grade, sourceSessionName } = this.form.getRawValue();
    this.isLoading.set(true);
    try {
      this.dialogRef.close(await firstValueFrom(this.equivalationRequestsService.add({ enrollmentId, part, grade, sourceSessionName })));
    } finally {
      this.isLoading.set(false);
    }
  }

}
