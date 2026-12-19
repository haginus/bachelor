import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ImportDialogComponent } from '../../abstract/import-dialog.component';
import { UsersService } from '../../../services/users.service';
import { DomainsService } from '../../../services/domains.service';
import { ImportResult } from '../../../lib/types';

@Component({
  selector: 'app-student-import-dialog',
  templateUrl: './student-import-dialog.component.html',
  styleUrls: ['./student-import-dialog.component.scss'],
  standalone: false
})
export class StudentImportDialogComponent extends ImportDialogComponent {

  private readonly usersService = inject(UsersService);
  private readonly domainsService = inject(DomainsService);

  domains$ = this.domainsService.findAll();

  studentForm = new FormGroup({
    studyProgramId: new FormControl(null, [Validators.required]),
  });

  protected override specification$ = this.usersService.getImportSpecification('student');

  protected override uploadFile(file: File) {
    const studyProgramId = this.studentForm.value.studyProgramId!;
    return this.usersService.importStudents(file, studyProgramId);
  }

}
