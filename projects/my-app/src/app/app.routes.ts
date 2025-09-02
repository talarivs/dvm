import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { BarChartComponent } from '../../../my-shared-lib/src/lib/chart-components/bar-chart/bar-chart.component';
import { AuthGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'project-list',
    pathMatch: 'full',
  },
  {
    path: 'project-list',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'projectlist.json' },
  },
  {
    path: 'spend-analysis',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'spend-analysis.json'},
  },
  
    {
    path: '**',
    redirectTo: 'example-dashboard',
  },
];
