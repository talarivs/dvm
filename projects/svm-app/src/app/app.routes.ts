import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { BarChartComponent } from '../../../my-shared-lib/src/lib/chart-components/bar-chart/bar-chart.component';
import { AuthGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'svm-request',
    pathMatch: 'full',
  },
  {
    path: 'svm-request',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'svm-request.json' },
  },
   {
    path: 'get-record',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'get-record.json' },
  },
  {
    path: 'get-status',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'get-status.json' },
  },
  
  
    {
    path: '**',
    redirectTo: 'example-dashboard',
  },
];
