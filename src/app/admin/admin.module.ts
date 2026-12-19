import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminRoutingModule } from './admin-routing.module';
import { AdminComponent } from './admin.component';
import { AdminStudentsComponent } from './pages/students/students.component';
import { StudentDialogComponent } from './dialogs/student-dialog/student-dialog.component';
import { StudentImportDialogComponent } from './dialogs/student-import-dialog/student-import-dialog.component';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { StaffDialogComponent } from './dialogs/staff-dialog/staff-dialog.component';
import { AdminTeachersComponent } from './pages/teachers/teachers.component';
import { AdminDomainsComponent } from './pages/domains/domains.component';
import { AdminDomainDialogComponent } from './dialogs/domain-dialog/domain-dialog.component';
import { SharedModule } from '../shared/shared.module';
import { AdminTopicsComponent } from './pages/topics/topics.component';
import { AdminTopicDialogComponent } from './dialogs/topic-dialog/topic-dialog.component';
import { SessionSettingsComponent } from './pages/session-settings/session-settings.component';
import { CommitteesComponent } from './pages/committees/committees.component';
import { CommitteeDialogComponent } from './dialogs/committee-dialog/committee-dialog.component';
import { PaperAssignComponent } from './pages/paper-assign/paper-assign.component';
import { AdminPapersComponent } from './pages/papers/papers.component';
import { NewSessionDialogComponent } from './dialogs/new-session-dialog/new-session-dialog.component';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatSortModule } from '@angular/material/sort';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { TopicBulkDeleteDialogComponent } from './dialogs/topic-bulk-delete-dialog/topic-bulk-delete-dialog.component';
import { PaperValidationDialogComponent } from './dialogs/paper-validation-dialog/paper-validation-dialog.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { SignUpRequestsComponent } from './pages/sign-up-requests/sign-up-requests.component';
import { SignUpRequestDialogComponent } from './dialogs/sign-up-request-dialog/sign-up-request-dialog.component';
import { AdminsComponent } from './pages/admins/admins.component';
import { SudoDialogComponent } from './dialogs/sudo-dialog/sudo-dialog.component';
import { ImportResultDialogComponent } from './dialogs/import-result-dialog/import-result-dialog.component';
import { NgxJsonViewerModule } from 'ngx-json-viewer';
import { UploadFileDirective } from '../shared/directives/upload-file.directive';
import { UserDetailsComponent } from '../shared/components/user-details/user-details.component';
import { UserRolesPipe } from '../shared/pipes/user-roles.pipe';
import { DatetimePipe } from '../shared/pipes/datetime.pipe';
import { TextProgressSpinnerComponent } from '../shared/components/text-progress-spinner/text-progress-spinner.component';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { provideAppDateAdapter } from '../providers/date-adapter';
import { WrittenExamGradesComponent } from './pages/written-exam-grades/written-exam-grades.component';
import { FilterableSelect } from '../shared/components/filterable-select/filterable-select';
import { LogLinkDirective } from '../shared/directives/log-link.directive';
import { ImportDialogContentComponent } from "../shared/components/import-dialog-content/import-dialog-content.component";
import { ImportErrorsDialogComponent } from './dialogs/import-errors-dialog/import-errors-dialog.component';
import { PaperAutoAssignDialogComponent } from './dialogs/paper-auto-assign-dialog/paper-auto-assign-dialog.component';

const materialDeps = [
  MatPaginatorModule,
  DragDropModule,
  MatSelectModule,
  MatAutocompleteModule,
  MatSortModule,
  MatSlideToggleModule,
  MatButtonToggleModule,
  MatCheckboxModule,
  MatDatepickerModule,
];

@NgModule({
  declarations: [
    AdminComponent,
    AdminStudentsComponent,
    StudentDialogComponent,
    StudentImportDialogComponent,
    AdminTeachersComponent,
    StaffDialogComponent,
    AdminDomainsComponent,
    AdminDomainDialogComponent,
    AdminTopicsComponent,
    AdminTopicDialogComponent,
    SessionSettingsComponent,
    CommitteesComponent,
    CommitteeDialogComponent,
    PaperAutoAssignDialogComponent,
    PaperAssignComponent,
    AdminPapersComponent,
    NewSessionDialogComponent,
    TopicBulkDeleteDialogComponent,
    PaperValidationDialogComponent,
    ReportsComponent,
    SignUpRequestsComponent,
    SignUpRequestDialogComponent,
    AdminsComponent,
    SudoDialogComponent,
    ImportResultDialogComponent,
    ImportErrorsDialogComponent,
    WrittenExamGradesComponent,
  ],
  imports: [
    CommonModule,
    AdminRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    TextProgressSpinnerComponent,
    NgxJsonViewerModule,
    UploadFileDirective,
    LogLinkDirective,
    DatetimePipe,
    UserRolesPipe,
    UserDetailsComponent,
    FilterableSelect,
    ImportDialogContentComponent,
    ...materialDeps,
  ],
  providers: [
    provideAppDateAdapter(),
  ],
})
export class AdminModule { }
