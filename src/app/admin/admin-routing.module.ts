import { inject, NgModule } from '@angular/core';
import { Router, RouterModule, Routes } from '@angular/router';
import { rolesGuard } from '../guards/roles.guard';
import { UserType } from '../lib/types';
import { AdminComponent } from './admin.component';
import { CommitteesComponent } from './pages/committees/committees.component';
import { AdminDomainsComponent } from './pages/domains/domains.component';
import { PaperAssignComponent } from './pages/paper-assign/paper-assign.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { SessionSettingsComponent } from './pages/session-settings/session-settings.component';
import { SignUpRequestsComponent } from './pages/sign-up-requests/sign-up-requests.component';
import { AdminTopicsComponent } from './pages/topics/topics.component';
import { activeSessionGuard } from '../guards/active-session.guard';
import { sudoModeGuard } from '../guards/sudo-mode.guard';
import { WrittenExamGradesComponent } from './pages/written-exam-grades/written-exam-grades.component';
import { submissionsResolver } from './resolvers/submissions.resolver';
import { submissionStatsResolver } from './resolvers/submissions-stats.resolver';

function redirectToUsers(role: UserType) {
  return inject(Router).createUrlTree(['/admin/users'], { queryParams: { role } });
}

const routes: Routes = [
  {
    path: '',
    component: AdminComponent,
    runGuardsAndResolvers: 'always',
  },
  {
    path: 'users',
    loadComponent: () => import('./pages/users/users.component').then(m => m.UsersComponent),
    canActivate: [activeSessionGuard],
    title: 'Utilizatori',
  },
  // The pages that were replaced by the one above
  { path: 'students', redirectTo: () => redirectToUsers('student') },
  { path: 'teachers', redirectTo: () => redirectToUsers('teacher') },
  { path: 'admins', redirectTo: () => redirectToUsers('admin') },
  {
    path: 'sign-up-requests',
    component: SignUpRequestsComponent,
    canActivate: [activeSessionGuard],
    title: 'Cereri de înregistrare'
  },
  {
    path: 'domains',
    component: AdminDomainsComponent,
    canActivate: [rolesGuard('admin'), activeSessionGuard],
    title: 'Domenii',
  },
  {
    path: 'topics',
    component: AdminTopicsComponent,
    canActivate: [rolesGuard('admin'), activeSessionGuard],
    title: 'Teme',
  },
  {
    path: 'session',
    component: SessionSettingsComponent,
    canActivate: [rolesGuard('admin'), activeSessionGuard, sudoModeGuard],
    title: 'Setări sesiune de examinare',
  },
  {
    path: 'reports',
    component: ReportsComponent,
    title: 'Rapoarte'
  },
  {
    path: 'papers',
    loadComponent: () => import('./pages/papers/papers.component').then(m => m.AdminPapersComponent),
    title: 'Lucrări',
  },
  {
    path: 'submissions',
    loadComponent: () => import('./pages/submissions/submissions.component').then(m => m.SubmissionsComponent),
    title: 'Dosare',
  },
  {
    path: 'committees',
    component: CommitteesComponent,
    title: 'Comisii'
  },
  {
    path: 'committees/:committeeId/assign-papers',
    component: PaperAssignComponent,
    canActivate: [rolesGuard('admin'), activeSessionGuard],
    title: 'Atribuire lucrări',
  },
  {
    path: 'written-exam',
    component: WrittenExamGradesComponent,
    resolve: {
      resolverData: submissionsResolver,
      stats: submissionStatsResolver,
    },
    title: 'Note examen scris',
    runGuardsAndResolvers: 'always',
  },
  {
    path: 'equivalations',
    loadComponent: () => import('./pages/equivalations/equivalations.component').then(m => m.EquivalationsComponent),
    title: 'Echivalări',
  },
  {
    path: 'logs',
    loadComponent: () => import('./pages/logs/logs.component').then(m => m.LogsComponent),
    canActivate: [rolesGuard('admin')],
    title: 'Loguri',
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AdminRoutingModule { }
