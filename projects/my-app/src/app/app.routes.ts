import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { AuthGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'spend-analysis',
    pathMatch: 'full',
  },
  {
    path: 'project-list',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'projectlist.json' },
  },
  {
    path: 'aop-mgmnt',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'aop-mgmnt.json' },
  },
  {
    path: 'spend-analysis',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'spend-analysis.json'},
  },
  {
    path: 'spend-analysis-view',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'spend-analysis-view.json'},
  },
    {
    path: '**',
    redirectTo: 'example-dashboard',
  },
];
